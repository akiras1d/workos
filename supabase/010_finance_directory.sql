begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano','carteira'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano','carteira'));
insert into public.workos_directory_sources(kind,source_id) values ('carteira','3c0bc668-4d85-80ac-b5c7-000b5f0aaaf8') on conflict(kind) do update set source_id=excluded.source_id;
commit;
