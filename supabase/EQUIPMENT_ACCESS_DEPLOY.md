# Publicação do acesso protegido a equipamentos

O portal antigo lê `workos_directory` diretamente. A nova interface usa uma função que remove `login` e `password` antes de retornar os registros. Publique nesta ordem para evitar interromper a consulta do diretório:

1. Execute `013_equipment_credentials.sql` no SQL Editor do projeto Supabase.
2. Publique a Edge Function `equipment-credentials` com verificação de JWT ativada. Ela usa as variáveis padrão `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` do projeto.
3. Publique o novo bundle web/PWA. Confira que a consulta ao RPC `workos_directory_public` retorna perfis sem `login` e `password`, e que a confirmação de senha libera somente a credencial solicitada.
4. Execute imediatamente `014_restrict_equipment_credentials.sql`. Confirme que uma chamada autenticada direta a `workos_directory` falha por falta de permissão, enquanto o RPC continua funcionando.

A função valida o JWT, a associação em `workos_members` e a senha de login. Quando a opção de manter acesso é marcada, ela emite uma autorização assinada vinculada ao `session_id` do JWT. O navegador guarda essa autorização em `sessionStorage` e a apaga no logout; nenhuma senha de login ou de equipamento é salva ali. A autorização ainda exige um JWT válido da mesma sessão. Não use um teste visual de ocultação como substituto da verificação das permissões da API.
