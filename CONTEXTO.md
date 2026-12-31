# Contexto do Projeto: WorkOS

Este arquivo é a referência compartilhada para agentes e ferramentas de desenvolvimento. Consulte `STATUS.md` para o estado de curto prazo; confirme fatos operacionais no código e no Git antes de agir.

## Visão geral e arquitetura

- Repositório: `akiras1d/workos`. Portal interno estático de operações, publicado pelo Cloudflare Pages a partir de `public/`.
- O Notion é a fonte editorial. Sincronizadores copiam páginas e diretórios para o Supabase; a interface lê essa cópia por APIs Auth e PostgREST. O navegador não executa a sincronização.
- A branch `main` atende à produção. Outras branches podem gerar previews do Pages; confirme a configuração de deploy antes de tratar uma branch como produção.
- O README contém instruções históricas de ativação e hospedagem; valide-as com a configuração e os deploys atuais antes de reutilizar afirmações de estado.

## Tech Stack exata

- Frontend: HTML, CSS e JavaScript nativo com ES modules; PWA com manifest e service worker. Não há framework de interface, bundler nem dependências npm de produção neste checkout.
- Runtime de desenvolvimento e sincronização: Node.js 22 ou superior, sem pacotes externos declarados. Testes usam `node:test`.
- Dados, autenticação e autorização: Supabase Auth, PostgREST e PostgreSQL com RLS. Integração editorial: API do Notion.
- Hospedagem: Cloudflare Pages serve `public/` diretamente, sem build. `netlify.toml` mantém a configuração da hospedagem anterior.

## Estrutura de pastas

- `public/`: entrada `index.html`, `app.js`, módulos por domínio (`equipment.js`, `finance.js`, `documentation.js`, etc.), modelos, CSS, temas, PWA e recursos estáticos.
- `supabase/`: migrações SQL numeradas e código da Edge Function `workos-directory-sync.mjs` para diretórios.
- `sync/src/`: sincronizador Node de páginas e lógica de lotes; `sync/.env.example` documenta variáveis necessárias.
- `test/` e `sync/test/`: testes automatizados do portal e da sincronização.
- `scripts/`: geração de ícones PWA; `docs/` e arquivos `ATIVAR*.md`: instruções de configuração e operação.
- `AGENTS.md`: regras compartilhadas para agentes, incluindo estudos de UI, branches, PRs, preview e produção.

## Padrões e convenções de código

- Preserve a arquitetura sem compilação e os ES modules existentes. Mantenha modelos, renderização e estilos nas áreas correspondentes; siga os padrões dos módulos vizinhos ao adicionar páginas.
- Trate dados do Notion e do Supabase como entrada externa. Use criação segura de nós DOM e validação de URLs; evite inserir conteúdo não confiável via `innerHTML`.
- Respeite `data-theme`, variáveis `--identity-*`, cores de módulo e estados de interação ao alterar CSS. Verifique claro, escuro e larguras móveis.
- Atualize ou acrescente testes quando mudar regras de acesso, modelos, sincronização ou comportamento significativo. Use os comandos existentes, sem adicionar dependências por conveniência.

## Comandos de build, teste e execução

- Na raiz: `npm test` executa `test/*.test.mjs`, `test/*.test.cjs` e `sync/test/*.test.mjs`.
- Em `sync/`: `npm test` executa seus testes; `npm run sync` lê `sync/.env` e executa `src/sync.mjs`. `sync/.env.example` é o modelo, sem credenciais.
- Build: não existe comando de build. Para desenvolvimento visual, sirva `public/` por HTTP; abrir `index.html` via `file://` não reproduz o funcionamento normal.
- Cloudflare Pages: raiz do repositório, sem comando de build, diretório de saída `public`. A publicação de Edge Functions e mudanças no Supabase é separada do deploy do site.

## Regras de negócio e restrições

- A partir de `supabase/015_visitor_access.sql`, visitantes entram sem conta e leem páginas publicadas e diretórios por RPCs com projeção controlada. Configurações e descendentes, URLs de origem no Notion, dados pessoais dos colaboradores e dados técnicos/credenciais de equipamentos ficam fora da resposta pública. Páginas explicitamente marcadas em `workos_protected_pages` permanecem na navegação, mas seus blocos exigem convite; a primeira é “Credenciais e configurações”. Um código de convite individual, com hash no banco, escopo, validade máxima de 24 horas e revogação, permite consultar registros sensíveis e páginas protegidas pela Edge Function `workos-guest-reveal`. O navegador guarda o código validado localmente até o vencimento, no máximo 24 horas desde a primeira confirmação, e o servidor valida o convite a cada consulta. Sair apaga o código local. O proprietário e usuários em `workos_privileged_users` acessam Configurações e a seção Notion. Outros usuários autenticados ainda precisam constar em `workos_members`. A migração 015 habilita a prévia sem interromper a `main` atual; `supabase/016_finalize_visitor_access.sql` fecha a leitura direta antiga após a publicação da nova interface na `main`.
- A autoemissão de convite diário usa `supabase/017_self_service_guest_invites.sql` e `workos-guest-invite`: o visitante confirma a posse de qualquer e-mail via OTP do Supabase Auth, e somente então recebe um código de acesso. Reemitir revoga o código anterior sem prolongar a janela de 24 horas. O servidor limita a cinco emissões por e-mail nessa janela. O projeto precisa de SMTP próprio e modelos de e-mail com `{{ .Token }}` para entregar OTP a qualquer endereço; essa configuração ainda precisa ser confirmada no painel.
- O Sync manual das Edge Functions aceita somente proprietário ou usuários privilegiados; o token de automação continua disponível para a sincronização automática. Publicar as duas Edge Functions atualizadas antes de disponibilizar o visitante.
- A sincronização Notion → Supabase preserva IDs e publica snapshots completos; falhas ou relações incompletas não devem substituir dados válidos. Diretórios têm migrações específicas em `supabase/004` a `012`.
- Não versionar `.env`, tokens do Notion, `WORKOS_SYNC_TOKEN` ou chave `SUPABASE_SERVICE_ROLE_KEY`; não enviar esses valores ao frontend ou ao Pages. A chave publishable presente no navegador não substitui a RLS.
- O conteúdo do portal corresponde à última sincronização concluída; atualizar a página não força sincronização com o Notion. Links de imagens do Notion podem expirar.
- Preserve a separação entre preview e produção. Não faça merge ou deploy em `main` apenas para testar uma alteração visual.

## Fluxo de trabalho entre agentes

- Leia `AGENTS.md`, este arquivo e `STATUS.md` no início da tarefa. Estudos de UI são propostas visuais; não altere código durante essa etapa.
- Use somente `main` e `preview` como branches locais. Implemente propostas escolhidas em `preview`, publique a branch para atualizar o Cloudflare Pages e mantenha uma PR aberta de `preview` para `main` para cada linha de trabalho. Não mescle antes da aprovação do usuário.
- Depois de mesclar uma PR, alinhe `preview` ao `main` mais recente antes de começar a próxima implementação, para que a próxima PR compare somente o trabalho novo.
- Atualize `CONTEXTO.md` e `STATUS.md` somente depois do merge em `main`; depois do merge, registre o estado publicado e o próximo passo.
- Antes de publicar, confira a branch, `git status`, os testes relevantes e o destino do deploy. Registre limitações de validação de forma explícita.
