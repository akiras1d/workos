import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGuestInviteHandler} from '../supabase/functions/workos-guest-invite/handler.mjs';

const endpoint='https://workos.test/invite';
const request=body=>new Request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const handler=fetchImpl=>createGuestInviteHandler({url:'https://database.test',serviceKey:'private-service-key',fetchImpl});

test('sending a code delegates mail delivery to Supabase Auth',async()=>{
 const calls=[];
 const response=await handler(async(url,options)=>{calls.push({url:String(url),body:JSON.parse(options.body)});return Response.json({})})(request({action:'send',email:' Person@Example.com '}));
 assert.equal(response.status,200);
 assert.deepEqual(calls,[{url:'https://database.test/auth/v1/otp',body:{email:'person@example.com',create_user:true}}]);
});

test('a verified mailbox can issue one daily invite without exposing an auth session',async()=>{
 const paths=[];
 const fetchImpl=async(url,options)=>{
  paths.push(String(url));
  if(String(url).endsWith('/auth/v1/verify')){assert.deepEqual(JSON.parse(options.body),{type:'email',email:'person@example.com',token:'123456'});return Response.json({user:{email:'person@example.com'},access_token:'private-session'})}
  if(String(url).includes('/rpc/workos_issue_guest_invite_for_email'))return Response.json([{invite_code:'a'.repeat(64),invite_expires_at:'2099-01-01T00:00:00Z'}]);
  throw Error('unexpected request');
 };
 const response=await handler(fetchImpl)(request({action:'issue',email:'person@example.com',token:'123456'}));
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{code:'a'.repeat(64),expires_at:'2099-01-01T00:00:00Z'});
 assert.equal(paths.length,2);
});

test('an unverified or mismatched mailbox cannot issue an invite',async()=>{
 let issued=0;
 const response=await handler(async url=>{
  if(String(url).includes('/rpc/'))issued++;
  return Response.json({user:{email:'another@example.com'}});
 })(request({action:'issue',email:'person@example.com',token:'123456'}));
 assert.equal(response.status,403);
 assert.equal(issued,0);
});

test('invalid input and email delivery failures remain bounded',async()=>{
 assert.equal((await handler(async()=>{throw Error('unexpected')})(request({action:'send',email:'bad'}))).status,400);
 assert.equal((await handler(async()=>Response.json({msg:'restricted'},{status:422}))(request({action:'send',email:'person@example.com'}))).status,503);
 assert.equal((await handler(async()=>Response.json({},{status:429}))(request({action:'send',email:'person@example.com'}))).status,429);
});
