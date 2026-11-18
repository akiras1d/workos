import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCriteria,filterEquipment} from '../public/equipment.js';

const rows=[
 {name:'FIT-JC2',code:'AP-01',location:'Cascavel - PR',pop:'POP - RUBIÁCEA',model:'Loco M5',manufacturer:'Ubiquiti',status:'Em operação',type:'Access Point',ip:'',mac:'',sector:'',department:'',responsible:''},
 {name:'OLT Indaiá',code:'OLT-02',location:'Indaiá',pop:'POP - MXB',model:'AN5516',manufacturer:'FiberHome',status:'Em manutenção',type:'OLT',ip:'',mac:'',sector:'',department:'',responsible:''}
];
const names=(query,field='')=>filterEquipment(rows,equipmentCriteria(query,rows,field)).map(row=>row.name);

test('equipment search understands name, city or location, model, brand and status',()=>{
 assert.deepEqual(names('nome FIT-JC2'),['FIT-JC2']);
 assert.deepEqual(names('cidade Cascavel'),['FIT-JC2']);
 assert.deepEqual(names('localização Indaiá'),['OLT Indaiá']);
 assert.deepEqual(names('modelo Loco M5'),['FIT-JC2']);
 assert.deepEqual(names('marca Ubiquiti'),['FIT-JC2']);
 assert.deepEqual(names('status em manutenção'),['OLT Indaiá']);
 assert.deepEqual(names('Ubiquiti Loco M5 em operação'),['FIT-JC2']);
});

test('equipment search accepts partial values without requiring field words',()=>{
 assert.deepEqual(names('cascavel'),['FIT-JC2']);
 assert.deepEqual(names('loco'),['FIT-JC2']);
 assert.deepEqual(names('operacao'),['FIT-JC2']);
});

test('equipment search filters by related POP alone or combined with other fields',()=>{
 assert.deepEqual(names('POP Rubiácea'),['FIT-JC2']);
 assert.deepEqual(names('rubiacea'),['FIT-JC2']);
 assert.deepEqual(names('POP MXB'),['OLT Indaiá']);
 assert.deepEqual(names('POP Rubiácea Ubiquiti em operação'),['FIT-JC2']);
});

test('filter list scopes the query to POP, model, brand or type',()=>{
 assert.deepEqual(names('Rubiácea','pop'),['FIT-JC2']);
 assert.deepEqual(names('Loco','model'),['FIT-JC2']);
 assert.deepEqual(names('Ubiquiti','manufacturer'),['FIT-JC2']);
 assert.deepEqual(names('OLT','type'),['OLT Indaiá']);
 assert.deepEqual(names('Ubiquiti','model'),[]);
 assert.deepEqual(names('','pop'),rows.map(row=>row.name));
});
