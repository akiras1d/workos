import test from 'node:test';import assert from 'node:assert/strict';
import {visiblePages,homeModules} from '../public/settings-visibility.js';
const settings='3b5bc668-4d85-801f-977d-d14d2be5eb63';
const rows=[{notion_id:settings,title:'Configurações',area:'COP'},{notion_id:'a',title:'Recursos',area:'Configurações'},{notion_id:'b',title:'Referência',parent_ids:['a']},{notion_id:'c',title:'Pessoas',area:'COP'}];
test('owner sees settings in navigation, never as a home card',()=>{assert.equal(visiblePages(rows,'nickeduardo2007@gmail.com').length,4);assert.equal(homeModules([rows[0],rows[3]]).length,1);assert.equal(homeModules([rows[0],rows[3]])[0].title,'Pessoas');});
test('other accounts and unknown identity cannot see settings or descendants',()=>{for(const email of ['outro@example.com','',undefined,'nickeduardo2007@gmail.com.evil'])assert.deepEqual(visiblePages(rows,email).map(r=>r.notion_id),['c']);});
test('owner matching is case insensitive and stable IDs survive renaming',()=>{assert.equal(visiblePages(rows,'NICKEDUARDO2007@GMAIL.COM').length,4);assert.equal(homeModules([{...rows[0],title:'Administração'}]).length,0);});
