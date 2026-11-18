import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCard} from '../public/equipment.js';

test('equipment card renders populated details and hides empty ones',()=>{
  const previous=globalThis.document;
  globalThis.document={createElement:tag=>({tag,textContent:'',className:'',children:[],append(...nodes){this.children.push(...nodes);}})};
  try{
    const card=equipmentCard({name:'FIT-JC2',type:'Access Point',model:'Loco M5',ip:'10.6.20.248',login:'ubnt',password:'example',status:'Em operação',mac:'04:18:D6:6C:42:C5',ssh:'22',clients:'',location:'',accessPort:''});
    const lines=card.children.filter(node=>node.className==='equipment-line').map(node=>node.children.map(child=>child.textContent).join(' '));
    assert.ok(lines.includes('● Access Point'));
    assert.ok(lines.includes('🌐 10.6.20.248'));
    assert.ok(lines.includes('🔐 Login: ubnt'));
    assert.ok(lines.includes('🔒 Senha: example'));
    assert.ok(lines.includes('🔐 SSH: 22'));
    assert.equal(lines.some(line=>line.includes('clientes')||line.includes('HTTP:')),false);
  }finally{globalThis.document=previous;}
});
