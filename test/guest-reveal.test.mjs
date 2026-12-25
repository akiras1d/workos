import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGuestRevealHandler} from '../supabase/functions/workos-guest-reveal/handler.mjs';

const id='11111111-1111-4111-8111-111111111111',code='a'.repeat(64);
const request=(kind='equipamento',invite=code)=>new Request('https://workos.test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id,code:invite})});
const handler=fetchImpl=>createGuestRevealHandler({url:'https://database.test',serviceKey:'private-service-key',fetchImpl});

test('guest reveal never reads a record without a valid invite',async()=>{
 let directoryReads=0;
 const fetchImpl=async url=>{
  if(String(url).includes('workos_directory'))directoryReads++;
  return Response.json([]);
 };
 assert.equal((await handler(fetchImpl)(request())).status,403);
 assert.equal((await handler(fetchImpl)(request('equipamento','short'))).status,400);
 assert.equal(directoryReads,0);
});

test('guest reveal returns only one approved equipment record after invite validation',async()=>{
 const paths=[];
 const fetchImpl=async url=>{
  paths.push(String(url));
  if(String(url).includes('workos_guest_invites'))return Response.json([{scopes:['equipamento'],expires_at:'2099-01-01T00:00:00Z',revoked_at:null}]);
  if(String(url).includes('workos_directory'))return Response.json([{notion_id:id,profile:{login:'operator',password:'example',ip:'10.0.0.1',phone:'must-not-leak'}}]);
  throw Error('unexpected request');
 };
 const response=await handler(fetchImpl)(request());
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{access_expires_at:'2099-01-01T00:00:00Z',record:{id,login:'operator',password:'example',ip:'10.0.0.1',mac:'',ssh:'',accessPort:'',location:'',link:''}});
 assert.equal(paths.filter(path=>path.includes('workos_directory')).length,1);
 assert.ok(paths.every(path=>!path.includes(code)));
});

test('invite scope and expiry are enforced before reading personal data',async()=>{
 let directoryReads=0;
 const fetchImpl=async url=>{if(String(url).includes('workos_directory'))directoryReads++;return Response.json([{scopes:['equipamento'],expires_at:'2099-01-01T00:00:00Z',revoked_at:null}]);};
 assert.equal((await handler(fetchImpl)(request('colaborador'))).status,403);
 assert.equal(directoryReads,0);
});

test('page reveal reads blocks only after the visibility and protection checks',async()=>{
 const paths=[];
 const fetchImpl=async url=>{paths.push(String(url));
  if(String(url).includes('workos_guest_invites'))return Response.json([{scopes:['pagina'],expires_at:'2099-01-01T00:00:00Z',revoked_at:null}]);
  if(String(url).includes('rpc/workos_pages_visible'))return Response.json([{notion_id:id,protected_blocks:true}]);
  if(String(url).includes('workos_pages?'))return Response.json([{notion_id:id,blocks:[{id:'block'}]}]);
  throw Error('unexpected request');
 };
 const result=await handler(fetchImpl)(request('pagina'));
 assert.equal(result.status,200);
 assert.deepEqual(await result.json(),{record:{id,blocks:[{id:'block'}]},access_expires_at:'2099-01-01T00:00:00Z'});
 assert.equal(paths.filter(path=>path.includes('workos_pages?')).length,1);
});

test('page reveal cannot read unprotected or private page blocks',async()=>{
 let directReads=0;
 const fetchImpl=async url=>{
  if(String(url).includes('workos_guest_invites'))return Response.json([{scopes:['pagina'],expires_at:'2099-01-01T00:00:00Z',revoked_at:null}]);
  if(String(url).includes('rpc/workos_pages_visible'))return Response.json([]);
  if(String(url).includes('workos_pages?'))directReads++;
  throw Error('unexpected request');
 };
 assert.equal((await handler(fetchImpl)(request('pagina'))).status,404);
 assert.equal(directReads,0);
});
