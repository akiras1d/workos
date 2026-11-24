# Importação em lotes — WorkOS

## Aplicar no projeto existente

1. No Supabase do WorkOS, abra SQL Editor, crie uma consulta, cole todo `supabase/002_batches.sql` e execute. A migração depende de `001_workos.sql`, já aplicado anteriormente. Não precisa executar 001 novamente.
2. Em Edge Functions → workos-sync → Code, substitua TODO o arquivo index.ts pelo conteúdo atualizado de `src/edge-batches.mjs`. O conteúdo é JavaScript válido em um arquivo .ts; exports são aceitos. Preserve os nomes dos segredos existentes NOTION_TOKEN e WORKOS_SYNC_TOKEN. SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são fornecidos pelo ambiente. Mantenha Verify JWT ativado. A versão atual inclui CORS para o portal estático e trata OPTIONS; não remova esse código.
3. Publique com Deploy updates.
4. Em Test, use POST, corpo {}, header x-workos-key com a senha original salva em WORKOS_SYNC_TOKEN. Não use o digest exibido pelo painel.
5. Cada chamada lê até três páginas, incluindo blocos aninhados, e salva o lote em uma tabela privada de preparação. A resposta in_progress indica progresso salvo. Repita Send Request somente depois de a chamada anterior terminar.
6. Quando status for success, snapshot_published será true. Confira workos_pages no Table Editor. As chamadas seguintes começam uma nova rodada completa.
7. Depois de publicar também o frontend, entre no WorkOS e use o botão flutuante com ícone do Notion. Ele solicita WORKOS_SYNC_TOKEN sem salvá-lo, envia chamadas sequenciais até a publicação do snapshot e recarrega a cópia exibida. A sessão autenticada do usuário continua exigida pelo Verify JWT.

## Respostas

- in_progress: pages_read de total_pages foram preparadas. needs_next_call=true; repetir a mesma chamada continua do ponto salvo.
- success: a rodada terminou e publicou todos os registros de uma vez nas tabelas principais. snapshot_published=true.
- failed: conferir error. Lotes já salvos e o conteúdo anterior são preservados; uma nova chamada tenta novamente o lote pendente.

## Garantias e limites

O SQL usa bloqueio e confere run_id e posição do lote. Chamadas simultâneas ou repetidas com posição antiga não duplicam os registros. A publicação final reaproveita workos_apply_sync numa transação; páginas ausentes só são marcadas na publicação completa. Um lote parcial nunca é enviado à função antiga como se fosse a base inteira.

A lista de páginas é registrada no início. Mudanças no Notion durante uma rodada podem aparecer na rodada seguinte; isso não é um snapshot transacional do Notion. Se uma página for arquivada ou removida durante a rodada, o código para e exige revisão antes de reiniciar. Não há botão de reinicialização ou agendamento automático nesta versão.

Cada chamada tem orçamento interno de 95 segundos. Uma página individual muito grande ainda pode excedê-lo; nesse caso, será necessário dividir também sua árvore de blocos. A lista inicial de páginas e a publicação final ainda são operações completas, adequadas à primeira versão para uma base pessoal; volumes grandes precisarão de uma fila mais granular.

Validação realizada: nove testes Node.js com respostas simuladas, cobrindo autenticação, retomada do checkpoint, tamanho máximo de lote, falhas sem gravação, paginação e blocos aninhados. A migração nova ainda não foi executada em PostgreSQL real, e a Edge Function nova ainda não foi publicada ou testada no Supabase.

A publicação no Supabase é necessária para o botão do portal funcionar. Se a Edge Function antiga permanecer ativa, a chamada do navegador poderá falhar no preflight CORS; não copie `WORKOS_SYNC_TOKEN` para HTML, JavaScript, localStorage ou secrets da Cloudflare.

Nenhuma senha ou token está incluído no pacote.
