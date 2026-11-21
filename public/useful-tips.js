import {fold,safeUrl} from './model.js';

const element=(tag,text,className)=>{
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
};

export function renderUsefulTips(loadDirectory){
 const section=element('section');
 const status=element('p','Carregando dicas…');
 status.setAttribute('role','status');
 section.append(status);
 loadDirectory().then(({rows,readyTypes})=>{
  if(!readyTypes.includes('dica')){
   status.textContent='A base de dicas ainda não foi sincronizada.';
   return;
  }
  const tips=rows.filter(row=>row.kind==='dica'&&row.status==='Publicado');
  const search=element('input');
  search.type='search';
  search.placeholder='Buscar por dica, modelo ou tag';
  search.setAttribute('aria-label','Buscar dicas');
  const filter=element('select');
  filter.setAttribute('aria-label','Filtrar dicas por tag');
  filter.append(new Option('Todas as tags',''));
  const tags=[...new Set(tips.flatMap(tip=>tip.profile?.tags??[]))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  for(const tag of tags)filter.append(new Option(tag,tag));
  const results=element('div');
  const controls=element('div',null,'useful-tips-controls');
  controls.append(search,filter);
  section.prepend(controls);
  section.append(results);
  function render(){
   const term=fold(search.value.trim());
   const matches=tips.filter(tip=>{
    const tags=tip.profile?.tags??[];
    return (!filter.value||tags.includes(filter.value))&&fold([tip.name,tip.subtitle,...tags].join(' ')).includes(term);
   });
   status.textContent=matches.length?matches.length+' dicas encontradas':'Nenhuma dica encontrada.';
   results.replaceChildren();
   for(const [label,items] of [['Destaques',matches.filter(tip=>tip.profile?.featured)],['Mais dicas',matches.filter(tip=>!tip.profile?.featured)]]){
    if(!items.length)continue;
    const grid=element('div',null,'cards');
    for(const tip of items){
     const url=safeUrl(tip.notion_url);
     const card=element(url?'a':'div',null,'card');
     if(url){card.href=url;card.target='_blank';card.rel='noopener noreferrer';}
     card.append(element('h3',tip.name));
     if(tip.subtitle)card.append(element('p',tip.subtitle));
     if(tip.profile?.tags?.length)card.append(element('small',tip.profile.tags.join(' · '),'card-bottom'));
     grid.append(card);
    }
    results.append(element('h2',label,'section-title'),grid);
   }
  }
  search.addEventListener('input',render);
  filter.addEventListener('change',render);
  render();
 }).catch(()=>{status.textContent='Não foi possível carregar as dicas.';});
 return section;
}
