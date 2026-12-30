import {renderUsefulTips} from './useful-tips.js';
import {idKey,fold,hierarchy,ancestors,safeUrl,totalDescendants} from './model.js';
import {renderBlocks} from './render.js';
import {visiblePages,homeModules} from './settings-visibility.js';
import {moduleDefinition,renderModule} from './modules.js';
import {renderCollaborators} from './collaborators.js';
import {isCollaboratorsPage} from './collaborators-model.js';
import {organizationKind} from './organization-model.js';
import {renderOrganization} from './organization.js';
import {isEquipmentPage,renderEquipment,closeEquipmentPopover} from './equipment.js';
import {createEquipmentAccess} from './equipment-access.js';
import {createGuestAccess} from './guest-access.js';
import {safeDirectoryQuery,restoreSafeDirectoryRows} from './directory-public.js';
import {operationPageKind} from './operations-model.js';
import {renderOperations,closeOperationOverlay} from './operations.js';
import {isPlansPage} from './commercial-model.js';
import {renderPlans} from './commercial.js';
import {isWalletsPage} from './finance-model.js';
import {renderWallets} from './finance.js';
import {isTechnicalDocumentationPage} from './documentation-model.js';
import {renderTechnicalDocumentation} from './documentation.js';
import {isAttendanceHub,isAttendanceProcedure,renderAttendanceHub,renderAttendanceProcedure} from './support.js';
import {moduleColorContext} from './module-colors.js';
import {syncWorkosSource} from './notion-sync.js';
import {notionSyncTarget} from './notion-sync-target.js';
const BASE='https://mavwaulkfeppjwftiohj.supabase.co',KEY='sb_publishable_JIuXJSSP_VduRn1NOWyrmA_maPtOjxY';
const $=s=>document.querySelector(s),E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
let session=null,visitor=false,canManage=false,tree=hierarchy([]),cache=new Map(),directoryCache=null,epoch=0;
let visitorName=sessionStorage.getItem('workos-visitor-name')||'';
let notionSource=null,notionToastTimer=null,notionSyncActive=false,notionSyncPanel=null;
try{session=JSON.parse(sessionStorage.getItem('workos-session')||'null');}catch{}
visitor=!session&&sessionStorage.getItem('workos-visitor')==='1';
const saveSession=s=>{session=s;if(s)sessionStorage.setItem('workos-session',JSON.stringify(s));else sessionStorage.removeItem('workos-session');};
const saveVisitor=value=>{visitor=value;if(value)sessionStorage.setItem('workos-visitor','1');else sessionStorage.removeItem('workos-visitor');};
async function request(path,options={},auth=true){
 if(auth&&session&&session.expires_at*1000<Date.now()+30000){const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})},false);saveSession({...next,expires_at:Math.floor(Date.now()/1000)+next.expires_in});}
 let r;try{r=await fetch(BASE+path,{...options,signal:AbortSignal.timeout(20000),headers:{apikey:KEY,'Content-Type':'application/json',...(auth&&session?{Authorization:'Bearer '+session.access_token}:{}),...options.headers}})}catch(error){if(path.includes('equipment-credentials'))throw Error('A consulta de credenciais ainda não foi ativada neste ambiente.');throw error}
 const d=await r.json().catch(()=>null);if(!r.ok){if(r.status===401&&auth&&session){signOut();throw Error('Sua sessão expirou. Entre novamente.');}if(path.includes('workos_pages_visible')&&(d?.code==='PGRST202'||r.status===404))throw Error('A entrada como visitante ainda não foi ativada na base de dados.');if(path.includes('workos_directory_public')&&(d?.code==='PGRST202'||r.status===404))throw Object.assign(new Error('A consulta protegida ainda não foi ativada.'),{code:'directory_rpc_missing'});if(r.status===400&&path.includes('/token'))throw Error('Confira seu e-mail e sua senha.');if(d?.code==='PGRST205'||d?.code==='42P01')throw Error('A busca de registros ainda não foi ativada.');if(path.includes('equipment-credentials'))throw Error(r.status===404?'A consulta de credenciais ainda não foi ativada neste ambiente.':d?.error==='invalid_password'?'Senha incorreta. Tente novamente.':d?.error==='unlock_expired'?'Confirme sua senha novamente para continuar.':d?.error==='not_configured'?'A consulta protegida ainda não foi ativada.':'Não foi possível confirmar sua identidade. Tente novamente.');if(r.status===403||d?.code==='42501')throw Error('Seu acesso ao conteúdo ainda precisa ser liberado pelo responsável.');throw Error('Não foi possível concluir a consulta. Tente novamente.');}return d;
}
const readPages=(payload={})=>request('/rest/v1/rpc/workos_pages_visible',{method:'POST',body:JSON.stringify(payload)});
const equipmentAccess=createEquipmentAccess(payload=>request('/functions/v1/equipment-credentials',{method:'POST',body:JSON.stringify(payload)}));
const guestAccess=createGuestAccess(async payload=>{
 let response;try{response=await fetch(BASE+'/functions/v1/workos-guest-reveal',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)})}catch{throw Error('Não foi possível consultar os dados protegidos. Tente novamente.')}
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error(data.error==='invalid_invite'?'Código inválido ou vencido. Solicite outro convite ao responsável.':data.error==='not_found'?'Registro não encontrado.':'Não foi possível consultar os dados protegidos. Tente novamente.'),{code:data.error});
 return data;
},()=>{signOut();setLoginMode('personal')},{onExpire:()=>{if(visitor)route()},inviteRequest:async payload=>{
 let response;try{response=await fetch(BASE+'/functions/v1/workos-guest-invite',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)})}catch{throw Error('Não foi possível enviar ou confirmar o e-mail. Tente novamente.')}
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error==='invalid_otp'?'Código de e-mail inválido ou vencido.':data.error==='daily_limit'?'Limite diário de emissões atingido para este e-mail.':data.error==='rate_limited'?'Aguarde um pouco antes de tentar novamente.':data.error==='email_unavailable'?'O envio de e-mail ainda não está disponível. Solicite um código ao responsável.':'Não foi possível gerar o código diário. Tente novamente.');
 return data;
}});
function signOut(){closeEquipmentPopover();closeOperationOverlay(true);equipmentAccess.clear();guestAccess.clear();epoch++;saveSession(null);saveVisitor(false);visitorName='';sessionStorage.removeItem('workos-visitor-name');canManage=false;cache.clear();directoryCache=null;tree=hierarchy([]);updateNotionSource(null);$('#notion-nav').hidden=true;window.WorkOSAppearance?.setContext(null);window.WorkOSMobileNav?.close();$('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');$('#menu').setAttribute('aria-label','Abrir navegação');$('#view').replaceChildren();$('#areas').replaceChildren();$('#portal').hidden=true;$('#login').hidden=false;$('#password').value='';$('#visitor-name').value='';}
function notionToast(message,{error=false,duration=3600}={}){let toast=document.querySelector('.notion-nav-toast');if(!toast){toast=E('div',null,'notion-nav-toast');toast.setAttribute('role','status');toast.setAttribute('popover','manual');document.body.append(toast);}toast.textContent=message;toast.classList.toggle('is-error',error);try{if(toast.showPopover&&!toast.matches(':popover-open'))toast.showPopover();}catch{toast.style.display='block';}clearTimeout(notionToastTimer);if(duration)notionToastTimer=setTimeout(()=>toast.remove(),duration);}
function closeNotionSyncPanel(){if(!notionSyncPanel)return;try{notionSyncPanel.hidePopover?.()}catch{}notionSyncPanel.remove();notionSyncPanel=null;}
function syncStatusIcon(state){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),paths={connecting:['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20','M2 12h20','M12 2c2.4 2.7 3.6 6 3.6 10S14.4 19.3 12 22c-2.4-2.7-3.6-6-3.6-10S9.6 4.7 12 2z'],reading:['M6 3h12M6 21h12','M7 3v3.5c0 1.5 1.2 2.6 2.8 3.4L12 11l2.2-1.1C15.8 9.1 17 8 17 6.5V3','M7 21v-3.5c0-1.5 1.2-2.6 2.8-3.4L12 13l2.2 1.1c1.6.8 2.8 1.9 2.8 3.4V21'],done:['M4 12.5 9.2 17.5 20.5 6.5'],error:['M12 3 22 21H2z','M12 9v5','M12 17.5h.01']};svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','notion-sync-source-icon');svg.setAttribute('role','img');svg.setAttribute('aria-label',({connecting:'Conectando',reading:'Lendo',done:'Concluída',error:'Falha'})[state]||'Aguardando');svg.dataset.iconState=state;svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');for(const d of paths[state]??paths.connecting){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);svg.append(path);}return svg;}
function transitionSyncIcon(item,state){const slot=item.status.querySelector('.notion-sync-source-icon-slot'),old=slot.querySelector('svg:not(.is-exiting)');if(old?.dataset.iconState===state)return;slot.querySelectorAll('svg.is-exiting').forEach(icon=>icon.remove());const next=syncStatusIcon(state);next.classList.add('is-entering');slot.append(next);requestAnimationFrame(()=>{next.classList.add('is-visible');old?.classList.add('is-exiting');});setTimeout(()=>old?.remove(),240);}
function createNotionSyncPanel(target,sources){closeNotionSyncPanel();clearTimeout(notionToastTimer);document.querySelector('.notion-nav-toast')?.remove();const panel=E('section',null,'notion-sync-panel');panel.setAttribute('popover','manual');panel.setAttribute('aria-labelledby','notion-sync-panel-title');const head=E('div',null,'notion-sync-panel-head'),heading=E('div');heading.append(E('span','SYNC DO MÓDULO','eyebrow'),E('h2',null,'notion-sync-panel-title'));heading.querySelector('h2').textContent=target.label;const close=E('button','×','notion-sync-close');close.type='button';close.setAttribute('aria-label','Fechar painel de sincronização');head.append(heading,close);const summary=E('p','Preparando sincronização…','notion-sync-summary'),progress=document.createElement('progress');progress.max=sources.length;progress.value=0;progress.setAttribute('aria-label','Bases sincronizadas');const nav=E('div',null,'notion-sync-navigation'),select=document.createElement('select');select.setAttribute('aria-label','Escolher página do módulo');const pages=tree.nodes.filter(n=>idKey(n.notion_id??n.id)===target.moduleId||ancestors(n).some(a=>idKey(a.notion_id??a.id)===target.moduleId));for(const page of pages){const option=E('option',page.title||'Página sem título');option.value=page.id;select.append(option);}const go=E('button','Abrir página','notion-sync-action');go.type='button';go.onclick=()=>{if(select.value)openPage(select.value)};nav.append(select,go);const list=E('ol',null,'notion-sync-sources'),rows=new Map();for(const source of sources){const row=E('li',null,'notion-sync-source'),label=E('strong',source.label),status=E('span',null,'notion-sync-source-status'),slot=E('span',null,'notion-sync-source-icon-slot'),detail=E('span','Na fila…','notion-sync-source-detail');slot.append(syncStatusIcon('connecting'));status.append(slot,detail);row.append(label,status);list.append(row);rows.set(source,{row,status,detail});}const actions=E('div',null,'notion-sync-panel-actions'),retry=E('button','Tentar novamente','notion-sync-action'),dismiss=E('button','Fechar','notion-sync-action secondary');retry.type='button';dismiss.type='button';retry.hidden=true;actions.append(retry,dismiss);panel.append(head,summary,progress,nav,list,actions);document.body.append(panel);try{panel.showPopover()}catch{panel.style.display='block'}close.onclick=dismiss.onclick=closeNotionSyncPanel;notionSyncPanel=panel;return {panel,summary,progress,rows,retry};}
function updateNotionSource(node){notionSource=canManage&&node&&safeUrl(node.notion_url)?{title:node.title||'Sem título',url:safeUrl(node.notion_url),target:notionSyncTarget(node)}:null;const button=$('#notion-source'),sync=$('#notion-sync');button.disabled=!notionSource;button.title=notionSource?'Abrir '+notionSource.title+' no Notion':'Abra uma página do WorkOS para ver a fonte no Notion';sync.disabled=!notionSource||notionSyncActive;sync.title=notionSource?'Sincronizar '+(notionSource.target?.label||notionSource.title)+' no Notion':'Abra uma página do WorkOS para sincronizar sua fonte';}
$('#notion-source').onclick=()=>{if(!notionSource)return;const page=notionSource;notionToast('Redirecionando para a página '+page.title+' no documento Notion');setTimeout(()=>window.location.assign(page.url),900);};
async function syncNotionSource(source){
 if(!session||!canManage)throw Error('A sincronização está disponível apenas para contas autorizadas.');
 const controller=new AbortController();let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('A sincronização de '+source.label+' demorou demais. Tente novamente.'))},110000);});
 try{return await Promise.race([(async()=>{
  await request('/auth/v1/user');
  let response;try{response=await fetch(BASE+'/functions/v1/'+source.endpoint,{method:'POST',cache:'no-store',signal:controller.signal,headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(source.type?{type:source.type}:{page_id:source.pageId})});}catch{throw Error('Não foi possível conectar ao sincronizador de '+source.label+'. Tente novamente.');}
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(response.status===401?'Sua sessão expirou. Entre novamente.':'Não foi possível sincronizar '+source.label+' com o Notion'+(data.error?' ('+data.error+').':'.'));
  return data;
 })(),timeout]);}finally{clearTimeout(timer);}
}
$('#notion-sync').onclick=async()=>{
 if(notionSyncActive||!notionSource?.target)return;
 const target=notionSource.target;
 const sources=target.sources?.length?target.sources:[target],panelState=sources.length>1?createNotionSyncPanel(target,sources):null,button=$('#notion-sync'),started=Date.now();
 notionSyncActive=true;button.disabled=true;button.classList.add('is-syncing');const completed=new Set(),failed=new Map();let current='Preparando sincronização…';
 const renderProgress=()=>{const elapsed=Math.floor((Date.now()-started)/1000),done=completed.size;button.title=current;const line=current+' · '+elapsed+' s · '+done+'/'+sources.length+' bases';if(panelState){panelState.summary.textContent=line;panelState.progress.value=done;}else notionToast(line,{duration:0});};
 const ticker=setInterval(renderProgress,1000);renderProgress();
 const run=async pending=>{for(let sourceIndex=0;sourceIndex<pending.length;sourceIndex++){const source=pending[sourceIndex],item=panelState?.rows.get(source);current='Sincronizando '+source.label;if(item){item.row.dataset.state='running';transitionSyncIcon(item,'connecting');item.detail.textContent='';}renderProgress();try{const result=await syncWorkosSource(source,syncNotionSource,({result})=>{if(!result||!item)return;const count=result.pages_read??result.records_read;transitionSyncIcon(item,'reading');item.detail.textContent=count==null?'':count+(result.total_pages!=null?' de '+result.total_pages:'')+' registros';},sourceIndex,pending.length);completed.add(source);failed.delete(source);if(item){const count=result.records_read??result.pages_read;item.row.dataset.state='done';transitionSyncIcon(item,'done');item.detail.textContent=count==null?'':count+' registros';}}catch(error){failed.set(source,error);if(item){item.row.dataset.state='error';transitionSyncIcon(item,'error');item.detail.textContent=error.message||'Falha ao sincronizar.';}}renderProgress();}};
 try{await run(sources);if(completed.size){directoryCache=null;cache.clear();if(!(await load()))throw Error('As bases foram publicadas, mas não foi possível atualizar a tela. Recarregue a página.');}if(panelState){const errors=failed.size;panelState.summary.textContent=errors?'Concluída parcialmente · '+completed.size+' de '+sources.length+' bases atualizadas.':'Sincronização de '+target.label+' concluída · '+completed.size+' bases atualizadas.';panelState.progress.value=completed.size;panelState.retry.hidden=!errors;panelState.retry.onclick=async()=>{if(notionSyncActive)return;notionSyncActive=true;button.disabled=true;button.classList.add('is-syncing');panelState.retry.disabled=true;try{await run([...failed.keys()]);if(completed.size){directoryCache=null;cache.clear();if(!(await load()))panelState.summary.textContent='A sincronização terminou, mas a tela não foi atualizada. Recarregue a página.';}const remaining=failed.size;panelState.summary.textContent=remaining?'Ainda há '+remaining+' base(s) com falha.':'Sincronização de '+target.label+' concluída · '+completed.size+' bases atualizadas.';panelState.retry.hidden=!remaining;}finally{notionSyncActive=false;button.classList.remove('is-syncing');button.disabled=!notionSource;panelState.retry.disabled=false;}};}else if(failed.size){const [error]=failed.values();notionToast(error.message||'Não foi possível concluir a sincronização.',{error:true,duration:5000});}else notionToast('Sincronização de '+target.label+' concluída.');}
 catch(error){if(panelState){panelState.summary.textContent=error.message||'Não foi possível concluir a sincronização.';panelState.panel.classList.add('is-error');}else notionToast(error.message||'Não foi possível concluir a sincronização.',{error:true,duration:5000});}
 finally{clearInterval(ticker);notionSyncActive=false;button.classList.remove('is-syncing');button.disabled=!notionSource;button.title=notionSource?'Sincronizar o módulo de '+(notionSource.target?.label||notionSource.title)+' com o Notion':'Abra uma página do WorkOS para sincronizar sua fonte';}
};
$('#logout').onclick=()=>{const token=session?.access_token;signOut();if(token)fetch(BASE+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token}}).catch(()=>{});};
let loginMode='personal',loginModeTurn=0;
async function setLoginMode(mode){
 const content=$('#login-mode-content'),turn=++loginModeTurn,guest=mode==='visitor';
 content.getAnimations().forEach(animation=>animation.cancel());
 content.style.height='';content.style.overflow='';
 $('#login-mode-personal').setAttribute('aria-pressed',String(!guest));
 $('#login-mode-visitor').setAttribute('aria-pressed',String(guest));
 if(mode===loginMode)return;
 const oldHeight=content.getBoundingClientRect().height;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced){
  content.style.height=oldHeight+'px';content.style.overflow='hidden';
  await content.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-6px)'}],{duration:130,easing:'ease-in'}).finished.catch(()=>{});
  if(turn!==loginModeTurn)return;
 }
 $('#login-form').hidden=guest;$('#visitor-form').hidden=!guest;
 $('#login-title').textContent=guest?'Entre como visitante':'Entre no seu espaço';
 $('#login-description').textContent=guest?'Informe seu nome se quiser. Você também pode entrar anonimamente.':'Acesse com sua conta autorizada.';
 $('#login-message').textContent='';loginMode=mode;
 if(reduced)return;
 content.style.height='auto';const newHeight=content.getBoundingClientRect().height;
 content.style.height=oldHeight+'px';
 await content.animate([{height:oldHeight+'px',opacity:0,transform:'translateY(6px)'},{height:newHeight+'px',opacity:1,transform:'translateY(0)'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'}).finished.catch(()=>{});
 if(turn!==loginModeTurn)return;
 content.getAnimations().forEach(animation=>animation.cancel());content.style.height='';content.style.overflow='';
}
$('#login-mode-personal').onclick=()=>setLoginMode('personal');
$('#login-mode-visitor').onclick=()=>setLoginMode('visitor');
$('#visitor-form').onsubmit=async e=>{e.preventDefault();const button=$('#visitor-enter');button.disabled=true;visitorName=$('#visitor-name').value.trim();if(visitorName)sessionStorage.setItem('workos-visitor-name',visitorName);else sessionStorage.removeItem('workos-visitor-name');saveSession(null);saveVisitor(true);$('#login-message').textContent='';try{await load();}finally{button.disabled=false;}};
$('#login-form').onsubmit=async e=>{e.preventDefault();const button=$('#enter');button.disabled=true;$('#login-message').textContent='Entrando…';try{const d=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('#email').value.trim(),password:$('#password').value})},false);saveVisitor(false);visitorName='';sessionStorage.removeItem('workos-visitor-name');saveSession({...d,expires_at:Math.floor(Date.now()/1000)+d.expires_in});$('#password').value='';$('#login-message').textContent='';await load();}catch(error){$('#login-message').textContent=error.message;}finally{button.disabled=false;}};
const icons={Pessoas:'♧','Operações':'▦',Infraestrutura:'⌘',Comercial:'↗',Financeiro:'◷','Configurações':'⚙','Documentação':'▤'};
const moduleAccentHues={red:0,blue:235,green:145,yellow:45,purple:270,orange:25,pink:330,cream:42,brown:28,gray:220};
const descriptions={Pessoas:'Equipes, departamentos e setores.','Operações':'Atendimentos e rotinas da operação.',Infraestrutura:'Equipamentos e estrutura da rede.',Comercial:'Planos e referências comerciais.',Financeiro:'Informações e rotinas financeiras.','Configurações':'Recursos, categorias e ferramentas.','Documentação':'Guias e procedimentos para o dia a dia.'};
async function load(){const turn=++epoch;$('#login').hidden=true;$('#portal').hidden=false;$('#view').replaceChildren(E('p','Carregando seu espaço…','loading'));try{
 const verifiedUser=visitor?null:await request('/auth/v1/user');if(turn!==epoch)return;
 canManage=visitor?false:await request('/rest/v1/rpc/workos_can_manage',{method:'POST',body:'{}'});
 if(!visitor&&!canManage){const memberships=await request('/rest/v1/workos_members?select=user_id&limit=1');if(!memberships?.length)throw Error('Sua conta ainda não está autorizada no WorkOS. Solicite a liberação ao responsável.');}
 $('#notion-nav').hidden=!canManage;$('#logout').textContent=visitor?'Entrar':'Sair';$('.header-label').textContent=visitor&&visitorName?'VISITANTE · '+visitorName:'CENTRO DE OPERAÇÕES';
 const rows=[];for(let offset=0;;offset+=500){const chunk=await readPages({p_offset:offset,p_limit:500});rows.push(...chunk);if(chunk.length<500)break;}
 if(turn!==epoch)return false;tree=hierarchy(visiblePages(rows,verifiedUser?.email,canManage));cache.clear();directoryCache=null;const dates=rows.map(r=>r.synced_at).filter(Boolean).sort();$('#sync-time').textContent=dates.length?'Última cópia: '+formatDate(dates.at(-1)):'Nenhuma página publicada.';buildNav();route();return true;
 }catch(error){if(turn!==epoch)return false;$('#view').replaceChildren(E('div',error.message,'empty error-state'));return false;}}
