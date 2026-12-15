import test from 'node:test';
import assert from 'node:assert/strict';
import {operationPageKind,operationRows,operationCriteria,filterOperations} from '../public/operations-model.js';
import {normalizeRecord} from '../supabase/workos-directory-sync.mjs';

const operations={id:'op',notion_id:'3b5bc668-4d85-8040-9414-c7fd07db3d7f',title:'Operações',parent:null};
const occurrencePage={id:'occ-page',title:'Ocorrências',parent:operations};
const taskPage={id:'task-page',title:'Tarefas',parent:operations};
test('dedicated operation routes require the Operações ancestry',()=>{assert.equal(operationPageKind(occurrencePage),'ocorrencia');assert.equal(operationPageKind(taskPage),'tarefa');assert.equal(operationPageKind({title:'Tarefas',parent:null}),null);});

const data={readyTypes:['ocorrencia','tarefa'],rows:[
 {kind:'colaborador',notion_id:'person',name:'Ana'},
 {kind:'departamento',notion_id:'department',name:'Operações'},
 {kind:'setor',notion_id:'sector',name:'NOC'},
 {kind:'equipamento',notion_id:'equipment',name:'OLT Indaiá'},
 {kind:'ocorrencia',notion_id:'occ',name:'Rompimento de fibra',status:'Aberta',profile:{version:1,priority:'Crítica',category:'Rede',origin:'NOC',responsible_ids:['person'],department_ids:['department'],sector_ids:['sector'],equipment_ids:['equipment']}},
 {kind:'tarefa',notion_id:'task',name:'Realizar reparo',status:'Em andamento',profile:{version:1,priority:'Alta',category:'Manutenção',description:'Reparar cabo',responsible_ids:['person'],occurrence_ids:['occ']}}
]};
test('operation cards resolve relations and semantic search combines all fields',()=>{const occurrences=operationRows(data,'ocorrencia'),tasks=operationRows(data,'tarefa');assert.deepEqual(occurrences[0].responsible,['Ana']);assert.deepEqual(occurrences[0].equipment,['OLT Indaiá']);assert.deepEqual(tasks[0].occurrences,['Rompimento de fibra']);assert.deepEqual(filterOperations(occurrences,operationCriteria('rede crítica Ana OLT',occurrences)).map(row=>row.name),['Rompimento de fibra']);assert.deepEqual(filterOperations(tasks,operationCriteria('manutenção reparo',tasks)).map(row=>row.name),['Realizar reparo']);assert.deepEqual(filterOperations(tasks,operationCriteria('Ana',tasks,'responsible')).map(row=>row.name),['Realizar reparo']);});
test('occurrence task popover receives related task metadata',()=>{const linked=structuredClone(data);linked.rows.find(row=>row.kind==='ocorrencia').profile.task_ids=['task'];const tasks=operationRows(linked,'ocorrencia')[0].relatedTasks;assert.equal(tasks.length,1);assert.equal(tasks[0].name,'Realizar reparo');assert.equal(tasks[0].status,'Em andamento');assert.deepEqual(tasks[0].responsible,['Ana']);});

test('sync imports the approved occurrence and task fields with complete relations',()=>{
 const relation=id=>({type:'relation',relation:[{id}],has_more:false});
 const occurrence=normalizeRecord({id:'occ',url:'https://notion.so/occ',last_edited_time:'2026-11-19',properties:{Título:{type:'title',title:[{plain_text:'Falha de energia'}]},Status:{status:{name:'Aberta'}},Prioridade:{status:{name:'Crítica'}},Tipo:{select:{name:'Energia'}},Impacto:{select:{name:'Alto'}},Origem:{select:{name:'NOC'}},Responsável:relation('person'),'🏬  Departamentos':relation('department'),Setores:relation('sector'),'Equipamento envolvido':relation('equipment'),'📋 Tarefas':relation('task'),'Data de Abertura':{created_time:'2026-11-19T10:00:00Z'}}},'ocorrencia');
 assert.equal(occurrence.profile.category,'Energia');assert.equal(occurrence.profile.impact,'Alto');assert.deepEqual(occurrence.profile.task_ids,['task']);
 const task=normalizeRecord({id:'task',url:'https://notion.so/task',last_edited_time:'2026-11-19',properties:{Título:{type:'title',title:[{plain_text:'Verificar energia'}]},Status:{status:{name:'Não iniciada'}},Prioridade:{select:{name:'Alta'}},Categoria:{select:{name:'Operacional'}},Descrição:{rich_text:[{plain_text:'Inspecionar POP'}]},Responsável:relation('person'),Departamentos:relation('department'),Setor:relation('sector'),Equipamentos:relation('equipment'),Ocorrências:relation('occ')}},'tarefa');
 assert.equal(task.subtitle,'Inspecionar POP');assert.equal(task.profile.priority,'Alta');assert.deepEqual(task.profile.occurrence_ids,['occ']);
});
