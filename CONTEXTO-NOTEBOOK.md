# Contexto para continuar em outro computador

Atualizado em 04/12/2026 (acabamento 3 do acampamento: celular). Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

## Projeto
- Echoes of Dante: ARPG. A Terra esgotou os recursos e uma expedição coloniza o planeta Dante, escolhido por ser parecido com a Terra.
- Arte do 3D: biomas terrestres com luz de dia natural (sem vegetação alienígena brilhante); criaturas alienígenas; equipamento sci-fi. O 2D é a referência de roupas, bestiário e personagens.
- **Direção de arte, decidida em 03/12: estilizado pintado.** Referência: o Stylized Nature MegaKit da Quaternius (CC0), do mesmo autor dos monstros. Nada de natureza fotográfica nova.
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

## Estado (03–04/12)
- **Aguardam playtest (03/12):**
  - barra de ação no estilo Diablo;
  - portais que só aparecem quando a seta-guia aponta;
  - celular: segurar Atacar e sem zoom;
  - Carga do Guerreiro na hora;
  - classes:

    | Classe | Perfil |
    |---|---|
    | Guerreiro | tanque: vida 180, defesa 35%, menos dano |
    | Caçador | crítico 25% ×2, +35% de dano levado de perto |
    | Domador | frágil: vida 72, recebe +15% |
    | Astral | crítico 8% |

  - fera do Domador com vida própria (cai por 12 s e volta com 60%);
  - criaturas compartilhadas no coop.
- **Limite aberto:** na sala, o jogo dono das criaturas não vê a fera dos outros jogadores.

## Próximo passo combinado: acampamento como região de vitrine
- **Aprovados (03–04/12):**
  - natureza do kit e chão por shader (`?estilo=pintado`);
  - estruturas pintadas (`camp.ts`);
  - acabamento jogável (`?acabamento=jogavel`; `?acabamento=1` é só para foto);
  - relevo (morros como obstáculo; o jogo continua em y=0);
  - layout fora do código: editor em `3d.html?editor`, layout em `src/three/layouts/camp.json`. Salvar grava o arquivo pelo Vite local. Cada novo salvamento do usuário sobe num commit quando ele pedir;
  - acabamento 1: vento na folhagem (`windMat`), pólen e folhas caindo;
  - acabamento 2: luz e cor (sol baixo e quente, céu azul e fraco, bloom com limiar 1,6, `GRADE.paint`, grama oliva e amarelada).
- **Acabamento 3, feito em 04/12, aguarda playtest no celular de verdade:**
  - `mergeCamp`: estruturas paradas e contornos viram uma malha por material, em todo aparelho, sem mudar a imagem;
  - `PHONE` (ponteiro grosso ou `?celular`): menos grama, plantas baixas sem sombra, floresta distante mais rala e contorno mais grosso.
  - Medido com `camp-phone.mjs`: perto da fogueira, 413 chamadas de desenho em vez de 581.
- **Depois da aprovação:** o acampamento fica fechado. O usuário pediu para seguir para o próximo ambiente (região), um por vez, com a mesma receita: natureza do kit, relevo, layout no editor, vento, luz e cor e celular.
- **O mais pesado que sobra:** as pessoas (corpos MPFB, cerca de 145 chamadas por quadro), para a etapa dos humanos.
- **Lição:** neste estilo, a qualidade técnica muda pouco. O salto vem da arte: estruturas, vento, relevo, luz e cor. Kit em `public/assets/3d-new/nature/nature-kit.glb`, tipos `p_*` em `world.ts`.
- **Ferramentas externas:** avaliadas em `docs/3d-new/FERRAMENTAS-EXTERNAS.md`. O MCP for Blender (com guia de instalação seguro) fica para a etapa dos humanos.
- **Ainda destoa:** os humanos realistas (herói e pessoas da base). Vai precisar de uma etapa própria.

## Notebook (preparado em 03/12)
- Feito: `git pull`, `npm install`, `npx playwright install chrome`; aranha em `.local/combat188/`.
- RTX 5060 no Playwright: `--use-angle=vulkan --enable-features=Vulkan --force-high-performance-gpu --ignore-gpu-blocklist` (`channel:'chrome'`). Os scripts novos de `.local/looks` aceitam `gpu` como argumento; os antigos usam SwiftShader.
- Blender 4.5.15 LTS portátil em `.local/blender/` (ZIP oficial, SHA-256 conferido).
- Extrair arquivos dentro de `.local` com o Vite ligado derruba o Vite (EBUSY): religar depois.

## Fora do Git
- Blender (`.local/blender`): baixar o ZIP portátil oficial em cada computador.
- Aranha (`.local/combat188/spider-runtime.*`): só entra no repositório quando ele estiver privado (em 03/12 ainda era público), e fora do caminho que o build do site lê. Até lá, vai pela pasta "Levar para o notebook".
- O pacote original do MegaKit (`.local/stylized-nature`, 118 MB) não vai para o Git; baixe a versão Standard no OpenGameArt ou no itch.io.
- Os scripts de QA (`.local/looks/*.mjs`) estão no Git. Imagens e logs de teste, não.

## Lições de QA
- Sem GPU (SwiftShader) o `adapt()` baixa resolução e sombras. Para fotos fiéis, use `?acabamento=1` (desliga o `adapt`) ou espere o aquecimento dos shaders.
- Celular: `camp-phone.mjs <pasta> [base] [gpu] [atual|pintado]` simula um celular deitado e mede chamadas, triângulos e render com e sem sombra nos dois acampamentos. Um celular de verdade só se mede no aparelho.
- Luz e cor: `camp-light.mjs <pasta> <rótulo> [base] [gpu] [query]` fotografa fogueira, tendas, campo e uma vista ampla, com luz média, % escuro, % estourado e saturação. Compare um rótulo de antes com um de depois.
- Vento: `camp-wind.mjs` gera mapas do que mudou em 0,8 s (use `&acabamento=1`, senão a resolução muda entre as fotos).
- Editor: `editor-check.mjs <pasta> [base] [gpu]` grava o `camp.json` e o restaura no fim. Gancho `window.__editor`.
- Morros: `camp-mounds.mjs <pasta> [base] [gpu]`. Teste colisão andando (o `tp` não passa pela colisão); círculos de colisão precisam se sobrepor.
- Kit: modelos comprimidos têm geometria em inteiros (`floatGeometry()` antes de aplicar matrizes); as cores por vértice são máscaras de vento, desligadas.
- Neste estilo, relevo só aparece de cima com cor; árvores em morros precisam ser baixas (câmera a 10,5 m).
- Coop com dois navegadores: Vite com `COOP3D_STALE=60000`; `COOP3D_LOG=1` registra trocas de dono.
- Ganchos `window.__d3`: `safe()` cura (nunca `hurt(-N)`), `advance`, `tp`, `spawn`, `goBiome`, `mobs`, `pet`, `cam`, `perf`.
- Regressões: `portal-flow`, `hud-click`, `touch-hold`, `warrior-q`, `roles`, `beast`, `sprint-coop-mobs*`, `relay-mobs`, `sprint-gear-5211`.
- Deploy no Vercel: `api.github.com/repos/brunomafra-dev/EchoesofDante/commits/<sha>/status`.
