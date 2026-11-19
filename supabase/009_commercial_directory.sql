begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano'));
insert into public.workos_directory_sources(kind,source_id) values ('plano','3c0bc668-4d85-805b-bb54-000b50cc6124') on conflict(kind) do update set source_id=excluded.source_id;
commit;
