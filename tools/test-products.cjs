'use strict';
// Run from the site root with a static server listening on port 8765.
// Requires playwright, axe-core and Chromium. No external checkout is opened.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const axeSource = fs.readFileSync(process.env.AXE || require.resolve('axe-core/axe.min.js'), 'utf8');
const base = new URL((process.env.TEST_BASE || 'http://127.0.0.1:8765/').replace(/\/?$/, '/'));
const widths = (process.env.TEST_WIDTHS || '320,360,390,768,1440').split(',').map(Number);
const reportDir = process.env.TEST_REPORT || 'qa-report';
const catalog = JSON.parse(fs.readFileSync('assets/data/products.json', 'utf8')).products;
const copy = JSON.parse(fs.readFileSync('assets/data/copy.json', 'utf8'));
const slugs = catalog.map(product => product.slug).sort();
const report = [];
const cards = 'article.card[data-slug]';
const canonical = slug => new URL('produtos/' + slug + '/', base).pathname;
const file = name => path.join(reportDir, name);
const tidy = text => text.toLowerCase().replace(/[^a-z0-9]/g,'');
const fail = (phase, error) => report.push({phase, pass: false, error: String(error.message || error).slice(0,750)});
const pass = (phase, details = {}) => report.push({phase, pass: true, ...details});

async function attempt(phase, fn) {
  try { pass(phase, await fn()); }
  catch (error) { console.error(phase, error.message); fail(phase, error); }
}

async function openPage(context, errors) {
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(25000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(base.href) && response.status() >= 400)
      errors.push(response.status() + ' ' + response.url());
  });
  await page.route('**/*', route => {
    const url = route.request().url();
    return url.startsWith(base.href) ? route.continue() : route.abort();
  });
  return page;
}
async function visit(p, route) {
  const response = await p.goto(new URL(route, base).href);
  assert.ok(response && response.ok(), 'Failed to load ' + route);
  await p.evaluate(() => document.fonts.ready);
}

async function layout(p, language) {
  const facts = await p.evaluate(async () => {
    const broken = [];
    await Promise.all([...document.images].map(async img => {
      img.loading = 'eager';
      try { await img.decode(); } catch { broken.push(img.getAttribute('src')); }
    }));
    const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
    const anchors = [...document.querySelectorAll('a[href^="#"]')].filter(a =>
      a.getClientRects().length && a.hash && !document.getElementById(decodeURIComponent(a.hash.slice(1)))
    ).map(a => a.hash);
    return {
      lang: document.documentElement.lang,
      overflow: document.documentElement.scrollWidth - innerWidth,
      h1: document.querySelectorAll('h1').length,
      broken, anchors,
      duplicateIDs: ids.filter((x,i) => ids.indexOf(x) !== i)
    };
  });
  assert.equal(facts.lang, language);
  assert.equal(facts.h1, 1);
  assert.ok(facts.overflow <= 1, 'Horizontal overflow: ' + facts.overflow);
  for (const field of ['broken','anchors','duplicateIDs']) assert.deepEqual(facts[field], [], field + ' on ' + p.url() + ': ' + facts[field]);
}

async function accessibility(p) {
  await p.evaluate(axeSource);
  const violations = await p.evaluate(async () => {
    const {violations} = await window.axe.run(document, { resultTypes: ['violations'] });
    return violations.map(v => ({id:v.id, impact:v.impact, targets:v.nodes.slice(0,4).map(n => n.target)}));
  });
  assert.deepEqual(violations.filter(v => ['serious','critical'].includes(v.impact)), []);
  return { violations };
}

async function visibleSlugs(p) {
  return p.locator(cards + ':visible').evaluateAll(nodes => nodes.map(n => n.dataset.slug).sort());
}

