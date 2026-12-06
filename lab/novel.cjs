'use strict';
const assert=require('node:assert/strict'),{createGuard}=require('./guard.cjs');
let checks=0,now=0;const guard=createGuard({capacity:32,ttl:100,clock:()=>now});
const ctx={tenant:'tenant1',authorized:true,policyVersion:'v1'};
for(let i=0;i<300;i++){
 const r={sourceVersion:'v'+i,tool:'numeric_summary',input:{values:[i,-i,Math.PI]}};
 assert.equal(guard.invoke(ctx,r).output.sum,Math.PI);checks++;
 const c=guard.invoke(ctx,r);assert.equal(c.cache,'hit');checks++;
 c.output.sum=-1;assert.equal(guard.invoke(ctx,r).output.sum,Math.PI);checks++;
 assert.equal(guard.invoke({...ctx,tenant:'tenant2'},r).cache,'miss');checks++;
 assert.throws(()=>guard.invoke({...ctx,authorized:false},r));checks++;
 assert.throws(()=>guard.invoke(ctx,{...r,input:{values:[NaN]}}));checks++;
 assert.throws(()=>guard.invoke(ctx,{...r,tool:'fetch'}));checks++;
 assert.ok(guard.size()<=32);checks++;
 now+=101;assert.equal(guard.invoke(ctx,r).cache,'miss');checks++;
}
console.log(checks+' novel guard assertions passed');
