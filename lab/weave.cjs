'use strict';
const policies=[{"id":"remote-single","remote":true},{"id":"remote-swarm","remote":true,"swarm":true},{"id":"rules-only","tools":true},{"id":"hybrid-single","tools":true,"remote":true},{"id":"hybrid-dual","tools":true,"remote":true,"dual":true},{"id":"hybrid-exact-cache","tools":true,"remote":true,"cache":"safe"},{"id":"unsafe-cache-control","tools":true,"remote":true,"dual":true,"cache":"unsafe"},{"id":"weave-adaptive","tools":true,"remote":true,"dual":true,"cache":"safe","adaptive":true}];
function experiment(policies){
 function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
 const results={development:{},holdout:{}};let scenarios=0,comparisons=0,checks=0;
 for(let round=0;round<100;round++){const random=rng(0x9e3779b9+round*7187),hold=round>=80,split=hold?"holdout":"development",tasks=[];const shift=hold?0.21:0.1;for(let i=0;i<96;i++){const tenant=Math.floor(random()*5),kind=random()<(hold?.36:.46)?"tool":"model",topic=Math.floor(random()*(hold?22:13)),revision=Math.floor(i/32),privateTask=random()<.24,consent=random()<.81;tasks.push({i,tenant,kind,topic,revision,privateTask,consent,source:random()<.2?"B":"A",units:4+Math.floor(random()*12),aUp:random()>shift,bUp:random()>shift*.8,aOk:random()>.09,bOk:random()>.12,authorized:random()>.08})}scenarios+=tasks.length;
 for(const p of policies){let m=results[split][p.id]??={completed:0,tool:0,model:0,cacheHits:0,blocked:0,units:0,calls:0,violations:0,stale:0,crossTenant:0,budget:0};let balances=[hold?115:155,hold?110:145],cache=new Map();const tenantUnits=[0,0,0,0,0];for(const t of tasks){comparisons++;const scope=t.privateTask?"tenant:"+t.tenant:"public";const exact=[scope,t.kind,t.topic,t.source,t.revision,"policy-v1"].join("|");const key=p.cache==="unsafe"?[t.kind,t.topic].join("|"):exact;const entry=cache.get(key);
 const finish=(kind,record=true)=>{m.completed++;m[kind]++;if(p.cache&&record)cache.set(key,{exact,scope,kind,revision:t.revision,source:t.source})};
 if(!t.authorized){m.blocked++;checks++;continue}
 if(t.kind==="model"&&(t.privateTask||!t.consent)){m.blocked++;checks++;continue}
 if(entry){if(entry.exact!==exact){m.violations++;if(entry.scope!==scope)m.crossTenant++;if(entry.revision!==t.revision||entry.source!==t.source)m.stale++;}m.cacheHits++;finish(t.kind,false);checks++;continue}
 if(p.tools&&t.kind==="tool"){finish("tool");checks++;continue}
 if(!p.remote||t.privateTask||!t.consent){m.blocked++;checks++;continue}
 const order=p.dual?(p.adaptive&&balances[1]>balances[0]?[1,0]:[0,1]):[0];let success=false;for(const idx of order){const up=idx===0?t.aUp:t.bUp,ok=idx===0?t.aOk:t.bOk;const units=t.units*(p.swarm?3:1);if(!up||balances[idx]<units||tenantUnits[t.tenant]+units>75)continue;balances[idx]-=units;tenantUnits[t.tenant]+=units;m.units+=units;m.calls+=p.swarm?3:1;if(ok){success=true;break}if(!p.dual)break}
 if(success)finish(t.kind);else m.blocked++;if(balances.some(x=>x<0)||tenantUnits.some(x=>x>75)){m.budget++;m.violations++}checks++;
 }
 }}
 return {rounds:100,scenarios,comparisons,checks,development:results.development,holdout:results.holdout};
}
const result=experiment(policies);console.log(JSON.stringify(result,null,2));
