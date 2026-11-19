import {fold,idKey,safeUrl} from './model.js';

const ATTENDANCE_ID='3d5bc6684d8580749fdaeb66f3b90382';
export const isAttendanceHub=node=>idKey(node?.notion_id??node?.id)===ATTENDANCE_ID;
export const attendancePages=node=>[...(node?.children??[])].sort((a,b)=>(a.title??'').localeCompare(b.title??'','pt-BR',{sensitivity:'base'}));

const descriptions={
 'Atendimento novo para suporte':'Orientações para receber e iniciar um novo atendimento.',
 'Casa Conectada':'Procedimento de atendimento para o serviço Casa Conectada.',
 'Casa Protegida':'Procedimento de atendimento para o serviço Casa Protegida.',
 'Link Loss':'Diagnóstico e encaminhamento para ocorrências de Link Loss.',
 'Mudança de endereço':'Orientações para solicitações de mudança de endereço.',
 'Mudança de ponto interno':'Orientações para alteração do ponto dentro do imóvel.',
 'Ponto Adicional':'Procedimento para solicitações de ponto adicional.',
 'Rádio com sinal ou ccq ruim':'Diagnóstico para sinal ou CCQ fora do padrão.',
 'Rádio off-line cliente':'Verificações para clientes de rádio fora de operação.',
 'Sem Conexão':'Diagnóstico inicial para clientes sem conexão.',
 'Sinal Alto':'Verificações e encaminhamento para sinal óptico alto.',
 'Troca de Plano':'Procedimento para solicitações de troca de plano.'
};
const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
const cleanTitle=value=>(value??'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function card(page,onPage){const button=E('button',null,'attendance-card');button.type='button';const symbol=E('span','📋','attendance-card-icon'),copy=E('span',null,'attendance-card-copy'),title=cleanTitle(page.title)||'Atendimento';copy.append(E('strong',title),E('small',descriptions[title]??'Consulte as orientações deste atendimento.'));button.append(symbol,copy,E('span','Abrir atendimento →','attendance-card-action'));button.onclick=()=>onPage(page.id);return button;}

export function renderAttendanceHub(node,{onPage}){
 const root=E('section',null,'attendance-hub'),heading=E('div',null,'collaborators-heading'),title=E('div');title.append(E('span','SUPORTE','eyebrow'),E('h1','Atendimentos'));const original=safeUrl(node.notion_url);heading.append(title);if(original){const link=E('a','Fonte no Notion ↗','module-source');link.href=original;link.target='_blank';link.rel='noopener noreferrer';heading.append(link);}root.append(heading);
 const intro=E('section',null,'attendance-intro'),introText=E('div');introText.append(E('span','HUB DE ATENDIMENTO','eyebrow'),E('h2','Encontre rapidamente o procedimento certo.'),E('p','Consulte os fluxos organizados para diagnósticos, serviços e solicitações do suporte.'));const total=E('div',null,'attendance-total');total.append(E('strong',String(node.children?.length??0)),E('span','atendimentos disponíveis'));intro.append(introText,total);root.append(intro);
 const search=E('div',null,'module-search attendance-search'),input=E('input');input.type='search';input.placeholder='Buscar atendimento…';input.setAttribute('aria-label','Buscar atendimentos');search.append(input);root.append(search);
 const section=E('section'),sectionTitle=E('div',null,'module-section-title'),count=E('span');sectionTitle.append(E('h2','Todos os atendimentos'),count);const grid=E('div',null,'attendance-grid');section.append(sectionTitle,grid);root.append(section);const pages=attendancePages(node);
 const render=()=>{const query=fold(input.value),matches=query?pages.filter(page=>fold(cleanTitle(page.title)).includes(query)):pages;grid.replaceChildren(...matches.map(page=>card(page,onPage)));if(!matches.length)grid.append(E('p','Nenhum atendimento corresponde à busca.','empty'));count.textContent=matches.length+(matches.length===1?' resultado':' resultados');};input.oninput=render;render();return root;
}
