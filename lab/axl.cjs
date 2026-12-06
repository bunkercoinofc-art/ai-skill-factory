'use strict';
const crypto=require('node:crypto');
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
const TYPES=['P','E','C','V','R']; // propose, evidence, challenge, verdict, revoke
function canonical(m){
 if(!m||Object.keys(m).sort().join(',')!=='actor,claim,kind,root,scope,seq,value,version'||!TYPES.includes(m.kind)||![m.actor,m.claim,m.root,m.scope].every(id)||!Number.isSafeInteger(m.seq)||m.seq<0||!Number.isSafeInteger(m.version)||m.version<1||![0,1].includes(m.value))throw Error('invalid_message');
 return JSON.stringify([1,m.kind,m.actor,m.claim,m.root,m.scope,m.version,m.seq,m.value])
}
function sign(m,key){return {body:canonical(m),mac:crypto.createHmac('sha256',key).update(canonical(m)).digest('hex')}}
function decode(packet,registry,scope){
 if(!packet||typeof packet.body!=='string'||packet.body.length>1024||!(/^[a-f0-9]{64}$/).test(packet.mac||''))throw Error('invalid_packet');
 const a=JSON.parse(packet.body);if(!Array.isArray(a)||a.length!==9||a[0]!==1)throw Error('version');
 const [,kind,actor,claim,root,s,version,seq,value]=a;const m={kind,actor,claim,root,scope:s,version,seq,value};
 if(canonical(m)!==packet.body||s!==scope)throw Error('scope_or_encoding');
 const agent=registry.get(actor);if(!agent||agent.root!==root||!agent.kinds.includes(kind))throw Error('capability');
 const tag=crypto.createHmac('sha256',agent.key).update(packet.body).digest();if(!crypto.timingSafeEqual(tag,Buffer.from(packet.mac,'hex')))throw Error('integrity');
 return m
}
function translate(m){const type={P:'Proposta',E:'Evidência',C:'Contestação',V:'Veredito',R:'Revogação'}[m.kind];return type+' de '+m.actor+' sobre '+m.claim+' = '+m.value+'; origem '+m.root+', escopo '+m.scope+', versão '+m.version+'.'}
function createBoard(registry,scope){
 const latest=new Map(),seqs=new Map(),challenges=new Set();
 return {ingest(packet){const m=decode(packet,registry,scope),prev=seqs.get(m.actor)??-1;if(m.seq<=prev)throw Error('replay');if(latest.size>=4096&&!latest.has(m.claim+'|'+m.root))throw Error('capacity');if(m.kind==='C'){const ck=m.claim+'|'+m.version;if(challenges.size>=4096&&!challenges.has(ck))throw Error('capacity');challenges.add(ck)}if(m.kind==='E'||m.kind==='R'){const k=m.claim+'|'+m.root;const old=latest.get(k);if(old&&m.version<old.version)throw Error('stale_version');if(old&&m.version===old.version&&old.kind==='R'&&m.kind==='E')throw Error('revoked');if(old&&m.version===old.version&&old.kind==='E'&&m.kind==='E'&&old.value!==m.value)throw Error('root_conflict');latest.set(k,m)}seqs.set(m.actor,m.seq);return translate(m)},decide(claim,version){if(challenges.has(claim+'|'+version))return{state:'unresolved',reason:'challenged'};const votes=[0,0];for(const m of latest.values())if(m.claim===claim&&m.version===version&&m.kind==='E')votes[m.value]++;const w=votes[0]>votes[1]?0:1;return votes[w]>=2&&votes[1-w]===0?{state:'supported',value:w,roots:votes[w]}:{state:'unresolved',votes}}}
}
module.exports={canonical,sign,decode,translate,createBoard};