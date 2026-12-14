import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCard,equipmentCities,equipmentClientsLabel,equipmentInCity,equipmentModelRule,equipmentRows,popLabel} from '../public/equipment.js';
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

test('city blocks derive equipment membership from related POP records',()=>{
  assert.deepEqual(equipmentCities,['Valparaíso','Mirandópolis','Pereira Barreto','Guaraçaí','Lavínia','Flórida Paulista','Araçatuba']);
  const rows=equipmentRows({rows:[
    {kind:'pop',notion_id:'pop-1',name:'POP Centro',profile:{city:'Valparaíso'}},
    {kind:'pop',notion_id:'pop-2',name:'POP Norte',profile:{city:'Araçatuba'}},
    {kind:'pop',notion_id:'pop-3',name:'POP Sul',profile:{city:'Valparaíso'}},
    {kind:'equipamento',notion_id:'eq-1',name:'AP 1',profile:{pop_ids:['pop-1','pop-2','pop-3'],status:'Em operação'}},
    {kind:'equipamento',notion_id:'eq-2',name:'AP 2',profile:{pop_ids:['missing'],status:'Reserva'}}
  ]});
  assert.deepEqual(rows[0].cities,['Valparaíso','Araçatuba']);
  assert.equal(equipmentInCity(rows[0],'valparaiso'),true);
  assert.equal(equipmentInCity(rows[0],'Araçatuba'),true);
  assert.equal(equipmentInCity(rows[1],'Valparaíso'),false);
  assert.equal(rows.filter(row=>row.status==='Em operação'&&equipmentInCity(row,'Valparaíso')).length,1);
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

test('city cards filter the gallery and combine with status',async()=>{
 const previous=globalThis.document;
 const make=tag=>({tag,className:'',children:[],dataset:{},style:{},textContent:'',value:'',attributes:{},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(name,value){this.attributes[name]=value},getAttribute(name){return this.attributes[name]},querySelector(selector){return descendants(this).find(node=>node.tag===selector)},get firstChild(){return this.children[0]},get childNodes(){return this.children},focus(){}});
 globalThis.document={createElement:make};
 try{
  const {renderEquipment}=await import('../public/equipment.js');
  const root=renderEquipment({loadDirectory:async()=>({readyTypes:['equipamento','pop'],rows:[
   {kind:'pop',notion_id:'pop-1',name:'POP A',profile:{city:'Valparaíso'}},
   {kind:'pop',notion_id:'pop-2',name:'POP B',profile:{city:'Araçatuba'}},
   {kind:'equipamento',notion_id:'eq-1',name:'AP A',profile:{pop_ids:['pop-1'],status:'Em operação'}},
   {kind:'equipamento',notion_id:'eq-2',name:'AP B',profile:{pop_ids:['pop-2'],status:'Reserva'}}
  ]})});
  await new Promise(resolve=>setImmediate(resolve));
  const find=cls=>descendants(root).find(node=>node.className?.split(' ').includes(cls));
  const cityButtons=find('equipment-city-metrics').children;
  const gallery=find('collaborators-gallery');
  assert.equal(gallery.children.length,2);
  cityButtons[0].onclick();
  assert.equal(cityButtons[0].getAttribute('aria-pressed'),'true');
  assert.equal(gallery.children.length,1);
  assert.equal(descendants(gallery.children[0]).some(node=>node.tag==='h3'&&node.textContent==='AP A'),true);
  const statusButtons=find('organization-metrics').children;
  statusButtons[3].onclick();
  assert.equal(gallery.children.length,1);
  assert.equal(descendants(gallery.children[0]).some(node=>node.className==='empty'),true);
  cityButtons[0].onclick();
  assert.equal(cityButtons[0].getAttribute('aria-pressed'),'false');
  assert.equal(descendants(gallery.children[0]).some(node=>node.tag==='h3'&&node.textContent==='AP B'),true);
 }finally{globalThis.document=previous}
});
