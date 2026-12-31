# Instruções para agentes do WorkOS

Leia `CONTEXTO.md` para arquitetura, padrões, regras do produto e comandos do repositório. Consulte `STATUS.md` para o estado do trabalho, respeitando o fluxo de preview definido abaixo.

## Estudos de UI, preview e produção

- Um estudo de UI é somente uma proposta visual. Não altere código, branches, `CONTEXTO.md` ou `STATUS.md` durante o estudo. Aguarde o usuário escolher a proposta e pedir sua implementação.
- Para implementar uma proposta escolhida, use apenas a branch `preview` (com `main` como produção). Não crie branches de recurso nem deixe uma implementação destinada à revisão somente em uma branch local.
- Publique cada alteração implementada na branch remota `preview` para que o Cloudflare Pages atualize a prévia. Confirme a publicação e forneça ao usuário a URL da prévia para revisão.
- Toda alteração publicada na prévia do Pages deve ter uma PR aberta de `preview` para `main`. Atualize a PR existente quando ela já cobrir a branch; não abra uma PR paralela para a mesma linha de trabalho.
- Não faça merge nem publique em produção até o usuário aprovar a prévia. Depois da aprovação, mescle em `main` e confirme o deploy de produção.
- Atualize `CONTEXTO.md` e `STATUS.md` somente depois do merge em `main`; não registre propostas ou mudanças ainda em preview nesses arquivos.
- Mantenha somente `main` e `preview` como branches locais do ambiente. Não apague branches remotas históricas sem um pedido explícito.
- Antes de iniciar uma nova implementação depois de um merge, alinhe a branch `preview` com o `main` atual para que a próxima PR apresente somente as novas alterações.
