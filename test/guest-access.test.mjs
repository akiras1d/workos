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

test('visitor can generate and use a daily code from the protected-data dialog',async()=>{
 const originalDocument=globalThis.document;
 const element=tag=>({tag,children:[],hidden:false,value:'',append(...children){this.children.push(...children)},setAttribute(){},focus(){},showModal(){},close(){},remove(){}});
 const body=element('body');globalThis.document={createElement:element,body};
 const find=(root,predicate)=>predicate(root)?root:root.children.map(child=>find(child,predicate)).find(Boolean);
 const store=storage(),requests=[];
 try{
  const guest=createGuestAccess(async()=>({record:{id:'record'},access_expires_at:new Date(Date.now()+3600000).toISOString()}),()=>{}, {storage:store,inviteRequest:async payload=>{
   requests.push(payload);return payload.action==='send'?{status:'sent'}:{code,expires_at:new Date(Date.now()+3600000).toISOString()};
  }});
  const reveal=guest.reveal('equipamento','record');
  find(body,node=>node.textContent==='Gerar meu código diário').onclick();
  find(body,node=>node.id==='guest-daily-email').value='person@example.com';
  await find(body,node=>node.tag==='form'&&node.children.some(child=>child.id==='guest-daily-email')).onsubmit({preventDefault(){}});
  find(body,node=>node.id==='guest-daily-otp').value='123456';
  await find(body,node=>node.tag==='form'&&node.children.some(child=>child.id==='guest-daily-otp')).onsubmit({preventDefault(){}});
  find(body,node=>node.textContent==='Usar código agora').onclick();
  assert.deepEqual(await reveal,{id:'record'});
  assert.deepEqual(requests,[{action:'send',email:'person@example.com'},{action:'issue',email:'person@example.com',token:'123456'}]);
  assert.equal(JSON.parse(store.getItem(key)).code,code);
  guest.clear();
 }finally{globalThis.document=originalDocument}
});
