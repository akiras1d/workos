import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCard,equipmentClientsLabel,equipmentModelRule,equipmentRows,popLabel} from '../public/equipment.js';
import {normalizeRecord} from '../supabase/workos-directory-sync.mjs';

test('POP names are resolved from the Notion relation and shortened for card subtitles',()=>{
  assert.equal(popLabel('8646 - F NET - RUBIACEA (PEDRO ID 7750) - POP FIBRA'),'POP - RUBIÁCEA');
  assert.equal(popLabel('9370 - F NET - HS - JOÃO FRANCISCO'),'POP - JOÃO FRANCISCO');
  assert.equal(popLabel('8650 - F NET - AGB SAN MARINO (AGB ID 1613) - TORRE'),'POP - SAN MARINO');
  assert.equal(popLabel('POP-MXB'),'POP - MXB');
  const rows=equipmentRows({rows:[
    {kind:'pop',notion_id:'pop-1',name:'8646 - F NET - RUBIACEA (PEDRO ID 7750) - POP FIBRA'},
    {kind:'equipamento',notion_id:'eq-1',name:'OLT Rubiácea',profile:{version:1,pop_ids:['pop-1']}}
  ]});
  assert.equal(rows[0].pop,'POP - RUBIÁCEA');
});

test('equipment import keeps its POP relation and POP records use the correct title',()=>{
  const equipment=normalizeRecord({id:'eq',properties:{Nome:{type:'title',title:[{plain_text:'OLT Rubiácea'}]},'🏠 Pops / Pontos':{relation:[{id:'pop'}]}}},'equipamento');
  assert.deepEqual(equipment.profile.pop_ids,['pop']);
  const pop=normalizeRecord({id:'pop',properties:{'Cadastro do ponto':{type:'title',title:[{plain_text:'8646 - F NET - RUBIACEA'}]},Tipo:{select:{name:'POP'}},Cidade:{select:{name:'Valparaíso'}}}},'pop');
  assert.equal(pop.name,'8646 - F NET - RUBIACEA');
  assert.deepEqual(pop.profile,{version:1,type:'POP',city:'Valparaíso'});
});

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

test('AP models show their color and connected-client capacity',()=>{
  const rules=[
    ['NanoStation Loco M5','🟡',5],['LiteBeam M5','🟤',5],['Airgrid M5 HP','⚫',5],
    ['AirOS AcLite','🟣',50],['Rocket M5','🔴',25],['SXT','🟢',10],['Netmetal','⚪',50]
  ];
  for(const [model,icon,capacity] of rules){
    assert.deepEqual(equipmentModelRule(model),{icon,capacity});
    assert.equal(equipmentClientsLabel('3',model),`3/${capacity} clientes`);
  }
  assert.equal(equipmentClientsLabel('0','Loco M5'),'0/5 clientes');
  assert.equal(equipmentClientsLabel('3/5 clientes','NanoStation Loco M5'),'3/5 clientes');
  assert.equal(equipmentClientsLabel('2','modelo desconhecido'),'2 clientes');

  const previous=globalThis.document;
  globalThis.document={createElement:tag=>({tag,textContent:'',className:'',children:[],append(...nodes){this.children.push(...nodes);}})};
  try{
    const card=equipmentCard({name:'FIT-JC2',manufacturer:'Ubiquiti',model:'NanoStation Loco M5',clients:'0'});
    const lines=card.children.filter(node=>node.className==='equipment-line').map(node=>node.children.map(child=>child.textContent).join(' '));
    assert.ok(lines.includes('🟡 Ubiquiti NanoStation Loco M5'));
    assert.ok(lines.includes('👤 0/5 clientes'));
  }finally{globalThis.document=previous;}
});