function formatDate(value){const d=new Date(value);return Number.isNaN(+d)?'data indisponível':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function roots(){return tree.roots.filter(n=>n.title?.trim());}
function buildNav(){const nav=$('#areas');nav.replaceChildren();for(const n of roots()){const b=E('button'),accent=moduleColorContext(n)?.color;b.dataset.id=n.id;if(accent&&moduleAccentHues[accent]!=null){b.dataset.moduleAccent=accent;b.style.setProperty('--nav-module-hue',String(moduleAccentHues[accent]));}b.setAttribute('aria-label',n.title);b.title=n.title;b.append(E('span',icons[n.title]||'▤'),E('span',n.title),E('span',String(totalDescendants(n)),'nav-count'));b.onclick=()=>openPage(n.id);nav.append(b);}}
function openPage(id){const hash='#page/'+id;$('#sidebar').classList.remove('open','pwa-nav-open');$('#menu').setAttribute('aria-expanded','false');$('#menu').setAttribute('aria-label','Abrir navegação');window.WorkOSMobileNav?.close();if(location.hash===hash)route();else location.hash=hash;}
function selectNav(id){$('#home').classList.toggle('active',id==='home');document.querySelectorAll('nav button').forEach(button=>button.classList.toggle('active',button.dataset.id===id));}
$('#home').onclick=()=>{$('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');$('#menu').setAttribute('aria-label','Abrir navegação');window.WorkOSMobileNav?.close();location.hash='';route();};$('#menu').onclick=()=>{const open=$('#sidebar').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open));$('#menu').setAttribute('aria-label',open?'Fechar navegação':'Abrir navegação');};
window.addEventListener('hashchange',route);
function crumb(nodes=[]){const breadcrumbs=$('#breadcrumbs');breadcrumbs.hidden=false;const root=E('a','Visão geral');root.href='#';breadcrumbs.replaceChildren(root);for(const n of nodes){const a=E('a',n.title||'Sem título');a.href='#page/'+n.id;breadcrumbs.append(E('span','/'),a);}}
function heading(title,subtitle,kicker='SEU ESPAÇO DE TRABALHO'){const h=E('div',null,'page-heading'),copy=E('div');copy.append(E('span',kicker,'eyebrow'),E('h1',title),E('p',subtitle));h.append(copy,E('span',new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}),'date-badge'));return h;}
function cards(nodes){const grid=E('div',null,'cards');for(const n of nodes){const card=E('button',null,'card'),top=E('div',null,'card-top');window.WorkOSAppearance?.setModuleHover?.(card,moduleColorContext(n));top.append(E('span',icons[n.title]||'▤','card-icon'),E('span','↗','card-arrow'));card.append(top,E('h3',n.title||'Página sem título'),E('p',descriptions[n.title]||'Documentação e referências desta seção.'));card.onclick=()=>openPage(n.id);grid.append(card);}return grid;}
function pageList(nodes){const list=E('div',null,'page-list');if(!nodes.length)return E('div','Nenhuma página encontrada. Experimente outro termo.','empty');for(const n of nodes){const button=E('button',null,'page-row'),text=E('div');text.append(E('strong',n.title||'Página sem título'),E('small',ancestors(n).slice(0,-1).map(a=>a.title).join(' / ')||'Página principal'));button.append(text,E('span','↗'));button.onclick=()=>openPage(n.id);list.append(button);}return list;}
function home(){crumb();$('#home').classList.add('active');const v=$('#view');v.replaceChildren(heading('Tudo para seguir em frente.','Encontre uma referência, consulte um procedimento e continue sua operação.'));const hero=E('div',null,'hero'),copy=E('div');copy.append(E('span','UM PONTO DE PARTIDA','eyebrow'),E('h2','O conhecimento da equipe, conectado.'),E('p','Navegue pelas áreas ou busque uma página. O conteúdo aqui corresponde à última sincronização concluída com o Notion.'));hero.append(copy,E('div','↗','hero-mark'));const search=E('div',null,'search-box'),input=E('input');input.type='search';input.placeholder='Buscar pelo nome de uma página…';input.setAttribute('aria-label','Buscar páginas por título');search.append(E('span','⌕'),input);const results=E('div'),section=E('div',null,'section-title');section.append(E('h2','Explore as áreas'),E('span',tree.nodes.length+' páginas disponíveis'));results.append(section,cards(homeModules(roots())));v.append(hero,search,results);input.oninput=()=>{if(input.value.trim()){const q=fold(input.value);results.replaceChildren(pageList(tree.nodes.filter(n=>fold(n.title).includes(q))));}else results.replaceChildren(section,cards(homeModules(roots())));};if(!tree.nodes.length)v.append(E('div','Ainda não há páginas publicadas disponíveis para sua conta.','empty'));}
async function readDirectory(){
 if(directoryCache)return directoryCache;
 const pending=(async()=>{const rows=[];const states=await request('/rest/v1/workos_directory_sources?select=kind,published_at');for(let offset=0;;offset+=500){let part;try{part=await request('/rest/v1/rpc/workos_directory_public',{method:'POST',body:JSON.stringify({p_offset:offset,p_limit:500})});}catch(error){if(error.code!=='directory_rpc_missing'||visitor)throw error;part=restoreSafeDirectoryRows(await request(safeDirectoryQuery(offset)));}rows.push(...part);if(part.length<500)break;}return {rows,readyTypes:states.filter(s=>s.published_at).map(s=>s.kind),publishedAt:Object.fromEntries(states.map(s=>[s.kind,s.published_at]))};})();directoryCache=pending;try{const data=await pending;if((data.readyTypes.length<10||!data.readyTypes.includes("dica"))&&directoryCache===pending)directoryCache=null;return data;}catch(error){if(directoryCache===pending)directoryCache=null;throw error;}
}
function protectedContent(node,onReveal){
 const box=E('div',null,'protected-page-content'),message=E('p','O conteúdo desta página inclui credenciais. Confirme seu código de convite para manter o acesso até o vencimento, por no máximo 24 horas.'),button=E('button','Consultar conteúdo protegido','collaborator-guest-reveal');
 button.type='button';button.onclick=async()=>{button.disabled=true;const record=await guestAccess.reveal('pagina',node.notion_id);button.disabled=false;if(record)onReveal(record.blocks??[])};
 box.append(message,button);return box;
}
async function showModule(node){
 const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);selectNav(path[0].id);v.replaceChildren(E('p','Carregando módulo…','loading'));
 try{let page=cache.get(node.id);if(!page){const rows=await readPages({p_id:node.notion_id,p_blocks:true,p_limit:1});if(!rows.length)throw Error('Este módulo não está mais disponível. Atualize a navegação.');page=rows[0];cache.set(node.id,page);}if(turn!==epoch)return;const render=blocks=>v.replaceChildren(renderModule(node,{tree,page:{...page,blocks},onPage:openPage,formatDate,loadDirectory:readDirectory}));render(page.blocks);if(visitor&&page.protected_blocks)v.append(protectedContent(node,blocks=>{if(turn===epoch)render(blocks)}));}
 catch(error){if(turn===epoch)v.replaceChildren(E('div',error.message,'empty error-state'));}
}
async function showAttendanceProcedure(node){
 const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);$('#breadcrumbs').hidden=true;selectNav(path[0].id);v.replaceChildren(E('p','Carregando procedimento…','loading'));
 try{let page=cache.get(node.id);if(!page){const rows=await readPages({p_id:node.notion_id,p_blocks:true,p_limit:1});if(!rows.length)throw Error('Este procedimento não está mais disponível. Atualize a navegação.');page=rows[0];cache.set(node.id,page);}if(turn!==epoch)return;const render=blocks=>v.replaceChildren(renderAttendanceProcedure({node,blocks,map:tree.map,onPage:openPage,formatDate}));if(visitor&&page.protected_blocks)v.replaceChildren(protectedContent(node,blocks=>{if(turn===epoch)render(blocks)}));else render(page.blocks);}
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
   $('#view').replaceChildren(isEquipmentPage(node)?renderEquipment({loadDirectory:readDirectory,revealCredentials:visitor?id=>guestAccess.reveal('equipamento',id):id=>equipmentAccess.reveal(id)}):operationKind?renderOperations({kind:operationKind,loadDirectory:readDirectory}):isPlansPage(node)?renderPlans({loadDirectory:readDirectory}):isWalletsPage(node)?renderWallets({loadDirectory:readDirectory}):isTechnicalDocumentationPage(node)?renderTechnicalDocumentation({loadDirectory:readDirectory,node,onPage:openPage}):isAttendanceHub(node)?renderAttendanceHub(node,{onPage:openPage}):kind?renderOrganization({kind,loadDirectory:readDirectory}):renderCollaborators({loadDirectory:readDirectory,revealPersonal:visitor?id=>guestAccess.reveal('colaborador',id):null}));
  return;
 }
 if(moduleDefinition(node))return showModule(node);const turn=++epoch,v=$('#view'),path=ancestors(node);crumb(path);const root=path[0];document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.id===root.id));const usefulTips=fold(node.title||'')==='dicas uteis'&&path.slice(0,-1).some(page=>fold(page.title||'')==='suporte');
 const title=heading(node.title||'Página sem título',usefulTips?'Consulte as orientações reunidas pela equipe de Suporte.':path.slice(0,-1).map(n=>n.title).join(' / '),usefulTips?'SUPORTE':'DOCUMENTAÇÃO DA OPERAÇÃO');
 if(usefulTips)title.querySelector('.date-badge').remove();
 v.classList.toggle('useful-tips-page',usefulTips);
 v.replaceChildren(title);
 if(usefulTips){v.append(renderUsefulTips(readDirectory));return;}
 const tools=E('div',null,'article-tools'),url=safeUrl(node.notion_url);
 if(url){const a=E('a','Abrir no Notion ↗','inline-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';tools.append(a);}
 tools.append(E('span','Conteúdo atualizado em '+formatDate(node.notion_edited_at)));v.append(tools);
 if(node.children.length){const s=E('div',null,'section-title');s.append(E('h2','Nesta seção'),E('span',node.children.length+' páginas'));v.append(s,pageList(node.children));}
 const content=E('div',null,'article-layout'),article=E('article',null,'article'),tocNode=E('aside',null,'toc');tocNode.removeAttribute('style');content.append(article);article.append(E('p','Carregando conteúdo…','loading'));v.append(content);
 const renderArticle=blocks=>{
  tocNode.remove();article.replaceChildren();const toc=[];
  article.append(renderBlocks(blocks,{map:tree.map,onPage:openPage,original:url,toc}));
  if(toc.length){tocNode.replaceChildren(E('strong','NESTA PÁGINA'));for(const h of toc){const a=E('a',h.title);a.href='#'+h.id;a.onclick=e=>{e.preventDefault();document.getElementById(h.id)?.scrollIntoView({behavior:'smooth',block:'start'});};tocNode.append(a);}content.append(tocNode);}
  if(!blocks?.length&&!node.children.length)article.append(E('p','Esta página ainda não possui conteúdo no Notion.','empty'));
 };
 try{
  let page=cache.get(node.id);
  if(!page){const data=await readPages({p_id:node.notion_id,p_blocks:true,p_limit:1});if(!data.length)throw Error('Esta página não está mais disponível. Atualize a navegação.');page=data[0];cache.set(node.id,page);}
  if(turn!==epoch)return;
  if(visitor&&page.protected_blocks)article.replaceChildren(protectedContent(node,blocks=>{if(turn===epoch)renderArticle(blocks)}));
  else renderArticle(page.blocks);
 }catch(error){if(turn===epoch)article.replaceChildren(E('div',error.message,'empty error-state'));}
}
function route(){closeEquipmentPopover();closeOperationOverlay(true);$('#view').classList.remove('useful-tips-page');if((!session&&!visitor)||$('#portal').hidden)return;$('#home').classList.remove('active');document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));const match=location.hash.match(/^#page\/([a-f0-9-]+)$/i);const node=match?tree.map.get(idKey(match[1])):null;window.WorkOSAppearance?.setContext(moduleColorContext(node));updateNotionSource(node);if(match){if(node)showPage(node);else{epoch++;$('#view').replaceChildren(E('div','Página indisponível. Volte à visão geral ou atualize a navegação.','empty'));crumb();}}else{epoch++;home();}window.scrollTo(0,0);}
if(session||visitor)load();
