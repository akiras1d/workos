// Cole TODO o arquivo em uma NOVA Edge Function: workos-directory-sync.
// Usa os mesmos secrets NOTION_TOKEN e WORKOS_SYNC_TOKEN. Mantenha Verify JWT.
const text=parts=>(parts??[]).map(x=>x.plain_text??x.text?.content??'').join('');
const TYPES=Object.freeze({
 colaborador:{source:'3b5bc668-4d85-8072-8be9-000b4b4f0e0e',title:'Colaborador'},
 setor:{source:'3b5bc668-4d85-806b-a837-000b41ba3743',title:'Nome'},
 departamento:{source:'3b5bc668-4d85-808b-aec5-000b0db99f75',title:'Nome'}
 ,equipamento:{source:'3b5bc668-4d85-80de-8125-000b85db2828',title:'Nome'},
 pop:{source:'3bfbc668-4d85-800e-8854-000b2752919f',title:'Cadastro do ponto'},
 ocorrencia:{source:'3b5bc668-4d85-803b-a70d-000bc441cc89',title:'Título'},
 tarefa:{source:'3b5bc668-4d85-80ed-be3b-000b0c19cac7',title:'Título'},
 plano:{source:'3c0bc668-4d85-805b-bb54-000b50cc6124',title:'Nome'},
 carteira:{source:'3c0bc668-4d85-80ac-b5c7-000b5f0aaaf8',title:'Carteira'},
 documento:{source:'3b5bc668-4d85-808e-9134-000b20674c64',title:'Título',filter:{property:'Acesso',select:{equals:'Público interno'}}},
 dica:{source:'3d9bc668-4d85-80c0-a17d-000b8b337aa9',title:'Dica',filter:{property:'Status',status:{equals:'Publicado'}}}
});
export function normalizeRecord(page,type){
 const conf=TYPES[type];if(!conf)throw Error('Unknown directory type');
 if(page.archived||page.in_trash)throw Error('Archived page returned; batch not published');
 const p=page.properties??{};if(p[conf.title]?.type!=='title')throw Error('Title property not found: '+conf.title);
 // Import only the approved card fields. Residence is a city, birthday omits birth year.
 const profile=type==='dica'?{tags:(p.Tags?.multi_select??[]).map(tag=>tag.name),featured:p.Destaques?.checkbox===true}:type==='colaborador'?collaboratorProfile(p):type==='equipamento'?equipmentProfile(p):type==='pop'?popProfile(p):type==='ocorrencia'||type==='tarefa'?operationProfile(p,type):type==='plano'?planProfile(p):type==='carteira'?walletProfile(p):type==='documento'?documentProfile(p):organizationProfile(p,type);
 return {notion_id:page.id,name:text(p[conf.title].title),
  subtitle:type==='colaborador'?(p.Cargo?.multi_select??[]).map(x=>x.name).join(' · '):type==='departamento'||type==='tarefa'||type==='dica'?text(p['Descrição']?.rich_text):type==='ocorrencia'?p.Tipo?.select?.name??'':'',
  code:text(p['Código']?.rich_text)||null,status:p.Status?.status?.name??null,
  notion_url:page.url,notion_edited_at:page.last_edited_time,profile};
}
function operationProfile(properties,type){
 const relations=name=>{const property=properties[name];if(property?.has_more)throw Error('Incomplete relation '+name+'; snapshot not published');return (property?.relation??[]).map(row=>row.id);};
 const date=name=>properties[name]?.date?.start??null;
 return {version:1,
  priority:properties.Prioridade?.status?.name??properties.Prioridade?.select?.name??null,
  category:type==='ocorrencia'?properties.Tipo?.select?.name??null:properties.Categoria?.select?.name??null,
  impact:type==='ocorrencia'?properties.Impacto?.select?.name??null:null,
  origin:type==='ocorrencia'?properties.Origem?.select?.name??null:null,
  description:type==='tarefa'?text(properties['Descrição']?.rich_text)||null:null,
  opened:properties['Data de Abertura']?.created_time??properties['Criado em']?.created_time??null,
  completed:date('Data de conclusão'),
  responsible_ids:relations('Responsável'),
  department_ids:relations(type==='ocorrencia'?'🏬  Departamentos':'Departamentos'),
  sector_ids:relations(type==='ocorrencia'?'Setores':'Setor'),
  equipment_ids:relations(type==='ocorrencia'?'Equipamento envolvido':'Equipamentos'),
  occurrence_ids:type==='tarefa'?relations('Ocorrências'):[],
  task_ids:type==='ocorrencia'?relations('📋 Tarefas'):[]
 };
}
function planProfile(properties){
 const number=name=>properties[name]?.number??null;
 const select=name=>properties[name]?.select?.name??properties[name]?.status?.name??null;
 const formula=properties['Valor na pontualidade']?.formula;
 const price=number('Valor');
 return {version:1,technology:select('Tecnologia'),region:select('Marca / Região'),download:number('Download'),upload:number('Upload'),unit:select('Unidade'),price,punctual_price:formula?.number??(price==null?null:Math.max(0,price-10)),notes:text(properties['Observações']?.rich_text)||null};
}
function walletProfile(properties){const responsible=properties.Responsável;if(responsible?.has_more)throw Error('Incomplete relation Responsável; snapshot not published');return {version:1,charge_type:properties['Tipo de cobrança']?.select?.name??null,branches:(properties.Filial?.multi_select??[]).map(item=>item.name),printed:properties.Impressão?.checkbox===true,responsible_ids:(responsible?.relation??[]).map(item=>item.id),notes:text(properties.Observações?.rich_text)||null};}
function documentProfile(properties){const relations=name=>{const property=properties[name];if(property?.has_more)throw Error('Incomplete relation '+name+'; snapshot not published');return (property?.relation??[]).map(item=>item.id);};return {version_schema:1,type:properties.Tipo?.status?.name??properties.Tipo?.select?.name??null,category:properties.Categoria?.select?.name??null,tags:(properties.Tags?.multi_select??[]).map(item=>item.name),access:properties.Acesso?.select?.name??null,version:text(properties.Versão?.rich_text)||null,difficulty:properties.Dificuldade?.select?.name??null,priority:properties.Prioridade?.select?.name??null,reviewed:properties['Última revisão']?.date?.start??null,responsible_ids:relations('Responsável'),department_ids:relations('Departamento'),sector_ids:relations('Setor'),equipment_ids:relations('Equipamentos')};}
function equipmentProfile(properties){
 const textValue=name=>{const p=properties[name];if(!p)return null;if(p.rich_text)return text(p.rich_text)||null;if(p.title)return text(p.title)||null;if(p.url)return p.url;if(p.number!=null)return String(p.number);if(p.rollup?.array)return p.rollup.array.map(x=>x.rich_text?text(x.rich_text):x.title?text(x.title):x.plain_text??'').filter(Boolean).join(' · ')||null;return null;};
 const selectValue=name=>properties[name]?.select?.name||null;
 const relationIds=name=>(properties[name]?.relation??[]).map(row=>row.id);
 if(properties.Setor?.has_more||properties.Departamentos?.has_more||properties.Responsável?.has_more||properties['🏠 Pops / Pontos']?.has_more)throw Error('Incomplete equipment relation; snapshot not published');
 return {version:1,asset:textValue('Patrimônio'),serial:textValue('Número de série'),type:selectValue('Tipo'),manufacturer:selectValue('Fabricante'),model:selectValue('Modelo'),ip:textValue('IP'),mac:textValue('MAC Address'),login:textValue('Login'),password:textValue('Senha'),ssh:textValue('SSH'),accessPort:textValue('Access Port'),clients:textValue('Clientes conectados'),location:textValue('Localização'),link:textValue('Link'),status:properties.Status?.status?.name??null,pop_ids:relationIds('🏠 Pops / Pontos'),sector_ids:relationIds('Setor'),department_ids:relationIds('Departamentos'),responsible_ids:relationIds('Responsável'),installed:properties['Data de instalação']?.date?.start??null,warranty:properties['Garantia até']?.date?.start??null};
}
function popProfile(properties){return {version:1,type:properties.Tipo?.select?.name??null,city:properties.Cidade?.select?.name??null};}
function organizationProfile(properties,type){
 const relations=name=>{
  const property=properties[name];
  if(property?.has_more)throw Error('Incomplete relation '+name+'; snapshot not published');
  return (property?.relation??[]).map(row=>row.id);
 };
 return {version:1,
  manager_ids:relations(type==='departamento'?'Gestor':'Responsável'),
  collaborator_ids:relations('👥 Colaboradores'),
  ...(type==='departamento'?{sector_ids:relations('📂 Setores')}:{department_ids:relations('Departamento')})
 };
}
function collaboratorProfile(properties){
 const relations=name=>{
  const property=properties[name];
  if(property?.has_more)throw Error('Incomplete relation '+name+'; snapshot not published');
  return (property?.relation??[]).map(row=>row.id);
 };
 const birthDate=properties['Aniversário']?.date?.start;
 return {
  version:1,
  registration:properties['Matrícula']?.number??null,
  birthday:birthDate?'2000-'+birthDate.slice(5,10):null,
  phone:text(properties.Telefone?.rich_text)||null,
  workplace:properties['Local de trabalho']?.select?.name??null,
  residence:properties['Residência']?.select?.name??null,
  sector_ids:relations('Setores'),
  managed_sector_ids:relations('📂 Setor que gerencia')
 };
}
export async function syncDirectory(type,env,fetcher=fetch,pause=ms=>new Promise(r=>setTimeout(r,ms))){
 const conf=TYPES[type];if(!conf)throw Error('Unknown directory type');
 const token=env.NOTION_TOKEN,base=env.SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 if(!token||!base||!key)throw Error('Missing server configuration');
 async function rpc(name,body){const r=await fetcher(base+'/rest/v1/rpc/'+name,{method:'POST',signal:AbortSignal.timeout(20000),headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Directory database '+r.status);return r.json();}
 const state=await rpc('workos_directory_begin',{p_kind:type});
 if(state.source_id!==conf.source)throw Error('Directory source mismatch');
 let data;
 for(let attempt=0;attempt<4;attempt++){
  const r=await fetcher('https://api.notion.com/v1/data_sources/'+conf.source+'/query',{method:'POST',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03','Content-Type':'application/json'},body:JSON.stringify({page_size:100,...(conf.filter?{filter:conf.filter}:{}),...(state.cursor?{start_cursor:state.cursor}:{})})});
  if((r.status===429||r.status>=500)&&attempt<3){await pause(Math.min(5000,Math.max(500,Number(r.headers.get('retry-after')||2)*1000)));continue;}
  if(!r.ok){const detail=await r.json().catch(()=>({}));throw Error('Notion '+r.status+' | '+(detail.code??'')+' | '+(detail.message??''));}
  data=await r.json();break;
 }
 if(!data||!Array.isArray(data.results)||typeof data.has_more!=='boolean'||(data.has_more&&(!data.next_cursor||data.next_cursor===state.cursor)))throw Error('Invalid directory page or cursor');
 return rpc('workos_directory_commit',{p_kind:type,p_run_id:state.run_id,p_offset:state.processed,p_records:data.results.map(page=>normalizeRecord(page,type)),p_next_cursor:data.has_more?data.next_cursor:null});
}
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-workos-key','Access-Control-Allow-Methods':'POST,OPTIONS'};
const reply=(body,status=200)=>Response.json(body,{status,headers:{...cors,'Cache-Control':'no-store'}});
async function isManager(req,env,fetcher){
 const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
 if(!token||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return false;
 const key=env.SUPABASE_SERVICE_ROLE_KEY,base=env.SUPABASE_URL;
 const user=await fetcher(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000)});
 if(!user.ok)return false;
 const account=await user.json(),id=account.id;
 if(!/^[a-f0-9-]{36}$/i.test(id||''))return false;
 if(account.email?.toLowerCase()==='nickeduardo2007@gmail.com')return true;
 const manager=await fetcher(base+'/rest/v1/workos_privileged_users?user_id=eq.'+id+'&select=user_id&limit=1',{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000)});
 if(!manager.ok)return false;
 const rows=await manager.json();
 return Array.isArray(rows)&&rows.length>0;
}
export async function directoryHandler(req,env,fetcher=fetch){
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!env.WORKOS_SYNC_TOKEN)return reply({error:'WORKOS_SYNC_TOKEN não configurado'},503);
 try{
  if(req.headers.get('x-workos-key')!==env.WORKOS_SYNC_TOKEN&&!(await isManager(req,env,fetcher)))return reply({error:'Falha na autenticação'},401);
 }catch{return reply({error:'Não foi possível validar sua conta.'},502)}
 let body;try{body=await req.json();}catch{return reply({error:'Envie um JSON com o tipo de diretório.'},400)}
 if(!body||!Object.hasOwn(TYPES,body.type))return reply({error:'Tipo inválido. Use colaborador, setor, departamento, equipamento, pop, ocorrencia, tarefa, plano, carteira, documento ou dica.'},400);
 try{return reply(await syncDirectory(body.type,env,fetcher));}catch(error){console.error('Directory sync:',error instanceof Error?error.message:'Unknown error');return reply({status:'failed',error:error instanceof Error?error.message:'Unknown error',previous_data_preserved:true},502)}
}
if(typeof Deno!=='undefined')Deno.serve(req=>directoryHandler(req,{
 NOTION_TOKEN:Deno.env.get('NOTION_TOKEN'),WORKOS_SYNC_TOKEN:Deno.env.get('WORKOS_SYNC_TOKEN'),
 SUPABASE_URL:Deno.env.get('SUPABASE_URL'),SUPABASE_SERVICE_ROLE_KEY:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
}));
