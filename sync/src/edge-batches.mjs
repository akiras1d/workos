// Paste this ENTIRE file into workos-sync/index.ts. No imports or dependencies.
// Keep Verify JWT enabled. Secrets: NOTION_TOKEN and WORKOS_SYNC_TOKEN.
const SOURCE = '3b5bc668-4d85-80ec-8fd0-000baad4f5f8';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function listAll(load) {
 const rows = [], seen = new Set();
 let cursor;
 do {
  const data = await load(cursor);
  if (!Array.isArray(data.results)) throw Error('Invalid Notion list');
  rows.push(...data.results);
  cursor = data.has_more ? data.next_cursor : null;
  if (data.has_more && (!cursor || seen.has(cursor))) throw Error('Invalid Notion cursor');
  seen.add(cursor);
 } while (cursor);
 return rows;
}

export function normalizePage(page, blocks) {
 const p = page.properties, rel = p['Página pai'];
 if (rel?.has_more) throw Error('Parent relation truncated: ' + page.id);
 return {
  notion_id: page.id,
  title: (p.Nome?.title || []).map(t => t.plain_text ?? t.text?.content ?? '').join(''),
  notion_url: page.url, status: p.Status?.status?.name ?? null,
  area: p.Tela?.select?.name ?? null, sort_order: p.Ordem?.number ?? null,
  color: p.Cor?.select?.name ?? null, parent_ids: (rel?.relation || []).map(x => x.id),
  properties: p, blocks, notion_edited_at: page.last_edited_time
 };
}

export async function runBatch(env, fetcher = fetch, pageId = null) {
 const token = env.NOTION_TOKEN, base = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
 if (!token || !base || !key) throw Error('Missing server configuration');
 const deadline = Date.now() + 95000;
 function checkTime() {
  if (Date.now() > deadline) throw Error('BATCH_TIME_LIMIT: current batch not saved; earlier batches preserved');
 }
 async function notion(path, body) {
  for (let attempt = 0; attempt < 4; attempt++) {
   checkTime();
   await sleep(350);
   const response = await fetcher('https://api.notion.com/v1/' + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15000),
    headers: {Authorization: 'Bearer ' + token, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json'},
    ...(body ? {body: JSON.stringify(body)} : {})
   });
   if ((response.status === 429 || response.status >= 500) && attempt < 3) {
    await sleep(Math.min(15000, Math.max(1000, Number(response.headers.get('retry-after') || 2) * 1000)));
    continue;
   }
   if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw Error(`Notion ${response.status} | ${path} | ${detail.code ?? ''} | ${detail.message ?? ''}`);
   }
   return response.json();
  }
 }
 async function database(path, body) {
  checkTime();
  const response = await fetcher(base + '/rest/v1/' + path, {
   method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(20000),
   headers: {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'},
   ...(body ? {body: JSON.stringify(body)} : {})
  });
  if (!response.ok) {
   const detail = await response.json().catch(() => ({}));
   throw Error(`Database ${response.status} | ${detail.code ?? ''} | ${detail.message ?? ''}`);
  }
  return response.json();
 }
 async function readBlocks(id, depth = 0) {
  if (depth > 60) throw Error('Block depth limit');
  const rows = await listAll(cursor => notion('blocks/' + id + '/children?page_size=100' +
   (cursor ? '&start_cursor=' + encodeURIComponent(cursor) : '')));
  for (const block of rows) {
   if (block.has_children && !['child_page', 'child_database'].includes(block.type)) {
    block.children = await readBlocks(block.id, depth + 1);
   }
  }
  return rows;
 }
 if (pageId != null) {
  if (typeof pageId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(pageId)) throw Error('Invalid page id');
  const existing=await database('workos_pages?notion_id=eq.'+pageId+'&source_id=eq.'+SOURCE+'&select=notion_id&limit=1');
  if (!Array.isArray(existing)||existing.length!==1) throw Error('Page is not part of WorkOS navigation');
  const page=await notion('pages/'+pageId);
  if (page.archived||page.in_trash) throw Error('Page removed from Notion');
  const record={...normalizePage(page,await readBlocks(pageId)),source_id:SOURCE,missing_from_source:false,synced_at:new Date().toISOString()};
  checkTime();
  const saved=await fetcher(base+'/rest/v1/workos_pages?on_conflict=notion_id',{method:'POST',signal:AbortSignal.timeout(20000),headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(record)});
  if(!saved.ok)throw Error('Database '+saved.status+' while saving page');
  return {status:'success',pages_read:1,total_pages:1,needs_next_call:false,snapshot_published:true};
 }
 const states = await database('workos_sync_batches?source_id=eq.' + SOURCE +
  '&select=run_id,started_at,manifest,processed,total,done');
 let state = states[0];
 if (!state || state.done) {
  const manifest = await listAll(cursor => notion('data_sources/' + SOURCE + '/query', {
   page_size: 100, ...(cursor ? {start_cursor: cursor} : {})
  }));
  state = await database('rpc/workos_begin_batch', {p_source_id: SOURCE, p_manifest: manifest});
 }
 const records = [];
 // Keep each request small so a large page cannot hold the browser's progress UI
 // while two other pages are still being read in the same invocation.
 for (const entry of state.manifest.slice(state.processed, state.processed + 1)) {
  // Re-read properties so edited/deleted pages are not silently accepted from an old manifest.
  const page = await notion('pages/' + entry.id);
  if (page.archived || page.in_trash) throw Error('Page removed during run: start a fresh run after review');
  records.push(normalizePage(page, await readBlocks(entry.id)));
 }
 return database('rpc/workos_commit_batch', {
  p_source_id: SOURCE, p_run_id: state.run_id, p_offset: state.processed, p_records: records
 });
}

const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-workos-key','Access-Control-Allow-Methods':'POST,OPTIONS'};
const reply = (body,status=200) => Response.json(body,{status,headers:{...cors,'Cache-Control':'no-store'}});
async function isManager(req,env,fetcher) {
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
export async function handler(req, env, fetcher = fetch) {
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if (req.method !== 'POST') return reply({error: 'Method not allowed'},405);
 const expected = env.WORKOS_SYNC_TOKEN;
 if (!expected) return reply({error: 'WORKOS_SYNC_TOKEN não configurado'},503);
 try{
  if(req.headers.get('x-workos-key')!==expected&&!(await isManager(req,env,fetcher)))return reply({error: 'Falha na autenticação'},401);
 }catch{return reply({error:'Não foi possível validar sua conta.'},502)}
 let body;try{const raw=await req.text();body=raw?JSON.parse(raw):{};}catch{return reply({error:'Envie um JSON válido.'},400)}
 try { return reply(await runBatch(env, fetcher,body?.page_id??null)); }
 catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown sync error';
  console.error('WorkOS sync:', message);
  return reply({status: 'failed', error: message, previous_data_preserved: true},502);
 }
}

if (typeof Deno !== 'undefined') {
 Deno.serve(req => handler(req, {
  NOTION_TOKEN: Deno.env.get('NOTION_TOKEN'),
  WORKOS_SYNC_TOKEN: Deno.env.get('WORKOS_SYNC_TOKEN'),
  SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
  SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
 }));
}
