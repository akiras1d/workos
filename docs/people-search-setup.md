# Ativar a busca de Pessoas

A interface está pronta para pesquisar páginas (sem filtro), colaboradores,
setores e departamentos. Os registros são consultados no Supabase, após a
sincronização das três bases do Notion. Nenhum segredo é enviado ao navegador.

## 1. Criar as tabelas de consulta

No SQL Editor do projeto `mavwaulkfeppjwftiohj`, abra uma nova consulta,
cole e execute o conteúdo completo de
[004_people_directory.sql](../supabase/004_people_directory.sql).
Ele utiliza a tabela `workos_members` criada na configuração de acesso do portal.
O script pode ser executado novamente e não modifica as páginas já sincronizadas.

## 2. Publicar o sincronizador dos registros

Crie uma Edge Function chamada `workos-directory-sync`, separada de `workos-sync`.
Substitua todo o código inicial pelo conteúdo completo de
[workos-directory-sync.mjs](../supabase/workos-directory-sync.mjs) e publique.

A função usa os mesmos secrets `NOTION_TOKEN` e `WORKOS_SYNC_TOKEN` já configurados.
`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são disponibilizados pelo Supabase.
A integração **WorkOS - Painéis** deve ter acesso às bases originais
**Colaboradores**, **Setores** e **Departamentos** no Notion.

## 3. Importar as três bases

No painel de teste da nova função:

- Método: `POST`.
- Use a mesma autenticação administrativa que funciona no teste de `workos-sync`.
- Header `x-workos-key`: o valor do secret `WORKOS_SYNC_TOKEN`.
  Não use o nome do secret, seu digest nem o token da integração do Notion.
- Envie cada um dos corpos abaixo em uma chamada separada:

```json
{"type":"colaborador"}
```

```json
{"type":"setor"}
```

```json
{"type":"departamento"}
```

Se uma resposta tiver `needs_next_call: true`, repita o mesmo corpo até receber
`snapshot_published: true`. Cada base é publicada integralmente ao final;
falhas preservam os dados da importação anterior.

## 4. Conferir os registros

No SQL Editor, execute:

```sql
select s.kind as tipo, s.published_at as ultima_sincronizacao,
       count(d.notion_id) as registros
from public.workos_directory_sources s
left join public.workos_directory d on d.kind = s.kind
group by s.kind, s.published_at
order by s.kind;
```

As três linhas devem ter `ultima_sincronizacao` preenchida. Uma quantidade zero
só representa uma base vazia quando essa data estiver preenchida.

No WorkOS, abra Pessoas, digite um nome e escolha o tipo pela seta da busca.
Sem filtro, a busca continua procurando páginas. Com filtro e sem texto,
ela lista os registros daquele tipo em grupos de 40, com **Mostrar mais resultados**.
**Limpar filtro** retorna à busca de páginas. **Tentar novamente** permite
recuperar uma consulta com falha; **Verificar novamente** consulta uma base
cuja primeira sincronização ainda não foi concluída.

Os campos desta etapa são nome, cargo/descrição, código, status e link de origem.
Telefone, aniversário e outras propriedades pessoais não fazem parte desta importação.
Alterar registros no Notion exige uma nova sincronização; este roteiro não cria
agendamento automático.
