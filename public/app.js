import {SOURCE,idKey,fold,hierarchy,ancestors,safeUrl,totalDescendants} from './model.js';
import {renderBlocks} from './render.js';
import {visiblePages,homeModules} from './settings-visibility.js';
import {moduleDefinition,renderModule} from './modules.js';
import {renderCollaborators} from './collaborators.js';
import {isCollaboratorsPage} from './collaborators-model.js';
import {organizationKind} from './organization-model.js';
import {renderOrganization} from './organization.js';
import {isEquipmentPage,renderEquipment} from './equipment.js';
import {operationPageKind} from './operations-model.js';
import {renderOperations} from './operations.js';
import {isPlansPage} from './commercial-model.js';
import {renderPlans} from './commercial.js';
import {isWalletsPage} from './finance-model.js';
import {renderWallets} from './finance.js';
import {isTechnicalDocumentationPage} from './documentation-model.js';
import {renderTechnicalDocumentation} from './documentation.js';
import {isAttendanceHub,isAttendanceProcedure,renderAttendanceHub,renderAttendanceProcedure} from './support.js';
import {moduleColorContext} from './module-colors.js';
const BASE='https://mavwaulkfeppjwftiohj.supabase.co',KEY='sb_publishable_JIuXJSSP_VduRn1NOWyrmA_maPtOjxY';
const $=s=>document.querySelector(s),E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
let session=null,tree=hierarchy([]),cache=new Map(),directoryCache=null,epoch=0;
try{session=JSON.parse(sessionStorage.getItem('workos-session')||'null');}catch{}
window.WorkOSAppearance?.setSyncAction?.(syncFromNotion);
const saveSession=s=>{session=s;if(s)sessionStorage.setItem('workos-session',JSON.stringify(s));else sessionStorage.removeItem('workos-session');};
async function request(path,options={},auth=true,timeout=20000){
 if(auth&&session&&session.expires_at*1000<Date.now()+30000){const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})},false);saveSession({...next,expires_at:Math.floor(Date.now()/1000)+next.expires_in});}
 const r=await fetch(BASE+path,{...options,signal:AbortSignal.timeout(timeout),headers:{apikey:KEY,'Content-Type':'application/json',...(auth&&session?{Authorization:'Bearer '+session.access_token}:{}),...options.headers}});
 const d=await r.json().catch(()=>null);if(!r.ok){if(r.status===401&&auth&&!path.startsWith('/functions/v1/')){signOut();throw Error('Sua sessão expirou. Entre novamente.');}if(r.status===400&&path.includes('/token'))throw Error('Confira seu e-mail e sua senha.');if(d?.code==='PGRST205'||d?.code==='42P01')throw Error('A busca de registros ainda não foi ativada.');if(r.status===403||d?.code==='42501')throw Error('Seu acesso ao conteúdo ainda precisa ser liberado pelo responsável.');throw Error(d?.error||d?.message||'Não foi possível concluir a consulta. Tente novamente.');}return d;
}
async function syncFromNotion(button){
 let syncKey=window.prompt('Digite a senha de sincronização do WorkOS. Ela será usada apenas nesta execução e não ficará salva.');
 if(syncKey===null)return;
 if(!syncKey.trim()){window.alert('Informe a senha de sincronização.');return;}
 button.disabled=true;button.dataset.syncing='true';button.title='Sincronizando com o Notion…';button.setAttribute('aria-label','Sincronizando com o Notion');window.WorkOSAppearance?.setSyncStatus('Iniciando sincronização com o Notion.');
 try{
  for(let attempt=0;attempt<1000;attempt++){
   const state=await request('/functions/v1/workos-sync',{method:'POST',body:'{}',headers:{'x-workos-key':syncKey}},true,110000);
   if(state?.status==='success'&&state.snapshot_published){
    window.WorkOSAppearance?.setSyncStatus('Sincronização com o Notion concluída. Atualizando o WorkOS.');
    button.title='Sincronização concluída';
    directoryCache=null;cache.clear();
    await load();
    return;
   }
   if(state?.status!=='in_progress'||state.needs_next_call!==true)throw Error('A sincronização retornou um estado inesperado.');
   const progress='Sincronizando Notion: '+state.pages_read+' de '+state.total_pages+' páginas.';
   button.title=progress;button.setAttribute('aria-label',progress);window.WorkOSAppearance?.setSyncStatus(progress);
  }
  throw Error('A sincronização excedeu o limite de lotes desta execução. Você pode clicar novamente para continuar.');
 }catch(error){
  const message=error.message||'Não foi possível sincronizar com o Notion.';
  button.title='Falha na sincronização. Clique para tentar novamente.';button.setAttribute('aria-label','Falha na sincronização com o Notion. Tentar novamente');
  window.WorkOSAppearance?.setSyncStatus('Falha na sincronização com o Notion: '+message);window.alert(message);
 }finally{
  syncKey='';button.disabled=false;delete button.dataset.syncing;
  if(button.title==='Sincronização concluída'){button.setAttribute('aria-label','Sincronização concluída com o Notion');setTimeout(()=>{button.title='Sincronizar com o Notion';button.setAttribute('aria-label','Sincronizar com o Notion')},3500);}
 }
}
function signOut(){epoch++;saveSession(null);cache.clear();directoryCache=null;tree=hierarchy([]);window.WorkOSAppearance?.setSyncAvailable(false);window.WorkOSAppearance?.setContext(null);$('#view').replaceChildren();$('#areas').replaceChildren();$('#portal').hidden=true;$('#login').hidden=false;$('#password').value='';}
$('#logout').onclick=()=>{const token=session?.access_token;signOut();if(token)fetch(BASE+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token}}).catch(()=>{});};
$('#login-form').onsubmit=async e=>{e.preventDefault();const button=$('#enter');button.disabled=true;$('#login-message').textContent='Entrando…';try{const d=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('#email').value.trim(),password:$('#password').value})},false);saveSession({...d,expires_at:Math.floor(Date.now()/1000)+d.expires_in});$('#password').value='';$('#login-message').textContent='';await load();}catch(error){$('#login-message').textContent=error.message;}finally{button.disabled=false;}};
const icons={Pessoas:'♧','Operações':'▦',Infraestrutura:'⌘',Comercial:'↗',Financeiro:'◷','Configurações':'⚙','Documentação':'▤'};
const moduleAccentHues={red:0,blue:235,green:145,yellow:45,purple:270,orange:25,pink:330,cream:42,brown:28,gray:220};
const descriptions={Pessoas:'Equipes, departamentos e setores.','Operações':'Atendimentos e rotinas da operação.',Infraestrutura:'Equipamentos e estrutura da rede.',Comercial:'Planos e referências comerciais.',Financeiro:'Informações e rotinas financeiras.','Configurações':'Recursos, categorias e ferramentas.','Documentação':'Guias e procedimentos para o dia a dia.'};
async function load(){const turn=++epoch;$('#login').hidden=true;$('#portal').hidden=false;$('#view').replaceChildren(E('p','Carregando seu espaço…','loading'));try{
 const verifiedUser=await request('/auth/v1/user');if(turn!==epoch)return;
 const memberships=await request('/rest/v1/workos_members?select=user_id&limit=1');if(!memberships?.length)throw Error('Sua conta ainda não está autorizada no WorkOS. Solicite a liberação ao responsável.');window.WorkOSAppearance?.setSyncAvailable(true);
 const rows=[];for(let offset=0;;offset+=500){const chunk=await request('/rest/v1/workos_pages?source_id=eq.'+SOURCE+'&missing_from_source=eq.false&status=eq.Publicada&select=notion_id,title,notion_url,area,sort_order,color,parent_ids,synced_at,notion_edited_at&order=notion_id&offset='+offset+'&limit=500');rows.push(...chunk);if(chunk.length<500)break;}
 if(turn!==epoch)return;tree=hierarchy(visiblePages(rows,verifiedUser.email));cache.clear();directoryCache=null;const dates=rows.map(r=>r.synced_at).filter(Boolean).sort();$('#sync-time').textContent=dates.length?'Última cópia: '+formatDate(dates.at(-1)):'Nenhuma página publicada.';buildNav();route();
 }catch(error){if(turn!==epoch)return;$('#view').replaceChildren(E('div',error.message,'empty error-state'));}}