async function checkCards(p, pt) {
  const result = await p.locator(cards + ':visible').evaluateAll(nodes => nodes.map(n => ({
    slug:n.dataset.slug,
    name:n.querySelector('a.product-name-link')?.textContent.trim(),
    namePath:n.querySelector('a.product-name-link')?.pathname,
    linkPath:n.querySelector('a.product-detail-link')?.pathname
  })));
  assert.deepEqual(result.map(o => o.slug).sort(), slugs);
  for (const record of result) {
    const expected = canonical(record.slug) + (pt ? 'pt.html' : '');
    assert.ok(record.name, 'Missing name link for ' + record.slug);
    assert.equal(record.namePath, expected);
    assert.equal(record.linkPath, expected);
  }
}

async function controls(p, width) {
  const menu = p.locator('#storeMenu');
  async function reveal(selector) {
    if (!await p.locator(selector).isVisible() && await menu.isVisible()) await menu.click();
    await p.locator(selector).waitFor({state:'visible'});
  }
  async function closeMenu() {
    if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'true') await menu.click();
  }
  const first = await p.locator('.hero-actions .cta').first().boundingBox();
  const last = await p.locator('.hero-actions .cta').last().boundingBox();
  assert.ok(first && last && await p.locator('.hero-actions .cta').count() >= 2);
  if (width <= 600) {
    assert.ok(last.y-first.y-first.height >= 15, 'Need space between mobile actions');
    assert.ok(Math.abs(first.width-last.width) <= 1, 'Inconsistent mobile CTA widths');
  }
  await reveal('nav a.authbtn');
  const orders = p.locator('nav a.authbtn');
  assert.equal(await orders.getAttribute('href'), '#conta');
  assert.ok(await orders.evaluate(el => el.scrollWidth <= el.clientWidth));
  await closeMenu();
  if (await menu.isVisible()) {
    await menu.click();
    await p.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  }
  for (const lang of ['pt', 'en']) {
    const selector = 'button[data-lang="' + lang + '"]';
    await reveal(selector);
    await p.locator(selector).click();
    await closeMenu();
    const expected = lang === 'pt' ? 'pt-BR' : 'en';
    assert.equal(await p.locator('html').getAttribute('lang'), expected);
    await p.reload();
    await layout(p, expected);
    await checkCards(p, lang === 'pt');
  }
  const theme = async () => p.locator('body').evaluate(body => body.classList.contains('light'));
  const prior = await theme();
  await reveal('#themeBtn');
  await p.locator('#themeBtn').click();
  assert.notEqual(await theme(), prior);
  await p.reload();
  assert.notEqual(await theme(), prior);
  await layout(p,'en');
  await reveal('#themeBtn');
  await p.locator('#themeBtn').click();
  await closeMenu();
  assert.equal(await theme(), prior);
  const demo = [];
  for (const tide of ['high','low']) {
    await p.locator('#demoTide').selectOption(tide);
    await p.locator('#demoCheck').click();
    const message = (await p.locator('#demoResult').innerText()).trim();
    assert.ok(message, 'Missing demo result');
    demo.push(message);
  }
  assert.notEqual(...demo);
}

async function filters(p) {
  const input = p.locator('#searchInput');
  const choose = cat => p.locator('button[data-category="' + cat + '"]').click();
  const waitForCount = n => p.waitForFunction(({sel,n}) =>
    [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).length === n, {sel:cards,n});
  await input.fill('dEcKtRaCe');
  await waitForCount(1);
  assert.deepEqual(await visibleSlugs(p), ['decktrace']);
  await choose('dev');
  await waitForCount(0);
  assert.equal(await input.inputValue(), 'dEcKtRaCe');
  await choose('all');
  await waitForCount(1);
  await input.fill('qqqq-missing-product');
  await waitForCount(0);
  await p.locator('#clearSearch').click();
  assert.equal(await input.inputValue(), '');
  await waitForCount(slugs.length);
  for (const category of ['media','ops','dev','research','black','all']) {
    await choose(category);
    const after = await visibleSlugs(p);
    const expected = catalog.filter(x => category === 'all' ||
      (category === 'black' ? Boolean(x.collection) : copy[x.slug].category === category));
    assert.deepEqual(after, expected.map(x => x.slug).sort(), category + ' filter');
    assert.equal(parseInt(await p.locator('#count').innerText(),10), after.length);
  }
}

