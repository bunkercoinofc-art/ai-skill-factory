(() => {
  const root = document.documentElement;
  const choice = new URLSearchParams(location.search).get('lang');
  let language = 'en';
  try { if (localStorage.getItem('arcanora-lang') === 'pt') language = 'pt'; } catch {}
  if (choice === 'en' || choice === 'pt') language = choice;
  root.classList.add('js');

  function apply(lang) {
    root.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('.switch a').forEach(a => {
      if (a.dataset.locale === lang) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.title = document.querySelector('title').dataset[lang];
    document.querySelector('meta[name=description]').content = document.body.dataset[lang];
    for (const link of document.querySelectorAll('[data-local]')) {
      const u = new URL(link.href);
      u.searchParams.set('lang', lang);
      link.href = u;
    }
    if (location.hash.endsWith('-en') || location.hash.endsWith('-pt')) {
      const newHash = location.hash.slice(0, -2) + lang;
      if (document.getElementById(newHash.slice(1))) {
        history.replaceState(null, '', newHash);
        document.getElementById(newHash.slice(1)).scrollIntoView();
      }
    }
  }
  apply(language);
  document.querySelectorAll('.switch a').forEach(a => a.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const lang = a.dataset.locale;
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    try { localStorage.setItem('arcanora-lang', lang); } catch {}
    try { history.replaceState(null, '', u); } catch {}
    apply(lang);
  }));
  for (const button of document.querySelectorAll('.print')) {
    button.addEventListener('click', () => window.print());
  }
  function currentSection() {
    const lang = root.lang === 'pt-BR' ? 'pt' : 'en';
    const links = document.querySelectorAll('[data-content="' + lang + '"] .index ol a');
    let current = links[0];
    for (const anchor of links) {
      if (document.getElementById(anchor.hash.slice(1)).getBoundingClientRect().top <= innerHeight * .32) current = anchor;
    }
    if (scrollY + innerHeight >= root.scrollHeight - 3) current = links[links.length - 1];
    for (const link of links) {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  if (document.querySelector('.index')) {
    let pending = false;
    const update = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { currentSection(); pending = false; });
    };
    window.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
    document.querySelector('.switch').addEventListener('click', update);
    currentSection();
  }
})();
