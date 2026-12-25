import test from 'node:test';import assert from 'node:assert/strict';
import {PEOPLE_FILTERS,matchDirectory,attachPeopleSearch} from '../public/people-search.js';
import {normalizeRecord,directoryHandler,syncDirectory} from '../supabase/workos-directory-sync.mjs';
const rows=[{notion_id:'a',kind:'colaborador',name:'João',subtitle:'Analista de Operações',code:'12'},{notion_id:'b',kind:'setor',name:'Suporte',subtitle:'',code:'13'},{notion_id:'c',kind:'departamento',name:'Comercial',subtitle:'Vendas'}];
test('fixed filters have no pages or all option; type and accent independent search combine',()=>{assert.deepEqual(PEOPLE_FILTERS.map(f=>f.key),['colaborador','setor','departamento']);assert.equal(matchDirectory(rows,'colaborador','joao')[0].notion_id,'a');assert.equal(matchDirectory(rows,'colaborador','operacoes').length,1);assert.equal(matchDirectory(rows,'setor','joao').length,0);assert.equal(matchDirectory(rows,'','joao').length,0);assert.equal(matchDirectory(rows,'setor','13').length,1);});
class N{constructor(tag){this.tag=tag;this.children=[];this.value='';this.text='';this.className='';this.attrs={};this.listeners={};}set textContent(s){this.text=s;this.children=[];}get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}append(...xs){for(const n of xs){n.parent=this;this.children.push(n);}}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}focus(){document.activeElement=this;}addEventListener(type,listener){this.listeners[type]=listener;}after(n){this.afterNode=n;}setAttribute(k,v){this.attrs[k]=v;}replaceChildren(...xs){this.text='';this.children=[];this.append(...xs);}}
function find(n,p){if(p(n))return n;for(const c of n.children){const r=find(c,p);if(r)return r;}return null;}
function fixture(loader){globalThis.document={createElement:t=>new N(t)};const input=new N('input'),search=new N('div'),result=new N('section'),normal=new N('div');let pages=0;const control=attachPeopleSearch({input,search,result,normal,pageSearch:()=>{pages++;normal.hidden=false;result.hidden=true;},loadDirectory:loader});return {input,search,result,normal,...control,get pages(){return pages;}};}
test('no filter uses existing page search; selecting a type loads records; clear returns to pages',async()=>{let reads=0;const f=fixture(async()=>{reads++;return {rows,readyTypes:['colaborador','setor','departamento']};});f.input.value='joao';await f.input.oninput();assert.equal(f.pages,1);assert.equal(reads,0);await find(f.details,n=>n.tag==='button'&&n.value==='colaborador').onclick();assert.equal(reads,1);assert.ok(f.result.textContent.includes('João'));await f.clear.onclick();assert.equal(f.pages,2);assert.equal(f.result.hidden,true);});
test('late directory results cannot override page search after clearing filter',async()=>{let resolve;const f=fixture(()=>new Promise(r=>resolve=r));const pending=find(f.details,n=>n.tag==='button'&&n.value==='setor').onclick();await f.clear.onclick();resolve({rows,readyTypes:['setor']});await pending;assert.equal(f.result.hidden,true);assert.equal(f.normal.hidden,false);});
test('unsynced type displays pending state, not a misleading zero results',async()=>{const f=fixture(async()=>({rows:[],readyTypes:[]}));await find(f.details,n=>n.tag==='button'&&n.value==='departamento').onclick();assert.ok(f.result.textContent.includes('ainda não foram sincronizados'));assert.equal(f.normal.hidden,false);});
const env={WORKOS_SYNC_TOKEN:'test-only',NOTION_TOKEN:'test-only',SUPABASE_URL:'https://database.test',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
test('directory endpoint rejects unauthorized callers before any provider request',async()=>{let calls=0;const r=await directoryHandler(new Request('https://test',{method:'POST',body:'{"type":"colaborador"}'}),env,()=>{calls++;});assert.equal(r.status,401);assert.equal(calls,0);});
test('directory endpoint accepts the owner session without exposing the sync secret',async()=>{
 const paths=[];
 const fetcher=async url=>{paths.push(String(url));if(String(url).includes('/auth/v1/user'))return Response.json({id:'11111111-1111-4111-8111-111111111111',email:'nickeduardo2007@gmail.com'});if(String(url).includes('workos_directory_begin'))return Response.json({source_id:'3b5bc668-4d85-8072-8be9-000b4b4f0e0e',run_id:'run',processed:0});if(String(url).includes('api.notion.com'))return Response.json({results:[],has_more:false});return Response.json({status:'success',snapshot_published:true});};
 const request=new Request('https://test',{method:'POST',headers:{Authorization:'Bearer member-token'},body:'{"type":"colaborador"}'});
 const response=await directoryHandler(request,env,fetcher);
 assert.equal(response.status,200);assert.equal((await response.json()).snapshot_published,true);
 assert.ok(!paths.some(path=>path.includes('/workos_members?')));
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),'*');
});
test('directory endpoint rejects an ordinary member',async()=>{
 const fetcher=async url=>String(url).includes('/auth/v1/user')?Response.json({id:'11111111-1111-4111-8111-111111111111',email:'member@example.test'}):Response.json([]);
 const response=await directoryHandler(new Request('https://test',{method:'POST',headers:{Authorization:'Bearer member-token'},body:'{"type":"colaborador"'}),env,fetcher);
 assert.equal(response.status,401);
});
test('directory normalization includes approved card fields',()=>{const r=normalizeRecord({id:'a',url:'https://notion.so/a',last_edited_time:'2026-11-14',properties:{Colaborador:{type:'title',title:[{plain_text:'João'}]},Cargo:{multi_select:[{name:'Analista'}]},Telefone:{rich_text:[{plain_text:'private'}]},Aniversário:{date:{start:'2000-01-01'}}}},'colaborador');assert.equal(r.name,'João');assert.equal(r.subtitle,'Analista');assert.equal(r.profile.phone,'private');assert.equal(r.profile.birthday,'2000-01-01');});
test('directory batch resumes cursor and commits only sanitized rows',async()=>{const calls=[];const fetcher=async(url,options)=>{const body=JSON.parse(options.body);calls.push({url,body});if(url.endsWith('workos_directory_begin'))return Response.json({source_id:'3b5bc668-4d85-806b-a837-000b41ba3743',run_id:'run',processed:100,cursor:'cursor1'});if(url.includes('api.notion.com'))return Response.json({results:[{id:'b',url:'https://notion.so/b',last_edited_time:'2026-11-14',properties:{Nome:{type:'title',title:[{plain_text:'Suporte'}]}}}],has_more:false,next_cursor:null});return Response.json({status:'success'});};assert.equal((await syncDirectory('setor',env,fetcher)).status,'success');assert.equal(calls[1].body.start_cursor,'cursor1');assert.equal(calls[2].body.p_offset,100);assert.equal(calls[2].body.p_next_cursor,null);assert.equal(calls[2].body.p_records[0].name,'Suporte');});
test('directory source failure never commits a partial snapshot',async()=>{const urls=[];await assert.rejects(()=>syncDirectory('departamento',env,async(url)=>{urls.push(url);return url.endsWith('workos_directory_begin')?Response.json({source_id:'3b5bc668-4d85-808b-aec5-000b0db99f75',run_id:'r',processed:0}):Response.json({code:'object_not_found'},{status:404});}),/Notion 404/);assert.equal(urls.some(u=>u.endsWith('workos_directory_commit')),false);});

