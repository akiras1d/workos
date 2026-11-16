import {pathToFileURL} from 'node:url';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function paginate(load) {
 const rows=[]; let cursor; const seen=new Set();
 do {
  const data=await load(cursor);
  if(!Array.isArray(data.results)) throw new Error('Invalid paginated response');
  rows.push(...data.results);
  cursor=data.has_more ? data.next_cursor : undefined;
  if(data.has_more && (!cursor || seen.has(cursor))) throw new Error('Invalid pagination cursor');
  if(cursor) seen.add(cursor);
 } while(cursor);
 return rows;
}
const plain = items => (items || []).map(x=>x.plain_text ?? x.text?.content ?? '').join('');
export function normalize(page, blocks) {
 const p=page.properties;
 const rel=p['Página pai'];
 if(rel?.has_more) throw new Error('Parent relation truncated');
 return {notion_id:page.id,title:plain(p.Nome?.title),notion_url:page.url,
 status:p.Status?.status?.name ?? null,area:p.Tela?.select?.name ?? null,
 sort_order:p.Ordem?.number ?? null,color:p.Cor?.select?.name ?? null,
 parent_ids:(rel?.relation || []).map(x=>x.id),properties:p,blocks,
 notion_edited_at:page.last_edited_time};
}
export function notionClient(token, fetcher=fetch, sleep=delay) {
 return async (path, body) => {
  for(let attempt=0;attempt<5;attempt++) {
   await sleep(350);
   const r=await fetcher('https://api.notion.com/v1/'+path,{
    method:body ? 'POST':'GET',signal:AbortSignal.timeout(30000),
    headers:{Authorization:`Bearer ${token}`,'Notion-Version':'2025-09-03','Content-Type':'application/json'},
    ...(body ? {body:JSON.stringify(body)} : {})});
   if((r.status===429 || r.status>=500) && attempt<4) {
    const retry=Number(r.headers.get('retry-after'));
    await sleep(Number.isFinite(retry) && retry>0 ? retry*1000 : 1000*2**attempt);continue;
   }
   if(!r.ok) throw new Error(`Notion request failed (${r.status})`);
   return r.json();
  }
 };
}
export async function readBlocks(api,id,depth=0) {
 if(depth>60) throw new Error('Block depth exceeds limit');
 const rows=await paginate(cursor=>api(`blocks/${id}/children?page_size=100${cursor?'&start_cursor='+encodeURIComponent(cursor):''}`));
 for(const block of rows) {
  // Child databases/pages are independent resources, not ordinary block children.
  if(block.has_children && !['child_database','child_page'].includes(block.type))
   block.children=await readBlocks(api,block.id,depth+1);
 }
 return rows;
}
export async function sync(env, {api,fetcher=fetch}={}) {
 for(const key of ['NOTION_TOKEN','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','NOTION_DATA_SOURCE_ID'])
  if(!env[key]) throw new Error(`Missing ${key}`);
 const base=new URL(env.SUPABASE_URL);
 if(base.protocol!=='https:') throw new Error('Supabase requires HTTPS');
 const id=env.NOTION_DATA_SOURCE_ID;
 if(!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid data source ID');
 api ??=notionClient(env.NOTION_TOKEN,fetcher);
 const started=new Date().toISOString();
 const pages=await paginate(cursor=>api(`data_sources/${id}/query`,{page_size:100,...(cursor?{start_cursor:cursor}:{})}));
 const records=[];
 for(const page of pages) records.push(normalize(page,await readBlocks(api,page.id)));
 // No write happens until every page and nested block has been read successfully.
 const r=await fetcher(new URL('/rest/v1/rpc/workos_apply_sync',base),{
  method:'POST',signal:AbortSignal.timeout(60000),
  headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,'Content-Type':'application/json'},
  body:JSON.stringify({p_source_id:id,p_started_at:started,p_pages:records})});
 if(!r.ok) throw new Error(`Supabase sync failed (${r.status}); read database logs`);
 return {pages:await r.json(),completed_at:new Date().toISOString()};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
 sync(process.env).then(x=>console.log(JSON.stringify(x))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
