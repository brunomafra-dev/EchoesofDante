# Contexto para continuar em outro computador

Atualizado em 04/12/2026 (relevo: morros como obstáculo). Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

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
- **Etapa 1, feita em 03/12** (aprovada pelo usuário em 03/12: "gostei bastante"): natureza do kit, céu em degradê e chão por shader (o primeiro, em canvas, parecia "respingo de tinta"). Teste em `3d.html?estilo=pintado`; o jogo padrão continua igual.
- **Foto de acabamento:** `3d.html?acabamento=1`, com oclusão, sombra 4K e grama densa; é pesada.
- **Lição:** neste estilo, a qualidade técnica muda pouco. O salto vem da arte (estruturas, folhagem com vento e luz, relevo, cor). A luz calculada no Blender não é prioridade.
  - Kit: `public/assets/3d-new/nature/nature-kit.glb` (3,3 MB).
  - Ferramentas: `scripts/asset-tools/3d-new/stylized-kit/`.
  - Uso no código: tipos `p_*` em `world.ts`.
- Árvores vermelhas e tom do chão: sem objeção no playtest de 03/12 (não foram discutidos à parte).
- **Playtest 03/12:** `?acabamento=1` ficou "impossível de jogar". Na Intel ele roda a 3,8 fps (provável causa); falta confirmar a GPU do Chrome do usuário.
- **Acabamento jogável, feito em 03/12** (aprovado: "ficou liso"): `?acabamento=jogavel` desce resolução → oclusão → sombra 2K → modo leve; com menos de 12 fps corta tudo de uma vez. A oclusão é o recurso mais caro. Gancho `__d3.finish(passo, resolução)`.
- **Etapa 2, feita em 03/12** (aprovada pelo usuário em 03/12): nave, tendas, caixas, barris, arco e postes pintados. Painéis largos, paleta quente, luz pintada pela altura e contorno marrom (`camp.ts`, `PAINT`/`paintRamp`; `artstyle.ts`).
- **Plano combinado:** fazer o acampamento completo, inclusive o acabamento, e só depois as outras regiões, uma a uma (arte aqui, acabamento no notebook).
- **Próximas etapas do acampamento:**
  1. relevo do chão, feito em 04/12:
     - moldura de colinas além da borda (`borderAt`, `hillGeo`, floresta `rng(907)`): o usuário "não viu diferença" jogando, porque a câmera olha de cima e mostra cerca de 12 m;
     - por isso, **morros como obstáculo** (escolha do usuário em 04/12, contra o relevo jogável): 6 platôs e 4 barrancos dentro da área jogável (`paintedMounds`, `hillocks`, `moundAt`), com colisão e árvores pequenas em cima. Ninguém sobe neles; o jogo continua em y=0. **Aguarda playtest.**
     - o shader do chão pintado marca o relevo pela inclinação: topo claro, barranco de terra e pé mais escuro. Sem isso, a grama da mesma cor escondia o volume.
  2. layout fora do código (inclui as posições dos morros, hoje fixas em `paintedMounds`).
  3. acabamento no notebook: vento, partículas, luz e cor, e o limite de desempenho no celular (o degrau jogável já existe).
- **Ainda destoa:** os humanos realistas (herói e pessoas da base). Vai precisar de uma etapa própria.
- **O que a RTX 5060 muda:** ver o jogo em movimento (vento, partículas, animação, câmera), ajustar em segundos em vez de minutos, medir o desempenho de verdade e rodar o coop sem travar. Ela não deixa a arte mais bonita sozinha e não diz como roda no celular.

## Notebook (preparado em 03/12)
- Feito: `git pull`, `npm install`, `npx playwright install chrome`; aranha em `.local/combat188/`.
- O Chrome do Playwright usa a Intel por padrão. Para usar a RTX 5060: `--use-angle=vulkan --enable-features=Vulkan --force-high-performance-gpu --ignore-gpu-blocklist` (`channel:'chrome'`).
- Os scripts de `.local/looks` ainda pedem SwiftShader; não foram alterados.
- Medidas de desempenho do acampamento: diário de 03/12 no `PLAN.md`.
- Blender 4.5.15 LTS portátil em `.local/blender/blender-4.5.15-windows-x64/blender.exe` (ZIP oficial, SHA-256 conferido).
- Extrair arquivos dentro de `.local` com o Vite ligado derruba o Vite (EBUSY no watcher): religar depois.
- Falta: conferir no navegador do usuário (`chrome://gpu`).
- Continuar pelo próximo passo acima, esperando a aprovação do usuário entre as etapas.

## Fora do Git
- Blender (`.local/blender`): baixar o ZIP portátil oficial 4.5.15 em cada computador.
- Aranha (`.local/combat188/spider-runtime.*`): só entra no repositório depois que ele estiver privado (em 03/12 ainda era público), e fora do caminho que o build do site lê. Até lá, vai pela pasta "Levar para o notebook".
- O pacote original do MegaKit (`.local/stylized-nature`, 118 MB) não vai para o Git. Para gerar o kit de novo, baixe a versão Standard no OpenGameArt ou no itch.io.
- Os scripts de QA (`.local/looks/*.mjs`) estão no Git. Imagens e logs de teste, não.

## Lições de QA
- O PC antigo não tem GPU (SwiftShader, cerca de 1 quadro por segundo). A imagem parada sai igual à da GPU, mas o `adapt()` baixa a resolução e as sombras quando o jogo fica lento. Para fotos fiéis, use `?acabamento` (que desliga o `adapt`) ou espere o aquecimento.
- Testes de coop com dois navegadores: rodar o Vite com `COOP3D_STALE=60000` (dono fixo); `COOP3D_LOG=1` registra as trocas de dono.
- Lições do kit: modelos comprimidos (meshopt) têm geometria em inteiros. Converta com `floatGeometry()` antes de aplicar matrizes. As cores por vértice do kit são máscaras de vento; desligue-as.
- Fotos de antes e depois do acampamento: `camp-style.mjs <pasta> [base] [atual|pintado]`. Espere o aquecimento: a primeira compilação de shaders demora segundos.
- Morros: `camp-mounds.mjs <pasta> [base] [gpu]` tira fotos da câmera de jogo ao lado de cada morro, conta os ninhos e testa a colisão andando (o `tp` não passa pela colisão). Círculos de colisão precisam se sobrepor: com espaço entre eles, o herói atravessa o morro pelo meio.
- Relevo neste estilo só aparece de cima se tiver cor (encosta, topo e pé); a luz sozinha não basta. Árvores em cima de morros precisam ser baixas: a câmera fica a 10,5 m.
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
