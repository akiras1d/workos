# Sincronização manual do WorkOS

O botão **Sync** da seção Notion na barra lateral web sincroniza as bases relacionadas ao módulo da página aberta. Pessoas atualiza Colaboradores, Departamentos e Setores; Operações atualiza Ocorrências e Tarefas; Infraestrutura atualiza Equipamentos e POPs; Comercial atualiza Planos; Financeiro atualiza Carteiras; Documentação atualiza Documentação técnica. Páginas fora desses grupos usam seu destino específico de sincronização, que pode ser uma página ou uma base vinculada. Na Visão geral, que não possui página própria no Notion, Sync e **Fonte** ficam indisponíveis. O botão Fonte abre no lugar do WorkOS a página correspondente no Notion.

Quando o módulo possui várias bases, um painel mostra o andamento e o total lido em cada cartão. O fundo de cada cartão recebe uma animação colorida enquanto aquela base está em andamento e fica levemente tingido ao concluir. Em caso de falha, **Tentar novamente** reapresenta somente as bases que falharam. O painel fecha pelo “×” no cabeçalho.

As duas Edge Functions aceitam o token privado `WORKOS_SYNC_TOKEN` para as rotinas atuais. Para o botão, elas também aceitam o JWT de uma sessão válida do Supabase, depois de confirmar que o usuário pertence a `workos_members`. Nenhum segredo de sincronização é enviado ao navegador ou armazenado na Cloudflare.

## Ativação

1. Publicar a versão atualizada de `sync/src/edge-batches.mjs` como `workos-sync` e de `supabase/workos-directory-sync.mjs` como `workos-directory-sync` no projeto Supabase do WorkOS.
2. Manter Verify JWT ativado e preservar os segredos já configurados `NOTION_TOKEN` e `WORKOS_SYNC_TOKEN`. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` continuam disponíveis somente no ambiente das funções.
3. Testar o botão em uma subpágina de cadastro e em um módulo com uma conta membro: observar o toast, a publicação da fonte selecionada e a atualização da página. Testar também uma conta sem vínculo em `workos_members` para confirmar o bloqueio.

Se uma fonte falhar, a cópia anterior dessa fonte permanece disponível. A sincronização automática completa do sistema será tratada separadamente.
