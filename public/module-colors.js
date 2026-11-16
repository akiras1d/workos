import {ancestors,fold} from './model.js';

const notionColors={roxo:'purple',vermelho:'red',azul:'blue',verde:'green',cinza:'gray',amarelo:'yellow',marrom:'brown',laranja:'orange',rosa:'pink',creme:'cream'};
export function notionAccent(value){
 const word=fold(value).replace(/[^a-z]+/g,' ').trim();
 return notionColors[word]??null;
}

// Repeated colors within a module share its override. A new color starts a
// separate scope, including documentation sectors, identified by page ID.
export function moduleColorContext(node){
 let context=null;
 for(const page of ancestors(node)){
  const color=notionAccent(page.color);
  if(color&&color!==context?.color)context={id:page.id,color,label:page.title||'Módulo'};
 }
 return context;
}
