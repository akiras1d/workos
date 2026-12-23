import test from 'node:test';
import assert from 'node:assert/strict';
import {INDICATORS, collaboratorsFromDirectory, isCollaboratorsPage, indicatorRows, interpretQuery, filterCollaborators} from '../public/collaborators-model.js';
import {renderCollaborators} from '../public/collaborators.js';
import {normalizeRecord} from '../supabase/workos-directory-sync.mjs';
import {hierarchy} from '../public/model.js';

const data = {readyTypes:['colaborador','setor'],rows:[
 {kind:'setor',notion_id:'sector',name:'Infraestrutura'},
 {kind:'colaborador',notion_id:'a',name:'Ágata',subtitle:'Gerente',status:'Ativo',profile:{version:1,registration:0,birthday:'2000-06-30',workplace:'Campo',managed_sector_ids:['sector']}},
 {kind:'colaborador',notion_id:'b',name:'Bruno',subtitle:'Técnico de Campo',status:'Férias',profile:{version:1,registration:7,birthday:'2000-07-01',workplace:'Campo',sector_ids:['sector']}},
 {kind:'colaborador',notion_id:'c',name:'Carlos',subtitle:'Gerente',status:'Desligado',profile:{version:1,workplace:'Escritório'}},
 {kind:'colaborador',notion_id:'d',name:'Daniela',status:'Licença',profile:{version:1,birthday:'2000-02-29'}}
]};
const people = collaboratorsFromDirectory(data);

