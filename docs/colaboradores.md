# Página Colaboradores

A página é aberta pela navegação existente em Pessoas. O corpo contém período de referência, oito indicadores, busca com critérios removíveis e galeria de cards. A galeria carrega 40 registros por vez, em ordem alfabética.

## Ativação dos dados

1. Aplicar `supabase/005_collaborator_profiles.sql` no mesmo projeto Supabase do portal, após a migração 004.
2. Atualizar a Edge Function `workos-directory-sync` com `supabase/workos-directory-sync.mjs`.
3. Executar a sincronização completa de setores e colaboradores pelo procedimento existente em `ATIVAR_BUSCA_PESSOAS.md`. Se houver um lote iniciado com o importador antigo, concluir esse lote e executar uma nova rodada completa.
4. Atualizar o portal e conferir a data da cópia, as matrículas e os vínculos organizacionais.

A migração acrescenta `profile` ao diretório e mantém a publicação atômica dos lotes e as políticas de acesso existentes. O objeto contém versão, matrícula, dia e mês do aniversário, telefone, local de trabalho, cidade de residência e IDs dos setores e setores gerenciados. O ano do aniversário é normalizado para 2000, preservando 29 de fevereiro. O ano escolhido na tela contextualiza o semestre de referência.

Registros importados anteriormente continuam consultáveis. Os campos adicionais aguardam a nova sincronização e o contador de aniversários permanece indisponível enquanto houver perfis antigos. Relações truncadas pelo Notion interrompem a publicação do lote com erro explícito.

## Busca e indicadores

A interpretação local reconhece gestão, locais de trabalho, status, cargos, setores e cidades presentes no cadastro. Os termos restantes aparecem como critério textual. Por exemplo, “gerentes que trabalham em campo” produz Gestão e Local de trabalho em Campo. A remoção de um critério preserva os demais e limpa o texto já interpretado. Consultas com negação ou alternativas exibem uma orientação para reformular a frase. A interpretação semântica ampla com modelo de linguagem continua pendente de integração.

A busca de aniversariantes aceita os 12 meses por número ou nome, como “aniversariantes do mês 09”, “aniversariantes do mês 9” e “aniversariantes de setembro”. O critério usa apenas aniversários preenchidos e válidos do mês informado e pode ser combinado com os demais critérios.

Os indicadores contam toda a base sincronizada. O clique seleciona o indicador e informa sua quantidade, preservando a busca da galeria. A posição e as propriedades das listas dos indicadores permanecem pendentes da revisão visual, conforme o escopo desta etapa. A ficha individual em center-peek também pertence à próxima etapa.

## Verificação

Executar `npm test`. Os testes cobrem navegação por Pessoas, matrícula zero, dados antigos, campos vazios, regra Gerencia, limites do semestre, falhas e nova tentativa, interpretação da consulta e independência entre indicadores e galeria. A migração e o importador precisam ser ativados no ambiente remoto para validar os dados reais.
