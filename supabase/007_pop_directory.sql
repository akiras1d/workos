begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop'));
insert into public.workos_directory_sources(kind,source_id)
values ('pop','3bfbc668-4d85-800e-8854-000b2752919f')
on conflict(kind) do nothing;
commit;
