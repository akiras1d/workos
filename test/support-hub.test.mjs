import test from 'node:test';
import assert from 'node:assert/strict';
import {isAttendanceHub,attendancePages} from '../public/support.js';

test('attendance hub is selected only by its stable Notion id',()=>{
 assert.equal(isAttendanceHub({notion_id:'3d5bc668-4d85-8074-9fda-eb66f3b90382'}),true);
 assert.equal(isAttendanceHub({notion_id:'other',title:'Atendimento'}),false);
});

test('attendance cards follow Portuguese alphabetical order without mutating the tree',()=>{
 const children=[{title:'Troca de Plano'},{title:'Casa Protegida'},{title:'Atendimento novo para suporte'}];
 assert.deepEqual(attendancePages({children}).map(page=>page.title),['Atendimento novo para suporte','Casa Protegida','Troca de Plano']);
 assert.equal(children[0].title,'Troca de Plano');
});
