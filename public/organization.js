import {ORGANIZATIONS,organizationRows,organizationCriteria,filterOrganizations} from './organization-model.js';

const E = (tag,text,cls) => {const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
function card(row,conf) {
 const node=E('article',null,'collaborator-card'),heading=E('div',null,'collaborator-card-heading');
 heading.append(E('h3',row.name));
 if(row.code)heading.append(E('span',row.code,'collaborator-id'));
 const fields=E('dl');
 for(const [label,value] of [['Descrição',row.description],[conf.manager,row.manager.join(' · ')],[conf.related,row.related.join(' · ')],['Colaboradores',row.collaborators.join(' · ')]]) {
  if(!value)continue;
  const line=E('div');line.append(E('dt',label),E('dd',value));fields.append(line);
 }
 node.append(heading,fields);
 if(row.status){const status=E('span',row.status,'collaborator-status');status.setAttribute('data-status',row.status);node.append(status);}
 return node;
}
export function renderOrganization({kind,loadDirectory}) {
 const conf=ORGANIZATIONS[kind],plural=conf.title.toLocaleLowerCase('pt-BR');
 const root=E('section',null,`collaborators-page organization-page${kind==='departamento'?' people-departments-page':''}`);
 const heading=E('div',null,'collaborators-heading'),title=E('div');
 title.append(E('span','PESSOAS','eyebrow'),E('h1',conf.title));heading.append(title);
 const overview=E('section'),overviewTitle=E('div',null,'collaborators-section-title');
 overviewTitle.append(E('h2','Visão geral'),E('span','Todos os registros cadastrados'));
 const metrics=E('div',null,'collaborators-metrics organization-metrics'),notice=E('p','','collaborators-note');notice.setAttribute('role','status');
 const indicators=[['all','Total de '+plural],['Ativo','Ativos'],['Inativo','Inativos']],buttons=new Map(),values=new Map();
 let rows=[],criteria=[],selected='all',ready=false,shown=40,generation=0;
 function updateNotice(){
  if(!selected){notice.textContent='';return;}
  const count=selected==='all'?rows.length:rows.filter(row=>row.status===selected).length;
  notice.textContent=indicators.find(([key])=>key===selected)[1]+' · '+count+' '+(count===1?kind:plural)+'. A posição e os campos desta lista serão definidos na próxima revisão.';
 }
 for(const [key,label] of indicators){
  const button=E('button',null,'collaborators-metric'),value=E('strong','—');button.type='button';button.disabled=true;button.setAttribute('aria-pressed',String(key==='all'));
  if(key==='all')button.setAttribute('data-indicator','all');
  if(key!=='all')button.setAttribute('data-status',key);
  button.append(E('span',label),value);button.onclick=()=>{selected=key;shown=40;for(const [id,item] of buttons)item.setAttribute('aria-pressed',String(id===key));updateNotice();renderGallery();};
  buttons.set(key,button);values.set(key,value);metrics.append(button);
 }
 overview.append(overviewTitle,metrics,notice);
 const directory=E('section'),directoryTitle=E('div',null,'collaborators-section-title'),count=E('span');count.setAttribute('role','status');
 directoryTitle.append(E('h2',conf.title),count);
 const form=E('form',null,'collaborators-search');form.setAttribute('role','search');
 const input=E('input');input.type='search';input.placeholder=kind==='departamento'?'Ex.: departamentos ativos de operações':'Ex.: setores ativos de operações';input.setAttribute('aria-label','Buscar '+plural+' por intenção');
 const submit=E('button','Buscar'),clear=E('button','Limpar busca');submit.type='submit';clear.type='button';clear.hidden=true;form.append(input,submit,clear);
 const chips=E('div',null,'collaborators-criteria');chips.setAttribute('aria-label','Critérios da busca');
 const message=E('p','','collaborators-note');message.setAttribute('role','status');
 const gallery=E('div',null,'collaborators-gallery'),more=E('button','Mostrar mais','people-metrics-retry');more.type='button';more.hidden=true;
 const loadMessage=E('p','','collaborators-note'),retry=E('button','Tentar novamente','people-metrics-retry');loadMessage.setAttribute('role','status');retry.type='button';retry.hidden=true;
 directory.append(directoryTitle,form,chips,message,gallery,more);root.append(heading,overview,loadMessage,retry,directory);
 function renderGallery(){
  const base=selected==='all'?rows:rows.filter(row=>row.status===selected),matches=filterOrganizations(base,criteria);gallery.replaceChildren(...matches.slice(0,shown).map(row=>card(row,conf)));
  if(ready&&!matches.length)gallery.append(E('p',rows.length?'Nenhum registro corresponde aos critérios.':'Ainda não há '+plural+' cadastrados.','empty'));
  count.textContent=ready?matches.length+' de '+rows.length+' '+plural:'';more.hidden=matches.length<=shown;
  chips.replaceChildren();
  for(const criterion of criteria){const chip=E('button',criterion.label+' ×');chip.type='button';chip.setAttribute('aria-label','Remover critério '+criterion.label);chip.onclick=()=>{criteria=criteria.filter(item=>item!==criterion);shown=40;input.value='';message.textContent='';renderGallery();};chips.append(chip);}
  clear.hidden=!criteria.length&&!input.value;
 }
 function search(){
  try{criteria=organizationCriteria(input.value,rows,kind);shown=40;message.textContent='';renderGallery();}
  catch(error){criteria=[];chips.replaceChildren();gallery.replaceChildren();more.hidden=true;count.textContent='';message.textContent=error.message;}
  clear.hidden=!criteria.length&&!input.value;
 }
 input.oninput=search;form.onsubmit=event=>{event.preventDefault();search();};
 clear.onclick=()=>{input.value='';search();input.focus();};more.onclick=()=>{shown+=40;renderGallery();};
 async function load(){
  const turn=++generation;ready=false;root.setAttribute('aria-busy','true');retry.hidden=true;input.disabled=true;submit.disabled=true;
  for(const [key,button] of buttons){button.disabled=true;values.get(key).textContent='—';}
  loadMessage.textContent='Carregando '+plural+'…';
  try{
   const data=await loadDirectory();if(turn!==generation)return;
   rows=organizationRows(data,kind);
   if(!data.readyTypes.includes(kind)){loadMessage.textContent='Os registros de '+plural+' ainda aguardam a primeira sincronização.';retry.hidden=false;return;}
   ready=true;input.disabled=false;submit.disabled=false;
   const notes=[];
   if(rows.some(row=>!row.profileReady))notes.push('Os vínculos dos cards aguardam a atualização da sincronização.');
   if(rows.some(row=>row.relationsPending))notes.push('Alguns registros vinculados ainda aguardam sincronização.');
   if(data.publishedAt?.[kind])notes.push('Última cópia em '+new Date(data.publishedAt[kind]).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}));
   loadMessage.textContent=notes.join(' ');
   for(const [key,button] of buttons){button.disabled=false;values.get(key).textContent=String(key==='all'?rows.length:rows.filter(row=>row.status===key).length);}
   updateNotice();search();
  }catch(error){loadMessage.textContent=error.message||'Não foi possível carregar os registros.';retry.hidden=false;}
  finally{if(turn===generation)root.setAttribute('aria-busy','false');}
 }
 retry.onclick=load;void load();return root;
}
