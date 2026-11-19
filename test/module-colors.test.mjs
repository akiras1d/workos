import test from 'node:test';
import assert from 'node:assert/strict';
import {hierarchy} from '../public/model.js';
import {moduleColorContext,notionAccent} from '../public/module-colors.js';

test('Notion labels map to every current module palette',()=>{
 for(const [label,color]of [['🟣 Roxo','purple'],['🔴 Vermelho','red'],['🔵 Azul','blue'],['🟢 Verde','green'],['⚫ Cinza','gray'],['🟡 Amarelo','yellow'],['🟤 Marrom','brown']])assert.equal(notionAccent(label),color);
 assert.equal(notionAccent(null),null);assert.equal(notionAccent('Outra'),null);
});
test('module descendants inherit their module; nested modules start distinct scopes',()=>{
 const {map}=hierarchy([
  {notion_id:'3b5bc668-4d85-801d-96a2-cb1d4355ad8a',title:'Pessoas',area:'COP',color:'🟣 Roxo'},
  {notion_id:'colaboradores',title:'Colaboradores',area:'Pessoas',color:'🟣 Roxo'},
  {notion_id:'3b5bc668-4d85-8028-b8e3-c48ff0f0f076',title:'Documentação',area:'COP',color:'🟢 Verde'},
  {notion_id:'3d0bc668-4d85-8079-ab4a-d58e13856068',title:'Suporte',area:'Documentação',color:'🟣 Roxo'},
  {notion_id:'guia',title:'Guia',parent_ids:['3d0bc668-4d85-8079-ab4a-d58e13856068'],color:'🟡 Amarelo'},
  {notion_id:'3c0bc668-4d85-8023-9c84-f64dd1383775',title:'Comercial',area:'COP',color:'🟤 Marrom'},
  {notion_id:'comercialdocs',title:'Comercial',area:'Documentação',color:'🟤 Marrom'}
 ]);
 assert.equal(moduleColorContext(map.get('colaboradores')).color,'purple');
 assert.deepEqual(moduleColorContext(map.get('guia')),{id:'3d0bc6684d858079ab4ad58e13856068',color:'purple',label:'Suporte'});
 assert.equal(moduleColorContext(map.get('3c0bc6684d8580239c84f64dd1383775')).color,'brown');
 assert.equal(moduleColorContext(map.get('comercialdocs')).color,'green');
 assert.equal(moduleColorContext(null),null);
});
test('unrecognized child color inherits its ancestor without affecting navigation',()=>{
 const parent={id:'a',title:'Operações',color:'🔴 Vermelho',parent:null};
 assert.equal(moduleColorContext({id:'b',color:'Desconhecida',parent}).color,'red');
 assert.equal(moduleColorContext({id:'c',color:null,parent:null}),null);
});
