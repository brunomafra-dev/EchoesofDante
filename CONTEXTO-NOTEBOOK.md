# Contexto para continuar em outro computador

Atualizado em 11/12/2026 (Profundezas etapas 1 a 5 aprovadas; etapa 6, celular, aguarda avaliação). Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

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
  - classes: Guerreiro tanque (vida 180, defesa 35%), Caçador crítico 25% ×2, Domador frágil (vida 72), Astral crítico 8%;
  - fera do Domador com vida própria (cai por 12 s e volta com 60%);
  - criaturas compartilhadas no coop.
- **Limite aberto:** na sala, o jogo dono das criaturas não vê a fera dos outros jogadores.

## Próximo passo combinado: Profundezas do Guardião no estilo pintado
- **Acampamento de vitrine: fechado e aprovado em 04/12** (`?estilo=pintado`):
  - natureza do kit, chão por shader, estruturas pintadas e relevo;
  - editor de layout (`?editor`, `layouts/camp.json`);
  - vento, luz e cor e celular (`PHONE`, `mergeStatic`).
  - Histórico e números no `PLAN.md` (04/12).
- **Agora: Profundezas do Guardião (`domain`)**, a floresta funda com a arena do Warden. Mesma receita, **uma etapa por vez, com aprovação do usuário entre elas**:
  1. natureza do kit e chão pintado, mais a arena repintada no estilo. Sem mudar colisões, ninhos e portais;
  2. relevo fora da arena;
  3. layout no editor (`layouts/domain.json`);
  4. vento, esporos e folhas;
  5. luz e cor (floresta funda e fresca, mas de dia);
  6. celular.
- **Etapa 1 aprovada em 07/12:** floresta do kit (`p_twisted2`, `p_dead2`, `p_shelf`), chão de floresta (`uForest`), monolitos pintados (`paintedArena`). `PAINT_IDS` liga o estilo por região.
- **Câmera orbital aprovada em 08/12** (fora da sequência, a pedido): direito arrastando gira, clique no direito é a habilidade, roda e pinça aproximam, Home volta ao padrão. Teste: `camera-orbit.mjs`; gancho `__d3.orbit`. Ideia futura: árvore transparente quando tapa a câmera baixa.
- **Etapas 2 e 3 aprovadas em 08/12:** seis morros na mata de fora; `3d.html?editor=domain` edita `layouts/domain.json` (morros, árvores do anel, pedras, cogumelos). O sorteio depois deles continua do mesmo ponto (`rngAt(seed, 607)`). Se o usuário salvar no editor, conferir `git status` e subir. Testes: `domain-mounds.mjs`, `editor-domain.mjs` (restaura o arquivo).
- **Etapa 4 aprovada em 08/12:** `AIR` em `world.ts`, ar pintado por região (esporos subindo, folhas que deitam no chão). Teste: `domain-air.mjs`.
- **Etapa 5 aprovada em 11/12:** luz própria em `setBiome` (`forest`), céu por uniforme (`skyU`), `GRADE` `paint` = 2, sombra salpicada e fachos de sol (`lightShafts`). Teste: `domain-light.mjs`.
- **Etapa 6 (11/12, aguarda avaliação):** celular. `LITE` (= `PHONE` e sem modo foto) em `world.ts`, só nas Profundezas: cogumelos e fungos de prateleira simplificados (`SimplifyModifier`, 1/3 dos triângulos), metade dos cogumelos soltos, floresta distante 45% e sem sombra, arbustos sem sombra, 7 fachos em vez de 11, metade das folhas e esporos. O acampamento não muda. Teste: `domain-phone.mjs <pasta> [base] [gpu] [atual|pintado]`.
- **Depois da aprovação:** fechar as Profundezas e combinar a próxima região (ou a etapa dos humanos).
- **Fotos:** `region-style.mjs <pasta> domain [base] [gpu] [atual|pintado]`.
- **Cuidado:** o jogo padrão (sem parâmetro) e o acampamento pintado aprovado não podem mudar. Tire fotos de antes e depois do acampamento (`camp-light.mjs`) para provar.
- **Lição:** neste estilo, o salto vem da arte (estruturas, vento, relevo, luz e cor), não da qualidade técnica. Kit em `public/assets/3d-new/nature/nature-kit.glb`, tipos `p_*` em `world.ts`.
- **Ainda destoa:** os humanos realistas (herói e pessoas da base). São também o maior custo no celular (cerca de 145 chamadas por quadro). Vai precisar de uma etapa própria.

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
- Celular: `camp-phone.mjs` e `domain-phone.mjs` (`<pasta> [base] [gpu] [atual|pintado]`) simulam um celular deitado e medem chamadas, triângulos e render com e sem sombra. `domain-calls.mjs` lista as chamadas de um quadro por peça (sombra e tela); `domain-breakdown.mjs` soma triângulos por material. Um celular de verdade só se mede no aparelho.
- Luz e cor: `camp-light.mjs <pasta> <rótulo> [base] [gpu] [query]` fotografa fogueira, tendas, campo e uma vista ampla, com luz média, % escuro, % estourado e saturação. Compare um rótulo de antes com um de depois.
- Vento: `camp-wind.mjs` gera mapas do que mudou em 0,8 s (use `&acabamento=1`, senão a resolução muda entre as fotos).
- Editor: `editor-check.mjs <pasta> [base] [gpu]` grava o `camp.json` e o restaura no fim. Gancho `window.__editor`.
- Morros: `camp-mounds.mjs <pasta> [base] [gpu]`. Teste colisão andando (o `tp` não passa pela colisão); círculos de colisão precisam se sobrepor.
- Neste estilo, relevo só aparece de cima com cor; árvores em morros precisam ser baixas (câmera a 10,5 m).
- Coop com dois navegadores: Vite com `COOP3D_STALE=60000`; `COOP3D_LOG=1` registra trocas de dono.
- Ganchos `window.__d3`: `safe()` cura (nunca `hurt(-N)`), `advance`, `tp`, `spawn`, `goBiome`, `mobs`, `pet`, `cam`, `perf`.
- Regressões: `portal-flow`, `hud-click`, `touch-hold`, `warrior-q`, `roles`, `beast`, `sprint-coop-mobs*`, `relay-mobs`, `sprint-gear-5211`.
- Deploy no Vercel: `api.github.com/repos/brunomafra-dev/EchoesofDante/commits/<sha>/status`.
