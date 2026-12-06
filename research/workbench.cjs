'use strict';
const crypto=require('node:crypto'),{createGuard}=require('./weave/guard.cjs'),{createMemory}=require('./axiom/memory.cjs');
const guard=createGuard({capacity:128,ttl:60000});
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
const fail=code=>Object.assign(new Error(code),{status:400});
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
const catalog=[
{kind:'compute',name:'WEAVE / Ferramentas exatas',scope:'numeric_summary, text_summary, sha256; no model calls'},
{kind:'evidence',name:'AXIOM / Evidências declaradas',scope:'Compare current binary reports by declared origin; no verification of identity or independence'},
{kind:'memory',name:'AXIOM / Dependências',scope:'Fixed acyclic Boolean graph, conservative unknown propagation'},
{kind:'integrity',name:'RESOLVE / Recuperação de artefato',scope:'Choose supplied text matching an independently trusted SHA-256 digest; no network'}
];
function workbench(tenant,request){
 if(!id(tenant)||!request||typeof request!=='object'||Array.isArray(request))throw fail('invalid_request');
 try{
 let result;
 if(request.kind==='compute'){
 const r=guard.invoke({authorized:true,tenant,policyVersion:'v1'},{tool:request.tool,sourceVersion:'v1',input:request.input});
 result={output:r.output,cache:r.cache};
 }else if(request.kind==='evidence'){
 const {revision,reports}=request;
 if(!Number.isSafeInteger(revision)||revision<1||!Array.isArray(reports)||reports.length>64||reports.some(r=>!r||!id(r.root)||![0,1].includes(r.value)||!Number.isSafeInteger(r.revision)||r.revision<1))throw fail('invalid_reports');
 const roots=new Map();let stale=0;for(const r of reports){if(r.revision!==revision){stale++;continue}const vals=roots.get(r.root)||new Set();vals.add(r.value);roots.set(r.root,vals)}
 const votes=[0,0];let conflicts=0;for(const vals of roots.values()){if(vals.size!==1)conflicts++;else votes[[...vals][0]]++}
 const w=votes[0]>votes[1]?0:1;const supported=conflicts===0&&votes[w]>=3&&votes[1-w]===0;
 result={state:supported?'consistent_declared_reports':'unresolved',value:supported?w:null,distinct_declared_roots:roots.size,votes,conflicts,ignored_revision:stale,identity_verified:false,independence_verified:false,truth_verified:false};
 }else if(request.kind==='memory'){
 if(!Array.isArray(request.nodes)||request.nodes.length>64||!Array.isArray(request.initial)||!Array.isArray(request.changes))throw fail('invalid_graph');
 const m=createMemory(request.nodes);m.update(request.initial);const before=m.snapshot();const updated=m.update(request.changes);result={before,after:updated.values,affected:updated.affected,total:request.nodes.length};
 }else if(request.kind==='integrity'){
 if(typeof request.expectedHash!=='string'||!/^[a-f0-9]{64}$/.test(request.expectedHash)||!Array.isArray(request.candidates)||request.candidates.length<1||request.candidates.length>4||request.candidates.some(c=>typeof c!=='string'||c.length>2048))throw fail('invalid_artifact');
 const hashes=request.candidates.map(sha),match=hashes.indexOf(request.expectedHash);
 result={state:match>=0?'matching_digest':'unresolved',match_index:match>=0?match:null,hashes,content:match>=0?request.candidates[match]:null,expected_digest_trust:'caller_supplied',truth_verified:false};
 }else throw fail('unknown_workbench_kind');
 return{schema:'arcanora.workbench.v1',kind:request.kind,result,model_calls:0,external_actions:false};
 }catch(e){if(e.status)throw e;throw fail('invalid_tool_input')}
}
module.exports={catalog,workbench};