async function sorting(p) {
  const sort = p.locator('#sort');
  const order = () => p.locator(cards + ':visible').evaluateAll(list => list.map(el => el.dataset.slug));
  const initial = await order();
  for (const mode of ['low','high']) {
    await sort.selectOption(mode);
    const prices = (await order()).map(slug => catalog.find(x => x.slug === slug).price.amount);
    const expected = catalog.map(x => x.price.amount).sort((a,b) => mode === 'low' ? a-b : b-a);
    assert.deepEqual(prices, expected);
  }
  await sort.selectOption('alpha');
  const names = (await order()).map(slug => catalog.find(x => x.slug === slug).name.toLowerCase());
  assert.deepEqual(names, names.slice().sort((a,b) => a.localeCompare(b, 'en')));
  await sort.selectOption('featured');
  assert.deepEqual(await order(), initial);
}

async function comparison(p) {
  const selected = ['decktrace','contractbridge'];
  for (const slug of selected) {
    await p.locator(cards + ' [data-compare="' + slug + '"]').click();
  }
  await p.locator('#showCompare').click();
  const modal = p.locator('#compareDialog');
  await modal.waitFor({state:'visible'});
  const visibleText = tidy(await modal.innerText());
  for (const slug of selected) assert.ok(visibleText.includes(slug), 'Missing comparison: ' + slug);
  await p.keyboard.press('Escape');
  await modal.waitFor({state:'hidden'});
  await p.locator('#clearCompare').click();
  assert.equal(await p.locator('#compareTray').isVisible(), false);
}

async function checkProduct(p, product, pt, scriptsEnabled = true) {
  const {slug, name, price, capafy} = product;
  const related = await p.locator('.more article.card').evaluateAll(nodes =>
    nodes.map(n => [n.dataset.slug, n.querySelector('.row b').textContent.trim()]));
  assert.equal(related.length, 3);
  for (const [id, amount] of related)
    assert.equal(amount, '$' + catalog.find(item => item.slug === id).price.amount, 'Related price for '+id);
  await layout(p, pt ? 'pt-BR' : 'en');
  const metadata = await p.evaluate(() => ({
    canonical:document.querySelector('link[rel=canonical]')?.href,
    image:document.querySelector('meta[property="og:image"]')?.content,
    schema:JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
  }));
  const listed = 'https://ai-skill-factory.pages.dev/produtos/' + slug + '/' + (pt ? 'pt.html' : '');
  assert.equal(metadata.canonical, listed);
  assert.equal(metadata.image, product.artwork.og);
  assert.equal(metadata.schema.image, product.artwork.og);
  assert.equal(metadata.schema.url, listed);
  assert.equal(Number(metadata.schema.offers.price), price.amount);
  assert.equal(metadata.schema.offers.priceCurrency, price.currency);
  assert.equal(metadata.schema.offers.url, capafy.purchaseUrl);
  const heading = await p.locator('h1').innerText();
  assert.ok(tidy(heading).includes(tidy(name)), 'Unexpected product title: ' + heading);
  const urls = await p.locator('a.checkout:visible').evaluateAll(links => links.map(a => a.href));
  assert.ok(urls.length, 'Checkout link not visible for ' + slug);
  for (const href of urls) {
    const destination = new URL(href);
    const expected = new URL(capafy.purchaseUrl);
    // The existing storefront adds these four campaign codes at render time.
    const tracked = ['storyforge-x', 'genesis-lab', 'immortal', 'clipproof'];
    if (scriptsEnabled && tracked.includes(slug) && expected.pathname.endsWith('/open'))
      expected.searchParams.set('ct', 'asf_web_' + slug.replaceAll('-', '_') + '_dez26');
    assert.equal(destination.href, expected.href);
    assert.equal(destination.protocol, 'https:');
    assert.equal(destination.hostname, 'capafy.ai');
  }
  const visibleText = await p.locator('body').innerText();
  const amount = String(price.amount).replace('.', '[.,]');
  assert.match(visibleText, new RegExp('(?:USD|\\$)\\s*' + amount + '(?:[.,]00)?(?!\\d)', 'i'));
}

