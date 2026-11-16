-- Executar uma vez no SQL Editor. Sem acesso público ao conteúdo.
begin;
create table if not exists public.workos_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.workos_members enable row level security;
revoke all on public.workos_members from public, anon, authenticated;
grant select on public.workos_members to authenticated;
grant all on public.workos_members to service_role;
drop policy if exists workos_member_self on public.workos_members;
create policy workos_member_self on public.workos_members
 for select to authenticated using(user_id = (select auth.uid()));
grant select on public.workos_pages to authenticated;
drop policy if exists workos_member_read_pages on public.workos_pages;
create policy workos_member_read_pages on public.workos_pages
 for select to authenticated using (
 status = 'Publicada' and not missing_from_source
 and source_id = '3b5bc668-4d85-80ec-8fd0-000baad4f5f8'::uuid
 and exists(select 1 from public.workos_members m where m.user_id = (select auth.uid()))
 );
commit;

-- Depois de criar o usuário em Authentication > Users > Add user,
-- substitua o e-mail abaixo e execute SOMENTE este trecho para autorizá-lo.
-- insert into public.workos_members(user_id)
-- select id from auth.users where lower(email) = lower('SEU_EMAIL_AQUI')
-- on conflict do nothing;
