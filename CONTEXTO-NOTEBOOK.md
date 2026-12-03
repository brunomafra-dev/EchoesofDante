# Contexto para continuar em outro computador

Atualizado em 03/12/2026. Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

## Projeto
- Echoes of Dante: ARPG. A Terra esgotou os recursos e uma expedição coloniza o planeta Dante, escolhido por ser parecido com a Terra.
- Arte do 3D: biomas terrestres com luz de dia natural (sem vegetação alienígena brilhante); criaturas alienígenas; equipamento sci-fi. O 2D é a referência de roupas, bestiário e personagens.
- 3D novo: `3d.html` + `src/three/` (main, world, creatures, pets, classes, net, outfit...). Leia `docs/3d-new/HANDOFF.md` e depois `docs/3d-new/PLAN.md`.
- Coop: `server/relay3d.mjs` (`/coop3d`). O serviço `echoes-of-dante-rooms` no Render só atualiza com deploy manual feito pelo usuário.

## Como o usuário trabalha
- Fala português informal ("irmão"). Respostas diretas, sem enrolação (veja `skill.md`).
- Regras do `AGENTS.md`:
  - QA, depois commit e push em `origin/main` (nunca `--force`), conferindo que o local é igual ao remoto;
  - registrar o teste em `test-library.html`;
  - separar QA técnico de aprovação humana;
  - esperar a validação antes da etapa seguinte.
- Nunca publicar a aranha da Easyforge (arte licenciada) como arquivo público.
- Não derrubar um Vite que não é seu na porta 5199. Para testes, usar a 5211.

## Estado (03/12)
- **Aprovado:** pés da roupa de Tripulação.
- **Aguardam playtest:**
  - barra de ação no estilo Diablo;
  - portais que só aparecem quando a seta-guia aponta (selo de luz);
  - celular: segurar Atacar e sem zoom;
  - Carga do Guerreiro na hora;
  - classes:

    | Classe | Perfil |
    |---|---|
    | Guerreiro | tanque: vida 180, defesa 35%, menos dano |
    | Caçador | crítico 25% ×2, +35% de dano levado de perto |
    | Domador | frágil: vida 72, recebe +15% |
    | Astral | crítico 8% |

  - a fera do Domador chama a atenção e tem vida própria (cai por 12 s e volta com 60%);
  - criaturas compartilhadas no coop (conferidas no site).
- **Limite aberto:** na sala, o jogo dono das criaturas não vê a fera dos outros jogadores.

## Próximo passo combinado: acampamento como região de vitrine
- **O que segura o visual:**
  - arte de cinco fontes sem uma direção única;
  - luz simples, sem luz calculada (bake);
  - chão plano (um disco com textura repetida, `world.ts`);
  - cenário posicionado por números no código.
- **Sem a RTX:** escolher a direção de arte e os modelos; relevo do chão; tirar o layout do código e passar para dados/Blender.
- **No notebook (RTX 5060):**
  1. Confirmar que o Chrome do Playwright usa a NVIDIA, e não o SwiftShader.
  2. Medir o desempenho de cada região e fixar um limite para o celular.
  3. Calcular a luz no Blender e fazer o acabamento visual.

## Fora do Git
- Blender (`.local/blender`, 2,5 GB): instalar de novo no notebook.
- Aranha (`.local/combat188/spider-runtime.*`): só entra no repositório depois que ele estiver privado. Até lá, vai pela pasta "Levar para o notebook".
- Os scripts de QA (`.local/looks/*.mjs`) estão no Git. Imagens e logs de teste, não.

## Lições de QA
- O PC antigo não tinha GPU (SwiftShader, cerca de 1 quadro por segundo); as fotos de lá saem piores que o jogo real.
- Testes de coop com dois navegadores: rodar o Vite com `COOP3D_STALE=60000` (dono fixo); `COOP3D_LOG=1` registra as trocas de dono.
- Ganchos `window.__d3`: `safe()` cura e levanta o herói (nunca use `hurt(-N)`: empurra e atordoa); `advance`, `tp`, `spawn`, `goBiome`, `mobs`, `sharing`, `pet`, `petHurt`, `cam`.
- Testes principais:

  | Script | O que testa |
  |---|---|
  | `sprint-gear-5211` | equipamento |
  | `portal-flow` | portais |
  | `touch-hold` | celular |
  | `warrior-q` | Guerreiro |
  | `roles` | classes |
  | `beast` | fera |
  | `sprint-coop-mobs`, `sprint-coop-mobs2`, `sprint-coop-tamer` | coop |
  | `relay-mobs` | relé |
  | `hud-click` | cliques do HUD |
- O estado do deploy no Vercel aparece em `api.github.com/repos/brunomafra-dev/EchoesofDante/commits/<sha>/status` (sem `gh` instalado).
