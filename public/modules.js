import {renderPeopleMetrics} from './people-metrics.js';
import {renderOperationsMetrics} from './operations-metrics.js';
import {renderCommercialMetrics} from './commercial-metrics.js';
import {renderFinanceMetrics} from './finance-metrics.js';
import {renderDocumentationMetrics} from './documentation-metrics.js';
import {idKey,fold,richText,safeUrl,ancestors} from './model.js';

// Stable IDs distinguish operating modules from documentation with the same name.
const definitions={
 '3b5bc6684d85801d96a2cb1d4355ad8a':{name:'Pessoas',icon:'people',headline:'A estrutura da equipe, em um só lugar.',section:'Estrutura organizacional',description:'Gerencie a estrutura organizacional da empresa, incluindo colaboradores, departamentos e setores.',guide:'Pessoas'},
 '3b5bc6684d8580409414c7fd07db3d7f':{name:'Operações',icon:'operations',headline:'Organize o trabalho da operação.',section:'Rotinas operacionais',description:'Acesse ocorrências e tarefas para acompanhar as rotinas da operação.',guide:'Operações'},
 '3b5bc6684d8580b2a5a3e9a65896fd1a':{name:'Infraestrutura',icon:'network',headline:'As referências da sua infraestrutura.',section:'Gestão da infraestrutura',description:'Encontre os equipamentos da empresa e as referências para a infraestrutura da rede.',guide:'NOC'},
 '3c0bc6684d8580239c84f64dd1383775':{name:'Comercial',icon:'chart',headline:'Informação para cada conversa comercial.',section:'Consulta comercial',description:'Informações, recursos e processos relacionados às atividades comerciais da organização.',guide:'Comercial'},
 '3c0bc6684d858095811ed33163b6c38d':{name:'Financeiro',icon:'wallet',headline:'As referências financeiras, organizadas.',section:'Gestão financeira',description:'Informações, processos e recursos relacionados à gestão financeira, cobranças e condições de pagamento.',guide:'Financeiro'},
 '3b5bc6684d85801f977dd14d2be5eb63':{name:'Configurações',icon:'settings',headline:'Organize os recursos do WorkOS.',section:'Recursos do sistema',description:'Acesse as páginas de desenvolvimento e administração do seu espaço.'},
 '3b5bc6684d858028b8e3c48ff0f0f076':{name:'Documentação',icon:'book',headline:'O conhecimento da operação, ao seu alcance.',section:'Biblioteca por área',description:'Procedimentos, manuais, tutoriais, checklists e demais materiais de referência.'},
 '3d0bc6684d858079ab4ad58e13856068':{name:'Suporte',icon:'support',headline:'Orientação para cada atendimento.',section:'Rotinas e referências do suporte',description:'Análises, diagnósticos, orientações e encaminhamentos relacionados aos serviços e equipamentos de conectividade.'}
};
const descriptions={
 'Colaboradores':'Consulte a página da equipe e suas informações.',
 'Departamentos':'Encontre a organização dos departamentos da empresa.',
 'Setores':'Acesse as referências dos setores e suas responsabilidades.',
 'Ocorrências':'Consulte registros e informações sobre ocorrências.',
 'Tarefas':'Acesse a página de tarefas e acompanhamento do trabalho.',
 'Equipamentos':'Encontre a página de equipamentos e suas referências.',
 'Planos':'Consulte os planos e as informações comerciais disponíveis.',
 'Carteiras de cobrança':'Acesse a organização das carteiras de cobrança.',
 'Documentação técnica':'Materiais de referência para os processos técnicos.',
 'Suporte':'Guias de atendimento e resolução de problemas.',
 'Backoffice técnico':'Referências para o apoio ao técnico de campo.',
 'Financeiro':'Orientações sobre os procedimentos financeiros.',
 'Homologação':'Documentação e referências para homologação.',
 'Comercial':'Orientações e procedimentos da área comercial.',
 'NOC':'Monitoramento, POPs e referências da rede.',
 'Componentes':'Consulte os componentes utilizados no sistema.',
 'Templates':'Modelos para organizar e padronizar o trabalho.',
 'Recursos':'Recursos e referências do espaço de trabalho.',
 'Categorias':'Organização das categorias utilizadas no WorkOS.',
 'Links Úteis':'Endereços e ferramentas para consulta rápida.'
};
export const moduleDefinition=node=>definitions[idKey(node?.notion_id??node?.id)]??null;
export function descendants(node){const rows=[],seen=new Set([node.id]);function visit(n){for(const c of n.children??[]){if(seen.has(c.id))continue;seen.add(c.id);rows.push(c);visit(c);}}visit(node);return rows;}
export function moduleSummary(blocks,fallback){for(const b of blocks??[]){if(['quote','callout','paragraph'].includes(b.type)){const text=richText(b[b.type]?.rich_text).trim();if(text&&text!=='.')return text;}if(['column_list','column'].includes(b.type)){const text=moduleSummary(b.children,'');if(text)return text;}}return fallback;}
export function moduleResources(blocks){
 const rows=[],seen=new Set();let quick=false;
 function add(label,url){label=label.trim();if(!label||seen.has(label+'|'+url))return;seen.add(label+'|'+url);rows.push({label,url});}
 function scan(items){for(const b of items??[]){const d=b[b.type]??{};
  if(/^heading_/.test(b.type)){quick=fold(richText(d.rich_text)).includes('acesso rapido');continue;}
  if(['column_list','column'].includes(b.type)){scan(b.children);continue;}
  if(!quick||!['paragraph','bulleted_list_item','numbered_list_item'].includes(b.type))continue;
  const parts=d.rich_text??[],label=richText(parts),href=parts.map(t=>safeUrl(t.href??t.text?.link?.url)).find(Boolean);
  if(label)add(label,href??null);
 }}scan(blocks);return rows.slice(0,10);
}
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const paths={
 people:['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2','M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8','M22 21v-2a4 4 0 0 0-3-3.87','M16 3.13a4 4 0 0 1 0 7.75'],
 operations:['M9 5H5v16h14V5h-4','M9 3h6v4H9z','m8 13 2 2 5-5'],
 network:['M9 2h6v6H9z','M2 16h6v6H2z','M16 16h6v6h-6z','M12 8v4M5 16v-4h14v4'],
 chart:['M3 3v18h18','m7 14 5-5 4 3 5-7'],
 wallet:['M3 5h17v15H3z','M3 5V3h14v2','M14 11h6v5h-6z'],
 settings:['M4 7h16M4 17h16','M8 4v6M16 14v6'],
 book:['M3 3h7a2 2 0 0 1 2 2v16a3 3 0 0 0-3-3H3z','M21 3h-7a2 2 0 0 0-2 2v16a3 3 0 0 1 3-3h6z'],
 support:['M4 13a8 8 0 0 1 16 0','M4 13v5a2 2 0 0 0 2 2h2v-7H4z','M20 13v5a2 2 0 0 1-2 2h-2v-7h4z','M16 20c0 1.1-.9 2-2 2h-2'],
 page:['M5 2h9l5 5v15H5z','M14 2v6h5','M8 12h8M8 16h8'],
 arrow:['M7 17 17 7M7 7h10v10'],search:['M21 21l-5-5','M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0']
};
function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');for(const d of paths[name]??paths.page){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);svg.append(path);}return svg;}
function sectionTitle(title,detail){const row=E('div',null,'module-section-title');row.append(E('h2',title));if(detail)row.append(E('span',detail));return row;}
function destination(page,onPage,feature=false,equipment=false){const button=E('button',null,'module-destination'+(feature?' featured-destination':'')+(equipment?' infrastructure-equipment-destination':''));const symbol=E('span',null,'destination-icon');symbol.append(icon('page'));const body=E('div',null,'destination-copy');body.append(E('h3',page.title||'Página sem título'),E('p',descriptions[page.title]||'Acesse as informações e referências desta página.'));const action=E('span','Acessar página','destination-action');action.append(icon('arrow'));button.append(symbol,body,action);button.onclick=()=>onPage(page.id);return button;}
export function renderModule(node,{tree,page,onPage,formatDate,loadDirectory}){
 const def=moduleDefinition(node),all=descendants(node),root=E('div',null,'module-dashboard'+(def.name==='Operações'?' operations-module module-styled-header':def.name==='Infraestrutura'?' infrastructure-module module-styled-header':def.name==='Pessoas'?' people-module module-styled-header':def.name==='Comercial'?' commercial-module':def.name==='Financeiro'?' finance-module module-styled-header':''));
 const top=E('div',null,'module-topline'),identity=E('div',null,'module-identity'),badge=E('span',null,'module-symbol');badge.append(icon(def.icon));const title=E('div');title.append(E('span','MÓDULO','eyebrow'),E('h1',node.title||def.name));identity.append(badge,title);top.append(identity);const original=safeUrl(node.notion_url);if(original){const a=E('a','Fonte no Notion','module-source');a.href=original;a.target='_blank';a.rel='noopener noreferrer';a.append(icon('arrow'));top.append(a);}root.append(top);
 const banner=E('section',null,'module-banner'),intro=E('div');intro.append(E('span','VISÃO DO MÓDULO','eyebrow'),E('h2',def.headline),E('p',moduleSummary(page.blocks,def.description)));banner.append(intro);const ornament=E('div',null,'module-banner-art');ornament.append(icon(def.icon));banner.append(ornament);root.append(banner);
 if(def.name==='Pessoas')root.append(renderPeopleMetrics(loadDirectory));
 else if(def.name==='Operações')root.append(renderOperationsMetrics(loadDirectory));
 else if(def.name==='Comercial')root.append(renderCommercialMetrics(loadDirectory));
 else if(def.name==='Financeiro')root.append(renderFinanceMetrics(loadDirectory));
 else if(def.name==='Documentação')root.append(renderDocumentationMetrics(loadDirectory));
 else if(def.name!=='Infraestrutura'){const metrics=E('div',null,'module-overview'),stat=E('div');stat.append(E('strong',String(node.children.length)),E('span','Acessos principais'));metrics.append(stat);const last=E('div',null,'module-updated');last.append(E('span','Última cópia disponível'),E('strong',formatDate(node.synced_at)));metrics.append(last);root.append(metrics);}
 const searchable=!['Pessoas','Operações','Infraestrutura','Comercial','Financeiro','Configurações'].includes(def.name);let input,result;const normal=E('div',null,'module-body');if(searchable){const search=E('div',null,'module-search');input=E('input');input.type='search';input.placeholder='Buscar uma página em '+(node.title||def.name)+'…';input.setAttribute('aria-label','Buscar páginas neste módulo');search.append(icon('search'),input);result=E('section',null,'module-search-results');result.hidden=true;result.setAttribute('aria-label','Resultados da busca');root.append(search,result);}root.append(normal);
 const content=E('section',null,'module-primary');content.append(sectionTitle(def.section,'Escolha por onde começar'));const grid=E('div',null,'module-destinations'+(node.children.length===1?' single-destination':''));for(const child of node.children)grid.append(destination(child,onPage,node.children.length===1,def.name==='Infraestrutura'&&fold(child.title)==='equipamentos'));if(!node.children.length)grid.append(E('div','Nenhum acesso principal foi publicado neste módulo.','empty'));content.append(grid);normal.append(content);
 const rail=E('div',null,'module-rail');normal.append(rail);
 if(def.guide){const docs=tree.nodes.find(n=>moduleDefinition(n)?.name==='Documentação');const guide=docs?.children.find(n=>n.title===def.guide);if(guide){const box=E('section',null,'module-guide');box.append(E('span','MATERIAL DE APOIO','eyebrow'),E('h2','Consulte os procedimentos'),E('p','Abra as orientações de '+guide.title+' na biblioteca de documentação.'));const button=E('button','Explorar documentação');button.append(icon('arrow'));button.onclick=()=>onPage(guide.id);box.append(button);rail.append(box);}}
 const resources=moduleResources(page.blocks);if(def.name!=='Infraestrutura'&&resources.length){const box=E('section',null,'module-resources');box.append(sectionTitle('Referências do módulo'));for(const r of resources){const row=E(r.url?'a':'p',r.label,'module-reference');if(r.url){row.href=r.url;row.target='_blank';row.rel='noopener noreferrer';row.append(icon('arrow'));}box.append(row);}rail.append(box);}
 if(!rail.children.length)normal.classList.add('without-rail');
 if(searchable)input.oninput=()=>{const q=fold(input.value.trim());normal.hidden=!!q;result.hidden=!q;result.replaceChildren();if(!q)return;const matches=all.filter(n=>fold(n.title).includes(q));result.append(sectionTitle('Resultado da busca',matches.length+(matches.length===1?' página':' páginas')));for(const n of matches){const b=E('button',null,'module-search-item'),text=E('div');text.append(E('strong',n.title||'Página sem título'),E('small',ancestors(n).slice(1,-1).map(p=>p.title).join(' / ')||'Acesso do módulo'));b.append(text,icon('arrow'));b.onclick=()=>onPage(n.id);result.append(b);}if(!matches.length)result.append(E('p','Nenhuma página encontrada neste módulo. Experimente outro termo.','empty'));};
 return root;
}