test('failed directory lookup preserves the module and clearing restores default search',async()=>{const f=fixture(async()=>{throw Error('Not activated');});await find(f.details,n=>n.tag==='button'&&n.value==='setor').onclick();assert.equal(f.normal.hidden,false);assert.ok(f.result.textContent.includes('Not activated'));await f.clear.onclick();assert.equal(f.result.hidden,true);assert.equal(f.pages,1);});

test('search combines words across name and role regardless of word order and accents',()=>{
 assert.equal(matchDirectory(rows,'colaborador','operacoes joao')[0].notion_id,'a');
 assert.equal(matchDirectory(rows,'colaborador','  joao   analista  ').length,1);
 assert.equal(matchDirectory(rows,'colaborador','joao vendedor').length,0);
});
test('failed and unpublished lookups can be retried without clearing the selected filter',async()=>{
 let calls=0;const f=fixture(async()=>{calls++;if(calls===1)throw Error('Offline');if(calls===2)return {rows:[],readyTypes:[]};return {rows,readyTypes:['setor']};});
 await find(f.details,n=>n.value==='setor').onclick();assert.equal(f.result.attrs['aria-busy'],'false');
 await find(f.result,n=>n.textContent==='Tentar novamente').onclick();assert.ok(f.result.textContent.includes('ainda não foram sincronizados'));
 await find(f.result,n=>n.textContent==='Verificar novamente').onclick();assert.ok(f.result.textContent.includes('Suporte'));assert.equal(f.result.attrs['aria-busy'],'false');
});
test('large result sets render in batches and clearing returns to page search',async()=>{
 const many=Array.from({length:95},(_,i)=>({notion_id:String(i),kind:'setor',name:'Setor '+i}));
 const f=fixture(async()=>({rows:many,readyTypes:['setor']}));await find(f.details,n=>n.value==='setor').onclick();
 const count=()=>f.result.children.filter(n=>n.tag==='details').length;
 assert.equal(count(),40);find(f.result,n=>n.tag==='button'&&n.textContent.startsWith('Mostrar mais')).onclick();assert.equal(count(),80);
 find(f.result,n=>n.tag==='button'&&n.textContent.startsWith('Mostrar mais')).onclick();assert.equal(count(),95);assert.equal(f.result.children.filter(n=>n.tag==='button').length,0);
 await f.clear.onclick();assert.equal(f.result.hidden,true);assert.equal(f.normal.hidden,false);
});
test('keyboard opens the filter, navigates options and closes with Escape',()=>{
 const f=fixture(async()=>({rows,readyTypes:['setor']})),trigger=find(f.details,n=>n.className==='filter-trigger');
 let prevented=0;const key=k=>f.search.listeners.keydown({key:k,preventDefault(){prevented++;}});
 trigger.focus();key('ArrowDown');assert.equal(f.details.open,true);assert.equal(document.activeElement.value,'colaborador');
 key('End');assert.equal(document.activeElement.value,'departamento');key('ArrowDown');assert.equal(document.activeElement.value,'colaborador');
 key('Escape');assert.equal(f.details.open,false);assert.equal(document.activeElement,trigger);assert.equal(prevented,4);
});
