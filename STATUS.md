<!-- INSTRUÇÃO PARA AGENTES DE IA: Atualize este arquivo ao final de cada tarefa concluída, registrando o que foi feito, arquivos alterados e o próximo passo imediato. -->

# Status do WorkOS

- **Última Atualização:** 2026-12-11
- **Resumo do Estado Atual:** Portal estático com módulos, login e acesso via Supabase, sincronização do Notion e temas claro/escuro. A `main` inclui o catálogo autenticado de Dicas Úteis, o ajuste do filtro de busca e os arquivos de contexto para agentes. `preview` é a branch estável de testes.
- **Últimas Alterações Realizadas:** `468fc20` mesclou o PR #32 (filtro de busca e contexto multi-ferramenta); `50d27bd` mesclou o PR #30 (catálogo de Dicas Úteis); `ccf1a33` criou `CONTEXTO.md`, `STATUS.md` e os links de ferramentas; `7e664fb` restringiu as regras escuras do filtro ao tema escuro; `061a0da` limitou o painel branco ao tema claro. As branches antigas foram consolidadas em `main` ou identificadas como experimentos encerrados.
- **Próximo Passo Imediato (Next Action):** Validar visualmente o menu de filtros autenticado nos temas claro e escuro, incluindo Equipamentos; para ativar o catálogo de Dicas Úteis, conferir a migração `supabase/012_useful_tips.sql`, publicar a Edge Function atualizada e executar a sincronização do tipo `dica`.
- **Pontos de Atenção / Bugs Conhecidos:** A validação visual autenticada do menu não foi possível no navegador de teste sem login. O README ainda contém afirmações históricas sobre a primeira publicação no Cloudflare, embora o preview atual esteja ativo. `npm test` em 2026-12-11: 87 passaram e 1 falhou (`test/modules.test.mjs` procura uma barra de busca ausente no módulo atual da `main`).
