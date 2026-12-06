'use strict';
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
// Fixed, topologically ordered DAG. Only derived AND/OR/NOT operations; null = unknown.
function createMemory(nodes){
 if(!Array.isArray(nodes)||nodes.length<1||nodes.length>256)throw Error('graph');
 const index=new Map(),children=new Map(),values=new Map(),defs=[];
 for(const n of nodes){if(!n||!id(n.id)||index.has(n.id)||!['source','and','or','not'].includes(n.op)||!Array.isArray(n.parents)||new Set(n.parents).size!==n.parents.length||n.parents.some(p=>!index.has(p)))throw Error('graph');
 if(n.op==='source'?n.parents.length!==0:n.op==='not'?n.parents.length!==1:n.parents.length<2||n.parents.length>16)throw Error('arity');
 index.set(n.id,defs.length);children.set(n.id,[]);values.set(n.id,null);defs.push({id:n.id,op:n.op,parents:[...n.parents]});for(const p of n.parents)children.get(p).push(n.id)}
 function compute(n){const a=n.parents.map(p=>values.get(p));if(a.some(v=>v===null))return null;if(n.op==='not')return 1-a[0];return n.op==='and'?Number(a.every(v=>v===1)):Number(a.some(v=>v===1))}
 function update(changes){if(!Array.isArray(changes)||changes.length>256||new Set(changes.map(x=>x?.id)).size!==changes.length)throw Error('changes');
 for(const c of changes)if(!c||!index.has(c.id)||defs[index.get(c.id)].op!=='source'||![0,1,null].includes(c.value))throw Error('source');
 const dirty=new Set(),queue=[];for(const c of changes)if(values.get(c.id)!==c.value){values.set(c.id,c.value);dirty.add(c.id);queue.push(c.id)}
 for(let i=0;i<queue.length;i++)for(const ch of children.get(queue[i]))if(!dirty.has(ch)){dirty.add(ch);queue.push(ch)}
 for(const k of [...dirty].sort((a,b)=>index.get(a)-index.get(b))){const n=defs[index.get(k)];if(n.op!=='source')values.set(k,compute(n))}
 return {affected:dirty.size,values:Object.fromEntries(values)}}
 return{update,snapshot:()=>Object.fromEntries(values)}
}
module.exports={createMemory};