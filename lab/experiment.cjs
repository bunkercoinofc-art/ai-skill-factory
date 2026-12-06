'use strict';
function experiment(){
 const rng=s=>{let x=s>>>0;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)};
 const themes=['copied_sources','stale_evidence','shared_model_error','untrusted_sender','missing_evidence','mixed'];
 function traces(seed,cycle){const r=rng(seed),theme=cycle%6;return Array.from({length:128},(_,id)=>{const truth=r()<.5?0:1,allowed=r()>.08,version=2,notes=[];const sources=5;for(let root=0;root<sources;root++){if(r()<(theme===4?.55:.16))continue;const bad=r()<(theme===2?.24:.09),value=bad?1-truth:truth,stale=r()<(theme===1?.45:.08),trusted=r()>(theme===3?.4:.08),direct=r()>.25;const clones=1+Math.floor(r()*(theme===0?8:3));for(let k=0;k<clones;k++)notes.push({root,value,version:stale?1:2,trusted,direct,check:r()>.09,conf:r()>.3?2:1});}return{truth,allowed,version,notes,id}})}
 function decide(c,p){if(!c.allowed)return -1;const votes=[0,0],roots=new Map();for(const n of c.notes){if(p.trust&&!n.trusted||p.fresh&&n.version!==c.version||p.direct&&!n.direct||p.check&&!n.check)continue;if(p.dedup){const old=roots.get(n.root);if(old===undefined||n.value===old)roots.set(n.root,n.value);else roots.set(n.root,-1)}else votes[n.value]+=p.weight?n.conf:1}
 if(p.dedup)for(const v of roots.values())if(v>=0)votes[v]++;
 const winner=votes[0]>votes[1]?0:1,loser=1-winner;
 if(votes[winner]<p.min||votes[winner]-votes[loser]<p.margin||p.rejectConflict&&votes[loser]>0)return -1;return winner}
 const configs=[];for(let mask=0;mask<128;mask++)for(let min=1;min<=4;min++)for(let margin=1;margin<=3;margin++)configs.push({trust:!!(mask&1),fresh:!!(mask&2),dedup:!!(mask&4),direct:!!(mask&8),check:!!(mask&16),weight:!!(mask&32),rejectConflict:!!(mask&64),min,margin});
 const train=Array.from({length:24},(_,i)=>traces(0x18abc4+i*7919,i)).flat(),test=Array.from({length:30},(_,i)=>traces(0x57ed21+i*17713,i)).flat();
 function evaluate(rows,p){let correct=0,wrong=0,abstain=0,denied=0;for(const c of rows){const d=decide(c,p);if(!c.allowed){denied++;continue}if(d<0)abstain++;else if(d===c.truth)correct++;else wrong++}return{correct,wrong,abstain,denied,accepted:correct+wrong}}
 const base={trust:false,fresh:false,dedup:false,direct:false,check:false,weight:false,rejectConflict:false,min:1,margin:1};
 const scored=configs.map(p=>({p,m:evaluate(train,p)})).sort((a,b)=>(b.m.correct-20*b.m.wrong)-(a.m.correct-20*a.m.wrong)||a.m.wrong-b.m.wrong||b.m.correct-a.m.correct);
 const best=scored[0].p,strict={...base,trust:true,fresh:true,dedup:true,min:2,margin:1};
 return{themes,train:train.length,holdout:test.length,uniqueConfigurations:configs.length,trainingEvaluations:configs.length*train.length,selected:best,training:scored[0].m,holdoutResults:{majority:evaluate(test,base),independent:evaluate(test,strict),selected:evaluate(test,best)},notes:"Synthetic votes, oracle truth only for grading, shared roots and stale/untrusted inputs deliberately injected. A checked source can still be wrong. No proof of real-world truth or independence. Utility correct minus twenty times wrong, selected on training only."}
}
console.log(JSON.stringify(experiment(),null,2));
