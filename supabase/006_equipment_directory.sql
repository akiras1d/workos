begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento'));
insert into public.workos_directory_sources(kind,source_id) values ('equipamento','3b5bc668-4d85-80de-8125-000b85db2828') on conflict(kind) do nothing;
commit;
