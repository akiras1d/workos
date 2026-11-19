import {ancestors,fold} from './model.js';
import {moduleDefinition} from './modules.js';

const notionColors={roxo:'purple',vermelho:'red',azul:'blue',verde:'green',cinza:'gray',amarelo:'yellow',marrom:'brown',laranja:'orange',rosa:'pink',creme:'cream'};
export function notionAccent(value){
 const word=fold(value).replace(/[^a-z]+/g,' ').trim();
 return notionColors[word]??null;
}

// A recognized module owns the identity of every page below it. Nested modules
// start a new scope, while ordinary subpage colors never replace their module.
export function moduleColorContext(node){
 let context=null,fallback=null;
 for(const page of ancestors(node)){
  const color=notionAccent(page.color);
  if(moduleDefinition(page)){if(color)context={id:page.id,color,label:page.title||'Módulo'};continue;}
  if(!context&&color&&color!==fallback?.color)fallback={id:page.id,color,label:page.title||'Módulo'};
 }
 return context??fallback;
}
