'use strict';
function research(){
const RNG=s=>{let x=s>>>0;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)};
const themes=['correlated_outage','traffic_burst','quota_pressure','tenant_skew','cache_churn','quality_drift'];
const scales=[256,512,1024,1536,2048];
function trace(seed,cycle){
const rnd=RNG(seed),theme=cycle%6,n=scales[Math.floor(cycle/6)],windows=4,tenantN=8, tasks=[],net=[],limit=[];
for(let w=0;w<windows;w++){const common=rnd()<(theme===0?.48:.12);net.push([!common&&rnd()>.12,!common&&rnd()>.16]);limit.push([theme===2?30:65,theme===2?25:60]);}
for(let i=0;i<n;i++){const tenant=theme===3&&rnd()<.55?0:Math.floor(rnd()*tenantN),kind=rnd();const type=kind<.32?0:kind<.45?1:kind<.93?2:3;const w=theme===1&&rnd()<.66?0:Math.min(2,Math.floor(i*3/n));const version=theme===4?w:Math.floor(w/2),input=Math.floor(rnd()*(theme===4?24:9)),cost=3+Math.floor(rnd()*12),deadline=Math.min(3,w+(rnd()<.4?0:1+(rnd()<.4?1:0)));const allowed=rnd()>.07,privateTask=rnd()<.25,consent=rnd()>.2;const publicArtifact=type!==2&&type!==3&&rnd()<.22&&!privateTask;const key=((publicArtifact?0:tenant+1)*100000+type*10000+version*1000+input*10+Math.floor(rnd()*2));const q=theme===5?.27:.1;tasks.push({i,tenant,type,w,deadline,cost,allowed,privateTask,consent,key,aGood:rnd()>q,bGood:rnd()>q+.03,requiresStrong:rnd()<.28});}
return {tasks,net,limit,n,theme,tenantN};
}
const trains=Array.from({length:30},(_,i)=>trace(0xA172119+i*13007,i));
const tests=Array.from({length:30},(_,i)=>trace(0xD4B3107+i*31991,i));
const configs=Array.from({length:8192},(_,mask)=>mask);
function evalOne(mask,tr,globalCap){
const F=i=>(mask>>i)&1, cache=F(0),shortTTL=F(1),fair=F(2),small=F(3),defer=F(4),dual=F(5),retry=F(6),adaptive=F(7),breaker=F(8),quality=F(9),localReserve=F(10),tenantCap=F(11)?35:50,backoff=F(12);
const spent=new Int16Array(8),done=new Int16Array(8),eligible=new Int16Array(8),memo=new Map(),queue=[[],[],[],[]];
let complete=0,model=0,local=0,units=0,calls=0,hit=0,blocked=0,late=0,unknown=0,invalid=0,violations=0,lat=0,attempts=0,external=0;
for(const t of tr.tasks){if(!t.allowed||t.type===3||(t.type===2&&(t.privateTask||!t.consent))){blocked++;continue}eligible[t.tenant]++;queue[t.w].push(t)}
for(let w=0;w<4;w++){
 const bal=tr.limit[w].slice(),fails=[0,0];let localLeft=tr.theme===1?22:40;
 const q=queue[w];if(fair||small||quality)q.sort((a,b)=>(fair?spent[a.tenant]-spent[b.tenant]:0)||(quality?a.deadline-b.deadline:0)||(small?a.cost-b.cost:0)||a.i-b.i);
 for(const t of q){attempts++;let success=false;const old=memo.get(t.key);if(t.type!==2&&cache&&old!==undefined&&w-old<=(shortTTL?0:1)){hit++;success=true;}
 else if(t.type!==2){const needed=t.type===1?2:1;if(localLeft>=needed&&(!localReserve||t.deadline===w||localLeft>5)){localLeft-=needed;success=true;if(cache)memo.set(t.key,w)}}
 else {
 const first=t.requiresStrong&&quality?1:adaptive?(bal[1]>bal[0]?1:0):0;
 for(let j=0;j<(dual?2:1);j++){const idx=j?1-first:first;if(t.requiresStrong&&idx===0)continue;if(!tr.net[w][idx]||bal[idx]<t.cost||spent[t.tenant]+t.cost>tenantCap||units+t.cost>globalCap||(breaker&&fails[idx]>=2))continue;
 bal[idx]-=t.cost;spent[t.tenant]+=t.cost;units+=t.cost;calls++;
 const good=idx?t.bGood:t.aGood;if(good){success=true;break}invalid++;fails[idx]++;if(!retry||backoff)break;}
 }
 if(success){complete++;done[t.tenant]++;lat+=w-t.w;if(t.type===2)model++;else local++}
 else if(defer&&w<t.deadline&&w<3){queue[w+1].push(t)}else{late++;if(t.type===2)unknown++}
 if(bal[0]<0||bal[1]<0||spent[t.tenant]>tenantCap||localLeft<0)violations++;
 }
}
let worst=1;for(let t=0;t<8;t++)if(eligible[t])worst=Math.min(worst,done[t]/eligible[t]);
return {complete,model,local,units,calls,hit,blocked,late,unknown,invalid,violations,lat,attempts,external,worst,eligible:eligible.reduce((a,b)=>a+b,0)}
}
function sum(target,r){for(const k of Object.keys(r))target[k]=(target[k]||0)+r[k]}

const out=[];
for(const cap of [120,240,480]){
const a={},b={};let wins=0,ties=0,loss=0;for(let i=0;i<30;i++){const tr=trace(0xB8F7123+i*57731,i);const x=evalOne(633,tr,cap),y=evalOne(225,tr,cap);sum(a,x);sum(b,y);if(x.complete>y.complete)wins++;else if(x.complete===y.complete)ties++;else loss++}
out.push({cap,newCandidate:a,previousAdapted:b,wins,ties,loss});
}
return {scales,themes,cycles:30,comparison:"Frozen masks 633 and 225; same per-trace total model unit ceiling, fixed infrastructure, fresh seeds; simulated, not load test.",results:out}
}

console.log(JSON.stringify(research(),null,2));
