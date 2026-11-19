begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa'));
insert into public.workos_directory_sources(kind,source_id) values
 ('ocorrencia','3b5bc668-4d85-803b-a70d-000bc441cc89'),
 ('tarefa','3b5bc668-4d85-80ed-be3b-000b0c19cac7')
on conflict(kind) do update set source_id=excluded.source_id;
commit;
