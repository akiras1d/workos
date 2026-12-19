import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handler,runBatch} from '../src/edge-batches.mjs';
const env={NOTION_TOKEN:'test',WORKOS_SYNC_TOKEN:'private-test',SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test'};
const page=id=>({id,url:'https://notion.so/'+id,last_edited_time:'2026-11-14T00:00:00Z',properties:{Nome:{title:[{plain_text:id}]}}});
test('unauthorized calls never reach either provider',async()=>{let calls=0;const r=await handler(new Request('https://example.test',{method:'POST'}),env,async()=>{calls++;});assert.equal(r.status,401);assert.equal(calls,0);});
test('navigation sync accepts a WorkOS member session',async()=>{
 const paths=[];
 const fetcher=async url=>{paths.push(String(url));if(String(url).includes('/auth/v1/user'))return Response.json({id:'11111111-1111-4111-8111-111111111111'});if(String(url).includes('/workos_members?'))return Response.json([{user_id:'11111111-1111-4111-8111-111111111111'}]);if(String(url).includes('workos_sync_batches?'))return Response.json([{run_id:'run',processed:0,total:0,done:false,manifest:[]}]);return Response.json({status:'success',snapshot_published:true});};
 const response=await handler(new Request('https://example.test',{method:'POST',headers:{Authorization:'Bearer member-token'}}),env,fetcher);
 assert.equal(response.status,200);assert.equal((await response.json()).snapshot_published,true);
 assert.ok(paths.some(path=>path.includes('/workos_members?')));
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),'*');
});
test('next request resumes saved offset and processes at most three pages',async()=>{let commit;const paths=[];const result=await runBatch(env,async(u,o)=>{const url=String(u);paths.push(url);if(url.includes('workos_sync_batches?'))return Response.json([{run_id:'run',processed:2,total:7,done:false,manifest:['a','b','c','d','e','f','g'].map(page)}]);if(url.includes('workos_commit_batch')){commit=JSON.parse(o.body);return Response.json({status:'in_progress',pages_read:5});}if(url.includes('/children?'))return Response.json({results:[],has_more:false});if(url.includes('/pages/'))return Response.json(page(url.split('/').at(-1)));throw Error('Unexpected request');});assert.equal(result.pages_read,5);assert.equal(commit.p_offset,2);assert.deepEqual(commit.p_records.map(x=>x.notion_id),['c','d','e']);assert.ok(!paths.some(x=>x.includes('/query')));});
test('block failure does not commit or move checkpoint',async()=>{let writes=0;await assert.rejects(runBatch(env,async(u,o)=>{const url=String(u);if(url.includes('workos_sync_batches?'))return Response.json([{run_id:'run',processed:0,total:1,done:false,manifest:[page('a')]}]);if(url.includes('/pages/'))return Response.json(page('a'));if(url.includes('/children?'))return Response.json({code:'object_not_found',message:'No access'},{status:404});writes++;throw Error('Unexpected write');}));assert.equal(writes,0);});
