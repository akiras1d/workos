import {ancestors,fold,idKey,safeUrl} from './model.js';
import {renderBlocks} from './render.js';

const ATTENDANCE_ID='3d5bc6684d8580749fdaeb66f3b90382';
export const isAttendanceHub=node=>idKey(node?.notion_id??node?.id)===ATTENDANCE_ID;
export const isAttendanceProcedure=node=>!!node&&idKey(node?.notion_id??node?.id)!==ATTENDANCE_ID&&ancestors(node).some(page=>idKey(page?.notion_id??page?.id)===ATTENDANCE_ID);
export const attendancePages=node=>[...(node?.children??[])].sort((a,b)=>(a.title??'').localeCompare(b.title??'','pt-BR',{sensitivity:'base'}));

const descriptions={
 'Atendimento novo para suporte':'Abertura e triagem de solicitações feitas presencialmente na loja.',
 'Casa Conectada':'Solicite um ponto adicional com roteador em comodato para ampliar a cobertura Wi-Fi.',
 'Casa Protegida':'Solicite instalação e configuração dos equipamentos de segurança residencial.',
 'Link Loss':'Investigue possível rompimento ou atenuação da fibra e registre o incidente.',
 'Mudança de endereço':'Registre a mudança do cliente mantendo a tecnologia atual e encaminhe a solicitação.',
 'Mudança de ponto interno':'Reúna informações de contato e técnicas para solicitar a mudança do ponto no imóvel.',
 'Ponto Adicional':'Solicite conexão cabeada de TV, câmera ou roteador em outro cômodo.',
 'Rádio com sinal ou ccq ruim':'Verifique potência e CCQ do rádio quando os níveis estiverem fora do padrão.',
 'Rádio off-line cliente':'Investigue a desconexão do cliente via rádio e confira o AP e os testes realizados.',
 'Sem Conexão':'Identifique a causa da desconexão com verificações no equipamento e na ONU.',
 'Sinal Alto':'Avalie sinal óptico fora do padrão e encaminhe a ordem ao setor técnico.',
 'Troca de Plano':'Reúna planos, valores, cobrança e vencimento para solicitar a alteração.'
};
const icons={
 'Atendimento novo para suporte':'🧰','Casa Conectada':'📶','Casa Protegida':'🛡️','Link Loss':'🧵',
 'Mudança de endereço':'📍','Mudança de ponto interno':'🏠','Ponto Adicional':'🔌',
 'Rádio com sinal ou ccq ruim':'📡','Rádio off-line cliente':'🛰️','Sem Conexão':'⚡','Sinal Alto':'📈','Troca de Plano':'🔄'
};
const E=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
const cleanTitle=value=>(value??'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function card(page,onPage){const button=E('button',null,'attendance-card');button.type='button';const title=cleanTitle(page.title)||'Atendimento',symbol=E('span',icons[title]??'📋','attendance-card-icon'),copy=E('span',null,'attendance-card-copy');copy.append(E('strong',title),E('small',descriptions[title]??'Consulte as orientações deste atendimento.'));button.append(symbol,copy,E('span','Consultar procedimento →','attendance-card-action'));button.onclick=()=>onPage(page.id);return button;}

function procedureSections(blocks,{map,onPage,original}){
 const rendered=renderBlocks(blocks,{map,onPage,original,toc:[]}),intro=E('section',null,'attendance-procedure-summary'),sections=[];let current=null;
 for(const node of [...rendered.childNodes]){
  if(node.nodeType===1&&node.tagName==='H2'){
   const section=E('section',null,'attendance-procedure-section'),heading=E('div',null,'attendance-procedure-section-heading'),index=E('span',String(sections.length+1).padStart(2,'0'),'attendance-procedure-step'),content=E('div',null,'attendance-procedure-section-content');section.append(index);heading.append(node);section.append(heading,content);current={section,content,heading:node,title:node.textContent};sections.push(current);continue;
  }
  (current?.content??intro).append(node);
 }
 const output=E('div',null,'attendance-procedure-content');
 if(intro.childNodes.length&&sections.length){intro.prepend(E('span','RESUMO DO ATENDIMENTO','eyebrow'));output.append(intro);}
 if(!sections.length&&intro.childNodes.length){const section=E('section',null,'attendance-procedure-section'),heading=E('div',null,'attendance-procedure-section-heading'),index=E('span','01','attendance-procedure-step'),title=E('h2','Procedimento');title.id='attendance-procedure-main';heading.append(title);section.append(index,heading,intro);output.append(section);}
 for(const [i,item]of sections.entries())output.append(item.section);
 if(sections.length>1){const nav=E('nav',null,'attendance-procedure-nav');nav.setAttribute('aria-label','Seções do procedimento');for(const [i,item]of sections.entries()){const link=E('a',String(i+1).padStart(2,'0')+' · '+item.title);link.href='#'+item.heading.id;link.onclick=event=>{event.preventDefault();item.heading.scrollIntoView({behavior:'smooth',block:'start'});};nav.append(link);}output.prepend(nav);}
 if(!blocks?.length)output.append(E('p','Este procedimento ainda não possui conteúdo sincronizado.','empty'));
 return output;
}

export function renderAttendanceProcedure({node,blocks,map,onPage,formatDate}){
 const root=E('section',null,'attendance-procedure-page'),header=E('header',null,'attendance-procedure-header'),copy=E('div',null,'attendance-procedure-heading'),actions=E('div',null,'attendance-procedure-actions'),back=E('button','← Atendimentos','attendance-procedure-back'),original=safeUrl(node.notion_url),updated=E('span',node.notion_edited_at?'Atualizado em '+formatDate(node.notion_edited_at):'Procedimento do setor Suporte','attendance-procedure-updated');
 back.type='button';back.onclick=()=>onPage(ATTENDANCE_ID);copy.append(E('span','SUPORTE · PROCEDIMENTO','eyebrow'),E('h1',cleanTitle(node.title)||'Atendimento'));if(descriptions[cleanTitle(node.title)])copy.append(E('p',descriptions[cleanTitle(node.title)],'attendance-procedure-lead'));actions.append(back);if(original){const source=E('a','Ver original no Notion ↗','attendance-procedure-source');source.href=original;source.target='_blank';source.rel='noopener noreferrer';actions.append(source);}header.append(copy,actions);root.append(header,updated);
 const body=E('article',null,'attendance-procedure-article');body.append(procedureSections(blocks,{map,onPage,original}));root.append(body);return root;
}

export function renderAttendanceHub(node,{onPage}){
 const root=E('section',null,'attendance-hub'),heading=E('div',null,'collaborators-heading'),title=E('div');title.append(E('span','SUPORTE','eyebrow'),E('h1','Atendimentos'));const original=safeUrl(node.notion_url);heading.append(title);if(original){const link=E('a','Fonte no Notion ↗','module-source');link.href=original;link.target='_blank';link.rel='noopener noreferrer';heading.append(link);}root.append(heading);
 const intro=E('section',null,'attendance-intro'),introText=E('div');introText.append(E('span','HUB DE ATENDIMENTO','eyebrow'),E('h2','Encontre rapidamente o procedimento certo.'),E('p','Consulte os fluxos organizados para diagnósticos, serviços e solicitações do suporte.'));const total=E('div',null,'attendance-total');total.append(E('strong',String(node.children?.length??0)),E('span','atendimentos disponíveis'));intro.append(introText,total);root.append(intro);
 const search=E('div',null,'module-search attendance-search'),input=E('input');input.type='search';input.placeholder='Buscar atendimento…';input.setAttribute('aria-label','Buscar atendimentos');search.append(input);root.append(search);
 const section=E('section'),sectionTitle=E('div',null,'module-section-title'),count=E('span');sectionTitle.append(E('h2','Todos os atendimentos'),count);const grid=E('div',null,'attendance-grid');section.append(sectionTitle,grid);root.append(section);const pages=attendancePages(node);
 const render=()=>{const query=fold(input.value),matches=query?pages.filter(page=>fold(cleanTitle(page.title)).includes(query)):pages;grid.replaceChildren(...matches.map(page=>card(page,onPage)));if(!matches.length)grid.append(E('p','Nenhum atendimento corresponde à busca.','empty'));count.textContent=matches.length+(matches.length===1?' resultado':' resultados');};input.oninput=render;render();return root;
}
