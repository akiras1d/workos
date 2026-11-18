import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCard} from '../public/equipment.js';

test('equipment card renders populated details and hides empty ones',()=>{
  const previous=globalThis.document;
  globalThis.document={createElement:tag=>({tag,textContent:'',className:'',children:[],append(...nodes){this.children.push(...nodes);}})};
  try{
    const card=equipmentCard({name:'FIT-JC2',type:'Access Point',model:'Loco M5',ip:'10.6.20.248',link:'https://10.6.20.248/login',login:'ubnt',password:'example',status:'Em operação',mac:'04:18:D6:6C:42:C5',ssh:'22',clients:'',location:'',accessPort:''});
    const lines=card.children.filter(node=>node.className==='equipment-line').map(node=>node.children.map(child=>child.textContent).join(' '));
    assert.ok(lines.includes('● Access Point'));
    assert.ok(lines.includes('🌐 10.6.20.248'));
    const ipLink=card.children.flatMap(node=>node.children).find(node=>node.className==='equipment-ip-link');
    assert.equal(ipLink.href,'https://10.6.20.248/login');
    assert.equal(ipLink.target,'_blank');
    assert.equal(ipLink.rel,'noopener noreferrer');
    const fallback=equipmentCard({name:'OLT Indaiá',ip:'192.168.1.10'}).children.flatMap(node=>node.children).find(node=>node.className==='equipment-ip-link');
    assert.equal(fallback.href,'http://192.168.1.10');
    for(const name of ['OLT Aliança 1','OLT ALIANCA 2','OLT Aliança 3','OLT Amandaba','OLT Tabajara']){
      const excluded=equipmentCard({name,ip:'192.168.1.20',link:'https://equipment.test'});
      assert.equal(excluded.children.flatMap(node=>node.children).some(node=>node.className==='equipment-ip-link'),false);
      assert.ok(excluded.children.some(node=>node.className==='equipment-line'&&node.children[1].textContent==='192.168.1.20'));
    }
    assert.ok(lines.includes('🔐 Login: ubnt'));
    assert.ok(lines.includes('🔒 Senha: example'));
    assert.ok(lines.includes('🔐 SSH: 22'));
    assert.equal(lines.some(line=>line.includes('clientes')||line.includes('HTTP:')),false);
  }finally{globalThis.document=previous;}
});
