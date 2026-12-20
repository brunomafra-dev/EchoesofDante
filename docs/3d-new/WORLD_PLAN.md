# Mundo contínuo (proposta de 11/12/2026; fases 0, 1 e 2 aprovadas, fase 3 feita em 20/12, aguarda avaliação)

Pedido do usuário: cada região parece "um círculo fechado, como um ringue". Ele quer a sensação de continuidade do World of Warcraft e escolheu **mundo contínuo, sem portais**.

## Como é hoje
- Cada região é um disco andável de 40 m de raio (`ARENA` em `world.ts`), cercado por um anel de colinas igual em todas as direções (`borderAt`).
- Trocar de região reconstrói tudo (`World.setBiome`, `goBiome` em `main.ts`): chão, natureza, criaturas, luz e música. O herói volta a 30 m do centro.
- O portal norte fica selado até o chefe da região cair. Isso é a progressão da história.
- Missões, ninhos, expedições e layouts usam coordenadas locais da região (por exemplo, a costela da missão em 13, −11 no Siroco).
- Coop: o serviço de salas escolhe um "dono" por região, que comanda as criaturas dela (`server/relay3d.mjs`, `net.ts`).
- O Atlas (M) já tem um desenho do mundo com a posição de cada região (`ATLAS_AT` em `main.ts`).

## A ideia
- As regiões continuam existindo como **zonas**, cada uma com o próprio centro e as próprias coordenadas. Assim, missões, ninhos, layouts e o editor continuam valendo.
- Cada zona ganha um lugar no mapa do mundo, seguindo o Atlas. Entre duas zonas vizinhas fica uma **faixa de transição**: uma trilha ou um vale onde a floresta vira cerrado e depois deserto, sem tela de carregamento.
- O jogo carrega a zona onde o herói está e as vizinhas que ele consegue ver, e descarrega as distantes, aos poucos para não travar.
- Luz, céu, neblina, música e ar **se misturam** enquanto o herói atravessa a faixa.
- A borda deixa de ser um anel: o limite do mundo vira paisagem (penhascos, mata fechada, montanhas e marcos no horizonte), irregular e diferente em cada direção.
- **Progressão sem portal:** a passagem para a zona seguinte fica fechada por algo do próprio mundo (barreira de energia da expedição, ponte caída, tempestade de areia), que abre quando o chefe cai.
- Coop: o "dono" das criaturas continua sendo por zona, decidido pela zona onde cada jogador está. No começo, o protocolo das salas não muda.

## Fases (uma por vez, com aprovação entre elas)
0. **Protótipo: acampamento e Profundezas ligados.** Uma trilha de verdade entre os dois, os dois carregados juntos, sem portal. Meço o custo no PC e no celular simulado e você anda de um para o outro. É o teste que diz se o caminho funciona antes de mexer no resto.
1. **Sistema de zonas:** posição de cada zona no mundo, saber em que zona o herói está, carregar e descarregar sem travar, misturar luz, céu, neblina e música.
2. **Progressão e interface:** passagens fechadas no lugar dos portais selados, Atlas e seta-guia apontando para o mundo, missões e expedições conferidas zona por zona, chegada ao voltar para o jogo.
3. **Coop:** o dono por zona, a passagem de criaturas e jogadores entre zonas, os testes de sala.
4. **As outras regiões,** uma a uma, com as faixas de transição entre biomas. O Siroco entra aqui, **refeito menos "desenhado"**: sem contorno preto nas plantas e nos ossos, cores mais terrosas e formas menos infantis, no nível do acampamento e das Profundezas.
5. **Celular:** distância de carga menor, zonas vizinhas mais leves e medida no aparelho.

## Estado
- **Fase 0 feita em 11/12** (pedido: "pode começar a fase 0, segue o atlas atual"), atrás de `?mundo`. Aguarda a avaliação do usuário. Detalhes e medidas em [PLAN.md](PLAN.md).
  - `src/three/worldmap.ts`: posição das zonas pelo Atlas (`ATLAS_AT`, 0,55 m por unidade; as Profundezas ficam a uns 210 m do acampamento), trilhas entre vizinhas da jornada (curva saindo pelo portão norte de uma e entrando pelo sul da outra, 12 m de largura), terra andável (discos + trilhas) e colinas em volta dela.
  - `world.ts`: as zonas ligadas são montadas uma vez, cada uma no seu grupo e nas suas coordenadas; a zona do herói fica na origem (origem flutuante: `enter()` devolve o deslocamento, `main.ts` move herói e companheiro). Um chão único em grade cobre o mundo; a máscara de terra batida, o tipo de chão (musgo da floresta) e a luz misturam-se pela distância às zonas. Vegetação própria ao longo da trilha, do acampamento à floresta.
  - `main.ts`: `crossTo()` troca de zona no meio da trilha sem tela de carregamento (criaturas, locais de missão, marcadores e música da zona nova); a seta do guia aponta "Trilha" para a zona vizinha; trilha para zona ainda fechada segura o herói na borda.
