# Sincronização manual do WorkOS

O botão **Sync** da seção Notion na barra lateral web sincroniza somente a página aberta. Em subpáginas de cadastros, ele atualiza a base daquela subpágina pela função `workos-directory-sync`. Em módulos, páginas de conteúdo e outras páginas da navegação, `workos-sync` atualiza somente a página correspondente, sem iniciar uma publicação global. Na Visão geral, que não possui página própria no Notion, Sync e **Fonte** ficam indisponíveis. O botão Fonte abre no lugar do WorkOS a página correspondente no Notion.

As duas Edge Functions aceitam o token privado `WORKOS_SYNC_TOKEN` para as rotinas atuais. Para o botão, elas também aceitam o JWT de uma sessão válida do Supabase, depois de confirmar que o usuário pertence a `workos_members`. Nenhum segredo de sincronização é enviado ao navegador ou armazenado na Cloudflare.

## Ativação

1. Publicar a versão atualizada de `sync/src/edge-batches.mjs` como `workos-sync` e de `supabase/workos-directory-sync.mjs` como `workos-directory-sync` no projeto Supabase do WorkOS.
2. Manter Verify JWT ativado e preservar os segredos já configurados `NOTION_TOKEN` e `WORKOS_SYNC_TOKEN`. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` continuam disponíveis somente no ambiente das funções.
3. Testar o botão em uma subpágina de cadastro e em um módulo com uma conta membro: observar o toast, a publicação da fonte selecionada e a atualização da página. Testar também uma conta sem vínculo em `workos_members` para confirmar o bloqueio.

Se uma fonte falhar, a cópia anterior dessa fonte permanece disponível. A sincronização automática completa do sistema será tratada separadamente.
