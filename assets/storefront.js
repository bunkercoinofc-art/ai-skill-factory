'use strict';
(() => {
  const campaigns={
    "genesis-lab": "https://capafy.ai/agent/genesis-lab-agent-regression-gate/1878056776?ct=asf_web_genesis_lab_dez26",
    "immortal": "https://capafy.ai/agent/immortal-offline-checkpoint-lab/3112872015?ct=asf_web_immortal_dez26",
    "storyforge-x": "https://capafy.ai/agent/storyforge-x-master-edition-1-0/8110187044?ct=asf_web_storyforge_x_dez26",
    "clipproof": "https://capafy.ai/agent/clipproof-studio-video-qa/8354944998?ct=asf_web_clipproof_dez26"
};
  // Only decorate known Capafy destinations. Never forward query strings from visitors.
  const catalog=JSON.parse(document.getElementById('catalogData').textContent);
  const byPath=new Map();
  for(const [slug,listing] of Object.entries(campaigns)){
    const target=new URL(listing);
    const product=catalog[slug];
    if(!product || product.id!=='capafy-'+target.pathname.split('/').pop())continue;
    if(product.url!==target.origin+target.pathname+'/open')continue;
    byPath.set(product.url,target);
  }
  function tagOffer(link){
    const original=new URL(link.href);
    const target=byPath.get(original.origin+original.pathname);
    if(!target || original.searchParams.has('ct'))return;
    if(link.classList.contains('goto')){
      link.href=target.href;
    }else{
      // Keep the direct purchase route and existing parameters in checkout and cart.
      original.searchParams.set('ct',target.searchParams.get('ct'));
      link.href=original.href;
    }
  }
(() => {
  const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
  const body=document.body, home=body.dataset.page==='home', root=body.dataset.root;
  const db=JSON.parse($('#catalogData').textContent);
  const slugs=Object.keys(db), params=new URL(location.href).searchParams;
  const safeRead=key=>{try{return localStorage.getItem(key)}catch{return null}};
  const keep=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
  const readList=key=>{try{const v=JSON.parse(safeRead(key));return Array.isArray(v)?v:[]}catch{return []}};
  const writeList=(key,arr)=>keep(key,JSON.stringify(arr));
  const readSet=key=>{
    const saved=readList(key).map(v=>String(v).toLowerCase());
    return new Set(slugs.filter(k=>saved.includes(k)||saved.includes(db[k].name.toLowerCase())));
  };
  const query=fn=>{try{const u=new URL(location.href);fn(u.searchParams);history.replaceState(null,'',u)}catch{}};
  let pt=document.documentElement.lang.startsWith('pt');
  const tr=(a,b)=>pt?b:a;
  const money=k=>(db[k].br?'R$ ':'$')+db[k].price.toLocaleString(pt?'pt-BR':'en-US');
  const path=k=>root+'produtos/'+k+'/'+(pt?'pt.html':'');
  const title=(node,s)=>{node.title=s;node.setAttribute('aria-label',s)};
  const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
  const link=(url,s,cls)=>{const a=node('a',s,cls);a.href=url;if(cls==='buy')tagOffer(a);return a};
  function picture(k){
    const img=node('img');img.alt='';
    img.src=root+(db[k].br?'assets/brand/favicon-64.png':'assets/products/marks/'+k+'.webp');
    return img;
  }
  const toast=$('#toast');
  let timer;
  function announce(s){
    toast.textContent=s;clearTimeout(timer);
    timer=setTimeout(()=>toast.textContent='',2500);
  }
  const menu=$('#storeMenu'), links=$('#storeLinks');
  function expand(open){
    menu.setAttribute('aria-expanded',String(open));links.classList.toggle('open',open);
  }
  menu.onclick=()=>expand(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{
    if(!e.target.closest('#storeNav')||e.target.closest('nav a,.navtools button:not(#storeMenu)'))expand(false);
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('#storeNav'))expand(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&links.classList.contains('open')){expand(false);menu.focus()}
    if(!home||$('dialog[open]')||e.metaKey||e.altKey||e.ctrlKey||e.target.matches('input,textarea,select,button,[contenteditable]'))return;
    if(e.key==='/'){e.preventDefault();$('#searchInput').focus()}
    if(e.key==='t')$('#themeBtn').click();
    if(e.key==='f')$('#saved').click();
  });
  matchMedia('(max-width:1040px)').addEventListener('change',()=>expand(false));
  function theme(light){
    body.classList.toggle('light',light);
    title($('#themeBtn'),light?tr('Dark theme','Tema escuro'):tr('Light theme','Tema claro'));
  }
  $('#themeBtn').onclick=()=>{
    theme(!body.classList.contains('light'));
    keep('asf-theme',JSON.stringify(body.classList.contains('light')?'light':'dark'));
  };
  const favorites=readSet('asf-favs'), compare=readSet('asf-cmp');
  const cart=new Set(readList('aisf_cart').flatMap(o=>slugs.filter(k=>o?.id===db[k].id&&o.qty>0)));
  const bag=$('#bag'),saved=$('#saved'),modal=$('#cartDialog');
  const count=(button,n)=>{const span=button.querySelector('span');span.hidden=!n;span.textContent=n};
  function indicators(){
    count(bag,cart.size);count(saved,favorites.size);
    title(bag,tr('Shopping bag','Sacola')+' · '+cart.size);
    title(saved,tr('Saved tools','Favoritos')+' · '+favorites.size);
    all('[data-save]').forEach(b=>{
      const k=b.dataset.save, active=favorites.has(k);
      title(b,(active?tr('Unsave ','Remover dos favoritos '):tr('Save ','Salvar '))+db[k].name);
      b.setAttribute('aria-pressed',String(active));
    });
    all('[data-cart]').forEach(b=>{
      const k=b.dataset.cart;
      title(b,cart.has(k)?tr('View bag','Abrir sacola'):tr('Add to bag','Adicionar à sacola')+' · '+db[k].name);
    });
  }
  function renderBag(){
    const area=$('#cartContent');area.replaceChildren();
    const subtotal={USD:0,BRL:0};
    for(const k of cart){
      const p=db[k],row=node('div','','bagline'), info=node('div'),heading=node('h3');
      subtotal[p.br?'BRL':'USD']+=p.price;
      heading.append(link(path(k),p.name));
      info.append(heading,link(p.url,money(k)+' · '+(p.br?'Hotmart':'Capafy')+' →','buy'));
      const remove=node('button','×','sq');
      remove.dataset.remove=k;title(remove,tr('Remove ','Remover ')+p.name);
      remove.onclick=()=>{cart.delete(k);saveCart();renderBag();(area.querySelector('button')||modal.querySelector('[data-close]')).focus()};
      row.append(picture(k),info,remove);area.append(row);
    }
    if(!cart.size){
      area.append(node('p',tr('Your bag is empty. Add a tool from the catalog.','Sua sacola está vazia. Adicione uma ferramenta do catálogo.')));
      return;
    }
    const total=node('div','','subtotal row');
    total.append(node('span',tr('Subtotal','Subtotal')),node('span',Object.entries(subtotal).filter(([,n])=>n).map(([currency,n])=>currency+' '+n.toLocaleString(pt?'pt-BR':'en-US')).join(' + ')));
    area.append(total,node('small',tr('Open each price link to buy that item separately. The platform confirms final pricing and order access.','Abra o link de cada preço para comprar separadamente. A plataforma confirma o preço final e o acesso.')));
  }
  function saveCart(){
    writeList('aisf_cart',[...cart].map(k=>({id:db[k].id,qty:1})));indicators();
  }
  bag.onclick=()=>{renderBag();modal.showModal()};
  all('[data-cart]').forEach(b=>b.onclick=()=>{cart.add(b.dataset.cart);saveCart();bag.click()});
  all('[data-save]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.save;
    if(favorites.has(k)) favorites.delete(k); else favorites.add(k);
    writeList('asf-favs',[...favorites].map(key=>db[key].name));indicators();
    if(home) apply();
    announce(favorites.has(k)?tr('Saved to your list','Adicionado aos favoritos'):tr('Removed from saved tools','Removido dos favoritos'));
  });
  all('[data-close]').forEach(b=>{b.onclick=()=>b.closest('dialog').close()});
  all('dialog').forEach(d=>d.addEventListener('click',ev=>{
    if(ev.target!==d)return;
    const r=d.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close();
  }));
  const cards=all('article.card'), search=$('#searchInput'),sort=$('#sort');
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const categories=all('[data-category]');
  let category=categories.find(b=>b.dataset.category===params.get('category'))?.dataset.category||'all';
  let savedOnly=params.get('saved')==='1';
  const current=k=>cards.find(el=>el.dataset.slug===k);
  function apply(){
    const term=normalize(search.value);
    const sorted=cards.slice(),mode=sort.value;
    if(mode!=='featured') sorted.sort((a,b)=>{
      const x=db[a.dataset.slug],y=db[b.dataset.slug];
      return mode==='alpha'?x.name.localeCompare(y.name,pt?'pt-BR':'en'):(x.price-y.price)*(mode==='low'?1:-1);
    });
    const grid=$('.grid');
    let n=0;
    sorted.forEach((card,idx)=>{
      const k=card.dataset.slug,p=db[k];
      const text=normalize(p.name+' '+k+' '+card.dataset.search+(p.black?' Black Edition':''));
      card.hidden=!((!savedOnly||favorites.has(k))&&(category==='all'||(category==='black'?p.black:p.cat===category))&&term.split(/\s+/).every(word=>text.includes(word)));
      if(!card.hidden)n++;
      if(grid.children[idx]!==card)grid.insertBefore(card,grid.children[idx]);
    });
    $('#count').textContent=n;
    $('#clearSearch').hidden=!search.value;
    categories.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
    saved.setAttribute('aria-pressed',String(savedOnly));
    $('.filter-msg').hidden=!(savedOnly||term);
    $('.filter-msg strong').textContent=savedOnly?tr('Saved tools','Favoritos'):tr('Search results','Resultados');
    $('.empty').hidden=!!n;
    $('.empty h3').textContent=savedOnly&&!favorites.size?tr('No saved tools yet','Nenhum favorito ainda'):tr('No matching tools','Nenhuma ferramenta encontrada');
    $('.empty p').textContent=savedOnly&&!favorites.size?tr('Use the bookmark on a tool to save it here.','Use o marcador para salvar uma ferramenta.'):tr('Try another keyword or clear the current filters.','Tente outra palavra ou limpe os filtros.');
    query(q=>{
      for(const [k,v] of [['q',search.value],['category',category==='all'?'':category],['saved',savedOnly?'1':''],['sort',mode==='featured'?'':mode]])
        if(v)q.set(k,v);else q.delete(k);
    });
  }
  function renderCompare(){
    for(const k of compare)if(!current(k))compare.delete(k);
    const size=compare.size;
    $('#compareTray').hidden=!size;$('#showCompare').disabled=size<2;
    $('#showCompare span').textContent='('+size+'/3)';
    title($('#clearCompare'),tr('Clear comparison','Limpar comparação'));
    const panel=$('#comparison');panel.replaceChildren();
    for(const k of compare){
      const p=db[k],container=node('div');
      container.append(picture(k),node('h3',p.name+' · '+money(k)),node('p',current(k).querySelector('.copy p').textContent),
        node('p',current(k).dataset[pt?'ptSpec':'enSpec']),link(path(k),tr('View tool','Ver detalhes')+' →','goto'));
      panel.append(container);
    }
    all('[data-compare]').forEach(b=>b.setAttribute('aria-pressed',String(compare.has(b.dataset.compare))));
    writeList('asf-cmp',[...compare]);
  }
  function locale(lang){
    pt=lang==='pt';
    if(home){
      document.documentElement.lang=pt?'pt-BR':'en';
      document.title=tr('AI Skill Factory | Tools for creators and developers','AI Skill Factory | Ferramentas para criação e desenvolvimento');
      const hub=$('#instagramHub');
      if(hub)hub.href='links-ai-skill-factory/?lang='+lang;
      $('#storeNav').setAttribute('aria-label',tr('Main','Principal'));
      all('[data-pt]').forEach(el=>{el.dataset.en??=el.textContent;el.textContent=pt?el.dataset.pt:el.dataset.en});
      all('a[href^="produtos/"]').forEach(a=>{
        const [route,query]=a.getAttribute('href').split('?');
        a.setAttribute('href',route.replace(/pt\.html$/,'')+(pt?'pt.html':'')+(query?'?'+query:''));
      });
      search.placeholder=tr('Search tools…','Buscar ferramentas…');
      search.setAttribute('aria-label',search.placeholder);
      title($('#clearSearch'),tr('Clear search','Limpar busca'));title(sort,tr('Sort tools','Ordenar'));
      $('#demoResult').textContent='';$('#ruleResult').textContent='';
      renderCompare();
    }
    all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(lang===b.dataset.lang)));
    all('[data-close]').forEach(b=>title(b,tr('Close','Fechar')));
    theme(safeRead('asf-theme')==='"light"');
    indicators();
  }
  all('[data-lang]').forEach(b=>b.onclick=()=>{
    const lang=b.dataset.lang;
    keep('arcanora-lang',lang);expand(false);
    if(home){
      locale(lang);query(q=>q.set('lang',lang));apply();
      if(menu.offsetWidth)menu.focus();
    }else if((lang==='pt')!==pt)location.assign((lang==='pt'?'pt.html':'./')+location.search+location.hash);
  });
  async function copyText(s){
    try{await navigator.clipboard.writeText(s);announce(tr('Copied','Copiado'))}catch{window.prompt(tr('Copy this text','Copie o texto'),s)}
  }
  if(home){
    search.value=(params.get('q')||'').slice(0,100);
    if([...sort.options].some(o=>o.value===params.get('sort')))sort.value=params.get('sort');
    const lang=params.get('lang')||safeRead('arcanora-lang');
    locale(lang==='pt'?'pt':'en');
    search.oninput=apply;sort.onchange=apply;
    $('#clearSearch').onclick=()=>{search.value='';search.focus();apply()};
    categories.forEach(b=>b.onclick=()=>{category=b.dataset.category;apply()});
    const reset=()=>{search.value='';category='all';savedOnly=false;apply()};
    all('[data-reset]').forEach(b=>b.onclick=()=>{reset();search.focus()});
    saved.onclick=()=>{savedOnly=!savedOnly;category='all';search.value='';apply();$('#en').scrollIntoView()};
    $('#storeLinks a[href="#en"]').onclick=reset;
    $('.hero-actions a[href="#en"]').onclick=reset;
    all('[data-compare]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.compare;
      if(compare.has(k))compare.delete(k);
      else if(compare.size<3)compare.add(k);
      else announce(tr('Choose up to three tools.','Escolha até três ferramentas.'));
      renderCompare();
    });
    $('#showCompare').onclick=()=>$('#compareDialog').showModal();
    $('#clearCompare').onclick=()=>{compare.clear();renderCompare()};
    $('#demoCheck').onclick=()=>$('#demoResult').textContent=$('#demoTide').value==='low'?
      tr('Consistent. At low tide, the bell can ring.','Coerente. Na maré baixa, o sino pode tocar.'):
      tr('Conflict. At high tide, replace the bell with a signal lantern.','Conflito. Na maré alta, substitua o sino por uma lanterna.');
    $('#demoTide').onchange=()=>$('#demoResult').textContent='';
    $('#ruleForm').onsubmit=ev=>{
      ev.preventDefault();
      const norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
      const a=norm($('#demoRule').value),b=norm($('#demoActual').value);
      $('#ruleResult').textContent=!a||!b?tr('Fill both fields.','Preencha os dois campos.'):a===b?tr('The text matches.','Os textos coincidem.'):tr('Different wording. Check your scene.','Textos diferentes. Confira a cena.');
    };
    $('.copyEmail').onclick=()=>copyText('skillfactoryai@gmail.com');
    apply();
    if(location.hash==='#cart')bag.click();
    window.addEventListener('hashchange',()=>{if(location.hash==='#cart'&&!modal.open)bag.click()});
    modal.addEventListener('close',()=>{if(location.hash==='#cart')history.replaceState(null,'',location.pathname+location.search)});
  }else{
    locale(pt?'pt':'en');
    if(pt){
      all('a[href^="../../#"],a[href="../../"]').forEach(a=>a.setAttribute('href',a.getAttribute('href').replace('../../','../../?lang=pt')));
    }
    saved.onclick=()=>location.assign(root+'?saved=1&lang='+(pt?'pt':'en')+'#en');
    $('.share').onclick=async()=>{
      const section=['#try','#storyboard'].includes(location.hash)&&document.getElementById(location.hash.slice(1))?location.hash:'';
      const url=$('link[rel=canonical]').href+section;
      if(navigator.share)try{await navigator.share({url,title:document.title});return}catch(e){if(e.name==='AbortError')return}
      await copyText(url);
    };
  }
  function storyboard(){
    const scene=$('#storyPlace'), clue=$('#storyClue'), light=$('#storyLight');
    const questions={
      compass:tr('If the compass points back home, would the traveler follow it?','Se a bússola apontasse para casa, a pessoa voltaria?'),
      key:tr('What could this key unlock here?','O que essa chave poderia abrir aqui?'),
      photograph:tr('Who is missing from the other half?','Quem ficou na outra metade da foto?'),
      ticket:tr('Where does the traveler plan to go next?','Qual é o próximo destino dessa viagem?')
    };
    const renderShots=()=>{
      const place=scene.value.trim() || scene.defaultValue;
      const object=clue.selectedOptions[0].label.toLocaleLowerCase(document.documentElement.lang);
      const lighting=light.selectedOptions[0].label;
      const prompts=[
        tr('Wide shot. ','Plano geral. ')+place+'. '+lighting+tr('. A lone traveler in an orange jacket stands small against the landscape. Vertical 4:5 frame.','. Uma pessoa de jaqueta laranja ocupa uma pequena parte da paisagem. Quadro vertical 4:5.'),
        tr('Over the shoulder. ','Sobre o ombro. ')+place+'. '+lighting+tr('. Keep the same traveler in the left third. Follow their gaze into the distance. Vertical 4:5 frame.','. Mantenha a mesma pessoa no terço esquerdo. Acompanhe seu olhar até o horizonte. Quadro vertical 4:5.'),
        tr('Insert shot. Show ','Plano detalhe. Mostre ')+object+tr(' in the traveler’s hand. Keep the orange cuff visible and soften the background. ',' na mão da pessoa. Deixe o punho laranja visível e desfoque o fundo. ')+lighting+tr('. Vertical 4:5 frame.','. Quadro vertical 4:5.')
      ];
      $('#shotResult').replaceChildren(...prompts.map(p=>node('li',p)));
      $('#storyQuestion').textContent=questions[clue.value];
    };
    const sheet=()=>[$('#boardTitle').textContent,'',tr('Use shot 1 as the visual reference for shots 2 and 3.','Use o primeiro plano como referência visual para os outros dois.'),'',...all('#shotResult li').map((li,i)=>(i+1)+'. '+li.textContent),'',$('#storyQuestion').textContent,'','AI Skill Factory · '+$('link[rel=canonical]').href+'#storyboard'].join('\n');
    scene.oninput=clue.onchange=light.onchange=renderShots;
    scene.onblur=()=>{if(!scene.value.trim())scene.value=scene.defaultValue};
    $('#resetShots').onclick=()=>{scene.value=scene.defaultValue;clue.selectedIndex=light.selectedIndex=0;renderShots();scene.focus()};
    $('#copyShots').onclick=()=>copyText(sheet());
    $('#saveShots').onclick=()=>{
      const url=URL.createObjectURL(new Blob([sheet()],{type:'text/plain;charset=utf-8'}));
      const a=link(url,'');a.download='AI-Skill-Factory-Storyboard-'+(pt?'PT':'EN')+'.txt';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    };
    renderShots();
  }
  if($('#storyboard'))storyboard();
  body.classList.add('ready');
  if(location.hash==='#storyboard')$('#storyboard')?.scrollIntoView({behavior:'instant'});
})();

