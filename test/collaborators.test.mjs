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
test('semesters include June and July boundaries, leap birthdays, and all statuses',()=>{
 assert.deepEqual(indicatorRows(people,'birthday',6).map(person=>person.name),['Ágata','Daniela']);
 assert.deepEqual(indicatorRows(people,'birthday',7).map(person=>person.name),['Bruno']);
 assert.equal(indicatorRows([{birthday:'2000-02-31'}],'birthday',1).length,0);
});
test('dynamic fields, accents and unsupported operators are explicit',()=>{
 assert.equal(filterCollaborators(people,interpretQuery('AGATA',people)).length,1);
 assert.equal(filterCollaborators(people,interpretQuery('em férias',people))[0].name,'Bruno');
 assert.equal(filterCollaborators(people,interpretQuery('Infraestrutura',people)).length,2);
 assert.throws(()=>interpretQuery('não trabalham em campo',people),/afirmativa/);
 assert.equal(filterCollaborators(people,interpretQuery('ninguém',people)).length,0);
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
 constructor(tag){this.tag=tag;this.children=[];this.text='';this.attrs={};this.className='';this.value='';}
 set textContent(value){this.text=String(value);this.children=[];}
 get textContent(){return this.text+this.children.map(child=>child.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.text='';this.children=children;}
 setAttribute(key,value){this.attrs[key]=value;}
 focus(){}
}
const find=(root,predicate)=>predicate(root)?root:root.children.map(child=>find(child,predicate)).find(Boolean);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function render(loader){globalThis.document={createElement:tag=>new Element(tag)};return renderCollaborators({loadDirectory:loader,now:new Date('2026-11-17T15:00:00Z')});}

test('UI clicks keep gallery and counters independent; empty card fields stay hidden',async()=>{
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
 assert.equal(gallery.children.length,2);
 assert.equal(metrics.children[2].attrs['aria-pressed'],'true');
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
 assert.equal(find(legacy,node=>node.className==='collaborators-metrics').children[7].children[1].textContent,'—');
});
