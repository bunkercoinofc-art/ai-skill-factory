'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const home=fs.readFileSync('index.html','utf8'),paths=[...new Set([...home.matchAll(/href="(produtos\/[^"]+\/)"/g)].map(m=>m[1]))];
let n=0;const ok=(v,label)=>{assert.ok(v,label);n++};
ok(paths.length===23,'23 product pages');ok(!home.includes('Ferramentas que pagam em 1 clique'),'no unproven earnings headline');
const structured=[...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const all=structured.flatMap(x=>x['@graph']||[x]).find(x=>x['@type']==='ItemList').itemListElement;
ok(all.length===18,'18 commercial listings');ok(!all.find(x=>x.name==='STORYFORGE X').offers,'no stale SF price in structured metadata');
ok(home.includes('id="demoNext"'),'demo conversion block');ok(home.includes('id="demoOwnCheck"'),'interactive demo retained');
const black=new Set(['immortal','merchant-x','aegis-x','genesis-lab','nexus']);const urls=new Set();
for(const p of paths){const slug=p.split('/')[1];for(const [name,lang] of [['index.html','en'],['pt.html','pt-BR']]){const file=path.join(p,name);ok(fs.existsSync(file),file+' exists');const html=fs.readFileSync(file,'utf8');ok(html.includes('lang="'+lang+'"'),file+' language');ok(html.includes('id="main"'),file+' main');ok(html.includes('rel="canonical"'),file+' canonical');ok(html.includes('skillfactoryai@gmail.com'),file+' support');const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);for(const href of hrefs.filter(x=>!(/^(https?:|mailto:|#)/.test(x)))){let target=href.split(/[?#]/)[0];if(!target)continue;let dest=path.resolve(p,target);if(fs.existsSync(dest)&&fs.statSync(dest).isDirectory())dest=path.join(dest,'index.html');ok(fs.existsSync(dest),file+' local link '+href)}
const checkout=hrefs.filter(h=>/^https:\/\/(pay\.hotmart\.com|pay\.kiwify\.com\.br|capafy\.ai\/agent)\//.test(h));ok(black.has(slug)?checkout.length===0:checkout.length>0,file+' checkout gate');for(const url of checkout)urls.add(url);
if(slug==='storyforge-x'){ok(html.includes('#demo'),file+' demo route');ok(html.includes('8110187044'),file+' correct Capafy listing')}}
}
console.log('SALES_QA '+JSON.stringify({checks:n,productPages:paths.length*2,externalDestinations:urls.size,scope:'static checks only; no checkout or external requests'}));