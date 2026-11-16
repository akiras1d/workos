import {fold,safeUrl} from './model.js';
export const PEOPLE_FILTERS=Object.freeze([
 Object.freeze({key:'colaborador',label:'Colaboradores'}),
 Object.freeze({key:'setor',label:'Setores'}),
 Object.freeze({key:'departamento',label:'Departamentos'})
]);
export function matchDirectory(rows,type,query){if(!PEOPLE_FILTERS.some(f=>f.key===type))return [];const terms=fold(query).trim().split(/\s+/).filter(Boolean);return rows.filter(r=>r.kind===type&&terms.every(term=>fold([r.name,r.subtitle,r.code].filter(Boolean).join(' ')).includes(term))).sort((a,b)=>(a.name||'').localeCompare(b.name||'','pt-BR')||String(a.notion_id).localeCompare(String(b.notion_id)));}
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export function attachPeopleSearch({search,input,result,normal,pageSearch,loadDirectory}){
 let selected='',generation=0;const details=E('div',null,'search-filters'),summary=E('button','','filter-trigger'),list=E('fieldset'),legend=E('legend','Buscar por tipo');list.append(legend);const radios=[];
 for(const filter of PEOPLE_FILTERS){const label=E('button',null,'search-filter-option'),radio=label;radio.type='button';radio.value=filter.key;radio.setAttribute('role','radio');radio.setAttribute('aria-checked','false');radio.onclick=()=>{selected=filter.key;setOpen(false);input.focus?.();return update();};label.append(E('span',filter.label));list.append(label);radios.push(radio);}
 const clear=E('button','Limpar filtro','clear-search-filter');clear.type='button';clear.onclick=()=>{selected='';radios.forEach(r=>r.setAttribute('aria-checked','false'));setOpen(false);input.focus?.();return update();};const hint=E('p','Sem filtro, a busca procura páginas deste módulo.','filter-hint');const panel=E('div',null,'search-filter-popup');panel.append(list,clear,hint);details.append(summary,panel);panel.hidden=true;summary.type='button';summary.setAttribute('aria-expanded','false');list.setAttribute('role','radiogroup');function setOpen(open){details.open=open;details.setAttribute('data-open',String(open));panel.hidden=!open;summary.setAttribute('aria-expanded',String(open));}summary.onclick=()=>setOpen(!details.open);search.append(details);search.setAttribute('data-filter-search','true');search.querySelector?.(':scope > svg')?.remove();summary.setAttribute('aria-label','Filtrar busca; padrão: páginas');const live=E('span',null,'sr-only');live.setAttribute('role','status');live.setAttribute('aria-live','polite');details.append(live);
 async function update(){const turn=++generation;const filter=PEOPLE_FILTERS.find(f=>f.key===selected);summary.textContent=filter?filter.label:'';summary.setAttribute('aria-label',filter?'Filtro: '+filter.label+'. Alterar filtro':'Filtrar busca; padrão: páginas');search.setAttribute('data-filtered',String(!!filter));clear.hidden=!filter;radios.forEach(r=>r.setAttribute('aria-checked',String(r.value===selected)));
  input.placeholder=filter?'Buscar '+filter.label.toLocaleLowerCase('pt-BR')+'…':'Buscar uma página em Pessoas…';input.setAttribute('aria-label',filter?'Buscar '+filter.label:'Buscar páginas neste módulo');
  if(!filter){live.textContent='Busca padrão: páginas';pageSearch();return;}
  normal.hidden=false;result.hidden=false;result.setAttribute('aria-busy','true');result.replaceChildren(E('p','Consultando '+filter.label.toLocaleLowerCase('pt-BR')+'…','loading'));
  try{const data=await loadDirectory();if(turn!==generation)return;result.setAttribute('aria-busy','false');if(!Array.isArray(data?.rows)||!Array.isArray(data?.readyTypes))throw Error('Não foi possível carregar os registros. Tente novamente.');if(!data.readyTypes.includes(selected)){result.replaceChildren(E('p','Os registros de '+filter.label.toLocaleLowerCase('pt-BR')+' ainda não foram sincronizados. A busca de páginas continua disponível ao limpar o filtro.','empty'));const retry=E('button','Verificar novamente','directory-retry');retry.type='button';retry.onclick=update;result.append(retry);live.textContent='Sincronização pendente';return;}
   const matches=matchDirectory(data.rows,selected,input.value);normal.hidden=matches.length>0;const heading=E('div',null,'module-section-title');heading.append(E('h2',filter.label),E('span',matches.length+(matches.length===1?' resultado':' resultados')));result.replaceChildren(heading);live.textContent=matches.length+' resultados em '+filter.label;
   let shown=0;const more=E('button','Mostrar mais resultados','directory-retry');more.type='button';
   function appendResults(){more.remove?.();const fragment=matches.slice(shown,shown+40);shown+=fragment.length;
   for(const record of fragment){const card=E('details',null,'directory-result'),top=E('summary'),name=E('div');name.append(E('strong',record.name||'Sem nome'),E('small',record.subtitle||filter.label));top.append(name,E('span',record.status||filter.label,'directory-status'));card.append(top);const body=E('div',null,'directory-result-body');if(record.code)body.append(E('p','Código: '+record.code));if(record.subtitle)body.append(E('p',record.subtitle));const url=safeUrl(record.notion_url);if(url){const a=E('a','Consultar registro no Notion ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';body.append(a);}card.append(body);result.append(card);}
   if(shown<matches.length){more.textContent='Mostrar mais resultados ('+(matches.length-shown)+' restantes)';result.append(more)}
   }
   more.onclick=appendResults;appendResults();
   if(!matches.length)result.append(E('p','Nenhum registro encontrado para esse filtro. Experimente outro termo.','empty'));
  }catch(error){if(turn!==generation)return;result.setAttribute('aria-busy','false');normal.hidden=false;result.replaceChildren(E('p',error.message||'Não foi possível consultar os registros. Tente novamente.','empty error-state'));const retry=E('button','Tentar novamente','directory-retry');retry.type='button';retry.onclick=update;result.append(retry);live.textContent='Não foi possível consultar os registros';}
 }
 const controller=new AbortController();
 document.addEventListener?.('pointerdown',event=>{if(!search.isConnected){controller.abort();return;}if(!search.contains(event.target))setOpen(false);},{signal:controller.signal});
 search.addEventListener?.('keydown',event=>{
  if(event.key==='Escape'&&details.open){setOpen(false);summary.focus?.();event.preventDefault();return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const active=document.activeElement,index=radios.indexOf(active);
  if(active!==summary&&index<0&&active!==clear)return;
  if(!details.open){if(active!==summary||!['ArrowDown','ArrowUp'].includes(event.key))return;setOpen(true);}
  const choices=clear.hidden?radios:[...radios,clear],current=choices.indexOf(active);
  const next=event.key==='Home'?0:event.key==='End'?choices.length-1:event.key==='ArrowUp'?(current<=0?choices.length-1:current-1):(current+1)%choices.length;
  choices[next].focus?.();event.preventDefault();
 });
 search.addEventListener?.('focusout',event=>{if(event.relatedTarget&&!search.contains(event.relatedTarget))setOpen(false);});
 globalThis.window?.addEventListener?.('hashchange',()=>controller.abort(),{once:true,signal:controller.signal});
 input.oninput=update;clear.hidden=true;return {details,clear};
}
