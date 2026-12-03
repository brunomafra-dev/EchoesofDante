---
name: contexto-notebook
description: Keep CONTEXTO-NOTEBOOK.md current so work can continue on another computer (the user's conversations and Claude's memory do not follow the login). Use after every delivery that changes the project's state, rules, next steps or QA lessons, before the commit.
---

# Contexto para outro computador

O usuário trabalha em mais de um computador (PC antigo sem GPU e notebook com RTX 5060). As conversas e a memória do Claude Code ficam no computador onde foram feitas. O que precisa viajar vai em `CONTEXTO-NOTEBOOK.md`, na raiz, e sobe no mesmo commit da entrega.

## Quando atualizar
Depois de qualquer entrega que mude algo abaixo, antes do commit:
- o estado do projeto: o que foi feito e o que aguarda playtest ou foi aprovado;
- regras ou preferências novas do usuário;
- o próximo passo combinado;
- o que fica fora do Git e onde está;
- lições de QA, ganchos de teste e scripts novos.

Mudança só de código, sem efeito em nenhum desses pontos, não exige atualização.

## Como escrever
- Reescreva a seção afetada. Não acrescente um histórico: o histórico fica em `docs/3d-new/PLAN.md`.
- O arquivo inteiro fica em até cerca de 80 linhas. Corte o que envelheceu: itens aprovados há tempo, limites já resolvidos, passos concluídos.
- Atualize a data da segunda linha.
- Frases curtas e listas, em português, sem repetir o que o `HANDOFF.md` já detalha (aponte para ele).
- Nunca coloque segredos (senhas, tokens, chaves) nem dados pessoais do usuário.
- A arte licenciada (aranha da Easyforge) nunca vai para um caminho público nem para o build do site.

## Seções (mantenha a ordem)
1. Projeto
2. Como o usuário trabalha
3. Estado
4. Próximo passo combinado
5. Fora do Git
6. Lições de QA
