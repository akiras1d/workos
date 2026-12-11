<!-- INSTRUÇÃO PARA AGENTES DE IA: Atualize este arquivo ao final de cada tarefa concluída, registrando o que foi feito, arquivos alterados e o próximo passo imediato. -->

# Status do WorkOS

- **Última Atualização:** 2026-12-11
- **Resumo do Estado Atual:** Portal estático com módulos, login e acesso via Supabase, sincronização do Notion e temas claro/escuro. A `main` inclui o catálogo autenticado de Dicas Úteis, o ajuste do filtro de busca e os arquivos de contexto para agentes. `preview` é a branch estável de testes.
- **Últimas Alterações Realizadas:** Este arquivo recebeu o changelog de propostas visuais e as imagens de referência em `docs/visual-concepts/`; nenhuma interface foi implementada. Anteriormente, `468fc20` mesclou o PR #32 (filtro de busca e contexto multi-ferramenta); `50d27bd` mesclou o PR #30 (catálogo de Dicas Úteis); `ccf1a33` criou `CONTEXTO.md`, `STATUS.md` e os links de ferramentas; `7e664fb` restringiu as regras escuras do filtro ao tema escuro; `061a0da` limitou o painel branco ao tema claro.
- **Próximo Passo Imediato (Next Action):** Validar visualmente o menu de filtros autenticado nos temas claro e escuro, incluindo Equipamentos; para ativar o catálogo de Dicas Úteis, conferir a migração `supabase/012_useful_tips.sql`, publicar a Edge Function atualizada e executar a sincronização do tipo `dica`.
- **Pontos de Atenção / Bugs Conhecidos:** A validação visual autenticada do menu não foi possível no navegador de teste sem login. O README ainda contém afirmações históricas sobre a primeira publicação no Cloudflare, embora o preview atual esteja ativo. `npm test` em 2026-12-11: 87 passaram e 1 falhou (`test/modules.test.mjs` procura uma barra de busca ausente no módulo atual da `main`).

## Changelog planejado — identidade visual (2026-12-11)

Os itens abaixo são **decisões de design para implementação futura**, não alterações já publicadas. As imagens são estudos de composição: seus fundos e demais elementos ilustrativos não definem o fundo final do portal. Ao implementar, validar no layout real, em ambos os temas e em telas móveis.

### Planejado: buscas das subpáginas com filtros

- **Estilo:** neumorfismo. Usar uma barra elevada, com campo de busca e botão **Filtros**. O botão abre um menu dropdown para escolher filtros. Exibir cada filtro ativo em uma etiqueta independente abaixo da barra, por exemplo `Fabricante: Huawei ×`; o `×` remove somente aquele filtro. Busca e filtros atuam em conjunto.
- **Aplicação inicial:** subpágina **Infraestrutura → Equipamentos**; considerar outras subpáginas com filtros independentes ao implementar.
- **Referência:** ![Estudo da barra de busca em neumorfismo](docs/visual-concepts/busca-neumorfismo.png)

### Planejado: buscas principais sem filtros

- **Estilo:** cápsula minimalista em morfismo vítreo. A mesma estrutura terá vidro claro e texto escuro no tema claro, e vidro fumê e texto claro no tema escuro. Usar apenas lupa e campo de busca; remover a indicação de atalho `⌘ K`, pois essa função não existe.
- **Aplicação:** barras de busca principais dos módulos que não possuem filtros.
- **Referência:** ![Estudo da cápsula vítrea nos temas claro e escuro](docs/visual-concepts/busca-vidro-claro-escuro.png)

### Planejado: seletor de aparência

- **Estilo:** morfismo vítreo no controle e no painel de cores. Vidro claro com texto escuro no tema claro; vidro fumê com texto claro no tema escuro. Preservar as ações **Claro**, **Escuro**, **Cores** e restaurar cor, com indicação legível do tema e da cor selecionados.
- **Aplicação:** seletor de tema e identidade visual no cabeçalho das páginas.
- **Referência:** ![Estudo do seletor de aparência vítreo](docs/visual-concepts/seletor-aparencia-vidro.png)

### Planejado: ícones do site e do PWA

- **Estilo:** modelo 4, **Módulos**, com marca `W` de três partes. Criar favicon claro e escuro; selecionar o favicon conforme o tema do ambiente web. Gerar o ícone do PWA apenas na versão escura, nos tamanhos exigidos pelo manifest, incluindo a versão maskable e o ícone Apple.
- **Aplicação:** favicon da aba do site e ícones de instalação do PWA. A imagem abaixo é uma referência visual, não um arquivo `.ico` pronto.
- **Referência:** ![Estudo do modelo Módulos para favicon e PWA](docs/visual-concepts/icones-modelo-modulos.png)

### Planejado: marca do cabeçalho

- **Estilo:** modelo 1, **Fita**, como marca ao lado de WorkOS. Criar um único SVG vetorial com fundo transparente e permitir que o CSS aplique a cor da identidade visual ativa, inclusive quando a cor do módulo mudar. Evitar um fundo quadrado ou recorte visível em torno da marca.
- **Aplicação:** marca no cabeçalho do site e do aplicativo PWA. A imagem abaixo é apenas o estudo de forma; deve ser redesenhada com contornos limpos antes de virar o SVG final.
- **Referência:** ![Estudo da marca Fita para o cabeçalho](docs/visual-concepts/marca-fita.png)

**Próximo passo destas propostas:** criar os componentes e ativos vetoriais em uma branch de trabalho, conferir os estados claro/escuro e mobile no portal real, testar os ícones em tamanho de favicon e PWA e então revisar antes de publicar.
