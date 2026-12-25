import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGuestAccess} from '../public/guest-access.js';

const code='a'.repeat(64),key='workos-guest-invite';
const storage=initial=>{
 const values=new Map(initial?[[key,JSON.stringify(initial)]]:[]);
 return {getItem:name=>values.get(name)??null,setItem:(name,value)=>values.set(name,value),removeItem:name=>values.delete(name)};
};

test('valid visitor grant is reused without reopening the code dialog',async()=>{
 const store=storage({code,expiresAt:Date.now()+60000});
 const calls=[];
 const guest=createGuestAccess(async payload=>{calls.push(payload);return {record:{id:payload.id},access_expires_at:new Date(Date.now()+60000).toISOString()}},()=>{}, {storage:store});
 assert.deepEqual(await guest.reveal('equipamento','equipment-id'),{id:'equipment-id'});
 assert.deepEqual(await guest.reveal('pagina','page-id'),{id:'page-id'});
 assert.deepEqual(calls.map(call=>call.code),[code,code]);
 assert.ok(JSON.parse(store.getItem(key)).expiresAt>Date.now());
 guest.clear();
 assert.equal(store.getItem(key),null);
});

test('the stored grant is capped at 24 hours even if the server returns later expiry',async()=>{
 const start=Date.now(),store=storage({code,startedAt:start,expiresAt:start+1000});
 const guest=createGuestAccess(async()=>({record:{},access_expires_at:new Date(start+7*86400000).toISOString()}),()=>{}, {storage:store,now:()=>start});
 await guest.reveal('equipamento','equipment-id');
 assert.equal(JSON.parse(store.getItem(key)).expiresAt,start+86400000);
 guest.clear();
});

test('visitor access is cleared when its deadline passes',async()=>{
 const store=storage({code,startedAt:Date.now(),expiresAt:Date.now()+20});
 let expired=false;
 createGuestAccess(async()=>{throw Error('unexpected request')},()=>{}, {storage:store,onExpire:()=>{expired=true}});
 await new Promise(resolve=>setTimeout(resolve,40));
 assert.equal(expired,true);
 assert.equal(store.getItem(key),null);
});
