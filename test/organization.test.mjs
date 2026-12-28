import test from 'node:test';
import assert from 'node:assert/strict';
import {organizationRows,organizationCriteria,filterOrganizations,organizationKind} from '../public/organization-model.js';
import {renderOrganization} from '../public/organization.js';
import {normalizeRecord} from '../supabase/workos-directory-sync.mjs';
import {hierarchy} from '../public/model.js';

const data={readyTypes:['departamento','setor','colaborador'],rows:[
 {kind:'colaborador',notion_id:'p',name:'Ágata Silva'},
 {kind:'departamento',notion_id:'d',name:'Operações',subtitle:'Atendimento e redes',code:'DEP-1',status:'Ativo',profile:{version:1,manager_ids:['p'],sector_ids:['s'],collaborator_ids:['p']}},
 {kind:'departamento',notion_id:'e',name:'Comercial',status:'Inativo',profile:{version:1}},
 {kind:'setor',notion_id:'s',name:'Suporte',code:'SET-1',status:'Ativo',profile:{version:1,manager_ids:['p'],department_ids:['d'],collaborator_ids:['p']}},
 {kind:'setor',notion_id:'t',name:'Redes',status:'Inativo',profile:{version:1,department_ids:['d']}}
]};
test('organization cards resolve typed relations and sector description from its department',()=>{
 const rows=organizationRows(data,'setor');
 assert.equal(rows[1].description,'Atendimento e redes');assert.deepEqual(rows[1].manager,['Ágata Silva']);
 assert.deepEqual(organizationRows(data,'departamento')[1].related,['Suporte']);
 assert.equal(organizationRows({readyTypes:['setor'],rows:[data.rows[3]]},'setor')[0].relationsPending,true);
});
test('live queries combine status, related department and partial text with removable criteria',()=>{
 const rows=organizationRows(data,'setor'),criteria=organizationCriteria('setores ativos do departamento operações',rows,'setor');
 assert.equal(criteria.length,2);assert.equal(filterOrganizations(rows,criteria)[0].name,'Suporte');
 assert.equal(filterOrganizations(rows,criteria.slice(1)).length,2);
 assert.equal(filterOrganizations(rows,organizationCriteria('inativos',rows,'setor'))[0].name,'Redes');
 for(const q of ['agata','responsável Ágata Silva','SET-1','sup'])assert.equal(filterOrganizations(rows,organizationCriteria(q,rows,'setor'))[0].name,'Suporte');
 assert.equal(filterOrganizations(rows,organizationCriteria('',rows,'setor')).length,2);
 assert.throws(()=>organizationCriteria('não ativos',rows,'setor'),/afirmativa/);
});
test('dedicated routes only apply to organizational pages inside Pessoas',()=>{
 const tree=hierarchy([{notion_id:'3b5bc6684d85801d96a2cb1d4355ad8a',title:'Pessoas',parent_ids:[]},{notion_id:'aaaa',title:'Setores',parent_ids:['3b5bc6684d85801d96a2cb1d4355ad8a']},{notion_id:'bbbb',title:'Departamentos',parent_ids:[]}]);
 assert.equal(organizationKind(tree.map.get('aaaa')),'setor');assert.equal(organizationKind(tree.map.get('bbbb')),null);
});
test('sync includes organizational fields only and rejects truncated relations',()=>{
 const page={id:'x',properties:{Nome:{type:'title',title:[{plain_text:'Suporte'}]},Responsável:{relation:[{id:'p'}]},Departamento:{relation:[{id:'d'}]},'👥 Colaboradores':{relation:[{id:'p'}]},'🌐 Equipamentos':{relation:[{id:'private'}]}}};
 const profile=normalizeRecord(page,'setor').profile;
 assert.deepEqual(profile,{version:1,manager_ids:['p'],collaborator_ids:['p'],department_ids:['d']});
 page.properties.Departamento.has_more=true;assert.throws(()=>normalizeRecord(page,'setor'),/Incomplete relation/);
 const dept=normalizeRecord({properties:{Nome:{type:'title',title:[]},Gestor:{relation:[{id:'p'}]},'📂 Setores':{relation:[{id:'s'}]}}},'departamento');
 assert.deepEqual(dept.profile.sector_ids,['s']);assert.deepEqual(dept.profile.manager_ids,['p']);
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
const find=(root,p)=>p(root)?root:root.children.map(child=>find(child,p)).find(Boolean);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function render(kind,loader=async()=>data){globalThis.document={createElement:tag=>new Element(tag)};return renderOrganization({kind,loadDirectory:loader});}
for(const kind of ['departamento','setor'])test(kind+' combines indicator and search filters while preserving global metrics',async()=>{
 const root=render(kind);await settle();
 const gallery=find(root,n=>n.className==='collaborators-gallery'),input=find(root,n=>n.type==='search'),metrics=find(root,n=>n.className.includes('organization-metrics'));
 assert.equal(gallery.children.length,2);
 input.value='ativos';input.oninput();assert.equal(gallery.children.length,1);
 metrics.children[2].onclick();assert.equal(gallery.children.length,1);assert.equal(metrics.children[0].children[1].textContent,'2');
 find(root,n=>n.className==='collaborators-criteria').children[0].onclick();assert.equal(gallery.children.length,1);assert.equal(metrics.children[2].attrs['aria-pressed'],'true');
 input.value='zzzz';input.oninput();assert.match(gallery.textContent,/Nenhum registro/);
 input.value='';input.oninput();assert.equal(gallery.children.length,1);
});
test('organization cards use distinct web layouts and preserve the PWA layout',async()=>{
 const departments=render('departamento');await settle();
 const departmentGallery=find(departments,n=>n.className==='collaborators-gallery');
 assert.equal(departmentGallery.children.length,2);
 assert.match(departmentGallery.children[1].className,/department-card/);
 assert.match(departmentGallery.children[1].textContent,/Operações.*Ágata Silva.*Suporte.*Ativo/);
 const departmentButton=find(departmentGallery.children[1],n=>n.className==='sector-card-collaborators');
 const departmentPanel=find(departmentGallery.children[1],n=>n.className==='sector-card-collaborators-panel');
 departmentButton.onclick();assert.equal(departmentPanel.inert,false);assert.match(departmentPanel.textContent,/Ágata Silva/);
 departmentButton.onclick();assert.equal(departmentPanel.inert,true);
 const sectors=render('setor');await settle();
 const sectorGallery=find(sectors,n=>n.className==='collaborators-gallery');
 assert.match(sectorGallery.children[1].className,/sector-card/);
 assert.equal(sectorGallery.children[1].children[0].textContent,'1');
 assert.equal(sectorGallery.children[1].children[0].attrs['aria-label'],'ID SET-1');
 assert.match(sectorGallery.children[1].textContent,/Suporte.*Ágata Silva.*Operações.*Ativo/);
 assert.doesNotMatch(sectorGallery.children[1].textContent,/PESSOAS \/ SETORES/);
 assert.match(sectorGallery.children[1].textContent,/Colaboradores/);
 const button=find(sectorGallery.children[1],n=>n.className==='sector-card-collaborators');
 const panel=find(sectorGallery.children[1],n=>n.className==='sector-card-collaborators-panel');
 assert.equal(button.tag,'button');assert.equal(button.attrs['aria-expanded'],'false');assert.equal(panel.attrs['aria-hidden'],'true');assert.equal(panel.inert,true);
 button.onclick();assert.equal(button.attrs['aria-expanded'],'true');assert.equal(panel.attrs['aria-hidden'],'false');assert.equal(panel.inert,false);assert.match(panel.textContent,/Ágata Silva/);
 button.onkeydown({key:'Escape'});assert.equal(button.attrs['aria-expanded'],'false');assert.equal(panel.attrs['aria-hidden'],'true');assert.equal(panel.inert,true);
 button.onclick();assert.equal(button.attrs['aria-expanded'],'true');button.onclick();assert.equal(panel.attrs['aria-hidden'],'true');
 const emptyPanel=find(sectorGallery.children[0],n=>n.className==='sector-card-collaborators-panel');
 assert.match(emptyPanel.textContent,/Nenhum colaborador vinculado/);
 const pwaDepartments=render('departamento');
 document.documentElement={classList:{contains:token=>token==='pwa-mode'}};await settle();
 const pwaGallery=find(pwaDepartments,n=>n.className==='collaborators-gallery');
 assert.equal(pwaGallery.children[0].className,'collaborator-card');
 const pwaSectors=render('setor');
 document.documentElement={classList:{contains:token=>token==='pwa-mode'}};await settle();
 const pwaSectorGallery=find(pwaSectors,n=>n.className==='collaborators-gallery');
 assert.equal(pwaSectorGallery.children[0].className,'collaborator-card');
});
test('sector card displays only the numeric suffix of an ID code',async()=>{
 const rows=[{kind:'setor',notion_id:'id19',name:'Atendimento',code:'ID 19',profile:{version:1}}];
 const root=render('setor',async()=>({readyTypes:['setor'],rows}));await settle();
 const gallery=find(root,n=>n.className==='collaborators-gallery');
 assert.equal(gallery.children[0].children[0].textContent,'19');
 assert.equal(organizationRows({readyTypes:['setor'],rows},'setor')[0].code,'ID 19');
});
test('SAC is displayed as Sac in department cards',async()=>{
 const sac={kind:'departamento',notion_id:'sac',name:'SAC',status:'Ativo',profile:{version:1}};
 const root=render('departamento',async()=>({readyTypes:['departamento'],rows:[sac]}));await settle();
 const gallery=find(root,n=>n.className==='collaborators-gallery');
 assert.equal(gallery.children[0].children[0].textContent,'Sac');
 assert.equal(organizationRows({readyTypes:['departamento'],rows:[sac]},'departamento')[0].name,'SAC');
});
test('loading, pending, retry, empty, legacy and pagination remain distinct',async()=>{
 let calls=0;const root=render('setor',async()=>{if(++calls===1)throw Error('Offline');return {rows:[],readyTypes:['setor']};});await settle();
 assert.match(root.textContent,/Offline/);await find(root,n=>n.text==='Tentar novamente').onclick();assert.match(root.textContent,/Ainda não há setores cadastrados/);
 const pending=render('departamento',async()=>({rows:[],readyTypes:[]}));await settle();assert.match(pending.textContent,/primeira sincronização/);assert.equal(find(pending,n=>n.type==='search').disabled,true);
 const legacy=render('setor',async()=>({rows:[{kind:'setor',notion_id:'a',name:'Suporte'}],readyTypes:['setor']}));await settle();assert.match(legacy.textContent,/vínculos dos cards aguardam/);
 const many=render('setor',async()=>({rows:Array.from({length:45},(_,i)=>({kind:'setor',notion_id:String(i),name:'Setor '+i,profile:{version:1}})),readyTypes:['setor']}));await settle();
 const gallery=find(many,n=>n.className==='collaborators-gallery');assert.equal(gallery.children.length,40);find(many,n=>n.text==='Mostrar mais').onclick();assert.equal(gallery.children.length,45);
});
