import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKOS_SYNC_SOURCES,syncWorkosSources} from '../public/notion-sync.js';
import {syncWorkosSource} from '../public/notion-sync.js';
import {notionSyncTarget} from '../public/notion-sync-target.js';

test('manual sync selects only the open page or its directory',async()=>{
 const people={id:'3b5bc6684d85801d96a2cb1d4355ad8a',notion_id:'3b5bc668-4d85-801d-96a2-cb1d4355ad8a',title:'Pessoas'};
 const collaborators={id:'11111111111141118111111111111111',notion_id:'11111111-1111-4111-8111-111111111111',title:'Colaboradores',parent:people};
 assert.deepEqual(notionSyncTarget(collaborators),{label:'Colaboradores',endpoint:'workos-directory-sync',type:'colaborador'});
 assert.deepEqual(notionSyncTarget(people),{label:'Pessoas',endpoint:'workos-sync',pageId:people.notion_id});
 assert.equal(notionSyncTarget(null),null);
 const calls=[];await syncWorkosSource(notionSyncTarget(collaborators),async source=>{calls.push(source.type);return {status:'success',snapshot_published:true};});
 assert.deepEqual(calls,['colaborador']);
});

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
