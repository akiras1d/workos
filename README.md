# WorkOS

Portal interno de operações com identidade própria. O conteúdo é editado no Notion e copiado para o Supabase. O painel consulta essa cópia com autenticação e autorização por usuário.

Endereço anterior: https://workos-system.netlify.app/ (Netlify pausada por créditos).

Hospedagem de destino: Cloudflare Pages. A criação e a primeira publicação na conta Cloudflare ainda precisam ser concluídas; o endereço .pages.dev será registrado após a validação.

## Estrutura

- `public/`: site estático, login, módulos, busca, temas e controle flutuante de sincronização.
- `supabase/`: migrações SQL, permissões e sincronização do diretório de Pessoas.
- `sync/src/edge-batches.mjs`: sincronizador de Navegação em lotes, usado pela Edge Function workos-sync.
- `sync/`: alternativa de sincronização em Node e testes do importador.
- `test/`: testes do painel.

## Cloudflare Pages

Crie um projeto Pages com integração GitHub e selecione `akiras1d/workos`.

| Campo | Valor |
|---|---|
| Branch de produção | `main` |
| Framework preset | None / Nenhum |
| Build command | Vazio (sem compilação) |
| Build output directory | `public` |
| Root directory | Raiz do repositório |

O painel é estático. Não configure NOTION_TOKEN, WORKOS_SYNC_TOKEN ou service_role na Cloudflare: esses secrets permanecem no Supabase. O botão flutuante pede a senha de sincronização no momento da ação, envia-a somente no cabeçalho da chamada HTTPS à Edge Function e não a persiste no navegador. O login atual usa e-mail/senha diretamente no Supabase, sem callback de hospedagem. Ao adicionar futuramente links de confirmação, recuperação de senha ou OAuth, configure os URLs de redirecionamento no Supabase para o domínio novo.

Após publicar, valide login, áreas, páginas, temas e filtro. Mudanças na main serão publicadas pela integração Git. Não exclua o projeto anterior antes de verificar o novo endereço. O domínio netlify.app não pode ser levado à Cloudflare; use o domínio pages.dev fornecido ou um domínio próprio.

## Netlify (configuração anterior)

Vincule o projeto Netlify existente a este repositório. Branch de produção: `main`. Diretório de publicação: `public`. Não há etapa de compilação; `netlify.toml` já define a pasta correta. Não é necessário criar outro projeto Netlify ou alterar o domínio.

`develop` fica disponível para desenvolvimento. A conexão GitHub–Netlify ainda precisa ser realizada no painel Netlify; enviar os arquivos ao GitHub, sozinho, não habilita publicação contínua.

## Verificação local

Com Node.js 22 ou superior, execute `npm test`. Os testes não exigem dependências externas. Para visualizar o site, sirva `public/` por HTTP; abrir o HTML por file:// não carrega os módulos corretamente.

## Configuração e acesso

Consulte `ATIVAR.md` para as permissões do portal, `ATIVAR_BUSCA_PESSOAS.md` para o diretório de pessoas e `sync/ATIVAR_LOTES.md` para o importador. O SQL de sincronização de páginas fica em `supabase/001_workos.sql` e `supabase/002_batches.sql`.

Depois do login, **Sincronizar com o Notion** inicia a Edge Function `workos-sync` e continua lote a lote até a publicação completa; em seguida, o portal recarrega a cópia do Supabase. A função deve estar atualizada com `sync/src/edge-batches.mjs` e manter **Verify JWT** habilitado.

Mantenha NOTION_TOKEN, WORKOS_SYNC_TOKEN e a chave service_role fora do código versionado e dos bundles estáticos. NOTION_TOKEN e service_role são usados apenas no servidor; WORKOS_SYNC_TOKEN permanece configurado como secret da Edge Function e é solicitado ao operador para iniciar uma sincronização. A chave publishable do projeto, usada pelo navegador, não concede leitura sem as políticas de acesso do Supabase.

## Estado e limites

A navegação já foi importada em uma rodada real de 64 páginas. A importação de colaboradores, setores e departamentos foi preparada, mas sua ativação e execução no Supabase ainda não foram confirmadas. A sincronização automática ainda não está configurada. Links de imagens do Notion podem expirar.

O filtro de Pessoas usa botões em um menu flutuante. A versão simplificada passou nos testes locais, mas a resolução do travamento relatado no Vivaldi ainda precisa ser confirmada no navegador. Não foram executadas migrações ou alterados secrets ao enviar este código ao GitHub.