(() => {
  const box=document.querySelector('[data-tool].trial');
  if(!box)return;
  const [a,b,c]=box.querySelectorAll('input'), answer=box.querySelector('.answer');
  const pt=document.documentElement.lang.startsWith('pt'), tr=(x,y)=>pt?y:x;
  const download=box.querySelector('.getNotes'), tool=box.dataset.tool;
  function render(){
    const [x,y,z]=[a,b,c].map(f=>f.value.trim());
    download.disabled=true;
    if([a,b,c].some(f=>f.type==='number'&&(!f.value||!f.validity.valid))){
      answer.textContent=tr('Use whole numbers from 1 to 999,999,999.','Use inteiros de 1 a 999.999.999.')+(tool==='decktrace'?tr(' Current sales can also be zero.',' As vendas atuais também podem ser zero.'):'');return;
    }
    if(!x||!y||(!z&&tool!=='decktrace')){
      answer.textContent=tr('Complete the fields to see your result.','Preencha os campos para ver o resultado.');return;
    }
    if(tool==='decktrace'){
      const change=(Number(y)-Number(x))/Number(x);
      const rate=change.toLocaleString(pt?'pt-BR':'en-US',{style:'percent',maximumFractionDigits:2,signDisplay:'exceptZero'});
      answer.textContent=tr('Sales change','Variação nas vendas')+' · '+(change!==0&&Math.abs(change)<.00005?(change<0?'−':'+')+'<0.01%':rate)+'\n'+x+' → '+y+' '+tr('units','unidades')+'\n'+(z?tr('Source to verify','Fonte a conferir')+' · '+z:tr('UNKNOWN · Add the report name and period before presenting.','SEM FONTE · Inclua o relatório e o período antes de apresentar.'));
    }else if(tool==='storyforge-x'){
      answer.textContent=x+' · '+tr('Scene ','Cena ')+z+'\n'+(+y>+z?tr('Continuity gap. Reveal the code by scene ','Falha de continuidade. Revele a senha até a cena ')+z+tr(' or move the opening after scene ',' ou adie a abertura para depois da cena ')+y+'.':+y===+z?tr('Same scene. Show the code before the vault opens.','Mesma cena. Mostre a senha antes de abrir o cofre.'):tr('Timeline fits. The code is known from scene ','Sequência coerente. A senha é conhecida desde a cena ')+y+'.');
    }else{
      answer.textContent=x+' · '+(y===z?tr('Names match. Check field type and required values next.','Os nomes coincidem. Confira o tipo e os valores obrigatórios.'):tr('Name mismatch','Nomes diferentes')+'\n1. '+tr('Update the mapping','Atualize o mapeamento')+' '+y+' → '+z+'\n2. '+tr('Test a request with the new name.','Teste uma requisição com o novo nome.')+'\n3. '+tr('Check older clients before release.','Confira clientes antigos antes de publicar.'));
    }
    download.disabled=false;
  }
  box.addEventListener('input',render);
  if(tool==='storyforge-x'){
    for(const fix of box.querySelectorAll('[data-fix]')){
      fix.addEventListener('click',()=>{
        const early=fix.dataset.fix==='clue';
        b.value=early?'1':'4';
        c.value=early?'2':'5';
        render();
        answer.scrollIntoView({block:'nearest'});
      });
    }
  }
  box.querySelector('.startOver').onclick=()=>{for(const f of [a,b,c])f.value=f.defaultValue;render();a.focus()};
  download.onclick=()=>{
    const rows=[document.querySelector('h1').textContent,box.querySelector('h2').textContent,'',...[a,b,c].map(f=>f.parentElement.textContent+' · '+(f.value.trim()||'—')),'',answer.textContent,'',tr('Free practice worksheet · AI Skill Factory','Ficha de prática gratuita · AI Skill Factory'),document.querySelector('link[rel=canonical]').href+'#try'];
    const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download=tool+(pt?'-ficha':'-worksheet')+'.txt';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  render();
  if(location.hash==='#try')box.scrollIntoView({behavior:'instant'});
})();


// Each practice case only changes an illustrative, in-page example.
(() => {
  if (document.body.dataset.page !== 'product' || document.getElementById('try')) return;
  const pt = document.documentElement.lang.startsWith('pt');
  const tr = (en, br) => pt ? br : en;
  const item = document.querySelector('.feature [data-cart]')?.dataset.cart;
  const examples = {
    'genesis-lab': [
      tr('Would you approve this model?', 'Você aprovaria este modelo?'),
      tr('Cost falls from $0.04 to $0.03 per run. Recorded p95 latency rises from 380 to 525 ms. Change the limit to check the time criterion.','O custo cai de US$ 0,04 para US$ 0,03 por execução. A latência p95 registrada sobe de 380 para 525 ms. Ajuste o limite para testar o critério de tempo.'),
      tr('Latency limit','Limite de latência'),[350,650,450,5,'ms'],
      v=>v<525?tr('Over the limit by ','Acima do limite em ')+(525-v)+' ms.':tr('Within the time limit. Check cost and accuracy separately.','Dentro do limite de tempo. Confira o custo e os acertos separadamente.')],
    'clipproof': [
      tr('Do the captions overlap?', 'As legendas se sobrepõem?'),
      tr('The first caption ends at 5 seconds. Move the second caption to see where the overlap disappears.','A primeira legenda termina aos 5 segundos. Mude a entrada da segunda e veja quando a sobreposição desaparece.'),
      tr('Second caption starts at','Início da segunda legenda'),[2,7,4,1,'s'],
      v=>v===5?tr('Clean transition at 5 s.','Troca sem sobreposição aos 5 s.'):(v<5?tr('Overlap of ','Sobreposição de '):tr('Gap of ','Intervalo de '))+Math.abs(5-v)+' s.'],
    'catalogshot': [
      tr('Will the crop fit?', 'O corte tem pixels suficientes?'),
      tr('You need 1080 × 1350 px. Keep a width of 2400 px and vary the source height to test a 4:5 crop.','A loja pede 1080 × 1350 px. Mantenha a largura de 2400 px e altere a altura da imagem de origem para testar um corte 4:5.'),
      tr('Original height','Altura original'),[750,2000,1000,50,'px'],
      v=>v*.8+' × '+v+' px. '+(v>=1350?tr('Enough pixels for this listing.','Atende às dimensões da loja.'):tr('Choose a larger original.','Escolha um original maior.'))],
    'venue-replay-lab': [
      tr('What remains after costs?','Quanto sobra após os custos?'),
      tr('Fictional simulation. The spread is 20 cents and fees cost 5. Vary the slippage. Other costs are excluded.','Simulação fictícia. A diferença é de 20 centavos e as taxas somam 5. Varie o deslizamento. Outros custos ficam de fora.'),
      tr('Slippage','Deslizamento'),[0,20,2,1,'¢'],
      v=>'20 − 5 − '+v+' = '+(15-v)+' ¢. '+tr('Illustration only. No trades or actual returns.','Só uma simulação, sem ordens nem retorno real.')],
    'immortal':[
      tr('Should you retry the task?','Vale repetir a tarefa?'),
      tr('Receipt R17 appears twice. The next step has no confirmed outcome. Choose how to handle the uncertainty.','O recibo R17 aparece duas vezes. Falta a confirmação da próxima etapa. Escolha como lidar com a dúvida.'),
      tr('Next action','Próxima ação'),[tr('Retry immediately','Repetir agora'),tr('Inspect the record','Ver o registro')],
      [tr('The second receipt does not prove failure. A retry could duplicate work.','O segundo recibo não comprova falha. Repetir pode duplicar o trabalho.'),tr('Check what was accepted. Keep the next step unconfirmed until you have evidence.','Confira o que foi aceito. Mantenha a próxima etapa como incerta até ter evidência.')]],
    'aegis-x':[
      tr('Which row needs review?','Qual linha precisa de revisão?'),
      tr('The folder allows read access only. Choose the action in row 07.','A pasta permite apenas leitura. Escolha a ação da linha 07.'),
      tr('Row 07','Linha 07'),[tr('Write a file','Gravar arquivo'),tr('Read a file','Ler arquivo')],
      [tr('Mismatch. Writing exceeds the declared permission. Review row 07.','Conflito. A gravação excede a permissão declarada. Revise a linha 07.'),tr('Reading matches the rule. No files were accessed.','A leitura está de acordo com a regra. Nenhum arquivo foi acessado.')]],
    'merchant-x':[
      tr('Who goes to review?','Quem segue para revisão?'),
      tr('Contact A opted out. B has verified consent and no recorded opt-out. Choose a record to check.','O contato A pediu para sair. B tem consentimento verificado e nenhuma recusa registrada. Escolha um registro.'),
      tr('Contact','Contato'),['A','B'],
      [tr('Exclude A from the review queue. Honor the opt-out.','Retire A da fila de revisão. Respeite o pedido de saída.'),tr('B can go to human review. No message is sent.','B pode passar por revisão humana. Nenhuma mensagem é enviada.')]],
    'releasenote-matrix':[
      tr('Who owns the rollback?','Quem coordena a reversão?'),
      tr('The import format changed. Your notes already describe how to restore the previous version. What would you add?','O formato de importação mudou. As notas já explicam como voltar à versão anterior. O que falta incluir?'),
      tr('Select a detail','Escolha um detalhe'),[tr('File format','Formato do arquivo'),tr('Person responsible','Responsável')],
      [tr('This explains the change but leaves support without an owner.','Isso explica a mudança, mas o suporte ainda não sabe quem acionar.'),tr('The support team now knows whom to contact. Keep migration steps in the customer notes.','O suporte agora sabe quem acionar. Inclua os passos de migração nas notas ao cliente.')]],
    'envhandoff':[
      tr('Where is the key missing?','Onde falta a chave?'),
      tr('The schema requires REGION in each environment. Development and staging list it. Production omits it.','O esquema exige REGION em todos os ambientes. Desenvolvimento e homologação listam a chave. Produção omite a entrada.'),
      tr('Inventory','Inventário'),[tr('Staging','Homologação'),tr('Production','Produção')],
      [tr('REGION is listed here. No value is needed for this check.','REGION está na lista. Não é preciso informar o valor.'),tr('REGION is missing from the supplied list. Confirm with the owner before changing anything.','Falta REGION na lista recebida. Confirme com o responsável antes de mudar algo.')]],
    'hookroute-preflight':[
      tr('Right route, wrong method?','Rota certa, método errado?'),
      tr('The local rule expects POST on /notify. Change the method in this synthetic case. No request is sent.','A regra local espera POST em /notify. Mude o método no caso fictício. Nenhuma requisição será enviada.'),
      tr('Request method','Método'),['GET','POST'],
      [tr('The route matches, but the method does not. Check the sample.','A rota coincide, mas o método diverge. Revise o exemplo.'),tr('Both match. Status and media type still need checking.','Ambos coincidem. Ainda falta conferir o status e o tipo de mídia.')]],
    'airread-packet':[
      tr('Is the episode log complete?','O registro do episódio está completo?'),
      tr('Episode 18 has a booked mid-roll ad. Choose which notes to share with the producer.','Há um anúncio reservado para o meio do episódio 18. Escolha a anotação para o produtor.'),
      tr('Evidence','Evidência'),[tr('Episode link','Link do episódio'),tr('Link and 12:00','Link e 12:00')],
      [tr('The time is missing. Ask the producer to check the recording.','Falta o horário. Peça ao produtor que confira a gravação.'),tr('The timestamp is documented. A person still needs to verify the audio.','A marca de tempo está registrada. Uma pessoa ainda precisa conferir o áudio.')]],
    'sewrelease-gate':[
      tr('Is the pattern bundle complete?','O pacote do molde está completo?'),
      tr('You promised size M on A4 and US Letter paper. Choose the list of files to check.','Você prometeu o tamanho M nos formatos A4 e Carta dos EUA. Escolha a lista para conferir.'),
      tr('Formats listed','Formatos na lista'),['A4',tr('A4 and US Letter','A4 e Carta')],
      [tr('US Letter is missing from the list. Check the bundle.','Falta o formato Carta na lista. Confira o pacote.'),tr('Both formats are listed. The PDFs still need a visual check.','Os dois formatos constam na lista. Ainda falta revisar o conteúdo dos PDFs.')]]
  };
  const data=examples[item];
  if(!data) return;
  const [question,intro,label,options,answer]=data;
  const range=typeof answer==='function';
  function make(tag,text,cls){
    const n=document.createElement(tag);
    if(text) n.textContent=text;
    if(cls) n.className=cls;
    return n;
  }
  const block=make('section','','practice');
  block.id='try';block.setAttribute('aria-labelledby','practiceTitle');
  const heading=make('h2',question);heading.id='practiceTitle';
  const copy=make('div'), act=make('div','','practiceTask');
  copy.append(make('strong',tr('Illustrative example','Exemplo ilustrativo')),heading,make('p',intro));
  const caption=make('label',label), result=make('p','','practiceResult');
  caption.htmlFor='practiceInput';result.setAttribute('role','status');
  const control=make(range?'input':'select');control.id='practiceInput';
  const value=make('b');caption.append(value);
  if(range){
    const [min,max,start,step]=options;
    Object.assign(control,{type:'range',min,max,step,value:start});
  }else options.forEach((s,i)=>control.add(new Option(s,i)));
  function update(){
    const v=Number(control.value);
    if(range){value.textContent=v+' '+options[4];control.setAttribute('aria-valuetext',value.textContent)}
    result.textContent=range?answer(v):answer[v];
  }
  control.addEventListener('input',update);control.addEventListener('change',update);update();
  let reset=make('button',tr('Reset example','Reiniciar exemplo'));
  reset.type='button';reset.onclick=()=>{control.value=range?options[2]:0;update();control.focus()};
  act.append(caption,control,result,reset);
  block.append(copy,act);
  document.getElementById('requirements').before(block);
  let link=make('a',tr('Try the example','Testar exemplo'));link.href='#try';
  document.querySelector('.feature .textActions').prepend(link);
  if(location.hash==='#try')block.scrollIntoView({behavior:'instant'});
})();

// Keep a clear path from illustrative exercises to requirements and the actual product.
(() => {
  document.querySelectorAll('a.checkout[href], a.goto[href]').forEach(tagOffer);
  if(document.body.dataset.page!=='product')return;
  const k=document.querySelector('.feature [data-cart]')?.dataset.cart;
  const trial=document.getElementById('try');
  const product=catalog[k];
  if(!trial||!product||!product.id.startsWith('capafy-'))return;
  const pt=document.documentElement.lang.startsWith('pt');
  const tr=(en,br)=>pt?br:en;
  const url=byPath.get(product.url)?.href||product.url;
  if(trial.classList.contains('trial'))return;
  const copy={
    'genesis-lab':tr('Use the local Python tool to compare recorded cost, accuracy and latency on the same cases. No model calls.','Compare custo, acerto e latência nos mesmos casos com a ferramenta local em Python. Use resultados já registrados, sem chamar modelos.'),
    'immortal':tr('Trace duplicate receipts in a local SQLite simulation. Requires Python 3.11 or later. No external actions run.','Rastreie recibos duplicados em uma simulação local com SQLite. Requer Python 3.11 ou superior. Nenhuma ação externa é executada.'),
    'clipproof':tr('Turn your timing data into editing notes in Markdown or JSON. The Python tool reads metadata only.','Gere notas de edição em Markdown ou JSON a partir dos tempos das legendas. A ferramenta usa Python e lê apenas metadados.'),
    'aegis-x':tr('Check a full plan against your declared rules offline with Python. No actions are executed.','Confira um plano completo com as regras que você definiu. A análise em Python é offline e não executa as ações.'),
    'merchant-x':tr('Use local Python to build a consent review queue. No messages are sent.','Gere uma fila para revisar o consentimento em Python local. A ferramenta não envia mensagens.'),
    'venue-replay-lab':tr('Replay fictional quotes and explore costs in an offline HTML simulation. No live trading.','Reproduza cotações fictícias e estude custos em uma simulação HTML offline. Sem operações reais.'),
    'envhandoff':tr('Compare supplied files across environments and see missing keys in a report. No live systems are accessed.','Compare os arquivos fornecidos e veja as chaves ausentes em um relatório. Sem acesso aos ambientes em execução.'),
    'releasenote-matrix':tr('Get separate TXT notes for customers and support from your release details. Runs offline in a browser.','Crie dois arquivos TXT com os dados da versão, um para clientes e outro para suporte. Funciona offline no navegador.'),
    'airread-packet':tr('Create a TXT checklist of missing or duplicate ad records from your notes. Works offline without listening to audio.','Exporte uma lista em TXT com registros ausentes ou duplicados. A análise offline usa suas anotações, sem ouvir o áudio.'),
    'sewrelease-gate':tr('Compare your file list with the formats promised and export a TXT checklist. The tool does not open PDFs.','Compare os formatos anunciados com sua lista de arquivos e exporte as diferenças em TXT. A ferramenta não abre PDFs.'),
    'catalogshot':tr('Check local photos against listing requirements using Python 3. The original images stay intact.','Confira as fotos locais com os requisitos da loja usando Python 3. Os originais ficam intactos.'),
    'hookroute-preflight':tr('Compare offline route examples with the expected methods using Python 3.9 or later. No live requests.','Compare exemplos de rotas com os métodos esperados em Python 3.9 ou superior. Nenhuma requisição real é enviada.')
  };
  if(!copy[k]||trial.querySelector('.nextStep'))return;
  const bar=document.createElement('div');bar.className='nextStep';
  const body=document.createElement('div'),label=document.createElement('strong'),desc=document.createElement('p');
  label.textContent=tr('What you get with ','O que você recebe com ')+product.name;
  desc.textContent=copy[k];body.append(label,desc);
  const actions=document.createElement('div'),offer=document.createElement('a'),limits=document.createElement('a');
  offer.href=url;offer.className='nextOffer';
  offer.textContent=tr('View on Capafy · US$','Ver na Capafy · US$ ')+product.price;
  limits.href='#requirements';limits.textContent=tr('Check requirements','Conferir requisitos');
  actions.append(offer,limits);bar.append(body,actions);trial.append(bar);
})();
})();
