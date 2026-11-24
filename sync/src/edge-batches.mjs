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

export async function runBatch(env, fetcher = fetch) {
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
 for (const entry of state.manifest.slice(state.processed, state.processed + 3)) {
  // Re-read properties so edited/deleted pages are not silently accepted from an old manifest.
  const page = await notion('pages/' + entry.id);
  if (page.archived || page.in_trash) throw Error('Page removed during run: start a fresh run after review');
  records.push(normalizePage(page, await readBlocks(entry.id)));
 }
 return database('rpc/workos_commit_batch', {
  p_source_id: SOURCE, p_run_id: state.run_id, p_offset: state.processed, p_records: records
 });
}

export async function handler(req, env, fetcher = fetch) {
 const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-workos-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin'
 };
 const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}
 });
 if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: corsHeaders});
 if (req.method !== 'POST') return json({error: 'Method not allowed'}, 405);
 const expected = env.WORKOS_SYNC_TOKEN;
 if (!expected) return json({error: 'WORKOS_SYNC_TOKEN não configurado'}, 503);
 if (req.headers.get('x-workos-key') !== expected) {
  return json({error: 'Senha de sincronização diferente da configurada'}, 401);
 }
 try { return json(await runBatch(env, fetcher)); }
 catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown sync error';
  console.error('WorkOS sync:', message);
  return json({status: 'failed', error: message, previous_data_preserved: true}, 502);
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
