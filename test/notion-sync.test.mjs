import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKOS_SYNC_SOURCES,syncWorkosSources} from '../public/notion-sync.js';

test('global sync completes navigation and every directory before reporting success',async()=>{
 const calls=[],progress=[];
 const result=await syncWorkosSources(async source=>{
  calls.push(source.type||'navigation');
  if(calls.length===1)return {status:'in_progress',needs_next_call:true};
  return {status:'success',snapshot_published:true};
 },step=>progress.push(step.source.label));
 assert.equal(result.sources,WORKOS_SYNC_SOURCES.length);
 assert.deepEqual(calls.slice(0,3),['navigation','navigation','colaborador']);
 assert.equal(calls.at(-1),'dica');
 assert.equal(progress.length,2*(WORKOS_SYNC_SOURCES.length+1));
 assert.equal(progress.filter(label=>label==='Navegação').length,4);
});

test('global sync stops on an incomplete or failed source',async()=>{
 const calls=[];
 await assert.rejects(syncWorkosSources(async source=>{calls.push(source.label);return {status:'failed'};}),/Navegação/);
 assert.deepEqual(calls,['Navegação']);
});
