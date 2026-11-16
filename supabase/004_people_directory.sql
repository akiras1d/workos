-- Executar depois de 003_portal_access.sql. Não altera o sincronizador de páginas.
begin;
create table if not exists public.workos_directory (
 notion_id uuid primary key,
 kind text not null check(kind in ('colaborador','setor','departamento')),
 name text not null, subtitle text not null default '', code text,
 status text, notion_url text not null,
 notion_edited_at timestamptz not null, synced_at timestamptz not null default now()
);
create index if not exists workos_directory_kind on public.workos_directory(kind);
create table if not exists public.workos_directory_sources (
 kind text primary key check(kind in ('colaborador','setor','departamento')),
 source_id uuid not null, run_id uuid not null default gen_random_uuid(),
 started_at timestamptz not null default now(), cursor text, processed integer not null default 0,
 done boolean not null default true, staged jsonb not null default '[]'::jsonb,
 seen_cursors jsonb not null default '[]'::jsonb, published_at timestamptz
);
insert into public.workos_directory_sources(kind,source_id) values
 ('colaborador','3b5bc668-4d85-8072-8be9-000b4b4f0e0e'),
 ('setor','3b5bc668-4d85-806b-a837-000b41ba3743'),
 ('departamento','3b5bc668-4d85-808b-aec5-000b0db99f75')
on conflict(kind) do nothing;
alter table public.workos_directory enable row level security;
alter table public.workos_directory_sources enable row level security;
revoke all on public.workos_directory,public.workos_directory_sources from public,anon,authenticated;
grant all on public.workos_directory,public.workos_directory_sources to service_role;
grant select on public.workos_directory to authenticated;
-- The browser can read publication state, never staging data or cursors.
grant select(kind,published_at) on public.workos_directory_sources to authenticated;
drop policy if exists workos_directory_member_read on public.workos_directory;
create policy workos_directory_member_read on public.workos_directory
 for select to authenticated using(exists(select 1 from public.workos_members m where m.user_id=(select auth.uid())));
drop policy if exists workos_directory_sources_member_read on public.workos_directory_sources;
create policy workos_directory_sources_member_read on public.workos_directory_sources
 for select to authenticated using(exists(select 1 from public.workos_members m where m.user_id=(select auth.uid())));

create or replace function public.workos_directory_begin(p_kind text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.workos_directory_sources;
begin
 select * into s from public.workos_directory_sources where kind=p_kind for update;
 if not found then raise exception 'Unknown directory type'; end if;
 if s.done then
  update public.workos_directory_sources set run_id=gen_random_uuid(),started_at=now(),cursor=null,
   processed=0,done=false,staged='[]'::jsonb,seen_cursors='[]'::jsonb where kind=p_kind returning * into s;
 end if;
 return jsonb_build_object('run_id',s.run_id,'source_id',s.source_id,'cursor',s.cursor,'processed',s.processed);
end $$;

create or replace function public.workos_directory_commit(
 p_kind text,p_run_id uuid,p_offset integer,p_records jsonb,p_next_cursor text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.workos_directory_sources; combined jsonb; n integer;
begin
 select * into s from public.workos_directory_sources where kind=p_kind for update;
 if not found then raise exception 'Unknown directory type'; end if;
 if s.done or s.run_id<>p_run_id or s.processed<>p_offset then raise exception 'Stale directory batch; retry request'; end if;
 if p_records is null or jsonb_typeof(p_records)<>'array' then raise exception 'Expected records array'; end if;
 n:=jsonb_array_length(p_records);
 if n>100 then raise exception 'Batch too large'; end if;
 if p_next_cursor is not null and (p_next_cursor='' or s.seen_cursors ? p_next_cursor) then raise exception 'Invalid cursor'; end if;
 combined:=s.staged||p_records;
 if exists(select 1 from jsonb_array_elements(combined) x where x->>'notion_id' is null or x->>'name' is null or x->>'notion_url' is null or x->>'notion_edited_at' is null)
 or (select count(*) from jsonb_array_elements(combined))<>(select count(distinct x->>'notion_id') from jsonb_array_elements(combined) x)
 then raise exception 'Invalid or duplicate directory record'; end if;
 if p_next_cursor is null then
  insert into public.workos_directory(notion_id,kind,name,subtitle,code,status,notion_url,notion_edited_at,synced_at)
  select x.notion_id,p_kind,x.name,coalesce(x.subtitle,''),x.code,x.status,x.notion_url,x.notion_edited_at,now()
  from jsonb_to_recordset(combined) as x(notion_id uuid,name text,subtitle text,code text,status text,notion_url text,notion_edited_at timestamptz)
  on conflict(notion_id) do update set kind=excluded.kind,name=excluded.name,subtitle=excluded.subtitle,
   code=excluded.code,status=excluded.status,notion_url=excluded.notion_url,notion_edited_at=excluded.notion_edited_at,synced_at=excluded.synced_at;
  delete from public.workos_directory d where d.kind=p_kind and not exists(select 1 from jsonb_array_elements(combined) x where (x->>'notion_id')::uuid=d.notion_id);
 end if;
 update public.workos_directory_sources set cursor=p_next_cursor,processed=s.processed+n,done=p_next_cursor is null,
  staged=case when p_next_cursor is null then '[]'::jsonb else combined end,
  seen_cursors=case when p_next_cursor is null then '[]'::jsonb else s.seen_cursors||jsonb_build_array(p_next_cursor) end,
  published_at=case when p_next_cursor is null then now() else s.published_at end where kind=p_kind;
 return jsonb_build_object('status',case when p_next_cursor is null then 'success' else 'in_progress' end,
  'type',p_kind,'records_read',s.processed+n,'needs_next_call',p_next_cursor is not null,'snapshot_published',p_next_cursor is null);
end $$;
revoke all on function public.workos_directory_begin(text) from public,anon,authenticated;
revoke all on function public.workos_directory_commit(text,uuid,integer,jsonb,text) from public,anon,authenticated;
grant execute on function public.workos_directory_begin(text) to service_role;
grant execute on function public.workos_directory_commit(text,uuid,integer,jsonb,text) to service_role;
commit;
