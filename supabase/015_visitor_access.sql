-- Preview stage: enable visitor RPCs without interrupting the current main
-- frontend, which still reads workos_pages directly. Run 016 after main ships.
-- The visitor projection never returns Settings, Notion source URLs, or
-- equipment login/password fields.
begin;

create table if not exists public.workos_privileged_users (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.workos_privileged_users enable row level security;
revoke all on public.workos_privileged_users from public, anon, authenticated;
grant all on public.workos_privileged_users to service_role;

-- Invite codes are bearer credentials. Store only a SHA-256 digest, allow
-- revocation, and keep both the table and the issuing function off the API.
create table if not exists public.workos_guest_invites (
 id uuid primary key default gen_random_uuid(),
 label text not null,
 code_hash text not null unique,
 scopes text[] not null default array['colaborador','equipamento','pagina']::text[],
 expires_at timestamptz not null,
 revoked_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.workos_guest_invites enable row level security;
revoke all on public.workos_guest_invites from public,anon,authenticated;
grant all on public.workos_guest_invites to service_role;

create or replace function public.workos_issue_guest_invite(
 p_label text, p_expires_at timestamptz default now()+interval '30 days'
) returns text language plpgsql security definer set search_path='' as $$
declare code text;
begin
 if length(trim(p_label)) < 2 or p_expires_at <= now() then
  raise exception 'Invalid label or expiry';
 end if;
 code := encode(extensions.gen_random_bytes(32),'hex');
 insert into public.workos_guest_invites(label,code_hash,expires_at)
 values(trim(p_label),encode(extensions.digest(code,'sha256'),'hex'),p_expires_at);
 return code;
end $$;
revoke all on function public.workos_issue_guest_invite(text,timestamptz) from public,anon,authenticated;
grant execute on function public.workos_issue_guest_invite(text,timestamptz) to service_role;

-- These pages stay in navigation, but their blocks require an invite for guests.
-- Add future credential pages here before publishing their content.
create table if not exists public.workos_protected_pages (
 notion_id uuid primary key references public.workos_pages(notion_id) on delete cascade,
 reason text not null default 'credenciais',
 created_at timestamptz not null default now()
);
alter table public.workos_protected_pages enable row level security;
revoke all on public.workos_protected_pages from public,anon,authenticated;
grant all on public.workos_protected_pages to service_role;
insert into public.workos_protected_pages(notion_id,reason)
values('3d7bc668-4d85-8042-9bb5-ff0d534bca8d'::uuid,'credenciais e configurações')
on conflict(notion_id) do nothing;

create or replace function public.workos_can_manage()
returns boolean language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and (
  lower(coalesce((select auth.jwt())->>'email','')) = 'nickeduardo2007@gmail.com'
  or exists(select 1 from public.workos_privileged_users u where u.user_id = (select auth.uid()))
 );
$$;
revoke all on function public.workos_can_manage() from public, anon, authenticated;
grant execute on function public.workos_can_manage() to anon, authenticated;

-- One access path for page metadata and content. The base table is closed to
-- browser roles so callers cannot request notion_url or Settings directly.
create or replace function public.workos_pages_visible(
 p_offset integer default 0, p_limit integer default 500,
 p_id uuid default null, p_blocks boolean default false
)
returns table (
 notion_id uuid, title text, notion_url text, area text, sort_order numeric,
 color text, parent_ids jsonb, synced_at timestamptz,
 notion_edited_at timestamptz, blocks jsonb, protected_blocks boolean
)
language sql stable security definer set search_path = '' as $$
 with recursive private_pages(notion_id) as (
  select p.notion_id from public.workos_pages p
  where p.notion_id = '3b5bc668-4d85-801f-977d-d14d2be5eb63'::uuid
     or lower(coalesce(p.area,'')) = 'configurações'
  union
  select child.notion_id from public.workos_pages child
  join private_pages parent on exists (
   select 1 from jsonb_array_elements_text(child.parent_ids) ancestor(id)
   where replace(lower(ancestor.id),'-','') = replace(parent.notion_id::text,'-','')
  )
 ), access as (
  select public.workos_can_manage() privileged, exists(
   select 1 from public.workos_members m where m.user_id=(select auth.uid())
  ) member
 )
 select p.notion_id,p.title,
        case when access.privileged then p.notion_url else '' end,
        p.area,p.sort_order,p.color,p.parent_ids,p.synced_at,p.notion_edited_at,
        case when p_blocks and p_id = p.notion_id and
                  (access.privileged or access.member or not exists(
                   select 1 from public.workos_protected_pages protected where protected.notion_id=p.notion_id
                  )) then p.blocks else '[]'::jsonb end,
        not (access.privileged or access.member) and exists(
         select 1 from public.workos_protected_pages protected where protected.notion_id=p.notion_id
        )
 from public.workos_pages p cross join access
 where p.source_id = '3b5bc668-4d85-80ec-8fd0-000baad4f5f8'::uuid
   and p.status = 'Publicada' and not p.missing_from_source
   and (p_id is null or p.notion_id = p_id)
   and (access.privileged or not exists(
    select 1 from private_pages private where private.notion_id = p.notion_id
   ))
 order by p.notion_id
 limit least(greatest(coalesce(p_limit,500),1),500)
 offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.workos_pages_visible(integer,integer,uuid,boolean) from public,anon,authenticated;
grant execute on function public.workos_pages_visible(integer,integer,uuid,boolean) to anon,authenticated;
grant execute on function public.workos_pages_visible(integer,integer,uuid,boolean) to service_role;
-- Keep the existing authenticated member policy until the frontend on main
-- switches to workos_pages_visible. Migration 016 closes that legacy path.

-- Directory rows are already a published snapshot. Keep the credential
-- projection from migration 013 and hide Notion source URLs from visitors.
create or replace function public.workos_directory_public(p_offset integer default 0,p_limit integer default 500)
returns setof public.workos_directory
language sql stable security definer set search_path = '' as $$
 with access as (
  select public.workos_can_manage() or exists(
   select 1 from public.workos_members m where m.user_id=(select auth.uid())
  ) as member
 )
 select d.notion_id,d.kind,d.name,d.subtitle,d.code,d.status,
        case when public.workos_can_manage() then d.notion_url else '' end,
        d.notion_edited_at,d.synced_at,
        case when d.kind='equipamento'
             then (case when access.member then d.profile - 'login' - 'password'
                        else d.profile - 'login' - 'password' - 'ip' - 'mac' - 'ssh' - 'accessPort' - 'location' - 'link' end)
                  || jsonb_build_object(
                    'hasCredentials',coalesce(d.profile->>'login','')<>'' or coalesce(d.profile->>'password','')<>'',
                    'hasProtectedDetails',not access.member)
             when d.kind='colaborador' and not access.member
             then (d.profile - 'registration' - 'birthday' - 'phone' - 'residence') || jsonb_build_object('version',0)
             else d.profile end as profile
 from public.workos_directory d cross join access
 order by d.notion_id
 limit least(greatest(coalesce(p_limit,500),1),500)
 offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.workos_directory_public(integer,integer) from public,anon,authenticated;
grant execute on function public.workos_directory_public(integer,integer) to anon,authenticated;
revoke all on public.workos_directory from public,anon,authenticated;

grant select(kind,published_at) on public.workos_directory_sources to anon;
drop policy if exists workos_directory_sources_member_read on public.workos_directory_sources;
create policy workos_directory_sources_public_read on public.workos_directory_sources
 for select to anon,authenticated using (true);

commit;

-- To authorize another person for Settings and Notion, first create their
-- Supabase Auth user, then run this with their e-mail in the SQL Editor:
-- insert into public.workos_privileged_users(user_id)
-- select id from auth.users where lower(email)=lower('AUTHORIZED_EMAIL_HERE')
-- on conflict do nothing;
