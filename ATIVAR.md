# WorkOS — primeira versão do portal

O site usa a cópia do Supabase. Nenhum token do Notion, senha de sincronização ou chave service_role é enviado ao navegador. A chave publishable identifica o projeto; as políticas do banco autorizam a leitura.

## Liberar acesso

1. No SQL Editor, execute o conteúdo de `supabase/003_portal_access.sql`. As últimas linhas estão comentadas de propósito.
2. Em Authentication → Users → Add user → Create new user, crie seu usuário com e-mail e senha. Confirme o e-mail pela opção administrativa, se disponível. Não envie a senha pelo chat.
3. Copie o trecho `insert into public.workos_members` no fim do arquivo, retire os comentários `--`, substitua `SEU_EMAIL_AQUI` pelo e-mail criado e execute.
4. Abra o portal e entre com esse e-mail e senha.

Somente usuários cadastrados nessa lista podem ler páginas com Status Publicada da fonte Navegação. Cadastrar um usuário no Auth, sozinho, não concede acesso. Nenhuma permissão de escrita é concedida ao portal. Revogar: `delete from public.workos_members where user_id = 'UUID_DO_USUARIO';`.

## O que está implementado

- Login por e-mail/senha e renovação de sessão; sessão na aba, encerrada ao sair.
- Áreas, busca por título, hierarquia pela relação Página pai com Tela como alternativa.
- Nomes repetidos preservados por ID. Sem título aparece como Página sem título.
- Títulos, textos formatados, listas, citações, imagens, blocos expansíveis, código e tabelas.
- Links para a página original e aviso quando um recurso não estiver disponível.
- Atualizar relê a cópia do Supabase. Não dispara sincronização do Notion.

## Limites desta versão

A autenticação e as políticas precisam ser ativadas no projeto antes da leitura real. Acesso real ao banco e renderização em navegador não foram testados neste ambiente. Testes locais cobrem hierarquia, nomes duplicados, ciclos e URLs perigosas.

Links de imagens hospedadas pelo Notion expiram; esta versão informa indisponibilidade e oferece acesso à página original. A preservação/renovação das imagens é uma próxima etapa. Os links não são copiados para armazenamento permanente.

Databases vinculadas, botões do Notion, fórmulas e alguns blocos especiais ainda não têm representação interativa. Registros de outras databases ainda não são importados. O sincronizador em lotes continua manual: esta entrega não instala agendamento.

O site permanece privado para seu proprietário no Sites. Futuro acesso de equipe exigirá ajustar a audiência do site e autorizar cada usuário no Supabase.

## Páginas dos módulos

Os sete módulos principais agora usam painéis próprios: resumo da cópia sincronizada, cards para acessos reais, busca por título dentro do módulo, referências e páginas por data de edição. Os contadores descrevem páginas, não registros das databases. Subpáginas de conteúdo continuam usando o leitor existente. A sincronização não foi alterada. Testes de identificação por ID, resumo, referências e busca foram executados; conferência visual em navegador permanece pendente.
