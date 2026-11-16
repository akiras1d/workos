# WorkOS — primeira etapa de sincronização

Preparado em 13/11/2026. Notion é a fonte editorial; Supabase recebe uma cópia para o futuro site com interface própria.

## Entrega atual

- Migração SQL para fontes e páginas, incluindo propriedades, hierarquia e árvore de blocos.
- Sincronização completa em um sentido, Notion → Supabase, com IDs estáveis.
- Publicação dos dados por transação: leituras incompletas não substituem o conteúdo anterior.
- Paginação, limites de requisição e repetição em erros temporários do Notion.
- Registros ausentes marcados, sem exclusão física. Rodadas antigas não sobrescrevem rodadas mais novas já concluídas.
- Seis testes automatizados com respostas simuladas. Nenhuma conexão real foi validada.

## Base inicial confirmada

Navegação: `3b5bc668-4d85-80ec-8fd0-000baad4f5f8`.

Campos mapeados: Nome, Status, Tela, Ordem, Cor e Página pai. Todas as propriedades originais e os blocos são preservados em JSON. A propriedade Ativo não controla publicação nesta etapa: páginas consultadas estavam com Status Publicada e Ativo desmarcado. A regra precisa ser definida antes do site.

## Ativação

1. Escolher ou criar o projeto Supabase do WorkOS.
2. Executar `supabase/001_workos.sql` no SQL Editor desse projeto.
3. Copiar `.env.example` para `.env` no ambiente privado que executará o sincronizador.
4. Configurar NOTION_TOKEN com uma integração de leitura que tenha acesso à base Navegação e às páginas; configurar SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. Nunca enviar chaves ao navegador nem versionar `.env`.
5. Com Node.js 22 ou superior, executar `npm test` e depois `npm run sync`.
6. Conferir contagem, hierarquia e uma página completa no banco. Repetir após editar uma página no Notion e verificar que o mesmo notion_id foi atualizado.

O script usa apenas APIs nativas do Node; não requer instalação de pacotes. A chave service_role fica exclusivamente no servidor. As tabelas têm RLS habilitada e nenhum acesso concedido a usuários anônimos ou autenticados. O acesso do site será definido separadamente, com autenticação e autorização.

## Limites e próximos passos

Esta entrega é uma base técnica, não um site publicado. A migração SQL ainda não foi executada ou validada em PostgreSQL real. O sincronizador ainda não foi executado com dados reais. A execução automática ainda não foi configurada; ele roda somente quando iniciado.

A primeira rodada copia somente os registros da base Navegação. Blocos de databases vinculadas e páginas filhas são preservados como referências; seus registros/conteúdos independentes ainda precisam ser mapeados. Outras bases serão adicionadas uma por vez, sem confundir visualizações com fontes.

O corpo dos blocos é armazenado, mas não renderizado nesta etapa. Botões, embeds, fórmulas, rollups e blocos não suportados exigem tratamento no futuro layout. Propriedades complexas podem vir resumidas pela API; a relação Página pai com paginação pendente faz a rodada falhar para evitar hierarquia incompleta. URLs de arquivos do Notion expiram e precisarão de renovação ou cópia autorizada antes do uso no site.

A sincronização inicial é completa e sequencial; volumes grandes podem exigir execução em lotes. Não há webhook nem agenda automática nesta versão. O painel antigo do Cloudflare permanece sem alterações.

Próxima etapa: conectar o projeto Supabase escolhido, aplicar a migração, validar a primeira rodada real e construir o Centro de operações com busca e navegação próprias.

## Referências

- https://developers.notion.com/reference/query-a-data-source
- https://developers.notion.com/reference/get-block-children
- https://supabase.com/docs/guides/api/securing-your-api
