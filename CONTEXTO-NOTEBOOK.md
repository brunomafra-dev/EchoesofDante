# Contexto para continuar em outro computador

Atualizado em 20/12/2026 (mundo contínuo: fases 0, 1 e 2, chuva e clima aprovados; fase 3, coop, publicada em 20/12, aguardando avaliação). Este arquivo é reescrito a cada entrega (skill `contexto-notebook`); o histórico completo fica em `docs/3d-new/PLAN.md`.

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

## Próximo passo combinado: mundo contínuo (`docs/3d-new/WORLD_PLAN.md`)
- **Pedido de 11/12:** o mundo parecia um "ringue"; o usuário quer a continuidade do WoW ("um WOW adaptado ao nosso mundo"), **sem portais**, seguindo o Atlas atual.
- **Fase 0 (11/12):** "a sensação de ringue foi embora", mas lento no PC antigo (Celeron N5105, Intel UHD, D3D11, a própria máquina do agente). O desempenho foi corrigido; `?mundo` roda a ~30 fps ali.
- **Fase 1 e chuva aprovadas em 13/12** ("aprovadissimo ficou mto bom"). Zonas sob demanda, chão em blocos de 60 m, sem travadas longas; chuva com chão molhado, poças e respingo (`?chuva` começa chovendo).
- **Clima por região (13/12):** a chuva não é fixa. `CLIMATE` em `world.ts`: acampamento às vezes, Profundezas sempre (garoa a toró), Siroco, Fratura e Caldeira nunca. A chuva chega ao longo da trilha.
- **Fase 2 aprovada em 20/12** ("aprovado, segue pra fase 3"):
  - barreira de energia na trilha para região fechada, com aviso, que apaga quando o chefe cai;
  - Atlas com as trilhas reais e a seta do herói;
  - feixes dos objetivos das vizinhas vistos da trilha;
  - chegada: o personagem guarda `at` e reaparece onde estava.
  - Links: `3d.html?mundo` e, para ver a barreira, `&zonas=camp,domain,dunes` (Siroco antigo).
- **Fase 3 (coop) publicada em 20/12, aguarda avaliação:** os jogadores se veem na trilha e na região vizinha; atravessar sem pulo; dono das criaturas por região como antes; link da sala com `&mundo`. O `relay3d.mjs` aceita posições até ±400 m (`SPAN`, antes 60): **online só vale depois do deploy manual do usuário no Render** (avisado).
- **Depois:** fase 4 (outras regiões, Siroco refeito), fase 5 (celular). Esperar a avaliação antes.
- **A olhar:** com a câmera baixa, perto da saída norte das Profundezas, aparecem faixas laranjas chapadas no chão em X. Já existiam antes da fase 2; origem não achada.
- **Frente pedida, sem data:** música e efeitos sonoros de hoje estão "muito ruins" para o usuário. Não mexido ainda.
- **Gosto do usuário:** nada de folhas ou partículas chapadas e quadradas voando (13/12).
- **Gosto do usuário (11/12):** gostou do acampamento e das Profundezas pintados e das regiões no visual atual, menos a Caldeira. Achou o Siroco pintado "desenhado, infantil" (contorno preto, cores fortes): parado atrás de `?estilo=pintado`, a refazer mais sóbrio na fase 4.
- **Fechados e aprovados** (`?estilo=pintado`; números no `PLAN.md`): acampamento de vitrine (04/12) e Profundezas do Guardião (11/12). `PAINT_IDS` liga o estilo por região (`dunes` está lá, mas reprovado). Receita por região: natureza e estruturas, relevo, editor, vento e ar, luz e cor, celular.
- **Fotos:** `region-style.mjs <pasta> domain [base] [gpu] [atual|pintado]`.
- **Cuidado:** o jogo padrão (sem parâmetro) e o acampamento pintado aprovado não podem mudar. Tire fotos de antes e depois do acampamento (`camp-light.mjs`) para provar.
- **Lição:** neste estilo, o salto vem da arte (estruturas, vento, relevo, luz e cor), não da qualidade técnica. Kit em `public/assets/3d-new/nature/nature-kit.glb`, tipos `p_*` em `world.ts`.
- **Ainda destoa:** os humanos realistas (herói e pessoas da base). São também o maior custo no celular (cerca de 145 chamadas por quadro). Vai precisar de uma etapa própria.

## Notebook (preparado em 03/12)
- Feito: `git pull`, `npm install`, `npx playwright install chrome`; aranha em `.local/combat188/`.
- RTX 5060 no Playwright: `--use-angle=vulkan --enable-features=Vulkan --force-high-performance-gpu --ignore-gpu-blocklist` (`channel:'chrome'`). Os scripts novos de `.local/looks` aceitam `gpu` como argumento; os antigos usam SwiftShader.
- Blender 4.5.15 LTS portátil em `.local/blender/` (ZIP oficial, SHA-256 conferido).

