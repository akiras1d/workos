begin;
alter table public.workos_directory drop constraint if exists workos_directory_kind_check;
alter table public.workos_directory add constraint workos_directory_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano','carteira','documento','dica'));
alter table public.workos_directory_sources drop constraint if exists workos_directory_sources_kind_check;
alter table public.workos_directory_sources add constraint workos_directory_sources_kind_check check(kind in ('colaborador','setor','departamento','equipamento','pop','ocorrencia','tarefa','plano','carteira','documento','dica'));
insert into public.workos_directory_sources(kind,source_id) values ('dica','3d9bc668-4d85-80c0-a17d-000b8b337aa9') on conflict(kind) do update set source_id=excluded.source_id;
commit;
