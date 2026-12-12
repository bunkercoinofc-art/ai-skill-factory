'use strict';
const main=document.querySelector('main');
const lang=document.documentElement.lang;
try {
  for (const a of document.querySelectorAll('[data-remember]')) {
    a.addEventListener('click',()=>{try { localStorage.setItem('arcanora-lang',a.dataset.remember); } catch (_) {}});
  }
} catch (_) {}
const add=document.getElementById('add');
if(add && main.dataset.product){
 add.hidden=false;
 add.addEventListener('click',()=>{
   const msg=document.getElementById('cart-status');
   try {
     const ids=new Set(main.dataset.catalog.split(','));
     let list;
     try {list=JSON.parse(localStorage.getItem('aisf_cart')||'[]');} catch (_) {list=[];}
     if(!Array.isArray(list)) list=[];
     const keep=new Map(list.filter(x=>x&&(ids.has(x.id)||/^capafy-[0-9]+$/.test(x.id))&&Number(x.qty)>0).map(x=>[x.id,{id:x.id,qty:1}]));
     keep.set(main.dataset.product,{id:main.dataset.product,qty:1});
     localStorage.setItem('aisf_cart',JSON.stringify([...keep.values()]));
     document.getElementById('view-cart').hidden=false;
     msg.textContent=lang==='en'?'Added to your cart.':'Adicionado ao carrinho.';
   } catch (_) {msg.textContent=lang==='en'?'Cart unavailable. You can still use the purchase link.':'Carrinho indisponível. Use o link de compra.';}
 });
}
