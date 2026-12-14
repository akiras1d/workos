-- Run before deploying the card UI. Provides a redacted directory RPC.
begin;

create or replace function public.workos_directory_public(p_offset integer default 0,p_limit integer default 500)
returns setof public.workos_directory
language sql stable security definer set search_path = '' as $$
 select d.notion_id,d.kind,d.name,d.subtitle,d.code,d.status,d.notion_url,
        d.notion_edited_at,d.synced_at,
        case when d.kind='equipamento'
             then (d.profile - 'login' - 'password') || jsonb_build_object(
              'hasCredentials',coalesce(d.profile->>'login','')<>'' or coalesce(d.profile->>'password','')<>'')
             else d.profile end as profile
 from public.workos_directory d
 where exists (select 1 from public.workos_members m where m.user_id=(select auth.uid()))
 order by d.notion_id
 limit least(greatest(coalesce(p_limit,500),1),500)
 offset greatest(coalesce(p_offset,0),0);
$$;

revoke all on function public.workos_directory_public(integer,integer) from public,anon,authenticated;
grant execute on function public.workos_directory_public(integer,integer) to authenticated;

commit;