async function bag(p, product) {
  const {slug, capafy} = product;
  const button = p.locator('[data-cart="' + slug + '"]:visible').first();
  const dialog = p.locator('#cartDialog');
  await button.click();
  if (!await dialog.isVisible()) await p.locator('#bag').click();
  await dialog.waitFor({state:'visible'});
  const remove = dialog.locator('[data-remove="' + slug + '"]');
  assert.equal(await remove.count(), 1);
  assert.ok((await dialog.locator('a.buy:visible').evaluateAll(list =>
    list.map(a => a.href))).includes(capafy.purchaseUrl));
  await p.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await p.reload();
  await p.locator('#bag').click();
  await dialog.waitFor({state:'visible'});
  assert.equal(await remove.count(), 1);
  await remove.click();
  if (await dialog.isVisible()) await p.keyboard.press('Escape');
  await p.reload();
  await p.locator('#bag').click();
  assert.equal(await remove.count(), 0);
  await p.keyboard.press('Escape');
}

async function saved(p) {
  const selector = '[data-save="decktrace"]:visible';
  await p.locator(selector).first().click();
  await p.reload();
  await p.locator('#saved').click();
  assert.deepEqual(await visibleSlugs(p), ['decktrace']);
  await p.locator(cards + ' ' + selector).first().click();
  assert.deepEqual(await visibleSlugs(p), []);
  await p.locator('#saved').click();
  assert.deepEqual(await visibleSlugs(p), slugs);
}

