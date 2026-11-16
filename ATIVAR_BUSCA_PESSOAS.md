# Busca de Pessoas por tipo

O filtro expansível contém uma lista fixa: Colaboradores, Setores e Departamentos. Nenhum selecionado significa busca nas páginas do módulo. Limpar filtro volta à busca padrão. Não há cadastro de filtros pelo painel.

## Ativar os registros reais

O site já foi preparado, mas essas bases ainda não estão copiadas no Supabase. A instalação abaixo precisa ser feita no seu projeto; não tive acesso administrativo para executá-la.

1. Execute `supabase/004_people_directory.sql` em uma nova consulta no SQL Editor. Requer a tabela `workos_members` já criada.
2. Crie uma NOVA Edge Function chamada `workos-directory-sync`. Cole todo o conteúdo de `supabase/workos-directory-sync.mjs` no editor e publique. Não substitua `workos-sync`.
3. Use os secrets já existentes `NOTION_TOKEN` e `WORKOS_SYNC_TOKEN`; as variáveis do projeto Supabase são fornecidas pelo servidor. Mantenha a verificação JWT ligada.
4. Confirme que a integração WorkOS – Painéis tem acesso às bases originais Colaboradores, Setores e Departamentos. Uma visualização vinculada não substitui o acesso à fonte.
5. Em Test, use POST, o header `x-workos-key` com o VALOR do seu WORKOS_SYNC_TOKEN (não o nome nem o digest), e este body:

```json
{"type":"colaborador"}
```

Repita só se `needs_next_call` for `true`. Ao obter `success`, faça o mesmo para `{"type":"setor"}` e `{"type":"departamento"}`. Cada chamada processa até 100 registros. Uma nova chamada após success inicia outra rodada desse tipo.

6. Abra Pessoas no site, clique em Atualizar e selecione o filtro desejado. Clique no nome de um resultado para expandir suas informações. A consulta aceita nome, cargo/descrição e código quando disponíveis.

## Comportamento e limites

- A cópia anterior continua disponível até o fim da leitura de cada base. Publicação independente por tipo; as três bases não formam uma única transação.
- Autorização continua restrita a usuários de `workos_members`. Nenhum acesso anônimo ou escrita pelo navegador.
- Copiamos apenas nome, cargo/descrição, código, status, link e data de edição. Não copiamos telefone, aniversário ou residência para esta busca.
- Registros de todos os status são pesquisáveis; o status aparece no resultado. Não há filtro implícito só para ativos.
- Não há busca pelo conteúdo dos blocos ou por relações (nome do setor/departamento de um colaborador) nesta etapa.
- Não há agendamento novo. O sincronizador de Navegação não passa a atualizar automaticamente essas três bases.
- Testes locais simulados verificam filtros, proteção de autenticação, paginação e preservação em falhas. A migração SQL e a sincronização real precisam ser validadas no Supabase após a instalação.
