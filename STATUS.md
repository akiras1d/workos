<!-- INSTRUÇÃO PARA AGENTES DE IA: Atualize este arquivo ao final de cada tarefa concluída, registrando o que foi feito, arquivos alterados e o próximo passo imediato. -->

# Status do WorkOS

- **Carteiras de cobrança (PRs #94 e #95, mescladas à main):** cabeçalho e indicadores adotam o padrão das outras subpáginas; indicadores agrupados em “Total e status” e “Tipo de cobrança e impressão”. Os cards web exibem nome e status juntos, chips compactos com baixo-relevo, observação em bloco separado de alto-relevo, sombras contidas nos temas claro e escuro, hover vibrante com texto branco e três colunas em telas largas. O PWA preserva o layout anterior dos cards. Arquivos: `public/finance.js`, `public/operations-overview.css`. Validação: `node --check public/finance.js`, `git diff --check` e `node --test test/finance.test.mjs` (3 testes passaram). Merge da PR #95: `7e0cde4`. A URL de produção responde e serve os estilos atualizados, incluindo sombras e chips revisados. Deploy de produção no Cloudflare Pages confirmado. Próximo passo: acompanhar o uso dos cards na web e planejar a adaptação posterior do PWA.


- **Base anterior das Carteiras:** a PR #93 foi fechada sem merge e o backup `1480e20` foi restaurado antes de retomar a subpágina nas PRs #94 e #95. A implementação web atual substituiu essa etapa de restauração. o commit de backup `1480e20` foi avançado para `main`; sua árvore coincide com a `main` anterior e mantém o estado anterior ao trabalho de UI das carteiras. A PR #93 foi fechada sem merge e os seis commits de implementação foram retirados do branch `preview`, restaurado a `1480e20`. Próximo passo: retomar Carteiras de cobrança a partir dessa base recuperada.

- **Módulo Financeiro (PR #92, mesclada à main):** o header, os quatro indicadores e o card de acesso às subpáginas seguem o estilo compartilhado pelos outros módulos, com suporte ao tema vítreo do PWA. `AGENTS.md` agora registra, em arquivo próprio, o fluxo de propostas visuais, implementação em preview, PR, aprovação e merge. Arquivos: `public/modules.js`, `public/operations-module.css`, `AGENTS.md`. Validação: sintaxe de `modules.js`, `git diff --check`; os arquivos atualizados foram confirmados na URL de produção do Pages. Próximo passo: conferir visualmente o módulo Financeiro e depois iniciar a subpágina Carteiras de cobrança.

- **Cards de Tarefas no tema escuro (PR #91, mesclada à main):** a subpágina Tarefas agora usa a mesma superfície, borda, texto, linhas e sombras escuras de Ocorrências. Isso remove o halo claro excessivo sem alterar as cores dos status ou os estilos do PWA. Arquivo: `public/operations-card.css`. Próximo passo: conferir os cards publicados em tema escuro.

- **Sync manual por módulo (PRs #89 e #90, mescladas à main):** o botão Sync atualiza as bases relacionadas ao módulo ativo. Pessoas: Colaboradores, Departamentos e Setores; Operações: Ocorrências e Tarefas; Infraestrutura: Equipamentos e POPs; Comercial: Planos; Financeiro: Carteiras; Documentação: Documentação técnica. Módulos com mais de uma base exibem o painel vítreo com progresso geral e cartões individuais animados, contagem lida, ícones SVG para conexão/leitura/conclusão e nova tentativa para falhas. O painel fecha pelo “×” no topo; “Tentar novamente” aparece somente em caso de falha. Arquivos: `public/app.js`, `public/notion-nav.css`, `public/notion-sync-target.js`. Próximo passo: acompanhar a próxima sincronização real por módulo.

- Planos na web: o cabeçalho e os indicadores seguem o padrão elevado das outras subpáginas, com alto relevo nos filtros inativos, baixo relevo no ativo, números em escala fixa e grade responsiva. Arquivo: `public/operations-overview.css`. PR #84 mesclada à main. Próximo passo: estudar o visual dos cards de Planos.

- Cards da subpágina Planos no módulo Comercial: o estudo visual e os ajustes tipográficos foram mesclados à main nas PRs #86, #87 e #88. Incluem medidor proporcional à velocidade, logos MXB/Fnet, símbolos Huawei/Watch/torre, título ampliado em uma linha e centralizado vertical e horizontalmente, grade de informações uniforme que preenche a altura da coluna do medidor, faixa de preços e ajustes de tema. O número do medidor usa Poppins 800 com espaçamento compacto; os valores dos planos usam Poppins 600, com a fonte seminegrito servida localmente. Os textos da grade e da faixa de preços ficam centralizados horizontalmente. Próximo passo: conferir os cards publicados nos dois temas.

- Comercial: cabeçalho e quatro indicadores passam a compartilhar o estilo elevado dos módulos anteriores na web, em ambos os temas. Arquivos: modules.js e operations-module.css. Próximo passo: conferir a prévia.

- Removido o contorno branco do painel do nome dos colaboradores na web em tema escuro (`public/collaborators-card.css`), preservando dimensões e sombras. Próximo passo: conferir a prévia.

- O ID dos cards de Departamentos agora fica à direita do botão Colaboradores, em uma pílula elevada com texto rebaixado nos dois temas. Arquivos: organization.js e departments-card.css. Próximo passo: conferir a prévia.

- Departamentos agora compartilha o botão Colaboradores e seu dropdown vítreo com Setores, incluindo estado rebaixado, animação e fechamento por Esc. Arquivos: organization.js e sectors-card.css. Próximo passo: conferir a prévia.

### Cards de Setores na web (em prévia)

- A composição editorial reservada para Setores foi aplicada: ID numérico em Anton esculpida no painel lateral, nome em destaque, responsável e departamento em campos rebaixados, status em pílula. O prefixo `SET-` não aparece no painel; o código original continua na busca e no rótulo acessível. Descrição e colaboradores continuam visíveis quando houver dados. PWA e cards de Departamentos preservados.
- O painel lateral agora extrai somente os dígitos finais de códigos como `SET-1` e `ID 19`; o texto `ID` não aparece visualmente.
- O breadcrumb `PESSOAS / SETORES` foi removido de dentro dos cards; o status fica alinhado à direita no rodapé.
- O espaço do breadcrumb recebeu uma pílula elevada com o texto rebaixado `Colaboradores`, sem símbolo; o status permanece à direita.
- A pílula agora é um botão: abre e fecha um dropdown com os colaboradores vinculados ou um estado vazio, anuncia `aria-expanded` e fica em baixo relevo quando aberta. O texto conserva o efeito esculpido.
- O dropdown passou a ficar ancorado abaixo da pílula, fora do fluxo do card, preservando a posição do botão. As transições de opacidade e posição são suaves; `aria-hidden` e `inert` acompanham o estado.
- A superfície do dropdown foi trocada por vidro claro ou fumê, com desfoque, borda luminosa e sombra flutuante. O botão continua rebaixado enquanto aberto.
- **Arquivos:** `public/organization.js`, `public/sectors-card.css`, `public/index.html`, `test/organization.test.mjs`.
- **Verificação:** `npm test` passou (122 testes). Próximo passo: conferir a prévia web nos temas claro e escuro.

### Setores: cabeçalho e indicadores na web (em prévia)

- O cabeçalho e os três indicadores de Setores seguem o padrão visual de Departamentos na web, com relevo elevado em repouso, rebaixado no filtro ativo e números de tamanho fixo. As cores de status e a composição atual do PWA permanecem.
- **Arquivos:** `public/organization.js`, `public/operations-overview.css`.
- **Verificação:** `node --test test/organization.test.mjs` passou (9 testes). Próximo passo: conferir a prévia web.

### Cards de Departamentos na web (em prévia)

- A primeira proposta visual foi aplicada: nome em painel roxo rebaixado, gestor e setores na área elevada, status em pílula. Descrição, colaboradores e código continuam disponíveis quando houver dados. Setores e a composição atual do PWA permanecem iguais.
- O nome `SAC` é exibido como `Sac` no card web; o valor original permanece intacto na busca e nos dados sincronizados.
- **Arquivos:** `public/organization.js`, `public/departments-card.css`, `public/index.html`, `test/organization.test.mjs`.
- **Verificação:** `npm test` passou (121 testes); próximo passo: conferir a prévia web em ambos os temas.

### Departamentos: cabeçalho e indicadores na web (em prévia)

- O cabeçalho de Departamentos usa a mesma superfície elevada de Colaboradores. Os três indicadores preservam a identidade visual e as cores de status, com alto relevo em repouso e baixo relevo quando selecionados, sem aumentar o número. O PWA permanece para a próxima etapa.
- **Arquivos:** `public/organization.js`, `public/operations-overview.css`.
- **Verificação:** `npm test` passou (120 testes). Próximo passo: conferir os temas claro e escuro na prévia web.

### Códigos diários autoemitidos (em teste)

- **Fluxo:** no popup de dados protegidos, o visitante pode solicitar um código de confirmação por e-mail, informá-lo e gerar o próprio convite diário. O código de convite aparece para copiar e é usado imediatamente na consulta atual. A emissão exige confirmação do e-mail pelo Supabase Auth; nenhum token de sessão Auth é entregue ao portal.
- **Limites:** a migração `017_self_service_guest_invites.sql` associa o convite ao e-mail confirmado, mantém uma única janela de 24 horas mesmo após reemissões, revoga o código anterior e limita a cinco emissões nessa janela. A função `workos-guest-invite` usa o código de e-mail uma vez e emite o convite pelo RPC reservado ao serviço.
- **Dependência de entrega:** o proprietário escolheu uma conta Gmail dedicada para SMTP, pois não possui domínio próprio. As configurações e o teste estão descritos em `docs/codigo-diario-email.md`. O navegador do agente encontrou uma tela de login no painel Supabase, então o SMTP e os modelos **Magic link or OTP** e **Confirm sign up** com `{{ .Token }}` ainda não puderam ser verificados. O envio real de e-mail e a confirmação ponta a ponta permanecem pendentes.
- **Arquivos:** `public/app.js`, `public/guest-access.js`, `public/guest-access.css`, `supabase/017_self_service_guest_invites.sql`, `supabase/functions/workos-guest-invite/` e `test/guest-invite.test.mjs`.
- **Verificação:** `npm test` passou (120 testes), incluindo a emissão simulada do convite pelo popup, e a Edge Function rejeitou um OTP inválido no ambiente real. A migração 017 foi aplicada no Supabase, com emissão permitida somente para `service_role`, e a função `workos-guest-invite` está ativa. A entrega real do e-mail depende da configuração indicada acima.

### Entrada como visitante (publicada)

- **Acesso a dados sensíveis:** a consulta pública de diretórios omite telefone, aniversário, residência e matrícula de colaboradores, além de IP, MAC, portas, localização, link e credenciais de equipamentos. A página “Credenciais e configurações” continua na navegação, mas seus blocos exigem convite; outras páginas podem ser cadastradas em `workos_protected_pages`. A Edge Function `workos-guest-reveal` exige código de convite individual para devolver apenas o registro ou página solicitado. O código tem validade máxima de 24 horas, é armazenado como hash no banco e pode ser revogado. Após a primeira confirmação, o navegador guarda o código localmente até o vencimento e o reutiliza nas consultas protegidas, com validação no servidor a cada consulta. Sair da conta apaga o acesso local.
- **Seletor de entrada:** o card de login alterna entre Pessoal e Visitante por uma pílula com estado rebaixado para o modo ativo. O formulário de visitante oferece apenas nome opcional; quando informado, ele aparece no cabeçalho durante a sessão. O nome é apagado ao sair.
- **Animação do seletor:** a troca agora suaviza a saída e entrada do conteúdo e a altura do card. Cliques rápidos não deixam os modos desencontrados; a preferência por movimento reduzido elimina essa animação.
- **Escopo:** acesso anônimo direto às páginas publicadas e aos diretórios. Configurações e descendentes, além da seção lateral Notion (Fonte e Sync), ficam disponíveis somente para a conta proprietária e usuários privilegiados cadastrados no Supabase.
- **Arquivos:** `public/app.js`, `public/index.html`, `public/forms.css`, `public/notion-nav.css`, `public/equipment.js`, `public/collaborators.js`, `public/guest-access.js`, `public/guest-access.css`, `public/settings-visibility.js`, `supabase/015_visitor_access.sql`, `supabase/functions/workos-guest-reveal/`, `sync/src/edge-batches.mjs`, `supabase/workos-directory-sync.mjs` e testes correspondentes.
- **Verificação:** `npm test` passou (115 testes). Fluxo do seletor, nome opcional, entrada anônima e saída conferido em Chromium local; aparência conferida em telas larga e móvel. A migração 015 e o ajuste 015b de validade máxima de 24 horas foram aplicados no Supabase; uma página de credenciais retorna blocos vazios ao visitante, 48 páginas comuns com conteúdo seguem acessíveis, e a projeção pública de 27 colaboradores e 122 equipamentos não inclui os campos sensíveis testados. A Edge Function `workos-guest-reveal` está publicada com o horário de vencimento na resposta. A prévia Cloudflare passou; via API pública, a página comum Pessoas trouxe cinco blocos, a página de credenciais trouxe zero, e a função de convite devolveu 72 blocos protegidos mediante código temporário válido.
- **Próximo passo:** conferir a interação do convite na prévia web/PWA. Após aprovação, publicar as Edge Functions e o frontend na `main`, então aplicar a migração 016 para fechar a leitura direta legada sem interromper a produção.

### Seletor de data de Colaboradores no PWA (2026-12-23)

O dropdown do seletor de mês ganhou superfície vítrea nos temas claro e escuro em `public/collaborators-period.css`. Somente os botões dos meses conservam alto relevo em repouso e baixo relevo quando selecionados; as setas de ano ficaram planas. A interface web permanece sólida. `node --test test/collaborators.test.mjs` passou (10/10). Próximo passo: conferir o visual na prévia do PWA antes de mesclar.

- **Última Atualização:** 2026-12-14
- **Resumo do Estado Atual:** A `main` contém a nova interface de Equipamentos, seus filtros por cidade e o fluxo protegido de credenciais (PR #48). O Cloudflare Pages publicou o commit de merge. No projeto Supabase de produção, o usuário executou as migrações `013` e `014` e publicou a Edge Function `equipment-credentials`.
- **Últimas Alterações Realizadas:** O RPC `workos_directory_public` remove login e senha da listagem comum. A função protegida valida a identidade antes de retornar a credencial solicitada. O usuário confirmou o funcionamento da revelação antes da migração `014`; a migração final foi executada com sucesso depois. Chamadas sem autenticação ao RPC, à tabela direta e à função retornaram 401.
- **Próximo Passo Imediato (Next Action):** Conferir periodicamente a permissão de leitura direta de `workos_directory` para o papel `authenticated` e manter a função protegida alinhada ao código versionado.
- **Pontos de Atenção / Bugs Conhecidos:** A captura de teste enviada ao chat exibiu uma senha real; recomenda-se trocar a credencial exposta. O README contém afirmações históricas sobre a primeira publicação no Cloudflare.

### Em teste: card de Equipamentos no módulo Infraestrutura (2026-12-14)

- **Escopo:** apenas o card que abre a subpágina Equipamentos no módulo Infraestrutura; os demais cards de destino conservam o estilo atual.
- **Estilo:** relevo neumórfico na web e vidro claro/fumê no PWA, ambos em todas as larguras e com contraste de texto ajustado ao tema.
- **Arquivos:** `public/modules.js`, `public/infrastructure-card.css` e `public/index.html`.
- **Hover (2026-12-14):** o destaque antigo foi removido de todos os cards de subpáginas. Equipamentos usa a nova regra, que altera superfície e sombra conforme o tema e mantém texto e ícone legíveis. Os demais cards aguardam seus estilos futuros sem o hover antigo.
- **Verificação:** suíte local passou (95/95). Próximo passo: conferir visualmente a prévia nos temas claro e escuro, na web e no PWA.

## Changelog planejado — identidade visual (2026-12-11)

Os itens abaixo são **decisões de design para implementação futura**, não alterações já publicadas. As imagens são estudos de composição: seus fundos e demais elementos ilustrativos não definem o fundo final do portal. Ao implementar, validar no layout real, em ambos os temas e em telas móveis.

### Em implementação: card de equipamentos (2026-12-14)

- **Layout escolhido:** opção 1, visão operacional compacta, em todas as larguras da web e do PWA. A hierarquia de nome, POP, status, tipo, modelo, clientes, IP e localização é a mesma nos dois ambientes.
- **Estilo por ambiente:** relevo neumórfico na web; vidro claro ou fumê no PWA conforme o tema, mantendo a identidade visual da página.
- **Informações adicionais:** o botão `(i)` abre um popover com MAC, porta HTTP, porta SSH e uma seção de credenciais bloqueada. Enquanto o popover estiver aberto, apenas o card selecionado fica nítido.
- **Confirmação de identidade:** o olho das credenciais inicia um aviso breve e um formulário central de confirmação da senha de login. A janela recebe foco e o fundo fica desfocado. A opção **Manter acesso nesta sessão** dispensa novas confirmações até sair da conta; o logout remove a autorização. A senha do equipamento permanece coberta até o usuário tocar no olho.
- **Aviso de sucesso:** toast no canto inferior direito por cerca de cinco segundos, com texto dependente da opção de permanência.
- **Referência:** ![Estudo do fluxo de acesso no card de equipamentos](docs/visual-concepts/equipamentos-card-acesso.png)

**Estado (2026-12-14):** interface mesclada à `main` pela PR #48; migrações `013` e `014` executadas no Supabase de produção e função `equipment-credentials` publicada. A revelação foi confirmada antes de `014`; o usuário confirmou que, após `014` e um recarregamento, os cards e a revelação protegida continuam funcionando.
**Correção de testes (2026-12-14):** `test/modules.test.mjs` separa agora o módulo Pessoas, que não possui busca de páginas, do módulo Documentação, cuja busca continua limitada às próprias páginas. A suíte completa passou (92/92).
**Ícones em SVG (2026-12-14):** os ícones do card de equipamentos, do popover e da confirmação de senha agora são arquivos em `public/icons/equipment/`, com cor controlada pelo tema. Arquivos alterados: `public/equipment.js`, `public/equipment-access.js`, `public/equipment-card.css` e `test/equipment-card.test.mjs`. Próximo passo: validar visualmente a prévia e publicar a função protegida e as migrações no Supabase após autenticação no painel.
**Filtro por cidades (2026-12-14):** a seção **Cidades**, abaixo dos indicadores de Equipamentos, reúne sete blocos interativos (Valparaíso, Mirandópolis, Pereira Barreto, Guaraçaí, Lavínia, Flórida Paulista e Araçatuba). Cada contagem e filtro deriva da cidade dos POPs relacionados pelos IDs em `pop_ids`, inclusive quando um equipamento se relaciona com mais de um POP. O filtro de cidade pode ser combinado com status e busca; tocar novamente no bloco ativo limpa somente a cidade. Arquivos alterados: `public/equipment.js`, `public/equipment-card.css` e `test/equipment-card.test.mjs`. Próximo passo: conferir a prévia com dados autenticados e seguir a publicação pendente do acesso protegido no Supabase.
**Compatibilidade da prévia (2026-12-14):** antes de a migração 013 estar ativa, a prévia usa uma projeção explícita de campos não sensíveis do diretório. Isso permite carregar indicadores e cards sem solicitar login ou senha de equipamentos. O acesso às credenciais continua indisponível até a publicação da função protegida e das migrações; quando o RPC estiver disponível, a interface passa a usá-lo automaticamente.

### Planejado: formulários de login e cadastro (2026-12-12)

- **Regra por ambiente:** interface web com neumorfismo em todas as larguras; PWA com morfismo vítreo em todas as larguras. O estilo acompanha o ambiente, sem alterar a estrutura ou a função dos formulários.
- **Regra por tema no PWA:** vidro claro e texto escuro no tema claro; vidro fumê e texto claro no tema escuro. Os fundos coloridos das imagens apenas demonstram a transparência, não definem o fundo do sistema.
- **Layout 1 — login externo:** superfície única, elevada e ampla, com campos discretamente escavados e ação principal independente na web. No PWA, manter a mesma organização simples em um painel vítreo suspenso. Adaptar os campos reais de autenticação; o conteúdo ilustrativo das imagens não especifica os campos do login.
- **Layout 2 — cadastros internos:** campos agrupados em módulos esculpidos, seleção de estado destacada quando aplicável e ação integrada ao rodapé. No PWA, usar a mesma hierarquia em camadas translúcidas. O cadastro de equipamentos é o exemplo inicial; aplicar a outros formulários internos conforme seus campos e ações reais.
- **Responsividade:** campos em colunas quando houver espaço e em uma coluna em telas estreitas, com alvos confortáveis para toque, rótulos legíveis e foco visível.
- **Referências:** ![Estudo de formulários neumórficos para web](docs/visual-concepts/formularios-neumorfismo.png) ![Estudo de formulários vítreos para PWA](docs/visual-concepts/formularios-vidro.png)

**Implementação inicial (2026-12-12):** O login existente usa superfície elevada neumórfica na web e vidro claro ou fumê no PWA, conforme o tema, em todas as larguras. `public/forms.css` também define a composição modular de campos, grupos e ações para futuros formulários internos. O projeto ainda não oferece um formulário de cadastro de equipamentos nem outro fluxo interno de criação; portanto, essa parte visual entrará em uso quando o formulário real for desenvolvido. A autenticação e as buscas existentes não foram modificadas. Conferência visual no PWA instalado e no navegador permanece pendente.
**Correção de navegação (2026-12-12):** O botão hambúrguer flutuante do PWA foi colocado dentro do portal autenticado e permanece oculto no login. A navegação web já pertence ao portal; ao sair, ambos os menus são recolhidos antes da próxima sessão.
**Ajuste do botão de login (2026-12-12):** “Entrar no WorkOS” ganhou relevo destacado na web, com gradiente, borda e sombra de base. No PWA, o botão usa superfície translúcida com reflexo suave, clara ou fumê conforme o tema. As regras valem em todas as larguras e preservam contraste, foco e estados de interação.

### Implementado nesta branch: buscas das subpáginas com filtros na interface web

- **Estilo:** neumorfismo. Usar uma barra elevada, com campo de busca e botão **Filtros**. O botão abre um menu dropdown para escolher filtros. Exibir cada filtro ativo em uma etiqueta independente abaixo da barra, por exemplo `Fabricante: Huawei ×`; o `×` remove somente aquele filtro. Busca e filtros atuam em conjunto.
- **Aplicação inicial:** subpágina **Infraestrutura → Equipamentos**; considerar outras subpáginas com filtros independentes ao implementar.
- **Referência:** ![Estudo da barra de busca em neumorfismo](docs/visual-concepts/busca-neumorfismo.png)

**Implementação web (2026-12-11):** Barras com `data-filter-search="true"` usam a composição elevada do estudo em todas as larguras do navegador: lupa e campo dentro da cápsula, botão “Filtros” à direita e dropdown alinhado ao botão. Em Equipamentos, a categoria de filtro selecionada e os critérios ativos aparecem em cápsulas removíveis abaixo da barra.

**Padronização entre subpáginas (2026-12-12):** Planos, Documentação técnica e Carteiras agora marcam suas buscas com dropdown como filtradas, como já ocorria em Equipamentos, Pessoas e Operações. As buscas de Colaboradores, Setores e Departamentos, que têm critérios em cápsulas mas não dropdown, usam a mesma superfície elevada com botão de busca. Dicas Úteis conserva seu seletor nativo de tags dentro da mesma composição elevada. A aparência foi conferida nos temas claro e escuro em 390 px e 1280 px; as buscas principais dos módulos continuam reservadas ao estudo vítreo.

**Ampliação ao PWA (2026-12-12):** A mesma barra neumórfica de busca das subpáginas, com botão de filtros e cápsulas de critérios quando disponíveis, agora vale no PWA em todas as larguras. O bloco antigo de estilo vítreo dos filtros foi removido; as buscas principais dos módulos continuam separadas.

### Implementado nesta branch: buscas principais sem filtros

- **Estilo:** cápsula minimalista em morfismo vítreo. A mesma estrutura terá vidro claro e texto escuro no tema claro, e vidro fumê e texto claro no tema escuro. Usar apenas lupa e campo de busca; remover a indicação de atalho `⌘ K`, pois essa função não existe.
- **Aplicação:** barras de busca principais dos módulos que não possuem filtros.
- **Referência:** ![Estudo da cápsula vítrea nos temas claro e escuro](docs/visual-concepts/busca-vidro-claro-escuro.png)

**Implementação (2026-12-12):** As buscas principais sem filtros usam a cápsula minimalista em vidro claro com texto escuro ou vidro fumê com texto claro na web e no PWA, em todas as larguras. A superfície acompanha sutilmente a cor da identidade visual, sem mostrar o atalho `⌘ K`. As buscas de subpáginas com critérios preservam o neumorfismo.
**Ajuste visual (2026-12-12):** a marca Fita foi redesenhada com um traço contínuo e curvas arredondadas; as duas pontas têm a mesma altura. A marca isolada do cabeçalho do portal foi removida para evitar duplicidade com a marca antes de WorkOS na navegação.

**Correção de sobreposição (2026-12-12):** As regras antigas de fundo sólido para campos de busca foram removidas de `public/style.css`, e a regra geral de entradas do tema escuro passou a excluir `type=search`. Assim, o campo fica transparente dentro da cápsula vítrea nos dois temas; campos de formulário comuns conservam sua aparência.

### Planejado: seletor de aparência

- **Estilo:** morfismo vítreo no controle e no painel de cores. Vidro claro com texto escuro no tema claro; vidro fumê com texto claro no tema escuro. Preservar as ações **Claro**, **Escuro**, **Cores** e restaurar cor, com indicação legível do tema e da cor selecionados.
- **Aplicação:** seletor de tema e identidade visual no cabeçalho das páginas.
- **Referência:** ![Estudo do seletor de aparência vítreo](docs/visual-concepts/seletor-aparencia-vidro.png)

**Ajuste de identidade visual (2026-12-11):** Na interface web, o seletor de temas e cores e o painel de cores adotam neumorfismo nos temas claro e escuro, em todas as larguras, acompanhando a navegação. No PWA em telas pequenas, permanece a versão vítrea do estudo.
**Ampliação no PWA (2026-12-11):** O seletor e o painel de cores do PWA passam a usar vidro claro ou fumê em todas as larguras. As antigas superfícies sólidas compartilhadas foram removidas para evitar conflito com o vidro; a interface web continua neumórfica.

### Implementado: ícones do site e do PWA

- **Estilo:** modelo 4, **Módulos**, com marca `W` de três partes. Criar favicon claro e escuro; selecionar o favicon conforme o tema do ambiente web. Gerar o ícone do PWA apenas na versão escura, nos tamanhos exigidos pelo manifest, incluindo a versão maskable e o ícone Apple.
- **Aplicação:** favicon da aba do site e ícones de instalação do PWA. A imagem abaixo é uma referência visual, não um arquivo `.ico` pronto.
- **Referência:** ![Estudo do modelo Módulos para favicon e PWA](docs/visual-concepts/icones-modelo-modulos.png)

### Implementado: marca do cabeçalho

- **Estilo:** modelo 1, **Fita**, como marca ao lado de WorkOS. Criar um único SVG vetorial com fundo transparente e permitir que o CSS aplique a cor da identidade visual ativa, inclusive quando a cor do módulo mudar. Evitar um fundo quadrado ou recorte visível em torno da marca.
- **Aplicação:** marca no cabeçalho do site e do aplicativo PWA. A imagem abaixo é apenas o estudo de forma; deve ser redesenhada com contornos limpos antes de virar o SVG final.
- **Referência:** ![Estudo da marca Fita para o cabeçalho](docs/visual-concepts/marca-fita.png)

**Implementação (2026-12-12):** o favicon agora possui arquivos `.ico` claro e escuro, trocados pelo seletor de tema. O PWA usa somente o ícone escuro em 180, 192 e 512 px, com versão maskable de área segura. A marca Fita foi redesenhada como SVG transparente e aplicada como máscara CSS na área de login e na navegação lateral, sempre antes da escrita WorkOS; sua cor acompanha `--identity-solid` quando o módulo ou a identidade visual muda. Os ativos de instalação foram atualizados no cache offline. Revisão visual no portal e no PWA instalado ainda depende de publicação.

### Implementado nesta branch: navegação flutuante do PWA em telas pequenas

- **Estilo:** morfismo vítreo no botão superior e no painel vertical que se abre abaixo dele. Usar vidro claro com texto escuro no tema claro e vidro fumê com texto claro no escuro. A página ativa recebe um destaque na cor da identidade; preservar tamanho confortável para toque e a rolagem da lista quando necessário.
- **Aplicação:** navegação do PWA em telas pequenas, mantendo o menu atual acionado no canto superior.
- **Referência:** ![Estudo do menu flutuante móvel em vidro claro e fumê](docs/visual-concepts/navegacao-pwa-mobile-vidro.png)

### Implementado nesta branch: barra inferior flutuante do PWA em telas maiores

- **Estilo:** dock horizontal compacto, centralizado na parte inferior, em morfismo vítreo. A estrutura e a ordem dos destinos permanecem iguais nos dois temas: vidro claro com ícones escuros no tema claro; vidro fumê com ícones claros no tema escuro. O destino ativo ganha uma cápsula mais larga com ícone e nome, na cor da identidade visual.
- **Aplicação:** PWA em tablet, notebook e desktop. A imagem é referência de aparência e proporção; não define o conteúdo das páginas ao fundo.
- **Referência:** ![Estudo da barra inferior do PWA em vidro claro e fumê](docs/visual-concepts/navegacao-pwa-dock-vidro.png)

### Implementado nesta branch: navegação lateral da interface web

- **Estilo:** neumorfismo na barra fixa à esquerda. Itens inativos levemente elevados e item ativo em baixo-relevo, com destaque da identidade visual e contraste legível. Aplicar relevo suave no tema claro e relevo mais contido sobre a superfície escura; manter a marca, as seções e o indicador de conteúdo do Notion.
- **Aplicação:** navegação lateral da interface web em telas maiores.
- **Referência:** ![Estudo da navegação lateral web em neumorfismo claro e escuro](docs/visual-concepts/navegacao-web-lateral-neumorfismo.png)

**Próximo passo dos estudos de navegação:** revisar visualmente o menu móvel e o dock com conteúdo autenticado, incluindo foco, contraste, rolagem e áreas de toque.

**Implementação da navegação web (2026-12-11):** `public/appearance.css` aplica relevo aos itens inativos e baixo-relevo ao destino ativo, com superfícies próprias para os temas claro e escuro e acento vinculado à identidade visual. O efeito se limita à barra lateral web em telas maiores. `public/pwa.css` deixa de definir o hover dos itens do navegador, evitando a disputa de precedência com a nova aparência.

**Correção de precedência (2026-12-11):** As definições antigas de superfície, hover e item ativo da barra web foram removidas de `public/style.css` e `public/appearance.css`. A aparência neumórfica em telas maiores passa a ter uma única fonte em `public/appearance.css`; o menu móvel do navegador conserva sua regra específica em `public/pwa.css`.

**Experimento de navegação web em telas pequenas (2026-12-11):** O menu do navegador até 750 px usa botão e dropdown neumórficos, com itens elevados e destino ativo em baixo-relevo. Os temas claro e escuro acompanham a identidade visual. Em telas maiores, a barra web continua neumórfica; o menu móvel do PWA conserva o vidro.

**Ícone do menu móvel (2026-12-11):** Nos menus do navegador e do PWA até 750 px, o botão alterna visualmente entre hambúrguer e “X” conforme `aria-expanded`. O rótulo acessível acompanha o estado; ao navegar, o botão volta ao estado fechado.

**Atualização da implementação (2026-12-11):** `public/pwa.css` aplica vidro claro e vidro fumê ao menu superior em telas de até 750 px e ao dock inferior em telas maiores. O destaque do destino ativo continua ligado à identidade visual atual. `test/pwa.test.mjs` passou (3/3); a conferência programática em Chromium confirmou as superfícies e posições nos temas claro e escuro, em 390 px e 1280 px. A suíte completa manteve a falha já conhecida em `test/modules.test.mjs` (87 passaram, 1 falhou). Próximo passo: revisar visualmente com conteúdo autenticado e implementar os demais estudos em tarefas separadas.

**Correção posterior (2026-12-11):** As capturas do PWA instalado mostraram o dock escuro também no tema claro. A causa foi a precedência das regras antigas de `#sidebar` para o navegador sobre a nova superfície vítrea. A navegação do PWA foi consolidada em `public/pwa.css`; as regras de tema da barra lateral web em `public/appearance.css` e `public/style.css` agora excluem `.pwa-mode`. O destaque ativo continua usando a cor da identidade visual. Conferir novamente no PWA instalado após o deploy.

**Refinamento do vidro fumê (2026-12-11):** A superfície e a borda da navegação do PWA no tema escuro passaram a receber uma matiz sutil de `--identity-hue`. Isso acompanha a identidade visual do módulo no dock e no menu móvel, mantendo o vidro escuro e os ícones claros. `test/pwa.test.mjs` passou (3/3); Chromium confirmou cores calculadas diferentes para azul, vermelho e creme em larguras de 390 px e 1280 px. Próximo passo: conferir o resultado no PWA instalado após o deploy.

**Operações — cabeçalho e indicadores (2026-12-14):** A página inicial do módulo recebeu superfícies neumórficas na web e vidro claro/fumê no PWA, em todas as larguras. O escopo inclui ícone e link do cabeçalho, painel “Visão do módulo” e os três indicadores; textos, contagens e demais seções permanecem como estavam. `public/modules.js` identifica apenas esse módulo com `operations-module`; `public/operations-module.css` concentra as novas regras e é carregado por `public/index.html`. A suíte `npm test` passou (95/95). Próximo passo: conferir a prévia nos temas claro e escuro, web e PWA, antes de mesclar.

**Colaboradores — card web em estudo aplicado (2026-12-24):** A lista de Colaboradores no navegador usa cards em paisagem com identidade à esquerda (primeiro nome em camadas tipográficas dentro de rebaixo, nome completo, cargo e status) e trilha sólida à direita (Trabalho, Base, Contato e data). Os valores disponíveis ficam em campos rebaixados com os rótulos dentro deles; o campo real de contato é Telefone, pois o diretório não fornece Ramal. A variante anterior fica visível no PWA. Implementação em `public/collaborators.js`, `public/collaborators-card.css` e `public/index.html`. `npm test` passou (105/105). Próximo passo: revisar visualmente a prévia web nos temas claro e escuro antes de mesclar.

**Contraste do card web (2026-12-24):** A luz e a sombra do primeiro nome elevado foram reforçadas e o card web deixou de recolorir o texto no hover, preservando o contraste do nome e dos campos rebaixados. A correção é restrita a `public/collaborators-card.css`. Chromium confirmou as mesmas cores calculadas para superfície, nome, ID, cargo, rótulos e valores antes e durante o hover no tema claro; o tema escuro manteve o fundo e textos próprios.

**Grade dos cards web (2026-12-25):** A grade de colaboradores usa colunas automáticas com largura mínima de 320 px e ocupa a largura disponível da página. Em telas maiores comporta pelo menos três colunas e pode crescer para quatro ou mais; até 750 px conserva uma coluna. A identidade e a trilha ficam empilhadas dentro de cada card, mantendo os campos e a hierarquia visual. `public/collaborators-card.css` concentra o ajuste, sem alterar a variante PWA. Próximo passo: conferir a prévia com os dados reais nos temas claro e escuro.
**Texto dos campos rebaixados (2026-12-25):** Rótulos e valores nos cards web de colaboradores usam tamanho de fonte proporcional à largura de cada campo e permanecem em uma única linha. Quando a fonte reduzida ainda não cabe, o texto é comprimido horizontalmente para preservar o valor completo; reticências servem apenas como alternativa caso o ajuste por script não esteja disponível. A variante PWA conserva o estilo atual.

**Tipografia do bloco do nome (2026-12-24):** A composição do primeiro nome foi aproximada da referência com Anton elevado, sombra lateral escura e cursiva Alex Brush com relevo invertido para parecer esculpida. As fontes OFL agora são servidas localmente em `public/fonts/`, com suas licenças, evitando substituição por fontes genéricas quando o serviço externo não responde. O rebaixo recebeu borda iluminada e sombra interna mais definida. Conferência visual local em Chromium usou as duas fontes carregadas.

**Cursiva mais leve (2026-12-24):** Removido o contorno adicional de `Alex Brush` no bloco do primeiro nome e suavizadas suas sombras nos temas claro e escuro. A fonte permanece em peso 400, que é o peso disponibilizado pelo arquivo local; a mudança reduz a espessura percebida sem trocar a composição do card. Arquivo: `public/collaborators-card.css`.

**Status no topo dos cards web (2026-12-24):** O breadcrumb “PESSOAS / COLABORADOR” foi retirado de cada card e o status foi movido para seu lugar, à esquerda do ID. O card anterior do PWA mantém o status na posição original. Ajustes em `public/collaborators.js` e `public/collaborators-card.css`; os 10 testes de Colaboradores passaram. Próximo passo: conferir a prévia web antes de mesclar.

**ID elevado e gravado (2026-12-24):** O ID no topo do card web recebeu pílula elevada com sombras ligadas à matiz do módulo; o texto usa luz e sombra em direções opostas para parecer rebaixado. O tema escuro tem superfície e sombras próprias. Alteração em `public/collaborators-card.css`; Chromium confirmou a superfície, o raio e as sombras em claro e escuro, mantendo as cores no hover.

**Status elevado com pulso (2026-12-24):** A pílula de status no topo do card web recebeu superfície elevada e texto com efeito gravado, alinhados à pílula do ID nos temas claro e escuro. O ponto mantém a cor de cada status e pulsa suavemente, com animação desativada por `prefers-reduced-motion`. A variante PWA não foi alterada. Chromium confirmou as superfícies, a cor do ponto e a regra de movimento reduzido.

**Poppins nas pílulas web (2026-12-24):** Os textos de status e ID do card de Colaboradores usam Poppins 700 e 800, respectivamente, servida localmente por `public/fonts/` com licença OFL. A alteração fica restrita a `public/collaborators-card.css`; `fc-scan` confirmou os arquivos de fonte e os 10 testes de Colaboradores passaram.

**Operações — cards das subpáginas (2026-12-14):** Os destinos internos agora seguem a superfície do módulo: relevo neumórfico na web e vidro claro/fumê no PWA, com destaque de fundo pela matiz da identidade visual e contraste próprio para claro e escuro. As regras ficam em `public/operations-module.css`, restritas a `.operations-module .module-destination`; a navegação e os outros módulos não mudaram. Próximo passo: conferir a prévia da PR #50 antes de mesclar.

**Infraestrutura — cabeçalho (2026-12-14):** O ícone, o link da fonte e o painel “Visão do módulo” usam agora as mesmas regras de superfície do cabeçalho de Operações: relevo neumórfico na web e vidro claro/fumê no PWA, em todas as larguras. `public/modules.js` marca apenas esses dois módulos com `module-styled-header`; `public/operations-module.css` compartilha as regras do cabeçalho e mantém os indicadores e destinos restritos a Operações. Próximo passo: conferir a prévia de Infraestrutura antes de mesclar.

**Ocorrências — cabeçalho e indicadores (2026-12-14):** A subpágina de Ocorrências recebeu cabeçalho com relevo na web e vidro claro/fumê no PWA. Os indicadores interativos preservam as cores próprias de cada status, com alto relevo inativo e baixo relevo selecionado na web, além de superfícies translúcidas no PWA. As regras ficam restritas a `.operations-occurrences-page` em `public/operations-occurrences.css`; busca, cartões da lista e subpágina Tarefas não foram alterados. Próximo passo: conferir a prévia antes de mesclar.

**Ajuste dos indicadores de Ocorrências (2026-12-14):** Removido o contorno dos cards de indicadores, inclusive do selecionado. A matiz própria de cada status permanece no fundo e o relevo continua diferenciando os estados. Ajuste restrito a `public/operations-occurrences.css` na PR #52.

**Ocorrências — resumo do filtro (2026-12-14):** A linha textual redundante abaixo dos indicadores, como “Aberta · 1 registros.”, deixa de ser renderizada em Ocorrências. O estado selecionado continua visível no card e a contagem da lista permanece; Tarefas conserva seu comportamento atual. Ajuste em `public/operations.js` na PR #52.

**Ocorrências — relevo claro por matiz (2026-12-14):** A luz externa e interna dos indicadores e do cabeçalho claro também passam a seguir `--identity-hue`, alinhando a PR #52 à regra global proposta na PR #54.
**Infraestrutura — remoção do resumo redundante (2026-12-14):** A página inicial deixa de renderizar o bloco com “Acessos principais” e “Última cópia disponível”. A condição em `public/modules.js` afeta somente Infraestrutura; cabeçalho e destinos permanecem no lugar. Próximo passo: conferir a prévia antes de mesclar.

**Tema claro — fundo global (2026-12-14):** A superfície da página passou de `hsl(--identity-hue 20% 95%)` para `hsl(--identity-hue 30% 87%)`, reduzindo o aspecto quase branco do fundo tingido e diferenciando melhor a página dos cards claros. A mudança é global para o tema claro na web e no PWA; a regra do tema escuro não mudou. Próximo passo: conferir a prévia com as cores disponíveis antes de mesclar.

**Tema claro — cabeçalho e relevo por matiz (2026-12-14):** O cabeçalho superior passa a usar a mesma superfície tingida da página. Luzes e sombras dos componentes neumórficos da web — navegação, seletor de tema, busca com filtros, formulários, cards de módulo e equipamentos — agora derivam de `--identity-hue` em vez de branco e cinza fixos. As superfícies vítreas do PWA e o tema escuro mantêm suas regras próprias. Ajuste na PR #54, pendente de conferência visual antes de mesclar.

**PWA — vidro claro por matiz (2026-12-15):** As superfícies vítreas claras do seletor de tema, navegação, busca, formulários e cards de Infraestrutura, Operações, Ocorrências e Equipamentos passam a usar luz, borda, sombra e base translúcida derivadas de `--identity-hue`. O cabeçalho superior já herda o fundo tingido da PR #54. O vidro fumê e o tema escuro conservam suas regras. Próximo passo: conferir a prévia em PWA claro com diferentes identidades antes de mesclar.

**PWA — exceção para cards com hover (2026-12-15):** Na PR #55, os cards de equipamentos e os cards que levam às subpáginas de Infraestrutura e Operações voltaram ao vidro claro neutro em repouso. A matiz continua aparecendo no hover, conforme a interação já adotada. O vidro claro tingido permanece no seletor, navegação, busca, formulários e demais superfícies sem essa regra de destaque.

**Identidade das prévias (2026-12-15):** Prévia do Cloudflare Pages (`*.workos-system.pages.dev`) usa favicon claro/escuro próprios e manifesto “WorkOS Prévia”, com ícones PWA laranja baseados no modelo geométrico “02 — Geometria” do estudo, mais um selo “P”. Produção conserva os ícones e o manifesto atuais. `public/preview.js` escolhe os recursos pelo hostname antes de `theme.js`; `public/sw.js` mantém em cache somente os recursos de instalação correspondentes ao ambiente. Os PNGs são gerados a partir de `public/preview-icon.svg` por `scripts/generate-preview-icons.mjs`. Próximo passo: verificar a instalação de uma prévia em navegador/PWA após o deploy da PR.

**Ocorrências — relevo dos indicadores no PWA (2026-12-15):** Os filtros inativos receberam sombra externa mais nítida e os ativos sombra interna mais profunda nos temas claro e escuro. As sombras externas acompanham a cor própria de cada status; o tema claro mantém luz vinculada à identidade visual. A alteração fica restrita aos indicadores de Ocorrências no PWA em `public/operations-occurrences.css`. Próximo passo: conferir os estados ativo/inativo nos dois temas da prévia antes de mesclar.

**Ocorrências — estudo 1 aplicado à web (2026-12-15):** Os cards de Ocorrências no navegador usam layout de resumo operacional em alto relevo, com título, status, prioridade, responsável, equipamento, descrição e data de abertura. Os demais campos disponíveis ficam em “Mais informações”. Tarefas permanecem fora do novo card enquanto sua apresentação é definida. O PWA conserva o card anterior nesta etapa; não foi criada página de detalhe nem ação “Ver ocorrência”. `public/operations.js` separa a renderização por modo, `public/operations-card.css` concentra as regras da web e `public/icons/operations/` fornece os ícones SVG. Próximo passo: avaliar visualmente a prévia nos temas claro e escuro e nas larguras grandes e pequenas.