test('approved query creates removable independent criteria and preserves global totals',()=>{
 const criteria = interpretQuery('gerentes que trabalham em campo',people);
 assert.deepEqual(criteria.map(item=>item.label),['Gestão','Local de trabalho em Campo']);
 assert.deepEqual(filterCollaborators(people,criteria).map(person=>person.name),['Ágata']);
 assert.deepEqual(filterCollaborators(people,criteria.slice(1)).map(person=>person.name),['Ágata','Bruno']);
 assert.equal(indicatorRows(people,'all',11).length,4);
 assert.equal(indicatorRows(people,'Férias',11)[0].name,'Bruno');
 assert.equal(INDICATORS.length,8);
});
test('quarters use the selected month, preserve boundaries and accept leap birthdays',()=>{
 assert.deepEqual(indicatorRows(people,'birthday',1).map(person=>person.name),['Daniela']);
 assert.deepEqual(indicatorRows(people,'birthday',6).map(person=>person.name),['Ágata']);
 assert.deepEqual(indicatorRows(people,'birthday',7).map(person=>person.name),['Bruno']);
 assert.deepEqual(indicatorRows([{name:'Março',birthday:'2000-03-31'},{name:'Abril',birthday:'2000-04-01'}],'birthday',3).map(person=>person.name),['Março']);
 assert.equal(indicatorRows([{birthday:'2000-02-31'}],'birthday',1).length,0);
});
test('dynamic fields, accents and unsupported operators are explicit',()=>{
 assert.equal(filterCollaborators(people,interpretQuery('AGATA',people)).length,1);
 assert.equal(filterCollaborators(people,interpretQuery('em férias',people))[0].name,'Bruno');
 assert.equal(filterCollaborators(people,interpretQuery('Infraestrutura',people)).length,2);
 assert.throws(()=>interpretQuery('não trabalham em campo',people),/afirmativa/);
 assert.equal(filterCollaborators(people,interpretQuery('ninguém',people)).length,0);
});
test('birthday queries accept month numbers and Portuguese names and exclude missing dates',()=>{
 const birthdayPeople = [
  {...people[0], name:'Aniversário em setembro', birthday:'2000-09-01'},
  {...people[1], name:'Outro aniversariante', birthday:'1987-09-30'},
  {...people[2], name:'Setembro', birthday:''},
  {...people[3], birthday:'2000-08-31'},
  {...people[0], birthday:'2000-09-31'}
 ];
 for (const query of ['setembro','mês 9','mês 09','mês de setembro','aniversariantes do mês 09','aniversariantes do mês 9','aniversariantes de setembro',
  'ANIVERSARIANTES DE SETEMBRO', 'aniversários em setembro', 'colaboradores que fazem aniversário no mês de setembro']) {
  const criteria = interpretQuery(query,birthdayPeople);
  assert.deepEqual(criteria.map(item=>item.label),['Aniversário · Setembro']);
  assert.deepEqual(filterCollaborators(birthdayPeople,criteria),birthdayPeople.slice(0,2));
 }
 for (const [index,name] of ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'].entries()) {
  const person = {...people[0], birthday:'2000-' + String(index+1).padStart(2,'0') + '-01'};
  assert.equal(filterCollaborators([person],interpretQuery('aniversariantes de '+name,[person])).length,1);
  assert.equal(filterCollaborators([person],interpretQuery('aniversariantes do mês '+(index+1),[person])).length,1);
 }
 for (const query of ['aniversariantes do mês 0','aniversariantes do mês 13','aniversariantes do mês 099',
  'aniversariantes do mês 9.5','aniversariantes do mês','aniversariantes de setembr','aniversariantes de 09/2026']) {
  assert.throws(()=>interpretQuery(query,birthdayPeople),/Informe o mês/);
 }
 // A month number without birthday intent retains the existing name/code search.
 assert.equal(interpretQuery('9',birthdayPeople)[0].key,'text');
});
test('legacy code never becomes registration and unrelated pages retain original routes',()=>{
 const legacy = collaboratorsFromDirectory({rows:[{kind:'colaborador',name:'A',notion_id:'a',code:'99'}],readyTypes:['colaborador']});
 assert.equal(legacy[0].registration,undefined);assert.equal(legacy[0].profileReady,false);
 const tree = hierarchy([
  {notion_id:'3b5bc6684d85801d96a2cb1d4355ad8a',title:'Pessoas',area:'COP'},
  {notion_id:'a',title:'Colaboradores',area:'Pessoas'},
  {notion_id:'b',title:'Colaboradores',area:'Documentação'}
 ]);
 assert.equal(isCollaboratorsPage(tree.map.get('a')),true);
 assert.equal(isCollaboratorsPage(tree.map.get('b')),false);
});
test('import includes only approved profile fields and rejects incomplete relations',()=>{
 const page = {id:'a',url:'https://notion.so/a',properties:{
  Colaborador:{type:'title',title:[]},'Matrícula':{number:0},'Aniversário':{date:{start:'1987-06-30'}},
  'E-mail':{email:'excluded'},'Observações':{rich_text:[{plain_text:'excluded'}]},
  '📂 Setor que gerencia':{relation:[{id:'sector'}]}
 }};
 const row=normalizeRecord(page,'colaborador');
 assert.equal(row.profile.registration,0);assert.equal(row.profile.birthday,'2000-06-30');
 assert.ok(!JSON.stringify(row).includes('excluded'));
 page.properties['📂 Setor que gerencia'].has_more=true;
 assert.throws(()=>normalizeRecord(page,'colaborador'),/Incomplete relation/);
});

class Element {
 constructor(tag){this.tag=tag;this.children=[];this.text='';this.attrs={};this.className='';this.value='';this.dataset={};}
 set textContent(value){this.text=String(value);this.children=[];}
 get textContent(){return this.text+this.children.map(child=>child.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.text='';this.children=children;}
 setAttribute(key,value){this.attrs[key]=value;}
 focus(){}
}
const find=(root,predicate)=>predicate(root)?root:root.children.map(child=>find(child,predicate)).find(Boolean);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function render(loader){globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_namespace,tag)=>{const element=new Element(tag);element.classList={add:name=>{element.className=name}};return element},addEventListener(){},removeEventListener(){}};return renderCollaborators({loadDirectory:loader,now:new Date('2026-11-17T15:00:00Z')});}

