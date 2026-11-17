import test from 'node:test';
import assert from 'node:assert/strict';
import {directoryTotals,renderPeopleMetrics} from '../public/people-metrics.js';

test('totals include every status and count records instead of navigation pages',()=>{
 const data={readyTypes:['colaborador','setor','departamento'],rows:[
  {kind:'colaborador',status:'Ativo'},{kind:'colaborador',status:'Desligado'},
  {kind:'colaborador',status:'Férias'},{kind:'colaborador',status:null},
  {kind:'departamento',status:'Inativo'},{kind:'setor',status:'Ativo'},
  {kind:'setor',status:'Inativo'},{kind:'outro'}
 ]};
 assert.deepEqual(directoryTotals(data),{colaborador:4,departamento:1,setor:2});
});
test('unpublished sources stay unknown; published empty sources display zero',()=>{
 assert.deepEqual(directoryTotals({rows:[],readyTypes:['setor']}),{colaborador:null,departamento:null,setor:0});
 assert.throws(()=>directoryTotals({}),/Invalid directory/);
});
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.text='';this.attrs={};}
 set textContent(value){this.text=value;this.children=[];}
 get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
 append(...children){this.children.push(...children);}
 setAttribute(key,value){this.attrs[key]=value;}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('loading and failures never appear as zero; retry recovers totals',async()=>{
 globalThis.document={createElement:tag=>new Element(tag)};
 let reads=0,resolve;const section=renderPeopleMetrics(()=>{reads++;if(reads===1)return new Promise(r=>resolve=r);return Promise.resolve({rows:[],readyTypes:['colaborador','setor','departamento']});});
 assert.equal(section.attrs['aria-busy'],'true');assert.ok(section.textContent.includes('Carregando'));
 resolve({});await settle();assert.equal(section.attrs['aria-busy'],'false');assert.ok(section.textContent.includes('Indisponível'));assert.ok(!section.textContent.includes('Total cadastrado'));
 const retry=section.children.find(n=>n.tag==='button');assert.equal(retry.hidden,false);await retry.onclick();
 assert.equal(section.children[0].children.filter(card=>card.children[1].textContent==='0').length,3);assert.equal(retry.hidden,true);
});
test('one pending source does not hide totals from the other sources',async()=>{
 globalThis.document={createElement:tag=>new Element(tag)};
 const section=renderPeopleMetrics(async()=>({rows:[{kind:'colaborador',status:'Desligado'}],readyTypes:['colaborador','departamento']}));
 await settle();const cards=section.children[0].children;
 assert.equal(cards[0].children[1].textContent,'1');assert.equal(cards[1].children[1].textContent,'0');assert.equal(cards[2].children[1].textContent,'—');assert.ok(cards[2].textContent.includes('Aguardando sincronização'));
});
