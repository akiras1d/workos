# Envio do código diário por e-mail

O botão **Gerar meu código diário** usa o OTP do Supabase Auth para confirmar que o visitante controla a caixa de entrada. A função `workos-guest-invite` só emite o convite de 24 horas após essa confirmação. O visitante não precisa de uma conta previamente autorizada no WorkOS; o Supabase Auth cria uma identidade de e-mail sem senha para realizar a verificação.

## Configurar uma conta Gmail dedicada

1. Crie ou escolha uma conta Gmail usada somente para os e-mails do WorkOS. Ative a verificação em duas etapas nessa conta.
2. Na segurança da Conta Google, crie uma **senha de aplicativo** para o Supabase. Guarde-a apenas até inseri-la no painel; não coloque a senha no repositório nem a envie por chat.
3. No projeto WorkOS do Supabase, abra **Authentication → SMTP Settings** e ative o SMTP próprio. Preencha:

   | Campo | Valor |
   | --- | --- |
   | Sender email | Endereço completo da conta Gmail dedicada |
   | Sender name | WorkOS |
   | Host | `smtp.gmail.com` |
   | Port | `465` (SSL) ou `587` (STARTTLS) |
   | Username | Endereço completo da conta Gmail dedicada |
   | Password | Senha de aplicativo criada no Google |

4. Salve e use o teste de envio do Supabase, se estiver disponível. O SMTP padrão do Supabase não entrega para endereços fora da equipe do projeto.

## Enviar código numérico em vez de link

Em **Authentication → Email Templates**, edite **Magic link or OTP** e **Confirm sign up**. Ambos devem incluir `{{ .Token }}`. Texto mínimo sugerido:

```html
<p>Seu código de confirmação do WorkOS é: <strong>{{ .Token }}</strong></p>
<p>Se você não solicitou este código, ignore esta mensagem.</p>
```

O modelo de confirmação é usado para um e-mail novo. O modelo Magic link or OTP é usado para um e-mail que já foi confirmado. Se algum deles continuar enviando apenas um link, o campo de código do WorkOS não poderá concluir a verificação.

## Conferir antes de publicar

1. Na preview, entre como visitante e abra uma informação protegida.
2. Toque em **Gerar meu código diário** e informe um e-mail que você controla.
3. Confirme que o e-mail chega com o código numérico e informe esse código no WorkOS.
4. Confira que o convite aparece para copiar, abre a consulta e permanece válido somente até o horário indicado.
5. Repita em outro e-mail seu para verificar que o SMTP entrega a destinatários que não fazem parte da equipe do Supabase.

Não use credenciais ou senhas reais de equipamentos em capturas de teste.
