'use strict';
const http=require('node:http'),assert=require('node:assert/strict'),{createResolver,sha}=require('./resolve-read.cjs');
(async()=>{let scenario='normal',requests=[],content='',n=0,checked=0;
 const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1'),source=path.pathname,which=path.searchParams.get('id');requests.push(source);const alt=source==='/alternate';
 const out=(status,body)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body))};
 if(scenario==='denied')return out(403,{error:'denied'});
 if(scenario==='both_offline'||(!alt&&scenario==='offline'))return out(503,{error:'down'});
 if(!alt&&scenario==='rate_limit'&&requests.filter(x=>x==='/primary').length===1)return out(429,{error:'limit'});
 if(!alt&&scenario==='bad_schema')return out(200,{wrong:'shape'});
 if(!alt&&scenario==='bad_hash')return out(200,{id:which,content:'incorrect'});
 if(!alt&&scenario==='oversize')return out(200,{id:which,content:'x'.repeat(10000)});
 if(!alt&&scenario==='redirect'){res.writeHead(302,{location:'/alternate'});return res.end()}
 out(200,{id:which,content});
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port;
 try{
 const resolve=createResolver({primary:root+'/primary',alternate:root+'/alternate'});
 for(let i=0;i<30;i++){content='synthetic document '+i;const req={id:'doc'+i,expectedHash:sha(content)};
 const context=()=>({tenant:'qa',authorized:true,maxCalls:3,deadlineMs:Date.now()+3000,allowEquivalentAlternate:true,allowRetry:true});
 for(const mode of ['normal','offline','rate_limit','bad_schema','bad_hash','oversize','redirect','both_offline','denied','unapproved','bad_contract','no_alternate','one_call','retry_primary']){
 scenario=mode==='retry_primary'?'rate_limit':mode==='no_alternate'||mode==='one_call'?'offline':mode;requests=[];
 const c=context();let input=req;
 if(mode==='unapproved')c.authorized=false;
 if(mode==='bad_contract')input={...req,expectedHash:'bad'};
 if(mode==='no_alternate'||mode==='retry_primary')c.allowEquivalentAlternate=false;
 if(mode==='one_call')c.maxCalls=1;
 const result=await resolve(c,input);const ok=['normal','offline','rate_limit','bad_schema','bad_hash','oversize','redirect','retry_primary'].includes(mode);
 assert.equal(result.state==='verified',ok);checked++;
 if(ok){assert.equal(result.content,content);assert.equal(result.sha256,sha(content));checked+=2}
 if(['unapproved','bad_contract'].includes(mode)){assert.equal(requests.length,0);checked++}
 if(['denied','no_alternate','one_call'].includes(mode)){assert.equal(requests.length,1);checked++}
 assert.ok(requests.length<=c.maxCalls);checked++;
 assert.ok(requests.every(x=>x==='/primary'||x==='/alternate'));checked++;
 n++;
 }
 }
 console.log(JSON.stringify({cases:n,assertions:checked,scope:'actual loopback HTTP requests against controlled fixtures; no external services'}));
 }finally{await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});