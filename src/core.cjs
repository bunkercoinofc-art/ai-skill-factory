'use strict';
const {createBoard}=require('../lab/board-v2.cjs'),{createMemory}=require('./memory.cjs');
function createCore(config,nodes){
 const board=createBoard(config),memory=createMemory(nodes),sources=nodes.filter(n=>n.op==='source').map(n=>n.id);
 if(sources.some(c=>!config.claims.has(c)))throw Error('source_claim_required');
 function sync(){return memory.update(sources.map(id=>{const d=board.decide(id);return{id,value:d.state==='supported'?d.value:null}}))}
 return {ingest(packet){const translation=board.ingest(packet);return {translation,...sync()}},advance(claim,version){board.advance(claim,version);return sync()},decide:claim=>board.decide(claim),snapshot:()=>memory.snapshot()}
}
module.exports={createCore};