test('date dropdown changes month and year while keeping one selected month',async()=>{
 const root=render(async()=>data);await settle();
 const trigger=find(root,node=>node.className==='collaborators-period-trigger');
 const dropdown=find(root,node=>node.className==='collaborators-period-dropdown');
 const months=find(root,node=>node.className==='collaborators-period-months').children;
 const quarter=find(root,node=>node.className==='collaborators-period-quarter');
 assert.equal(trigger.attrs['aria-expanded'],'false');
 trigger.onclick();assert.equal(dropdown.hidden,false);
 months[0].onclick();assert.equal(dropdown.hidden,true);
 assert.equal(months.filter(node=>node.attrs['aria-pressed']==='true').length,1);
 assert.equal(months[0].attrs['aria-pressed'],'true');
 assert.equal(quarter.textContent,'1º trimestre de 2026');
 find(root,node=>node.attrs['aria-label']==='Próximo ano').onclick();
 assert.equal(trigger.textContent.includes('2027'),true);
 assert.equal(quarter.textContent,'1º trimestre de 2027');
});

test('indicator clicks filter the main gallery while preserving global counters',async()=>{
 const root=render(async()=>data);await settle();
 const gallery=find(root,node=>node.className==='collaborators-gallery');
 assert.equal(gallery.children.length,4);
 assert.ok(gallery.children[0].textContent.includes('ID 0'));
 assert.ok(gallery.children[0].textContent.includes('Gerencia'));
 assert.ok(!gallery.children[0].textContent.includes('Telefone'));
 const input=find(root,node=>node.type==='search'),form=find(root,node=>node.tag==='form');
 input.value='gerentes que trabalham em campo';form.onsubmit({preventDefault(){}});
 assert.equal(gallery.children.length,1);
 const metrics=find(root,node=>node.className==='collaborators-metrics');
 metrics.children[2].onclick();assert.equal(gallery.children.length,1);
 assert.equal(metrics.children[0].children[1].textContent,'4');
 find(root,node=>node.className==='collaborators-criteria').children[0].onclick();
 assert.equal(gallery.children.length,1);
 assert.equal(metrics.children[2].attrs['aria-pressed'],'true');
});
test('birthday search combines with the selected indicator filter',async()=>{
 const root=render(async()=>data);await settle();
 const input=find(root,node=>node.type==='search'),form=find(root,node=>node.tag==='form');
 const gallery=find(root,node=>node.className==='collaborators-gallery');
 const metrics=find(root,node=>node.className==='collaborators-metrics');
 input.value='junho ativos';input.oninput();
 assert.equal(gallery.children.length,1);assert.ok(gallery.textContent.includes('Ágata'));
 metrics.children[2].onclick();assert.equal(gallery.children.length,1);
 const birthdayChip=find(root,node=>node.attrs['aria-label']==='Remover critério Aniversário · Junho');
 birthdayChip.onclick();
 assert.equal(find(root,node=>node.className==='collaborators-criteria').children.length,1);
 assert.equal(metrics.children[0].children[1].textContent,'4');
 assert.equal(metrics.children[2].attrs['aria-pressed'],'true');
 input.value='setembro';input.oninput();
 assert.ok(gallery.textContent.includes('Nenhum colaborador corresponde'));
 input.value='mês';input.oninput();assert.equal(gallery.children.length,0);
 input.value='mês 7';input.oninput();assert.ok(gallery.textContent.includes('Bruno'));
 input.value='';input.oninput();assert.equal(gallery.children.length,1);
});
test('loading, failure, unpublished, legacy and published empty states remain distinct',async()=>{
 let calls=0;
 const root=render(async()=>{if(++calls===1)throw Error('Offline');return {rows:[],readyTypes:['colaborador']};});
 assert.ok(root.textContent.includes('Carregando'));await settle();assert.ok(root.textContent.includes('Offline'));
 await find(root,node=>node.textContent==='Tentar novamente').onclick();
 assert.ok(root.textContent.includes('Ainda não há colaboradores cadastrados'));
 const pending=render(async()=>({rows:[],readyTypes:[]}));await settle();
 assert.ok(pending.textContent.includes('primeira sincronização'));
 assert.ok(!pending.textContent.includes('Ainda não há colaboradores'));
 const legacy=render(async()=>({rows:[{notion_id:'a',kind:'colaborador',name:'Legacy'}],readyTypes:['colaborador']}));await settle();
 assert.equal(find(find(legacy,node=>node.className==='collaborators-metrics').children[7],node=>node.tag==='strong').textContent,'—');
});