async function suite(browser, width) {
  const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors = [];
  const p = await openPage(context,errors);
  const label = width + 'px ';
  await attempt(label + 'default landing and accessibility',async () => {
    await visit(p,'');
    await layout(p,'en');
    await checkCards(p,false);
    await p.screenshot({path:file(width + '.png'),fullPage:true});
    await p.locator('.hero').first().screenshot({path:file('hero-' + width + '.png')});
    return accessibility(p);
  });
  await attempt(label + 'language, menu, demo and color scheme',async () => {
    await visit(p,'');
    await controls(p,width);
  });
  await attempt(label + 'combined search and filters',async () => {
    await visit(p,'?utm_source=chatgpt.com&lang=en');
    await filters(p);
    assert.equal(new URL(p.url()).searchParams.get('utm_source'),'chatgpt.com');
  });
  await attempt(label + 'sorting',async () => {
    await visit(p,'?lang=en');
    await sorting(p);
  });
  await attempt(label + 'comparison',async () => {
    await visit(p,'?lang=en');
    await comparison(p);
  });
  await attempt(label + 'saved tools',async () => {
    await visit(p,'?lang=en');
    await saved(p);
  });
  await attempt(label + 'catalog cart',async () => {
    await visit(p,'?lang=en');
    await bag(p,catalog.find(x => x.slug === 'decktrace'));
  });
  await attempt(label + 'card to product',async () => {
    await visit(p,'?lang=en');
    await p.locator(cards+'[data-slug="contractbridge"] .product-detail-link').first().click();
    await p.waitForURL(url => url.pathname === canonical('contractbridge'));
    await bag(p,catalog.find(x => x.slug === 'contractbridge'));
  });
  for (const lang of ['pt','en']) {
    await attempt(label + 'hub prices and vault ' + lang, async () => {
      await visit(p,'links-ai-skill-factory/');
      await p.locator('#' + lang).click();
      const entries = await p.locator('article.entry').evaluateAll(nodes => nodes.map(n => {
        const a = n.querySelector('a[href^="https://capafy.ai/"]');
        return [n.id, a.innerText.trim(), new URL(a.href).pathname];
      }));
      assert.deepEqual(entries.map(row => row[0]).sort(), slugs);
      for (const [slug, text, target] of entries) {
        const product = catalog.find(item => item.slug === slug);
        const price = String(product.price.amount);
        assert.equal(text, lang==='pt' ? 'Capafy · US$ '+price.replace('.',',') : 'Capafy · $'+price+' USD', slug);
        const purchase = new URL(product.capafy.purchaseUrl).pathname;
        const listing = purchase.replace(/\/open$/, '');
        const localized = lang==='pt' && purchase.endsWith('/open') ? '/pt'+purchase : purchase;
        assert.ok(target === listing || target === localized, 'Incorrect offer for '+slug+' ('+lang+')');
      }
      await visit(p,'?lang='+lang);
      await p.locator('.hero-actions a[href$="#try"]').click();
      await p.locator('#try .sceneFixes').waitFor();
      assert.equal(new URL(p.url()).hash, '#try');
      assert.equal(await p.locator('html').getAttribute('lang'), lang==='pt'?'pt-BR':'en');
      const numbers = p.locator('#try input[type=number]');
      for (const [button, pair] of [['[data-fix=clue]',['1','2']],['[data-fix=vault]',['4','5']],['.startOver',['4','2']]]) {
        await p.locator('#try '+button).click();
        assert.deepEqual(await numbers.evaluateAll(fields=>fields.map(f=>f.value)),pair);
        assert.match(await p.locator('#try .answer').innerText(), button==='.startOver' ? /Continuity gap|Falha de continuidade/ : /Timeline fits|Sequência coerente/);
      }
    });
  }
  for (const product of catalog) {
    for (const pt of [false,true]) {
      const route = 'produtos/' + product.slug + '/' + (pt ? 'pt.html' : '');
      await attempt(label + route,async () => {
        await visit(p,route);
        await checkProduct(p,product,pt);
        if (width === 390 && ['decktrace','contractbridge','storyforge-x','aegis-x'].includes(product.slug)) {
          await p.screenshot({path:file(product.slug + (pt ? '-pt' : '-en') + '.png'),fullPage:true});
          return accessibility(p);
        }
      });
    }
  }
  await attempt(label + 'browser errors',async () => assert.deepEqual([...new Set(errors)], []));
  await context.close();
}

async function fallback(browser) {
  const context = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const errors = [];
  const p = await openPage(context,errors);
  await attempt('no JS storefront',async () => {
    await visit(p,'');
    await checkCards(p,false);
  });
  for (const product of catalog) {
    await attempt('no JS ' + product.slug,async () => {
      await visit(p,'produtos/' + product.slug + '/');
      await checkProduct(p,product,false,false);
    });
  }
  await attempt('no JS requests',async () => assert.deepEqual([...new Set(errors)],[]));
  await context.close();
}

(async () => {
  fs.mkdirSync(reportDir,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    assert.equal(slugs.length,18,'Review product coverage when changing catalog size');
    assert.equal(new Set(slugs).size,slugs.length);
    for (const width of widths) await suite(browser,width);
    await fallback(browser);
  } finally {
    await browser.close();
    fs.writeFileSync(file('report.json'),JSON.stringify(report,null,2));
    fs.writeFileSync(file('products.json'),JSON.stringify(report.filter(r => r.phase.includes('produtos/')),null,2));
  }
  const failed = report.filter(r => !r.pass);
  console.log(report.length-failed.length + '/' + report.length + ' browser checks passed');
  if (failed.length) process.exitCode = 1;
})().catch(e => {console.error(e);process.exitCode = 1;});
