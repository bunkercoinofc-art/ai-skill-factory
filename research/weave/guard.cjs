'use strict';
const crypto=require('node:crypto'),{execute}=require('./tools.cjs');
const fail=code=>{throw Error(code)},safeId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(x);
function checkedInput(tool,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.getPrototypeOf(input)!==Object.prototype)fail('invalid_input');
 if(tool==='numeric_summary'){if(Object.keys(input).length!==1||!Array.isArray(input.values)||input.values.length<1||input.values.length>1000||input.values.some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1e12))fail('invalid_input');return {values:[...input.values]}}
 if(tool==='sha256'||tool==='text_summary'){if(Object.keys(input).length!==1||typeof input.text!=='string'||input.text.length>10000)fail('invalid_input');return {text:input.text}}
 fail('tool_not_allowed')
}
function createGuard({capacity=128,ttl=60,clock=()=>Date.now()}={}){
 if(!Number.isInteger(capacity)||capacity<1||capacity>1024||!Number.isFinite(ttl)||ttl<1||ttl>3600000)fail('invalid_configuration');
 const memo=new Map();
 function invoke(context,request){
 if(!context||context.authorized!==true||!safeId(context.tenant)||!safeId(context.policyVersion))fail('unauthorized');
 if(!request||!safeId(request.sourceVersion)||typeof request.tool!=='string')fail('invalid_request');
 const input=checkedInput(request.tool,request.input);
 const key=crypto.createHash('sha256').update(JSON.stringify([context.tenant,context.policyVersion,request.sourceVersion,request.tool,input])).digest('hex');
 const now=clock(),entry=memo.get(key);
 if(entry&&now<entry.expiry){memo.delete(key);memo.set(key,entry);return {output:structuredClone(entry.output),cache:'hit'}}
 if(entry)memo.delete(key);
 const output=execute(request.tool,input);
 if(memo.size>=capacity)memo.delete(memo.keys().next().value);
 memo.set(key,{output:structuredClone(output),expiry:now+ttl});return {output,cache:'miss'}
 }return {invoke,size:()=>memo.size}
}module.exports={createGuard};