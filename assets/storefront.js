'use strict';
{
 const nav=document.getElementById('storeNav'), menu=document.getElementById('storeMenu');
 const small=matchMedia('(max-width:980px)');
 const setMenu=(open,refocus=false)=>{
   if(!small.matches)open=false;
   if(!open&&refocus&&nav.contains(document.activeElement))menu.focus();
   nav.classList.toggle('menu-open',open);
   menu.setAttribute('aria-expanded',String(open));
 };
 window.__storeNavReady=true;nav.classList.add('js-nav');menu.hidden=false;
 menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
 nav.addEventListener('click',ev=>{if(ev.target.closest('#storeLinks a,.authbtn'))setMenu(false,true);});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&nav.classList.contains('menu-open'))setMenu(false,true);});
 document.addEventListener('pointerdown',ev=>{if(!nav.contains(ev.target)&&nav.classList.contains('menu-open'))setMenu(false);});
 small.addEventListener('change',()=>setMenu(false));
 for(const card of document.querySelectorAll('article.card')){
  const actions=card.querySelector('.card-actions');
  if(!actions)continue;
  const details=document.createElement('details');
  details.className='product-extras';
  const summary=document.createElement('summary');
  const label=document.createElement('span');
  label.dataset.pt='Mais ações';label.dataset.en='More actions';
  label.textContent=document.documentElement.lang==='pt-BR'?label.dataset.pt:label.dataset.en;
  summary.append(label);details.append(summary,actions);card.append(details);
 }
 const placeholders=()=>{const pt=document.documentElement.lang==='pt-BR'; const q=document.getElementById('searchInput');q.placeholder=pt?'Buscar produtos…':'Search products…';const n=document.getElementById('prodCount');const catalog=[...document.querySelectorAll('#br article,#en article,#black article')];const count=catalog.filter(c=>c.style.display!=='none').length;const label=pt?`${count} de ${catalog.length} produtos`:`${count} of ${catalog.length} products`;if(n.textContent!==label)n.textContent=label;};
 placeholders();
 new MutationObserver(placeholders).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(placeholders).observe(document.getElementById('prodCount'),{childList:true,subtree:true});
 const u=new URLSearchParams(location.search);
 if(['loja','preco','ordem','fav'].some(k=>u.has(k))) document.getElementById('catalogFilters').open=true;
}