function formatDate(value){const d=new Date(value);return Number.isNaN(+d)?'data indisponível':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function roots(){return tree.roots.filter(n=>n.title?.trim());}
function buildNav(){const nav=$('#areas');nav.replaceChildren();for(const n of roots()){const b=E('button'),accent=moduleColorContext(n)?.color;b.dataset.id=n.id;if(accent&&moduleAccentHues[accent]!=null){b.dataset.moduleAccent=accent;b.style.setProperty('--nav-module-hue',String(moduleAccentHues[accent]));}b.setAttribute('aria-label',n.title);b.title=n.title;b.append(E('span',icons[n.title]||'▤'),E('span',n.title),E('span',String(totalDescendants(n)),'nav-count'));b.onclick=()=>openPage(n.id);nav.append(b);}}
function openPage(id){const hash='#page/'+id;$('#sidebar').classList.remove('open','pwa-nav-open');$('#menu').setAttribute('aria-expanded','false');window.WorkOSMobileNav?.close();if(location.hash===hash)route();else location.hash=hash;}
function selectNav(id){$('#home').classList.toggle('active',id==='home');document.querySelectorAll('nav button').forEach(button=>button.classList.toggle('active',button.dataset.id===id));}
$('#home').onclick=()=>{window.WorkOSMobileNav?.close();location.hash='';route();};$('#menu').onclick=()=>{const open=$('#sidebar').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open));};
window.addEventListener('hashchange',route);
function crumb(nodes=[]){const breadcrumbs=$('#breadcrumbs');breadcrumbs.hidden=false;const root=E('a','Visão geral');root.href='#';breadcrumbs.replaceChildren(root);for(const n of nodes){const a=E('a',n.title||'Sem título');a.href='#page/'+n.id;breadcrumbs.append(E('span','/'),a);}}
function heading(title,subtitle,kicker='SEU ESPAÇO DE TRABALHO'){const h=E('div',null,'page-heading'),copy=E('div');copy.append(E('span',kicker,'eyebrow'),E('h1',title),E('p',subtitle));h.append(copy,E('span',new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}),'date-badge'));return h;}
function cards(nodes){const grid=E('div',null,'cards');for(const n of nodes){const card=E('button',null,'card'),top=E('div',null,'card-top');window.WorkOSAppearance?.setModuleHover?.(card,moduleColorContext(n));top.append(E('span',icons[n.title]||'▤','card-icon'),E('span','↗','card-arrow'));card.append(top,E('h3',n.title||'Página sem título'),E('p',descriptions[n.title]||'Documentação e referências desta seção.'));card.onclick=()=>openPage(n.id);grid.append(card);}return grid;}
function pageList(nodes){const list=E('div',null,'page-list');if(!nodes.length)return E('div','Nenhuma página encontrada. Experimente outro termo.','empty');for(const n of nodes){const button=E('button',null,'page-row'),text=E('div');text.append(E('strong',n.title||'Página sem título'),E('small',ancestors(n).slice(0,-1).map(a=>a.title).join(' / ')||'Página principal'));button.append(text,E('span','↗'));button.onclick=()=>openPage(n.id);list.append(button);}return list;}
function home(){crumb();$('#home').classList.add('active');const v=$('#view');v.replaceChildren(heading('Tudo para seguir em frente.','Encontre uma referência, consulte um procedimento e continue sua operação.'));const hero=E('div',null,'hero'),copy=E('div');copy.append(E('span','UM PONTO DE PARTIDA','eyebrow'),E('h2','O conhecimento da equipe, conectado.'),E('p','Navegue pelas áreas ou busque uma página. O conteúdo aqui corresponde à última sincronização concluída com o Notion.'));hero.append(copy,E('div','↗','hero-mark'));const search=E('div',null,'search-box'),input=E('input');input.type='search';input.placeholder='Buscar pelo nome de uma página…';input.setAttribute('aria-label','Buscar páginas por título');search.append(E('span','⌕'),input);const results=E('div'),section=E('div',null,'section-title');section.append(E('h2','Explore as áreas'),E('span',tree.nodes.length+' páginas disponíveis'));results.append(section,cards(homeModules(roots())));v.append(hero,search,results);input.oninput=()=>{if(input.value.trim()){const q=fold(input.value);results.replaceChildren(pageList(tree.nodes.filter(n=>fold(n.title).includes(q))));}else results.replaceChildren(section,cards(homeModules(roots())));};if(!tree.nodes.length)v.append(E('div','Ainda não há páginas publicadas disponíveis para sua conta.','empty'));}
async function readDirectory(){
 if(directoryCache)return directoryCache;
 const pending=(async()=>{const rows=[];const states=await request('/rest/v1/workos_directory_sources?select=kind,published_at');for(let offset=0;;offset+=500){const part=await request('/rest/v1/workos_directory?select=*&order=notion_id&limit=500&offset='+offset);rows.push(...part);if(part.length<500)break;}return {rows,readyTypes:states.filter(s=>s.published_at).map(s=>s.kind),publishedAt:Object.fromEntries(states.map(s=>[s.kind,s.published_at]))};})();directoryCache=pending;try{const data=await pending;if(data.readyTypes.length<10&&directoryCache===pending)directoryCache=null;return data;}catch(error){if(directoryCache===pending)directoryCache=null;throw error;}
}
async function showModule(node){
 const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);selectNav(path[0].id);v.replaceChildren(E('p','Carregando módulo…','loading'));
 try{let page=cache.get(node.id);if(!page){const rows=await request('/rest/v1/workos_pages?notion_id=eq.'+node.notion_id+'&source_id=eq.'+SOURCE+'&select=blocks&limit=1');if(!rows.length)throw Error('Este módulo não está mais disponível. Atualize a navegação.');page=rows[0];cache.set(node.id,page);}if(turn!==epoch)return;v.replaceChildren(renderModule(node,{tree,page,onPage:openPage,formatDate,loadDirectory:readDirectory}));}
 catch(error){if(turn===epoch)v.replaceChildren(E('div',error.message,'empty error-state'));}
}
async function showAttendanceProcedure(node){
 const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);$('#breadcrumbs').hidden=true;selectNav(path[0].id);v.replaceChildren(E('p','Carregando procedimento…','loading'));
 try{let page=cache.get(node.id);if(!page){const rows=await request('/rest/v1/workos_pages?notion_id=eq.'+node.notion_id+'&source_id=eq.'+SOURCE+'&select=blocks&limit=1');if(!rows.length)throw Error('Este procedimento não está mais disponível. Atualize a navegação.');page=rows[0];cache.set(node.id,page);}if(turn!==epoch)return;v.replaceChildren(renderAttendanceProcedure({node,blocks:page.blocks,map:tree.map,onPage:openPage,formatDate}));}
 catch(error){if(turn===epoch)v.replaceChildren(E('div',error.message,'empty error-state'));}
}
async function showPage(node){
 $('#view').classList.remove('useful-tips-page');
 const kind=organizationKind(node);
 const operationKind=operationPageKind(node);
 if(isAttendanceProcedure(node))return showAttendanceProcedure(node);
  if(isCollaboratorsPage(node)||kind||isEquipmentPage(node)||operationKind||isPlansPage(node)||isWalletsPage(node)||isTechnicalDocumentationPage(node)||isAttendanceHub(node)){
  epoch++;
  const path=ancestors(node);
  crumb(path);
  selectNav(path[0].id);
   if(isEquipmentPage(node)||operationKind||isPlansPage(node)||isWalletsPage(node)||isTechnicalDocumentationPage(node)) directoryCache=null;
   $('#view').replaceChildren(isEquipmentPage(node)?renderEquipment({loadDirectory:readDirectory}):operationKind?renderOperations({kind:operationKind,loadDirectory:readDirectory}):isPlansPage(node)?renderPlans({loadDirectory:readDirectory}):isWalletsPage(node)?renderWallets({loadDirectory:readDirectory}):isTechnicalDocumentationPage(node)?renderTechnicalDocumentation({loadDirectory:readDirectory,node,onPage:openPage}):isAttendanceHub(node)?renderAttendanceHub(node,{onPage:openPage}):kind?renderOrganization({kind,loadDirectory:readDirectory}):renderCollaborators({loadDirectory:readDirectory}));
  return;
 }
 if(moduleDefinition(node))return showModule(node);const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);const root=path[0];document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.id===root.id));const usefulTips=fold(node.title||'')==='dicas uteis'&&path.slice(0,-1).some(page=>fold(page.title||'')==='suporte');
 const title=heading(node.title||'Página sem título',usefulTips?'Consulte as orientações reunidas pela equipe de Suporte.':path.slice(0,-1).map(n=>n.title).join(' / '),usefulTips?'SUPORTE':'DOCUMENTAÇÃO DA OPERAÇÃO');
 if(usefulTips)title.querySelector('.date-badge').remove();
 v.classList.toggle('useful-tips-page',usefulTips);
 v.replaceChildren(title);const tools=E('div',null,'article-tools'),url=safeUrl(node.notion_url);if(url){const a=E('a','Abrir no Notion ↗','inline-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';tools.append(a);}tools.append(E('span','Conteúdo atualizado em '+formatDate(node.notion_edited_at)));v.append(tools);if(node.children.length){const s=E('div',null,'section-title');s.append(E('h2','Nesta seção'),E('span',node.children.length+' páginas'));v.append(s,pageList(node.children));}const content=E('div',null,'article-layout'),article=E('article',null,'article'),tocNode=E('aside',null,'toc');tocNode.removeAttribute('style');content.append(article);article.append(E('p','Carregando conteúdo…','loading'));v.append(content);try{let page=cache.get(node.id);if(!page){const data=await request('/rest/v1/workos_pages?notion_id=eq.'+node.notion_id+'&source_id=eq.'+SOURCE+'&select=blocks&limit=1');if(!data.length)throw Error('Esta página não está mais disponível. Atualize a navegação.');page=data[0];cache.set(node.id,page);}if(turn!==epoch)return;article.replaceChildren();const toc=[];article.append(renderBlocks(page.blocks,{map:tree.map,onPage:openPage,original:url,toc}));if(toc.length){tocNode.append(E('strong','NESTA PÁGINA'));for(const h of toc){const a=E('a',h.title);a.href='#'+h.id;a.onclick=e=>{e.preventDefault();document.getElementById(h.id)?.scrollIntoView({behavior:'smooth',block:'start'});};tocNode.append(a);}content.append(tocNode);}if(!page.blocks?.length&&!node.children.length)article.append(E('p','Esta página ainda não possui conteúdo no Notion.','empty'));}catch(error){if(turn===epoch)article.replaceChildren(E('div',error.message,'empty error-state'));}}
function route(){$('#view').classList.remove('useful-tips-page');if(!session||$('#portal').hidden)return;$('#home').classList.remove('active');document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));const match=location.hash.match(/^#page\/([a-f0-9-]+)$/i);const node=match?tree.map.get(idKey(match[1])):null;window.WorkOSAppearance?.setContext(moduleColorContext(node));if(match){if(node)showPage(node);else{epoch++;$('#view').replaceChildren(E('div','Página indisponível. Volte à visão geral ou atualize a navegação.','empty'));crumb();}}else{epoch++;home();}window.scrollTo(0,0);}
if(session)load();
