# Instruções para atualizações

## Biblioteca de testes

Ao final de cada sprint, entregue um link direto para testar especificamente a mudança e registre-o em `test-library.html`. O teste deve preservar personagens e progresso reais. Aguarde a validação do usuário antes de iniciar a etapa seguinte. Informe separadamente QA técnico e aprovação humana.

## Contexto entre computadores

O usuário alterna entre computadores, e as conversas não acompanham o login. A cada entrega que mude o estado, as regras, o próximo passo ou as lições de QA, atualize `CONTEXTO-NOTEBOOK.md` seguindo a skill `.claude/skills/contexto-notebook/SKILL.md`. Reescreva em vez de acumular e mantenha o arquivo curto. Ele sobe no mesmo commit da entrega. Ao começar num computador novo, leia esse arquivo primeiro.

## 3D novo

Para continuar o 3D novo (`3d.html`, `src/three/`), leia primeiro [docs/3d-new/HANDOFF.md](docs/3d-new/HANDOFF.md) (estado atual, próximos passos, como testar) e depois [docs/3d-new/PLAN.md](docs/3d-new/PLAN.md).

## Fundação do RPG

Para trabalhos da evolução RPG, leia `docs/RPG_FOUNDATION_ROADMAP.md` antes de implementar. Esse é o plano aprovado: siga a ordem das etapas, preserve suas decisões e atualize o checklist com evidências e limitações a cada entrega. Não declare uma etapa visual aprovada somente com QA automatizado. Correções de regressão e manutenção continuam permitidas fora dessa sequência.

Este projeto deve manter a versão mais recente em https://github.com/brunomafra-dev/EchoesofDante.

Depois de concluir qualquer atualização solicitada pelo usuário:

1. Execute as verificações aplicáveis.
2. Revise os arquivos alterados e não inclua `node_modules/` nem `dist/`.
3. Crie um commit descritivo e envie para `origin/main`.
4. Confira se o commit local corresponde ao remoto antes de informar que a atualização foi publicada.

Não use `push --force`. Se autenticação ou rede impedirem o envio, explique o bloqueio e mantenha o commit local.

## Contexto e saída do terminal

Piloto do Vibe Coding Toolkit: [avaliação e reprodução](docs/toolkit-evaluation/README.md). Quando existir, use `.local/toolkit-evaluation/rtk/rtk.exe` explicitamente para consultas rotineiras de Git (`git status`, `git log`). Se não existir, use os comandos normais. Para diagnóstico, revisão exata, build e confirmação de publicação, prefira saída completa; `rtk bypass <comando>` também a preserva. Não interpretar redução de bytes como economia total de tokens. Carregue documentos por assunto e trechos relevantes; preserve os planos e gates acima.
