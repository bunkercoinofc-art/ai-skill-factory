'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{sign,decode,createBoard,translate}=require('./axl.cjs');
let count=0;
for(let i=0;i<1000;i++){
 const scope='tenant-'+i,registry=new Map();
 for(const [actor,root,kinds] of [['a','source1',['E','R']],['copy','source1',['E']],['b','source2',['E','R']],['critic','source3',['C']],['proposer','source4',['P']]])registry.set(actor,{root,kinds,key:crypto.randomBytes(32)});
 const board=createBoard(registry,scope);
 const message=(actor,kind,seq,value=1,version=1)=>({actor,kind,seq,value,version,claim:'task',scope,root:registry.get(actor).root});
 const pkt=m=>sign(m,registry.get(m.actor).key);
 const a=message('a','E',0);
 assert.equal(decode(pkt(a),registry,scope).claim,'task');count++;
 assert.match(translate(a),/Evidência/);count++;
 board.ingest(pkt(message('proposer','P',0)));assert.equal(board.decide('task',1).state,'unresolved');count++;
 board.ingest(pkt(a));board.ingest(pkt(message('copy','E',0)));assert.equal(board.decide('task',1).state,'unresolved');count++;
 board.ingest(pkt(message('b','E',0)));assert.equal(board.decide('task',1).value,1);count++;
 assert.throws(()=>board.ingest(pkt(a)),/replay/);count++;
 assert.throws(()=>decode(pkt(a),registry,'other'),/scope/);count++;
 const tamper=pkt(a);tamper.mac=(tamper.mac[0]==='0'?'1':'0')+tamper.mac.slice(1);assert.throws(()=>decode(tamper,registry,scope),/integrity/);count++;
 assert.throws(()=>board.ingest(pkt(message('b','E',1,0))),/root_conflict/);count++;board.ingest(pkt(message('critic','C',0)));assert.equal(board.decide('task',1).state,'unresolved');count++;
 board.ingest(pkt(message('a','R',1)));assert.equal(board.decide('task',1).state,'unresolved');count++;
 assert.equal(board.decide('task',2).state,'unresolved');count++;
 assert.throws(()=>board.ingest(pkt(message('critic','E',0))),/capability/);count++;
 assert.throws(()=>board.ingest(pkt(message('a','E',2))),/revoked/);count++;
 board.ingest(pkt(message('critic','C',1)));assert.equal(board.decide('task',1).state,'unresolved');count++;
}
console.log(count+' protocol, provenance, revocation and isolation assertions passed');