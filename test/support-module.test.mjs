import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleDefinition,descendants} from '../public/modules.js';

test('support documentation sector is rendered as its own module',()=>{
 const support={id:'support',notion_id:'3d0bc668-4d85-8079-ab4a-d58e13856068',title:'Suporte',children:[]};
 const definition=moduleDefinition(support);
 assert.equal(definition.name,'Suporte');
 assert.equal(definition.section,'Rotinas e referências do suporte');
 assert.equal(definition.icon,'support');
});

test('support module search remains scoped to its own descendants',()=>{
 const guide={id:'guide',title:'Guia de suporte',children:[]};
 const tips={id:'tips',title:'Dicas úteis',children:[]};
 const support={id:'support',children:[guide,tips]};
 assert.deepEqual(descendants(support),[guide,tips]);
});
