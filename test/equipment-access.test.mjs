import test from 'node:test';
import assert from 'node:assert/strict';
import {createEquipmentAccess} from '../public/equipment-access.js';

test('remembered credential grant is scoped to session storage and cleared on logout',async()=>{
 const previous=globalThis.sessionStorage,values=new Map([['workos-equipment-unlock','signed-grant']]);
 globalThis.sessionStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 try{
  let calledWith;
  const access=createEquipmentAccess(async payload=>{calledWith=payload;return {credentials:[{id:'eq-1',login:'operator',password:'protected'}]}});
  assert.deepEqual(await access.reveal('eq-1'),{id:'eq-1',login:'operator',password:'protected'});
  assert.deepEqual(calledWith,{unlockToken:'signed-grant',equipmentId:'eq-1'});
  access.clear();assert.equal(values.has('workos-equipment-unlock'),false);
 }finally{globalThis.sessionStorage=previous}
});
