-- Apply after 004, then deploy the importer and run a complete collaborator sync.
begin;
alter table public.workos_directory add column if not exists profile jsonb not null default '{}'::jsonb;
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
  insert into public.workos_directory(notion_id,kind,name,subtitle,code,status,notion_url,notion_edited_at,synced_at,profile)
  select x.notion_id,p_kind,x.name,coalesce(x.subtitle,''),x.code,x.status,x.notion_url,x.notion_edited_at,now(),coalesce(x.profile,'{}'::jsonb)
  from jsonb_to_recordset(combined) as x(notion_id uuid,name text,subtitle text,code text,status text,notion_url text,notion_edited_at timestamptz,profile jsonb)
  on conflict(notion_id) do update set kind=excluded.kind,name=excluded.name,subtitle=excluded.subtitle,
   code=excluded.code,status=excluded.status,notion_url=excluded.notion_url,notion_edited_at=excluded.notion_edited_at,synced_at=excluded.synced_at,profile=excluded.profile;
  delete from public.workos_directory d where d.kind=p_kind and not exists(select 1 from jsonb_array_elements(combined) x where (x->>'notion_id')::uuid=d.notion_id);
 end if;
 update public.workos_directory_sources set cursor=p_next_cursor,processed=s.processed+n,done=p_next_cursor is null,
  staged=case when p_next_cursor is null then '[]'::jsonb else combined end,
  seen_cursors=case when p_next_cursor is null then '[]'::jsonb else s.seen_cursors||jsonb_build_array(p_next_cursor) end,
  published_at=case when p_next_cursor is null then now() else s.published_at end where kind=p_kind;
 return jsonb_build_object('status',case when p_next_cursor is null then 'success' else 'in_progress' end,
  'type',p_kind,'records_read',s.processed+n,'needs_next_call',p_next_cursor is not null,'snapshot_published',p_next_cursor is null);
end $$;

commit;
