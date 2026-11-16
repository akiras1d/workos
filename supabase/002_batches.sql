begin;
create table if not exists public.workos_sync_batches (
 source_id uuid primary key,
 run_id uuid not null default gen_random_uuid(),
 started_at timestamptz not null default now(),
 manifest jsonb not null default '[]',
 records jsonb not null default '[]',
 processed integer not null default 0,
 total integer not null default 0,
 done boolean not null default false
);
alter table public.workos_sync_batches enable row level security;
revoke all on public.workos_sync_batches from anon, authenticated;
grant all on public.workos_sync_batches to service_role;

create or replace function public.workos_begin_batch(p_source_id uuid,p_manifest jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.workos_sync_batches;
begin
 if p_manifest is null or jsonb_typeof(p_manifest)<>'array' then raise exception 'Invalid manifest'; end if;
 insert into public.workos_sync_batches(source_id,manifest,total)
 values(p_source_id,p_manifest,jsonb_array_length(p_manifest)) on conflict do nothing;
 select * into s from public.workos_sync_batches where source_id=p_source_id for update;
 if s.done then
  update public.workos_sync_batches set run_id=gen_random_uuid(),started_at=now(),manifest=p_manifest,
   records='[]',processed=0,total=jsonb_array_length(p_manifest),done=false
   where source_id=p_source_id returning * into s;
 end if;
 return jsonb_build_object('run_id',s.run_id,'started_at',s.started_at,'manifest',s.manifest,
  'processed',s.processed,'total',s.total,'done',s.done);
end $$;

create or replace function public.workos_commit_batch(p_source_id uuid,p_run_id uuid,p_offset integer,p_records jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.workos_sync_batches; n integer; i integer; combined jsonb; finished boolean;
begin
 select * into s from public.workos_sync_batches where source_id=p_source_id for update;
 if not found then raise exception 'Run not found'; end if;
 if s.run_id<>p_run_id or s.done or s.processed<>p_offset then raise exception 'Stale batch; retry request'; end if;
 if p_records is null or jsonb_typeof(p_records)<>'array' then raise exception 'Invalid records'; end if;
 n:=jsonb_array_length(p_records);
 if n>3 or p_offset+n>s.total or (n=0 and s.total>p_offset) then raise exception 'Invalid batch size'; end if;
 if n>0 then
  for i in 0..n-1 loop
   if (p_records->i->>'notion_id') is distinct from (s.manifest->(p_offset+i)->>'id') then
    raise exception 'Manifest mismatch';
   end if;
  end loop;
 end if;
 combined:=s.records||p_records;
 finished:=p_offset+n=s.total;
 if finished then
  -- Existing transaction publishes the complete snapshot, never a partial source.
  perform public.workos_apply_sync(p_source_id,s.started_at,combined);
 end if;
 update public.workos_sync_batches set processed=p_offset+n,done=finished,
  records=case when finished then '[]'::jsonb else combined end,
  manifest=case when finished then '[]'::jsonb else manifest end where source_id=p_source_id;
 return jsonb_build_object('status',case when finished then 'success' else 'in_progress' end,
  'pages_read',p_offset+n,'total_pages',s.total,'batch_pages',n,'needs_next_call',not finished,
  'snapshot_published',finished);
end $$;
revoke all on function public.workos_begin_batch(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.workos_commit_batch(uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.workos_begin_batch(uuid,jsonb) to service_role;
grant execute on function public.workos_commit_batch(uuid,uuid,integer,jsonb) to service_role;
commit;
