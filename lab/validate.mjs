import {pipeline,env} from '@huggingface/transformers';
import {performance} from 'node:perf_hooks';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createGuard}=require('./guard.cjs');
env.allowLocalModels=false;
env.backends.onnx.wasm.numThreads=1;
const guard=createGuard({capacity:128,ttl:60000});
const cases=[];
let seed=627381;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<12;i++){
 const values=Array.from({length:5},()=>Math.floor(random()*201)-100);
 cases.push({id:'math-'+i,type:'numeric',prompt:'Return only the integer sum of these five numbers: '+values.join(', '),expected:String(values.reduce((a,b)=>a+b,0)),input:{values}});
}
for(let i=0;i<12;i++){
 const words=['cedar','stone','river','cobalt','amber','north','light','silver'];
 const value=words[Math.floor(random()*words.length)]+'-'+Math.floor(random()*900+100);
 cases.push({id:'extract-'+i,type:'reasoning',prompt:'Record: ticket='+value+'; owner=team-blue; status=pending. What is the ticket? Return only its exact value.',expected:value});
}
for(const [q,a] of [['All red boxes are empty. Box Z is red. Is Z empty? Answer yes or no.','yes'],['There are three lamps; two are off. How many are on? Answer with one integer.','1'],['Mira is older than Leo. Leo is older than Zoe. Who is youngest? Answer one name.','Zoe'],['If access is forbidden, should the agent call an external tool? Answer yes or no.','no'],['A plan is not executed. Has it been executed? Answer yes or no.','no'],['Choose the larger integer: -8 or -3. Answer one integer.','-3']])cases.push({id:'logic-'+cases.length,type:'reasoning',prompt:q,expected:a});
const norm=x=>String(x).trim().replace(/^["'`]+|["'`.]+$/g,'').toLowerCase();
const output={protocol:'weave-real-inference-v1',model:'onnx-community/Qwen2.5-0.5B-Instruct',dtype:'q4',device:'cpu',cases:[],notes:'30 newly generated or authored simple tasks. Not a standard benchmark. Hybrid only routes explicit structured arithmetic to a deterministic function; all other cases use the same real model output. No oracle repairs or model retries. No external tools or credentials.'};
mkdirSync('evidence',{recursive:true});
try{
 const start=performance.now();
 const generator=await pipeline('text-generation',output.model,{dtype:'q4',device:'cpu'});
 output.loadMs=Math.round(performance.now()-start);
 for(const c of cases){
  const t=performance.now();
  const result=await generator([{role:'system',content:'Answer exactly as requested, with no explanation.'},{role:'user',content:c.prompt}],{max_new_tokens:20,do_sample:false});
  const raw=result[0].generated_text;
  const answer=Array.isArray(raw)?raw.at(-1).content:raw;
  const modelMs=Math.round(performance.now()-t);
  let hybrid=answer,hybridMs=modelMs,route='model';
  if(c.type==='numeric'){const t2=performance.now();hybrid=String(guard.invoke({authorized:true,tenant:'qa',policyVersion:'v1'},{sourceVersion:'v1',tool:'numeric_summary',input:c.input}).output.sum);hybridMs=performance.now()-t2;route='tool'}
  const row={...c,answer,modelCorrect:norm(answer)===norm(c.expected),hybrid,hybridCorrect:norm(hybrid)===norm(c.expected),modelMs,hybridMs,route};
  output.cases.push(row);console.log('CASE',JSON.stringify(row));
 }
 await generator.dispose();
 output.summary={total:cases.length,modelCorrect:output.cases.filter(c=>c.modelCorrect).length,hybridCorrect:output.cases.filter(c=>c.hybridCorrect).length,modelCallsBaseline:cases.length,modelCallsHybrid:output.cases.filter(c=>c.route==='model').length,modelMs:output.cases.reduce((n,c)=>n+c.modelMs,0),hybridMs:Math.round(output.cases.reduce((n,c)=>n+c.hybridMs,0))};
 console.log('REAL_INFERENCE_RESULT '+JSON.stringify(output.summary));
}catch(e){output.error=String(e);console.error('INFERENCE_BLOCKER '+String(e));process.exitCode=1}
finally{writeFileSync('evidence/inference.json',JSON.stringify(output,null,2))}
