'use strict';
const {decode,translate}=require('./axl.cjs');
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
function createBoard({registry,scope,claims,maxRoots=64,maxEvents=20000}){
 if(!id(scope)||!(registry instanceof Map)||registry.size>256||!(claims instanceof Map)||claims.size>256||!Number.isSafeInteger(maxRoots)||maxRoots<1||maxRoots>256||!Number.isSafeInteger(maxEvents)||maxEvents<1||maxEvents>200000)throw Error('configuration');
 const reg=new Map([...registry].map(([k,v])=>{if(!id(k)||!id(v.root)||!Array.isArray(v.kinds)||!Buffer.isBuffer(v.key)||v.key.length<32)throw Error('registry');return[k,{root:v.root,kinds:[...v.kinds],key:Buffer.from(v.key)}]}));
 const states=new Map([...claims].map(([k,v])=>{if(!id(k)||!Number.isSafeInteger(v)||v<1)throw Error('claim');return[k,{version:v,evidence:new Map(),quarantine:new Set(),challenged:false}]}));
 const seqs=new Map();let events=0;
 function advance(claim,version){const s=states.get(claim);if(!s||!Number.isSafeInteger(version)||version<=s.version)throw Error('version');if(events>=maxEvents)throw Error('capacity');states.set(claim,{version,evidence:new Map(),quarantine:new Set(),challenged:false});events++}
 function ingest(packet){const m=decode(packet,reg,scope),s=states.get(m.claim);if(!s||m.version!==s.version)throw Error('not_current');if(m.seq<=(seqs.get(m.actor)??-1))throw Error('replay');if(events>=maxEvents)throw Error('capacity');
 if(m.kind==='C')s.challenged=true;
 if(m.kind==='E'||m.kind==='R'){
 const old=s.evidence.get(m.root);if(!old&&!s.quarantine.has(m.root)&&s.evidence.size+s.quarantine.size>=maxRoots)throw Error('capacity');
 if(m.kind==='R'||(old&&old.value!==m.value)){s.evidence.delete(m.root);s.quarantine.add(m.root)}
 else if(!s.quarantine.has(m.root))s.evidence.set(m.root,m);
 }
 seqs.set(m.actor,m.seq);events++;return translate(m)}
 function decide(claim){const s=states.get(claim);if(!s)throw Error('claim');if(s.challenged||s.quarantine.size)return{state:'unresolved',reason:s.challenged?'challenged':'quarantined',version:s.version};const votes=[0,0];for(const e of s.evidence.values())votes[e.value]++;const w=votes[0]>votes[1]?0:1;return votes[w]>=3&&votes[1-w]===0?{state:'supported',value:w,roots:votes[w],version:s.version}:{state:'unresolved',votes,version:s.version}}
 return{ingest,advance,decide}
}
module.exports={createBoard};