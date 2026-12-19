# Sincronização manual do WorkOS

O botão **Sync** da seção Notion na barra lateral web aciona a mesma publicação em lotes já usada para copiar dados do Notion. A sequência começa pela navegação (`workos-sync`) e continua pelos diretórios de colaboradores, setores, departamentos, equipamentos, POPs, ocorrências, tarefas, planos, carteiras, documentos e dicas (`workos-directory-sync`). A interface só informa sucesso após todos os conjuntos publicarem a cópia completa. O botão **Fonte** abre no lugar do WorkOS a página correspondente no Notion; ele fica indisponível na Visão geral, que não possui uma página própria de origem.

As duas Edge Functions aceitam o token privado `WORKOS_SYNC_TOKEN` para as rotinas atuais. Para o botão, elas também aceitam o JWT de uma sessão válida do Supabase, depois de confirmar que o usuário pertence a `workos_members`. Nenhum segredo de sincronização é enviado ao navegador ou armazenado na Cloudflare.

## Ativação

1. Publicar a versão atualizada de `sync/src/edge-batches.mjs` como `workos-sync` e de `supabase/workos-directory-sync.mjs` como `workos-directory-sync` no projeto Supabase do WorkOS.
2. Manter Verify JWT ativado e preservar os segredos já configurados `NOTION_TOKEN` e `WORKOS_SYNC_TOKEN`. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` continuam disponíveis somente no ambiente das funções.
3. Testar o botão com uma conta membro: observar o toast, a publicação final e a atualização dos cards. Testar também uma conta sem vínculo em `workos_members` para confirmar o bloqueio.

Se uma fonte falhar, os lotes publicados das demais fontes permanecem. A fonte com erro conserva a cópia anterior até uma execução completa. Uma nova tentativa pode repetir fontes já concluídas.
