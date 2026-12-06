'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{sign}=require('./axl.cjs'),{createBoard}=require('./board-v2.cjs');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++},bad=(f,r)=>{assert.throws(f,r);n++};
for(let i=0;i<1000;i++){
 const scope='case-'+i,registry=new Map();
 for(const [actor,root,kinds] of [['a','r1',['E','R']],['a2','r1',['E']],['b','r2',['E','R']],['c','r3',['E','R']],['critic','r4',['C']],['proposer','r5',['P']]])registry.set(actor,{root,kinds,key:crypto.randomBytes(32)});
 const claims=new Map([['target',1],['other',1]]),config={scope,registry,claims};
 const board=createBoard(config),log=[];
 function packet(actor,kind,seq,value=1,version=1,claim='target'){return sign({actor,kind,seq,value,version,claim,scope,root:registry.get(actor).root},registry.get(actor).key)}
 function ingest(p){board.ingest(p);log.push(['packet',p])}
 ingest(packet('a','E',0));ingest(packet('a2','E',0));eq(board.decide('target').state,'unresolved');ingest(packet('b','E',0));eq(board.decide('target').state,'unresolved');ingest(packet('c','E',0));eq(board.decide('target').value,1);
 bad(()=>board.ingest(packet('a','E',0)),/replay/);
 bad(()=>board.ingest(packet('a','E',1,1,99)),/not_current/);
 bad(()=>board.ingest(packet('proposer','E',0)),/capability/);
 const forged=packet('b','E',1);forged.body=forged.body.replace('"target"','"other"');bad(()=>board.ingest(forged),/integrity/);
 eq(board.decide('other').state,'unresolved');ingest(packet('a2','E',1,0));eq(board.decide('target').reason,'quarantined');
 ingest(packet('a','E',1));eq(board.decide('target').state,'unresolved');
 ingest(packet('critic','C',0));eq(board.decide('target').reason,'challenged');
 board.advance('target',2);log.push(['advance','target',2]);eq(board.decide('target').state,'unresolved');bad(()=>board.ingest(packet('b','E',1)),/not_current/);
 ingest(packet('a','E',2,0,2));ingest(packet('b','E',1,0,2));ingest(packet('c','E',1,0,2));eq(board.decide('target').value,0);
 ingest(packet('b','R',2,0,2));eq(board.decide('target').reason,'quarantined');ingest(packet('b','E',3,0,2));eq(board.decide('target').state,'unresolved');
 const rebuilt=createBoard(config);for(const [kind,...args] of log){if(kind==='packet')rebuilt.ingest(...args);else rebuilt.advance(...args)}eq(rebuilt.decide('target'),board.decide('target'));eq(rebuilt.decide('other'),board.decide('other'));
 const capacity=createBoard({...config,maxEvents:1});capacity.ingest(packet('a','E',0));bad(()=>capacity.ingest(packet('b','E',0)),/capacity/);eq(capacity.decide('target').state,'unresolved');
 const foreign=createBoard({...config,scope:'foreign'});bad(()=>foreign.ingest(packet('a','E',0)),/scope/);
}
console.log(n+' board v2 adversarial and event-replay assertions passed');