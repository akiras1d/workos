-- Executar no SQL Editor do projeto Supabase escolhido. Não altera tabelas existentes.
begin;
create table if not exists public.workos_sources (
 id uuid primary key, name text not null, synced_at timestamptz,
 generation timestamptz
);
create table if not exists public.workos_pages (
 notion_id uuid primary key,
 source_id uuid not null references public.workos_sources(id),
 title text not null, notion_url text not null,
 status text, area text, sort_order numeric, color text,
 parent_ids jsonb not null default '[]',
 properties jsonb not null, blocks jsonb not null,
 notion_edited_at timestamptz not null,
 synced_at timestamptz not null default now(),
 missing_from_source boolean not null default false
);
create index if not exists workos_pages_source on public.workos_pages(source_id);
create index if not exists workos_pages_area on public.workos_pages(area, sort_order);
alter table public.workos_sources enable row level security;
alter table public.workos_pages enable row level security;
revoke all on public.workos_sources, public.workos_pages from anon, authenticated;
grant all on public.workos_sources, public.workos_pages to service_role;
-- Uma única transação publica a leitura completa. Falhas de leitura não apagam dados.
create or replace function public.workos_apply_sync(
 p_source_id uuid, p_started_at timestamptz, p_pages jsonb
) returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
 if jsonb_typeof(p_pages) <> 'array' then raise exception 'Expected array'; end if;
 insert into public.workos_sources(id,name) values(p_source_id,'Navegação') on conflict do nothing;
 perform 1 from public.workos_sources where id=p_source_id for update;
 if exists(select 1 from public.workos_sources where id=p_source_id and generation > p_started_at)
 then raise exception 'Stale sync rejected'; end if;
 insert into public.workos_pages(notion_id,source_id,title,notion_url,status,area,sort_order,color,parent_ids,properties,blocks,notion_edited_at,missing_from_source,synced_at)
 select x.notion_id,p_source_id,x.title,x.notion_url,x.status,x.area,x.sort_order,x.color,x.parent_ids,x.properties,x.blocks,x.notion_edited_at,false,now()
 from jsonb_to_recordset(p_pages) as x(notion_id uuid,title text,notion_url text,status text,area text,sort_order numeric,color text,parent_ids jsonb,properties jsonb,blocks jsonb,notion_edited_at timestamptz)
 on conflict(notion_id) do update set source_id=excluded.source_id,title=excluded.title,notion_url=excluded.notion_url,status=excluded.status,area=excluded.area,sort_order=excluded.sort_order,color=excluded.color,parent_ids=excluded.parent_ids,properties=excluded.properties,blocks=excluded.blocks,notion_edited_at=excluded.notion_edited_at,missing_from_source=false,synced_at=now();
 get diagnostics n = row_count;
 update public.workos_pages set missing_from_source=true where source_id=p_source_id
 and notion_id not in (select (value->>'notion_id')::uuid from jsonb_array_elements(p_pages));
 update public.workos_sources set synced_at=now(),generation=p_started_at where id=p_source_id;
 return n;
end $$;
revoke all on function public.workos_apply_sync(uuid,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.workos_apply_sync(uuid,timestamptz,jsonb) to service_role;
commit;