## Fora do Git
- Blender (`.local/blender`): baixar o ZIP portátil oficial em cada computador.
- Aranha (`.local/combat188/spider-runtime.*`): só entra no repositório quando ele estiver privado (em 03/12 ainda era público), e fora do caminho que o build do site lê. Até lá, vai pela pasta "Levar para o notebook".
- O pacote original do MegaKit (`.local/stylized-nature`, 118 MB) não vai para o Git; baixe a versão Standard no OpenGameArt ou no itch.io.
- Os scripts de QA (`.local/looks/*.mjs`) estão no Git. Imagens e logs de teste, não.

## Lições de QA
- Sem GPU (SwiftShader) o `adapt()` baixa resolução e sombras. Para fotos fiéis, use `?acabamento=1` (desliga o `adapt`) ou espere o aquecimento dos shaders.
- Celular: `camp-phone.mjs` e `domain-phone.mjs` (`<pasta> [base] [gpu] [atual|pintado]`) simulam um celular deitado e medem chamadas, triângulos e render com e sem sombra. `domain-calls.mjs` lista as chamadas de um quadro por peça (sombra e tela); `domain-breakdown.mjs` soma triângulos por material. Um celular de verdade só se mede no aparelho.
- Luz e cor: `camp-light.mjs <pasta> <rótulo> [base] [gpu] [query]` fotografa fogueira, tendas, campo e uma vista ampla, com luz média, % escuro, % estourado e saturação. Compare um rótulo de antes com um de depois.
- Editor: `editor-check.mjs <pasta> [base] [gpu]` grava o `camp.json` e o restaura no fim. Gancho `window.__editor`.
- Morros: `camp-mounds.mjs <pasta> [base] [gpu]`. Teste colisão andando (o `tp` não passa pela colisão); círculos de colisão precisam se sobrepor.
- Neste estilo, relevo só aparece de cima com cor; árvores em morros precisam ser baixas (câmera a 10,5 m).
- Coop com dois navegadores: Vite com `COOP3D_STALE=60000`; `COOP3D_LOG=1` registra trocas de dono. No mundo contínuo: `world-coop.mjs [base] d3d11` (neste PC; `gpu` no notebook). Com SwiftShader os dois navegadores travam aqui. `relay-mobs` deve rodar com o serviço isolado.
- Vite em segundo plano: inicie com `node node_modules/vite/bin/vite.js`, não com `npx`. Parar a tarefa do `npx` deixa o node vivo segurando a porta.
- Ganchos `window.__d3`: `safe()` cura (nunca `hurt(-N)`), `advance`, `tp`, `spawn`, `goBiome`, `mobs`, `pet`, `cam`, `perf`, `world` (`trailAt`, `walkable`, `lockTrail`).
- Desempenho real: `real-fps.mjs [base] [w] [h] [modos]` mede fps de verdade (janela visível, D3D11); `world-diag.mjs` desliga partes uma a uma. O `perf()` só mede a CPU: não confie nele para a placa de vídeo.
- Mundo contínuo: `world-walk.mjs [base] [gpu] [celular=1]` atravessa andando e volta; `world-stream.mjs` (3 zonas, tempo real) confere carga e descarga e o pior quadro; `world-stream-prof.mjs` perfila isso; `world-portal`, `world-lock`, `world-cost`. Antes e depois: rode o mesmo script com o site no ar como base (versão anterior). Ruído de shader em coordenadas grandes: use a tabela de ruído (`noiseTex`).
- Travadas: `real-cross.mjs` anda a trilha em tempo real; `real-load.mjs` mede a carga com o cache do Chrome mantido (rode 2 vezes); `real-first-prof.mjs` e `real-start-prof.mjs` mostram quem compila shader ("quem compila"). O 1º quadro pode esconder segundos de compilação: os testes que esperam a tela de carga sumir não o veem.
- Chuva: `world-rain.mjs [base] [gpu]` (poças e respingo), `world-climate.mjs` (clima por região) e `real-rain.mjs` (fps com e sem chuva). Fase 2: `world-passage.mjs` (barreira, Atlas, chefe, chegada); `look-barrier.mjs` fotografa a barreira. Para o chefe cair num teste: `e.hit(1e6,e.pos)` (`hp=0` não mata). Não meça fps com `acabamento=jogavel`, porque ele muda a qualidade no meio da medida. Ler o canvas WebGL fora do quadro devolve preto: leia dentro de um `requestAnimationFrame`.
- Shaders: compile sempre para o alvo em que o quadro é desenhado (`world.compileNow`/`world.warm`). A cadeia de pós-processamento usa outra variante que a tela, e compilar a variante errada não adianta nada.
- Regressões (`portal-flow` recebe a pasta de saída antes da base; sem ela grava em `undefined/`): `portal-flow`, `hud-click`, `touch-hold`, `warrior-q`, `roles`, `beast`, `sprint-coop-mobs*`, `relay-mobs`, `sprint-gear-5211`.
- Deploy no Vercel: `api.github.com/repos/brunomafra-dev/EchoesofDante/commits/<sha>/status`.
