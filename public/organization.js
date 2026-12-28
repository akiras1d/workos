import {ORGANIZATIONS,organizationRows,organizationCriteria,filterOrganizations} from './organization-model.js';

const E = (tag,text,cls) => {const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
const departmentIcon={manager:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></svg>',related:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/></svg>'};
function collaboratorsDropdown(row,node) {
 const footer=E('div',null,'sector-card-footer');
 const collaborators=E('button',null,'sector-card-collaborators');collaborators.type='button';
 collaborators.append(E('span','Colaboradores','sector-card-collaborators-label'));
 const panel=E('div',null,'sector-card-collaborators-panel');
 panel.id='sector-collaborators-'+String(row.id).replace(/[^a-zA-Z0-9_-]/g,'');panel.inert=true;
 panel.setAttribute('aria-hidden','true');node.setAttribute('data-dropdown-open','false');
 collaborators.setAttribute('aria-controls',panel.id);collaborators.setAttribute('aria-expanded','false');
 let open=false;
 const setOpen=value=>{open=value;panel.inert=!open;panel.setAttribute('aria-hidden',String(!open));collaborators.setAttribute('aria-expanded',String(open));node.setAttribute('data-dropdown-open',String(open));};
 collaborators.onclick=()=>setOpen(!open);
 const closeOnEscape=event=>{if(event.key==='Escape'){setOpen(false);collaborators.focus();}};
 collaborators.onkeydown=closeOnEscape;panel.onkeydown=closeOnEscape;
 if(row.collaborators.length){const list=E('ul');for(const person of row.collaborators)list.append(E('li',person));panel.append(list);}
 else panel.append(E('p','Nenhum colaborador vinculado.'));
 footer.append(collaborators,panel);
 return footer;
}
function departmentCard(row,conf) {
 const node=E('article',null,'collaborator-card department-card');
 const name=E('div',null,'department-card-name');
 name.append(E('h3',/^sac$/i.test(row.name.trim())?'Sac':row.name));
 const details=E('div',null,'department-card-details');
 const rows=E('div',null,'department-card-rows');
 for(const [key,label,items] of [['manager',conf.manager,row.manager],['related',conf.related,row.related]]) {
  const line=E('div',null,'department-card-row');
  const icon=E('span',null,'department-card-icon');icon.innerHTML=departmentIcon[key];
  const copy=E('div',null,'department-card-copy');
  copy.append(E('span',label,'department-card-label'),E('strong',items.join(' · ')||'—'));
  line.append(icon,copy);rows.append(line);
 }
 details.append(rows);
 if(row.status){const status=E('span',row.status,'collaborator-status department-card-status');status.setAttribute('data-status',row.status);details.append(status);}
 if(row.description)details.append(E('p',row.description,'department-card-description'));
 const footer=collaboratorsDropdown(row,node);
 if(row.code)footer.append(E('span',row.code,'department-card-code'));
 details.append(footer);
 node.append(name,details);
 return node;
}
function sectorCard(row,conf) {
 const node=E('article',null,'collaborator-card sector-card');
 const id=E('div',null,'sector-card-id');
 const number=/(\d+)$/.exec(row.code.trim())?.[1]??'—';
 id.setAttribute('aria-label',row.code?`ID ${row.code}`:'ID não informado');
 id.append(E('span',number));
 const content=E('div',null,'sector-card-content');
 const heading=E('div',null,'sector-card-heading');
 heading.append(E('span','SETOR','sector-card-eyebrow'),E('h3',row.name));
 const fields=E('div',null,'sector-card-fields');
 for(const [key,label,items] of [['manager',conf.manager,row.manager],['related',conf.related,row.related]]) {
  const field=E('div',null,'sector-card-field'),icon=E('span',null,'sector-card-icon');
  icon.innerHTML=departmentIcon[key];
  const copy=E('div',null,'sector-card-copy');
  copy.append(E('span',label,'sector-card-label'),E('strong',items.join(' · ')||'—'));
  field.append(icon,copy);fields.append(field);
 }
 const footer=collaboratorsDropdown(row,node);
 if(row.status){const status=E('span',row.status,'collaborator-status sector-card-status');status.setAttribute('data-status',row.status);footer.append(status);}
 content.append(heading,fields,footer);
 if(row.description)content.append(E('p',row.description,'sector-card-note'));
 node.append(id,content);
 return node;
}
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
 const root=E('section',null,`collaborators-page organization-page ${kind==='departamento'?'people-departments-page':'people-sectors-page'}`);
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
  const base=selected==='all'?rows:rows.filter(row=>row.status===selected),matches=filterOrganizations(base,criteria),web=!document.documentElement?.classList?.contains('pwa-mode');
  gallery.replaceChildren(...matches.slice(0,shown).map(row=>web&&kind==='departamento'?departmentCard(row,conf):web&&kind==='setor'?sectorCard(row,conf):card(row,conf)));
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
