'use strict';
const crypto=require('node:crypto');
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
const failure=code=>({state:'blocked',reason:code});
/** Read-only recovery for registered, equivalent sources of a known artifact.
 * The trusted caller sets authorization, budget and expected hash. Never accept these
 * fields from untrusted tool output. No arbitrary URL or external write.
 */
function createResolver({primary,alternate,now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 for(const endpoint of [primary,alternate])if(typeof endpoint!=='string'||!/^http:\/\/127\.0\.0\.1:\d+\/(primary|alternate)$/.test(endpoint))throw Error('lab_endpoint_required');
 return async function resolve(context,request){
  if(context?.authorized!==true||typeof context.tenant!=='string')return failure('authorization_required');
  if(!request||typeof request.id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(request.id)||!/^[a-f0-9]{64}$/.test(request.expectedHash||''))return failure('invalid_contract');
  if(!Number.isInteger(context.maxCalls)||context.maxCalls<1||context.maxCalls>4||!Number.isFinite(context.deadlineMs)||context.deadlineMs<=now())return failure('budget_or_deadline');
  const attempts=[];let calls=0;const attempt=async(endpoint)=>{
   const remaining=context.deadlineMs-now();
   if(calls>=context.maxCalls||remaining<=0)return {status:'budget_or_deadline'};
   calls++;const source=endpoint===primary?'primary':'alternate';
   let response;try{
    response=await fetch(endpoint+'?id='+encodeURIComponent(request.id),{redirect:'error',signal:AbortSignal.timeout(Math.max(1,Math.min(remaining,1500))),headers:{Accept:'application/json'}});
    if(response.status===401||response.status===403)return {status:'authorization_required',source};
    if(response.status===429)return{status:'rate_limit',source};
    if(!response.ok)return{status:'unavailable',source};
    if(!response.headers.get('content-type')?.includes('application/json'))return{status:'contract_mismatch',source};
    const reader=response.body?.getReader();if(!reader)return{status:'contract_mismatch',source};
    let len=0;const chunks=[];try{for(;;){const q=await reader.read();if(q.done)break;len+=q.value.length;if(len>8192)return{status:'oversize',source};chunks.push(Buffer.from(q.value))}}finally{await reader.cancel().catch(()=>{})}
    let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return{status:'contract_mismatch',source}}
    if(data?.id!==request.id||typeof data.content!=='string'||sha(data.content)!==request.expectedHash)return{status:'integrity_mismatch',source};
    return{status:'verified',source,content:data.content,sha256:request.expectedHash};
   }catch{return{status:'unavailable',source}}finally{if(response?.body&&!response.body.locked)await response.body.cancel().catch(()=>{})}
  };
  const record=async endpoint=>{const r=await attempt(endpoint);attempts.push({source:r.source||'none',status:r.status});return r};
  let r=await record(primary);
  if(r.status==='authorization_required')return{...failure(r.status),attempts,calls};
  if(r.status!=='verified'&&context.allowEquivalentAlternate===true&&calls<context.maxCalls)r=await record(alternate);
  if(r.status==='authorization_required')return{...failure(r.status),attempts,calls};
  if(r.status!=='verified'&&attempts[0].status==='rate_limit'&&context.allowRetry===true&&calls<context.maxCalls&&context.deadlineMs-now()>20){await sleep(10);r=await record(primary)}
  if(r.status==='verified')return{state:'verified',source:r.source,content:r.content,sha256:r.sha256,attempts,calls,externalWrites:0};
  return{state:'unresolved',reason:r.status,attempts,calls,externalWrites:0};
 };
}
module.exports={createResolver,sha};