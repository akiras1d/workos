import test from 'node:test';
import assert from 'node:assert/strict';
import {hierarchy} from '../public/model.js';
import {moduleColorContext,notionAccent} from '../public/module-colors.js';

test('Notion labels map to every current module palette',()=>{
 for(const [label,color]of [['🟣 Roxo','purple'],['🔴 Vermelho','red'],['🔵 Azul','blue'],['🟢 Verde','green'],['⚫ Cinza','gray'],['🟡 Amarelo','yellow'],['🟤 Marrom','brown']])assert.equal(notionAccent(label),color);
 assert.equal(notionAccent(null),null);assert.equal(notionAccent('Outra'),null);
});
test('module descendants share overrides; documentation sectors keep distinct scopes',()=>{
 const {map}=hierarchy([
  {notion_id:'pessoas',title:'Pessoas',area:'COP',color:'🟣 Roxo'},
  {notion_id:'colaboradores',title:'Colaboradores',area:'Pessoas',color:'🟣 Roxo'},
  {notion_id:'docs',title:'Documentação',area:'COP',color:'🟢 Verde'},
  {notion_id:'suporte',title:'Suporte',area:'Documentação',color:'🟣 Roxo'},
  {notion_id:'guia',title:'Guia',parent_ids:['suporte'],color:null},
  {notion_id:'comercial',title:'Comercial',area:'COP',color:'🟤 Marrom'},
  {notion_id:'comercialdocs',title:'Comercial',area:'Documentação',color:'🟤 Marrom'}
 ]);
 assert.deepEqual(moduleColorContext(map.get('colaboradores')),{id:'pessoas',color:'purple',label:'Pessoas'});
 assert.deepEqual(moduleColorContext(map.get('guia')),{id:'suporte',color:'purple',label:'Suporte'});
 assert.equal(moduleColorContext(map.get('comercial')).id,'comercial');
 assert.equal(moduleColorContext(map.get('comercialdocs')).id,'comercialdocs');
 assert.equal(moduleColorContext(null),null);
});
test('unrecognized child color inherits its ancestor without affecting navigation',()=>{
 const parent={id:'a',title:'Operações',color:'🔴 Vermelho',parent:null};
 assert.equal(moduleColorContext({id:'b',color:'Desconhecida',parent}).color,'red');
 assert.equal(moduleColorContext({id:'c',color:null,parent:null}),null);
});
