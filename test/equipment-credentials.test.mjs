import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../supabase/functions/equipment-credentials/handler.mjs';

const id='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const response=(data,status=200)=>new Response(JSON.stringify(data),{status});
const sessionToken='header.'+Buffer.from(JSON.stringify({session_id:'session-1'})).toString('base64url')+'.signature';
const request=(password='correct',remember=false)=>new Request('https://example.test/equipment-credentials',{method:'POST',headers:{Authorization:'Bearer '+sessionToken,'Content-Type':'application/json'},body:JSON.stringify({password,remember,equipmentId:id})});
const handler=fetchImpl=>createHandler({url:'https://db.example',serviceKey:'service-key',anonKey:'anon-key',fetchImpl});

test('credential endpoint requires membership and password before reading the directory',async()=>{
 const paths=[];
 const service=handler(async url=>{paths.push(url);if(url.includes('/auth/v1/user'))return response({id:'user-1',email:'operator@example.test'});if(url.includes('workos_members'))return response([{user_id:'user-1'}]);if(url.includes('/auth/v1/token'))return response({error:'invalid_grant'},400);throw Error('directory must not be read')});
 const result=await service(request('wrong'));assert.equal(result.status,403);assert.deepEqual(await result.json(),{error:'invalid_password'});assert.equal(paths.some(path=>path.includes('workos_directory')),false);
 const withoutMember=handler(async url=>url.includes('/auth/v1/user')?response({id:'user-1',email:'operator@example.test'}):response([]));
 assert.equal((await withoutMember(request())).status,403);
 assert.equal((await service(new Request('https://example.test',{method:'POST'}))).status,401);
});

test('confirmed access stays bound to one equipment and the login session',async()=>{
 const calls=[];
 const service=handler(async (url,options)=>{calls.push([url,options]);if(url.includes('/auth/v1/user'))return response({id:'user-1',email:'operator@example.test'});if(url.includes('workos_members'))return response([{user_id:'user-1'}]);if(url.includes('/auth/v1/token'))return response({user:{id:'user-1'}});if(url.includes('workos_directory'))return response(url.includes(other)?[{notion_id:other,profile:{login:'tech',password:'other'}}]:[{notion_id:id,profile:{login:'ubnt',password:'secret'}}]);throw Error('unexpected request')});
 const single=await service(request());assert.equal(single.status,200);assert.deepEqual(await single.json(),{credentials:[{id,login:'ubnt',password:'secret'}],unlockToken:null});assert.match(calls.at(-1)[0],/notion_id=eq/);
 const batch=await service(request('correct',true));assert.equal(batch.status,200);const unlocked=await batch.json();assert.equal(unlocked.credentials.length,1);assert.ok(unlocked.unlockToken);assert.equal(batch.headers.get('cache-control'),'no-store');
 const grant=await service(new Request('https://example.test',{method:'POST',headers:{Authorization:'Bearer '+sessionToken,'Content-Type':'application/json'},body:JSON.stringify({unlockToken:unlocked.unlockToken,equipmentId:other})}));assert.equal(grant.status,200);assert.equal((await grant.json()).credentials[0].id,other);
 const nextSession='header.'+Buffer.from(JSON.stringify({session_id:'session-2'})).toString('base64url')+'.signature';
 const expired=await service(new Request('https://example.test',{method:'POST',headers:{Authorization:'Bearer '+nextSession,'Content-Type':'application/json'},body:JSON.stringify({unlockToken:unlocked.unlockToken,equipmentId:other})}));assert.equal(expired.status,403);assert.deepEqual(await expired.json(),{error:'unlock_expired'});
 assert.equal(calls.find(([url])=>url.includes('workos_directory'))[1].headers.Authorization,'Bearer service-key');
});