- **Fase 0, avaliação (12/12):** "a sensação de ringue foi embora", mas lento demais no PC antigo. O desempenho foi corrigido antes da fase 1.
- **Fase 1 feita em 12/12** ("segue pro proximo passo"). Detalhes e medidas em [PLAN.md](PLAN.md).
  - Zonas sob demanda: a do herói e as vizinhas de trilha. Uma vizinha nova é montada em segundo plano, um passo por quadro (`regionSteps`), e só entra na cena com os shaders prontos. A que deixa de ser vizinha sai 20 s depois.
  - Chão em blocos de 60 m numa grade fixa, cada um com o seu pedaço da máscara, montados e largados com as zonas. É o que deixa o mundo crescer para as 11 regiões.
  - Sem travadas de vários segundos: shaders compilados para o jeito como o quadro é desenhado, em segundo plano, antes da troca de qualidade e antes de mostrar uma zona.
  - Teste de carga com 3 zonas: `&zonas=camp,domain,dunes`. O Siroco ali ainda é o antigo.
- **Fase 1 aprovada em 13/12.**
- **Chuva (13/12, pedido do usuário), aprovada:** "aprovadissimo ficou mto bom". O chão molha, as poças enchem e secam, e pisar numa poça respinga. `?chuva` começa chovendo.
- **Clima por região (13/12, pedido na aprovação da chuva):** cada região tem o próprio tempo (`CLIMATE` em `world.ts`). Acampamento às vezes, Profundezas sempre (garoa a toró), Siroco, Fratura e Caldeira nunca. A chuva chega ao longo da trilha.
- **Fase 2 feita em 13/12** ("segue pro proximo"). Detalhes em [PLAN.md](PLAN.md).
  - Trilha para região fechada com barreira de energia da expedição. Ela mostra o que a abre e se apaga quando o chefe cai.
  - Atlas com as trilhas reais, a barreira e a seta do herói.
  - Feixes dos objetivos das vizinhas carregadas visíveis da trilha.
  - Chegada: o personagem reaparece onde estava no mundo.
- **Fase 2 aprovada em 20/12** ("aprovado, segue pra fase 3").
- **Fase 3 feita em 20/12.** Detalhes em [PLAN.md](PLAN.md).
  - Os jogadores da sala se veem na trilha e na região vizinha carregada, e atravessar não dá pulo.
  - O dono das criaturas por região continua como era; quem muda de região passa a seguir ou adota as criaturas.
  - O serviço de salas aceita posições até 400 m do centro (antes 60 m). Online, só depois do deploy manual no Render.
- **Limites conhecidos:**
  - As criaturas só existem na zona atual: as da vizinha aparecem ao cruzar.
  - A música, o ar e o mapa de ambiente trocam no cruzamento. A música troca com fade de 1,5 s.
  - Coop: as criaturas não seguem ninguém entre regiões; sala mista (com e sem `?mundo`) não é tratada.
  - A borda fora das trilhas ainda é o anel de colinas.
  - A 1ª visita carrega em ~16 s no PC antigo (112 shaders); as seguintes, em 7 a 8 s.
- **Frente separada pedida pelo usuário:** a música e os efeitos sonoros de hoje estão "muito ruins". Não entrou nesta fase; fica como frente própria de áudio, a combinar.

## Riscos e cuidados
- **Custo:** duas zonas na tela pesam mais que uma. O protótipo mede isso antes de qualquer coisa.
- **Coop:** é a parte mais delicada (dono por zona, criaturas na fronteira). Ela fica para depois do mundo andar sozinho.
- O jogo padrão (sem parâmetro) só muda quando o mundo contínuo estiver aprovado. Até lá, ele fica atrás de um parâmetro de teste, por exemplo `?mundo`.
- Os personagens e o progresso salvos continuam valendo: a região salva vira a zona onde o herói reaparece.

## Decisões em aberto
- Ordem das zonas no mapa: **decidido, segue o Atlas atual** (11/12).
- Tamanho das zonas: manter os 80 m andáveis ou crescer junto com a mudança.
- O que fecha cada passagem até o chefe cair: **por enquanto, a barreira de energia da expedição em todas** (fase 2). Pode variar por região na fase 4 (ponte caída, tempestade de areia).
