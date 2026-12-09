const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const expectedProducts=fs.readdirSync('produtos').filter(d=>fs.existsSync('produtos/'+d+'/index.html')).length;
const base=process.env.TEST_BASE||'http://localhost:8766/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});let total=0;
 try{
 for(const width of [320,390,768,1440]){
  const c=await b.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
  await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'?lang=en'); const links=await p.locator('.product-detail-link').evaluateAll(l=>[...new Set(l.map(x=>x.getAttribute('href')))]);
  assert.equal(links.length,expectedProducts);assert.ok(await p.locator('.product-name-link').count()>=expectedProducts);
  for(const link of links){
    const home=await p.goto(base+'?lang=en');assert.equal(home.status(),200);
    const a=p.locator('#br .product-detail-link, #en .product-detail-link, #black .product-detail-link').filter({visible:true}).and(p.locator('[href="'+link+'"]')).first();
    const card=p.locator('article').filter({has:a}); 
    const explicit=p.locator('section[id] .product-detail-link[href="'+link+'"]').last();
    const expected=await explicit.evaluate(el=>el.closest('article').querySelector('h3').textContent);
    await explicit.click({timeout:7000});await p.waitForURL(base+link);
    assert.equal(await p.locator('h1').innerText(),expected);
    const black=(await p.locator('meta[name=robots]').getAttribute('content')).startsWith('noindex');
    assert.equal(await p.locator('.checkout').count(),black?0:expected==='Giro Pronto'?2:1);
    assert.equal(await p.locator('img').evaluate(async x=>{await x.decode();return x.naturalWidth;}),1024);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(!black){
      const url=await p.locator('.checkout').first().getAttribute('href');
      assert.match(url,/^https:\/\/(pay\.hotmart\.com|capafy\.ai)\//);
      await p.locator('#add').click();
      await p.locator('#add').click();
      await p.locator('#view-cart').click();
      assert.equal(await p.locator('#cartDrawer').isVisible(),true);
      assert.equal(await p.locator('#cartBody').getByText(expected,{exact:true}).count(),1);
      await p.locator('#cartClose').click();
      await p.evaluate(()=>localStorage.removeItem('aisf_cart'));
      await p.goto(base+link);
    }
    await p.locator('.langs [lang="pt-BR"]').click();await p.waitForURL(base+link+'pt.html');
    assert.equal(await p.locator('html').getAttribute('lang'),'pt-BR');
    assert.equal(await p.locator('h1').innerText(),expected);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(width===390 && ['STORYFORGE X','Visita Clara','NEXUS'].includes(expected)){
      if(process.env.AXE){
       await p.addScriptTag({path:process.env.AXE});const issues=await p.evaluate(async()=> (await axe.run()).violations);
       assert.deepEqual(issues.filter(x=>['critical','serious'].includes(x.impact)).map(x=>[x.id,x.nodes.map(n=>n.target)]),[]);
      }
      await p.screenshot({path:'/tmp/pdp-'+expected.replace(/ /g,'-')+'.png',fullPage:true});
    }
    await p.locator('.back').click();assert.equal(await p.locator('html').getAttribute('lang'),'pt-BR');
    assert.equal(await p.locator('.product-name-link[href="'+link+'pt.html"]').count()>0,true);
    total++;
  }
  await p.goto(base+'produtos/storyforge-x/');await p.getByRole('link',{name:'Try the free demo'}).click();
  await p.locator('#demoTide').selectOption('low');await p.locator('#demoCheck').click();
  assert.match(await p.locator('#demoResult').innerText(),/bell/i);
  if(width===1440){await p.goto(base+'produtos/visita-clara/');await p.screenshot({path:'/tmp/pdp-desktop.png',fullPage:true});}
  assert.deepEqual(errs,[]);await c.close();
 }
 const c=await b.newContext({javaScriptEnabled:false});const p=await c.newPage();
 await p.goto(base+'produtos/giro-pronto/pt.html');assert.equal(await p.locator('.checkout:visible').count(),2);
 await p.locator('.langs [lang="en"]').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');
 console.log(total+' product / viewport flows passed (EN+PT, cart, asset and layout); no-JS checkout and language links passed.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
