'use strict';
const {plan,ROLES}=require('./core');
const crypto=require('node:crypto');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const bounded=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const agents=[
 ['orchestrator','JARVIS PRIME','Orquestração e escopo'],
 ['research','GENESIS Research','Fontes e critérios de verificação'],
 ['engineering','GENESIS Engineering','Arquitetura e testes'],
 ['business','MÍDAS','Requisitos e indicadores'],
 ['automation','CONTINUUM','Fluxos e recuperação'],
 ['security','AEGIS','Revisão de riscos e aprovações']
].map(([role,name,description])=>({role,name,description,mode:'rules_only'}));
const checklist={
 orchestrator:['Definir entregável e critérios mensuráveis','Identificar dependências e entradas','Separar ações permitidas de ações que exigem autorização'],
 research:['Listar perguntas a investigar','Selecionar fontes primárias e registrar evidências','Marcar afirmações ainda não verificadas'],
 engineering:['Definir interfaces, contratos e casos de erro','Preparar testes sintéticos e critérios de aceitação','Planejar implantação reversível'],
 business:['Identificar público, necessidade e proposta de valor','Definir indicadores e custos','Validar com evidências antes de prometer resultados'],
 automation:['Definir gatilho, etapas e estados','Prever idempotência, tentativas e limites','Registrar ações e planejar reversão'],
 security:['Minimizar dados e privilégios','Revisar autenticação, isolamento e limites','Bloquear ações externas sem autorização e testes']
};
function artifact(role,goal){if(!ROLES.includes(role)||!bounded(goal,500))throw Error('invalid_step');return{role,goal,kind:'planning_checklist',checklist:checklist[role],status:'requires_human_validation',external_actions:false,model_calls:0}}
const schema=`
CREATE TABLE IF NOT EXISTS arc_agents(id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,name text NOT NULL,role text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS arc_agents_owner ON arc_agents(user_id);
CREATE TABLE IF NOT EXISTS arc_runs(id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,request_key uuid NOT NULL,goal text NOT NULL,roles jsonb NOT NULL,cursor int NOT NULL DEFAULT 0,results jsonb NOT NULL DEFAULT '[]',state text NOT NULL DEFAULT 'queued',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,request_key),CHECK(state IN ('queued','running','completed','cancelled','failed')),CHECK(cursor>=0 AND cursor<=6));
ALTER TABLE arc_runs ADD COLUMN IF NOT EXISTS request_fingerprint text;
CREATE INDEX IF NOT EXISTS arc_runs_owner ON arc_runs(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS arc_runs_queue ON arc_runs(updated_at) WHERE state IN ('queued','running');
`;
function createEngine({db,tx,lockUser}){
 let busy=false;
 async function tick(){if(busy)return false;busy=true;try{return await tx(async c=>{
 const q=await c.query("SELECT id,goal,roles,cursor,results FROM arc_runs WHERE state IN ('queued','running') ORDER BY updated_at,id LIMIT 1 FOR UPDATE SKIP LOCKED");if(!q.rowCount)return false;const r=q.rows[0];if(!Array.isArray(r.roles)||r.roles.length<2||r.roles.length>6||!r.roles.every(x=>ROLES.includes(x))||r.cursor>=r.roles.length||!Array.isArray(r.results)||r.results.length!==r.cursor){await c.query("UPDATE arc_runs SET state='failed',updated_at=now() WHERE id=$1",[r.id]);return true}
 const output=artifact(r.roles[r.cursor],r.goal),next=r.cursor+1;
 await c.query("UPDATE arc_runs SET cursor=$2,results=results||$3::jsonb,state=$4,updated_at=now() WHERE id=$1",[r.id,next,JSON.stringify([output]),next===r.roles.length?'completed':'running']);return true
 })}finally{busy=false}}
 async function list(id){const q=await db.query("SELECT id,name,role,created_at FROM arc_agents WHERE user_id=$1 ORDER BY created_at DESC",[id]);return{builtins:agents,custom:q.rows,limit:10,mode:'rules_only'}}
 async function add(id,b){if(!bounded(b.name,60)||!ROLES.includes(b.role))throw fail(400,'invalid_agent');return tx(async c=>{await lockUser(c,id);const q=await c.query("SELECT count(*)::int n FROM arc_agents WHERE user_id=$1",[id]);if(q.rows[0].n>=10)throw fail(409,'agent_limit');const a=await c.query("INSERT INTO arc_agents(id,user_id,name,role) VALUES($1,$2,$3,$4) RETURNING id,name,role,created_at",[crypto.randomUUID(),id,b.name.trim(),b.role]);return a.rows[0]})}
 async function remove(id,b){if(!uuid(b.id))throw fail(400,'invalid_id');const q=await db.query('DELETE FROM arc_agents WHERE id=$1 AND user_id=$2',[b.id,id]);if(!q.rowCount)throw fail(404,'not_found');return{ok:true}}
 async function start(id,b){if(!uuid(b.request_key)||!bounded(b.goal,500)||b.confirm!==true)throw fail(400,'invalid_run');return tx(async c=>{await lockUser(c,id);if(b.agent_id!==undefined&&b.agent_id!==null&&!uuid(b.agent_id))throw fail(400,'invalid_agent');const fingerprint=crypto.createHash('sha256').update(JSON.stringify([b.goal.trim(),b.agent_id??null,'rules-v1'])).digest('hex');const old=await c.query('SELECT id,state,goal,roles,request_fingerprint FROM arc_runs WHERE user_id=$1 AND request_key=$2',[id,b.request_key]);if(old.rowCount){if(old.rows[0].request_fingerprint!==fingerprint)throw fail(409,'request_key_conflict');const {request_fingerprint,...item}=old.rows[0];return item}
 let roles;if(b.agent_id!==undefined&&b.agent_id!==null){if(!uuid(b.agent_id))throw fail(400,'invalid_agent');const a=await c.query('SELECT role FROM arc_agents WHERE user_id=$1 AND id=$2',[id,b.agent_id]);if(!a.rowCount)throw fail(404,'not_found');roles=[a.rows[0].role]}
 const p=plan({goal:b.goal,roles,private:true,lang:'pt'});const q=await c.query("SELECT count(*)::int n,count(*) FILTER(WHERE state IN ('queued','running'))::int active FROM arc_runs WHERE user_id=$1",[id]);if(q.rows[0].n>=30||q.rows[0].active>=2)throw fail(409,'run_limit');const r=await c.query("INSERT INTO arc_runs(id,user_id,request_key,goal,roles,request_fingerprint) VALUES($1,$2,$3,$4,$5::jsonb,$6) RETURNING id,state,goal,roles",[crypto.randomUUID(),id,b.request_key,p.goal,JSON.stringify(p.roles),fingerprint]);return r.rows[0]})}
 async function runs(id){const r=await db.query("SELECT id,goal,roles,cursor,state,created_at,updated_at FROM arc_runs WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30",[id]);return{items:r.rows,limit:30,active_limit:2,mode:'rules_only'}}
 async function detail(id,b){if(!uuid(b.id))throw fail(400,'invalid_id');const q=await db.query("SELECT id,goal,roles,cursor,results,state,created_at,updated_at FROM arc_runs WHERE user_id=$1 AND id=$2",[id,b.id]);if(!q.rowCount)throw fail(404,'not_found');return q.rows[0]}
 async function cancel(id,b){if(!uuid(b.id))throw fail(400,'invalid_id');const q=await db.query("UPDATE arc_runs SET state='cancelled',updated_at=now() WHERE user_id=$1 AND id=$2 AND state IN ('queued','running') RETURNING id,state",[id,b.id]);if(!q.rowCount)throw fail(409,'run_not_active');return q.rows[0]}
 async function purge(id,b){if(!uuid(b.id))throw fail(400,'invalid_id');const q=await db.query("DELETE FROM arc_runs WHERE user_id=$1 AND id=$2 AND state IN ('completed','cancelled','failed')",[id,b.id]);if(!q.rowCount)throw fail(409,'run_not_removable');return{ok:true}}
 async function usage(id){const q=await db.query("SELECT (SELECT count(*)::int FROM arc_agents WHERE user_id=$1) agents,(SELECT count(*)::int FROM arc_runs WHERE user_id=$1) runs,(SELECT count(*)::int FROM history WHERE user_id=$1) history,(SELECT count(*)::int FROM arc_runs WHERE user_id=$1 AND state IN ('queued','running')) active_runs",[id]);return{...q.rows[0],limits:{agents:10,runs:30,history:100,active_runs:2},commercial_entitlement:false,model_token_allowance:null}}
 return {tick,list,add,remove,start,runs,detail,cancel,purge,usage}
}
module.exports={schema,createEngine,agents,artifact};