# Contexto para continuar em outro computador

Atualizado em 04/12/2026 (editor de layout do acampamento). Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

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
- **Aprovados (03–04/12):** natureza do kit e chão por shader (`?estilo=pintado`); estruturas pintadas (`camp.ts`, `PAINT`/`paintRamp`); acabamento jogável (`?acabamento=jogavel`, que desce resolução → oclusão → sombra 2K; `?acabamento=1` é só foto, pesado demais para jogar); relevo.
- **Lição:** neste estilo, a qualidade técnica muda pouco. O salto vem da arte (estruturas, folhagem com vento e luz, relevo, cor). Kit em `public/assets/3d-new/nature/nature-kit.glb`, ferramentas em `scripts/asset-tools/3d-new/stylized-kit/`, tipos `p_*` em `world.ts`.
- **Plano combinado:** fazer o acampamento completo, inclusive o acabamento, e só depois as outras regiões, uma a uma (arte aqui, acabamento no notebook).
- **Próximas etapas do acampamento:**
  1. relevo, **aprovado em 04/12**: morros e barrancos como obstáculo dentro da área jogável (ninguém sobe; o jogo continua em y=0). O shader do chão pinta o relevo pela inclinação. A moldura de colinas além da borda quase não aparece jogando.
  2. layout fora do código, **aprovado em 04/12**: editor dentro do jogo em `3d.html?editor` (escolha do usuário). O layout fica em `src/three/layouts/camp.json` (nave, tendas, fogueira, cercado, caixas, barris, holofotes, morros, árvores, pedras e arbustos). Salvar grava o arquivo pelo Vite local; no site, baixa o arquivo. O usuário já arrumou e salvou um primeiro layout (04/12, commitado); cada novo salvamento sobe num commit quando ele pedir. Detalhes no `PLAN.md` (04/12).
  3. acabamento:
     - **feito em 04/12, aguarda playtest:** vento na folhagem (`windMat`, só no estilo pintado), pólen redondo e folhas caindo. Julgar em movimento, de preferência no notebook;
     - **falta:** luz e cor, e o limite de desempenho no celular (o degrau jogável já existe).
- **Ferramentas externas:** avaliadas em `docs/3d-new/FERRAMENTAS-EXTERNAS.md`. O MCP for Blender (com guia de instalação seguro) fica para a etapa dos humanos.
- **Ainda destoa:** os humanos realistas (herói e pessoas da base). Vai precisar de uma etapa própria.
- **O que a RTX 5060 muda:** ver o jogo em movimento (vento, partículas, animação, câmera), ajustar em segundos em vez de minutos, medir o desempenho de verdade e rodar o coop sem travar. Ela não deixa a arte mais bonita sozinha e não diz como roda no celular.

## Notebook (preparado em 03/12)
- Feito: `git pull`, `npm install`, `npx playwright install chrome`; aranha em `.local/combat188/`.
- O Chrome do Playwright usa a Intel por padrão. Para usar a RTX 5060: `--use-angle=vulkan --enable-features=Vulkan --force-high-performance-gpu --ignore-gpu-blocklist` (`channel:'chrome'`).
- Os scripts antigos de `.local/looks` pedem SwiftShader; `camp-mounds` e `editor-check` aceitam `gpu` como último argumento.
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
- Editor: `editor-check.mjs <pasta> [base] [gpu]` testa arrastar, botões, desfazer e salvar; ele grava o `camp.json` e o restaura no fim. Gancho `window.__editor` (`items`, `look`, `act`, `add`, `sel`).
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
