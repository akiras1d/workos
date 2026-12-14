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
  const sensitive=equipmentRows({rows:[{kind:'equipamento',notion_id:'eq-2',name:'AP',profile:{login:'admin',password:'secret',hasCredentials:true}}]})[0];
  assert.equal(sensitive.hasCredentials,true);assert.equal('password' in sensitive,false);assert.equal('login' in sensitive,false);
  assert.equal(equipmentRows({rows:[{kind:'equipamento',notion_id:'eq-3',name:'AP sem indicador',profile:{}}]})[0].hasCredentials,true);
  assert.equal(equipmentRows({rows:[{kind:'equipamento',notion_id:'eq-4',name:'AP sem credenciais',profile:{hasCredentials:false}}]})[0].hasCredentials,false);
});

test('equipment import keeps its POP relation and POP records use the correct title',()=>{
  const equipment=normalizeRecord({id:'eq',properties:{Nome:{type:'title',title:[{plain_text:'OLT Rubiácea'}]},'🏠 Pops / Pontos':{relation:[{id:'pop'}]}}},'equipamento');
  assert.deepEqual(equipment.profile.pop_ids,['pop']);
  const pop=normalizeRecord({id:'pop',properties:{'Cadastro do ponto':{type:'title',title:[{plain_text:'8646 - F NET - RUBIACEA'}]},Tipo:{select:{name:'POP'}},Cidade:{select:{name:'Valparaíso'}}}},'pop');
  assert.equal(pop.name,'8646 - F NET - RUBIACEA');
  assert.deepEqual(pop.profile,{version:1,type:'POP',city:'Valparaíso'});
});

const fakeDocument=()=>({createElement:tag=>({tag,textContent:'',className:'',children:[],dataset:{},style:{},setAttribute(name,value){this[name]=value},append(...nodes){this.children.push(...nodes)},get childNodes(){return this.children}})});
const descendants=node=>[node,...node.children.flatMap(descendants)];

test('equipment card keeps credentials hidden and groups operational details',()=>{
 const previous=globalThis.document;globalThis.document=fakeDocument();
 try{
  const card=equipmentCard({id:'eq-1',name:'FIT-JC2',type:'Access Point',model:'Loco M5',ip:'10.6.20.248',link:'https://10.6.20.248/login',hasCredentials:true,login:'ubnt',password:'example',status:'Em operação',mac:'04:18:D6:6C:42:C5',ssh:'22',accessPort:'80'});
  const nodes=descendants(card),text=nodes.map(node=>node.textContent).join(' ');
  assert.match(text,/Access Point/);assert.match(text,/Loco M5/);assert.match(text,/MAC/);assert.match(text,/HTTP/);assert.match(text,/SSH/);
  assert.doesNotMatch(text,/ubnt|example/);
  assert.equal(nodes.find(node=>node.className==='equipment-popover').hidden,true);
  const link=nodes.find(node=>node.className==='equipment-ip-link');assert.equal(link.href,'https://10.6.20.248/login');assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
  const fallback=descendants(equipmentCard({name:'OLT Indaiá',ip:'192.168.1.10'})).find(node=>node.className==='equipment-ip-link');assert.equal(fallback.href,'http://192.168.1.10');
  for(const name of ['OLT Aliança 1','OLT ALIANCA 2','OLT Aliança 3','OLT Amandaba','OLT Tabajara'])assert.equal(descendants(equipmentCard({name,ip:'192.168.1.20',link:'https://equipment.test'})).some(node=>node.className==='equipment-ip-link'),false);
 }finally{globalThis.document=previous}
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
  globalThis.document=fakeDocument();
  try{
    const card=equipmentCard({name:'FIT-JC2',manufacturer:'Ubiquiti',model:'NanoStation Loco M5',clients:'0'});
    const text=descendants(card).map(node=>node.textContent).join(' ');
    assert.match(text,/Ubiquiti NanoStation Loco M5/);
    assert.match(text,/0\/5 clientes/);
  }finally{globalThis.document=previous;}
});
