'use strict';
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
  const link=(url,s,cls)=>{const a=node('a',s,cls);a.href=url;return a};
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
    saved.onclick=()=>location.assign(root+'?saved=1&lang='+(pt?'pt':'en')+'#en');
    $('.share').onclick=async()=>{
      const url=$('link[rel=canonical]').href;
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
