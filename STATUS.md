<!-- INSTRUÇÃO PARA AGENTES DE IA: Atualize este arquivo ao final de cada tarefa concluída, registrando o que foi feito, arquivos alterados e o próximo passo imediato. -->

# Status do WorkOS

- **Última Atualização:** 2026-12-11
- **Resumo do Estado Atual:** Portal estático com módulos, login e acesso via Supabase, sincronização do Notion e temas claro/escuro. A branch atual é `codex/center-filter-icon`; antes desta tarefa, `git status` estava limpo. As correções do seletor de filtros foram enviadas a essa branch e estão no preview do Cloudflare Pages, sem merge nesta tarefa.
- **Últimas Alterações Realizadas:** `7e664fb` restringiu regras escuras do menu ao tema escuro; `061a0da` limitou o painel branco ao tema claro; `a1ae312` aplicou a matiz da identidade ao menu; `15c8421` ajustou cores e desceu o símbolo; `67a3e4b` afastou o filtro da borda da busca. Nesta tarefa foram criados `CONTEXTO.md`, este arquivo e os links de instruções das ferramentas.
- **Próximo Passo Imediato (Next Action):** Validar visualmente o menu de filtros autenticado nos temas claro e escuro, incluindo a página de Equipamentos; depois revisar o PR da branch antes de decidir sobre merge em `main`.
- **Pontos de Atenção / Bugs Conhecidos:** A validação visual autenticada do menu não foi possível no navegador de teste sem login. O README ainda contém afirmações históricas sobre a primeira publicação no Cloudflare, embora o preview atual esteja ativo. `npm test` em 2026-12-11: 87 passaram e 1 falhou (`test/modules.test.mjs` procura uma barra de busca ausente no módulo atual da `main`).
