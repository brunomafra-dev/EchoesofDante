# Echoes of Dante 3D (novo) · plano de partida

Estado: **proposta para aprovação**. Nada implementado. Nenhum arquivo de jogo foi alterado por este plano.

## Decisões do usuário
- O 3D novo **substitui o 2D no futuro**, mas só quando estiver **extremamente maduro**. Até lá o 2D continua sendo o produto.
- **Recomeçar do zero.** O protótipo 3D atual (`src/experiments/arrival-3d`, feito em outra ferramenta) não é continuado; permanece intocado como arquivo de referência.
- **Não reaproveitar personagens nem armas** do protótipo: ficaram rígidos, com formas que não agradaram, e as armas foram rejeitadas. Reaproveitam-se apenas assets de cenário com licença conferida (árvores, rochas, terreno).
- Visual alvo: ARPG sombrio (Diablo, Path of Exile). Cada passo visual passa por teste lado a lado antes de entrar.

## Arquitetura
1. **Núcleo compartilhado** (`src/core/`, sem Phaser nem Three): regras, dados, combate, missões, economia, progressão e saves. Os 55 arquivos de `src/config` já são independentes de motor; os sistemas dependentes do Phaser (28 de 43) são separados por etapas, preservando o 2D.
2. **Renderizador 3D novo** (`src/three/`, entrada própria `3d.html`): consome o núcleo. Código legível, sem linhas minificadas.
3. **Coop** reutiliza o `server/relay.mjs` (protocolo 16); o 3D só entra com capacidade negociada, sem quebrar clientes 2D.
4. **2D intocado** até o portão de maturidade.

## Personagens e armas (partida do zero)
Candidatos avaliados em prévia lado a lado, na câmera do jogo, antes de qualquer escolha:
- Humanos de pacotes livres com **biblioteca de animação grande** (caminhada natural, idles variados, golpes, magia).
- Humanos montados no Blender (add-on livre, saída CC0), com animações livres compatíveis.
- Personagens do Mixamo (gratuito, exige conta Adobe; o usuário baixaria).
Critérios: formas naturais, rig compatível com muitas animações, **troca de armadura e equipamento por peças**, licença clara.
Armas novas: sabre, carabina, manopla e luva modeladas no Blender por script, com materiais pintados e partes emissivas, ou pacotes livres de armas de ficção científica. Testadas na mão do personagem antes de aprovar.

## Fatias (cada uma termina com link de teste e espera sua validação)
- **S0 Fundação:** esqueleto do projeto 3D, extração do núcleo (primeiro `config`, depois movimento e combate), orçamento de desempenho, harness de QA.
- **S1 Herói:** personagem novo, andar, câmera, visual sombrio.
- **S2 Combate:** quatro profissões com os números do 2D, armas novas, efeitos.
- **S3 Mundo:** acampamento, floresta, cavernas, bestiário.
- **S4 Jogo:** missões, inventário, progressão, saves.
- **S5 Coop.**
- **S6 Paridade:** auditoria contra o 2D, desempenho em máquina fraca e celular.

## Portão de maturidade (para substituir o 2D)
Paridade de conteúdo e sistemas com o 2D, coop funcionando, desempenho aceitável em máquina fraca e celular, QA automatizado completo e **aprovação visual e de jogabilidade do usuário**. Sem todos os itens, o 2D permanece.

## Processo
Cada fatia: QA técnico e aprovação humana informados separadamente; link em `test-library.html`; aguardar validação antes da próxima; sem commit ou publicação sem autorização.

## Estado em 24/11/2026
- **Armas:** quatro armas novas modeladas por script (`scripts/asset-tools/3d-new/make_weapons.py`, GLB em `public/assets/3d-new/weapons/`). Sabre e carabina aprovados pelo usuário; manopla Astral grossa e luva do Domador fraca, a refazer.
- **Criador de personagem:** caminho escolhido (cabelo, sobrancelha, rosto, pele, roupa, como Diablo e Path of Exile) com MPFB2 e pacotes CC0 do MakeHuman (`install_packs.py`, `make_human.py`, `patch_glb.py`). Prova com seis humanos variados: rostos, peles, cabelos e armaduras funcionam. Ajustes de gênero são assados na malha antes da exportação; materiais de exportação corrigidos para recorte e opaco.
- **Pendente:** rig e biblioteca de animações (Mixamo, baixada pelo usuário, ou retarget), camada de roupa de base menos casual, sliders de rosto e corpo em tempo de execução, equipamento por peças, e a fundação do núcleo compartilhado.
- **Visual:** modo opt-in `?look=arpg` no 3D atual (`src/experiments/arrival-3d/ArpgLook.ts`) como referência de clima; o 3D novo não depende dele.

## S1 — criador + primeira fatia jogável (25/11/2026)
- Página `3d.html` + `src/three/` (character.ts, world.ts, main.ts, style.css), independente do 3D antigo e do 2D.
- Personagens: `public/assets/3d-new/characters/{male,female}.glb` (MPFB2, CC0), um esqueleto por sexo com partes separadas (cabelo ×6, sobrancelhas ×3, roupas ×4, cílios); pele e cor de cabelo/roupa por tinta de material. Gerados por `scripts/asset-tools/3d-new/build_character.py` (a versão de trabalho fica em `.local/blender/`).
- Animações: Universal Animation Library (Quaternius, CC0), retarget para o rig game_engine; 18 clipes (parado, andar, correr, sprint, espada, pistola, magia, soco, rolar, dano, morte).
- Jogo: mover (WASD/clique), atacar (J/clique/botão direito), onda (Q), rolar (Espaço), correr (Shift); armas presas na mão direita; inimigos provisórios (carcaças).
- Limitações: monstros provisórios; roupas "Herói"/armadura sci-fi descartadas (feias/quebradas); desempenho medido só em SwiftShader (sem GPU); sem salvar progresso nem coop; ajustar pegada de carabina/condutor por olho.
- 25/11: pegada anatômica (`src/three/grip.ts`): quadro da mão a partir dos ossos dos dedos, dedos fecham por arma, carabina apoiada no ombro com as duas mãos por IK, manopla/condutor divididos entre antebraço e dorso da mão. Ajuste fino por olho ainda pendente de playtest.
- 25/11 (2): desempenho — removidas luzes dinâmicas de inimigos/projéteis (recompilavam todos os shaders a cada tiro/inimigo = travadas), pré-compilação de materiais, bloom em meia resolução, HUD a 10 Hz, qualidade adaptativa (resolução → sem pós-processo/sombras) com contador de fps e botão de qualidade. Roupas: ficam Nórdico e Monge (as que o usuário aprovou) + Encapuzado e Manto (robe + capuz); Viajante/Sombrio removidas (vazavam e bota estranha). Carabina: menor (82%), coronha no ombro, mão direita na empunhadura e esquerda apoiando por baixo, metade da torção do pulso passada ao antebraço.
- 25/11 (3): classes do 2D no 3D (`src/three/classes.ts`): Guerreiro (sabre, Esquiva do vazio, Carga cinética segurar/soltar), Caçador (rifle de pulso, Passo de fase, Feixe perfurante), Astral (manopla, 4 elementos com E, Campo direcional no cursor), Domador (condutor marca alvo, fera companheira que morde, Investida + cura). Vida, velocidade, recurso e esquiva por classe. Tiros saem do cano/emissor da arma. Carabina: braço direito mantém a animação (sem IK no braço), arma no punho apontando para frente, só o pulso gira; mão esquerda por IK.
- 25/11 (4): efeitos (`src/three/vfx.ts`): partículas em GPU (brilho aditivo + fumaça), estilhaços de pedra, raios, arcos de corte com shader, feixe e domo com fresnel, decalques no chão. Guerreiro: corte de vento (crescente + lâmina que voa) e Q = giro estilo Twisting Slash (segurar/soltar, multi-acerto). Caçador: tiro de pulso com rastro e Q = carga + feixe gigante estilo "Final Spark". Astral: bola de fogo com chamas e fumaça, orbe d'água com gotas e respingo, pedra girando com estilhaços e poeira, orbe elétrico com raios; campos: chão em chamas, gêiseres, espinhos de pedra, domo elétrico. Domador: filamento verde com esporos, investida com rastro e cura. Status visível nos inimigos (queimando, molhado, marcado), tremor de câmera. Relógio de jogo único (`now()` = tempo simulado) e gancho de QA `advance()`.
- 25/11 (5): manopla Astral refeita (bracelete fino, placa fina no dorso, protetor dos dedos, cristal na palma e 3 anéis astrais girando no pulso que mudam de cor com o elemento). Domador deixa de usar luva: bastão condutor simbiótico (haste orgânica com veias verdes e núcleo vivo engaiolado na ponta), segurado na mão esquerda para acompanhar o braço que conjura; disparo sai da ponta.
- 25/11 (6): cenário com modelos escaneados do Poly Haven (CC0): árvores mortas, tocos, troncos caídos, galhos secos, pedras e rochedos (instanciados, 8 MB) e chão queimado com textura PBR. Fogo real por shader (chamas turbulentas instanciadas): bola de fogo, explosão, chão pegando fogo com rachaduras em brasa, inimigo queimando, fogueira e tochas.
- 25/11 (7): premissa reforçada pelo usuário — a Terra ficou sem recursos e a expedição foi para Dante colonizar. Trajes viram equipamento de nave/expedição (Expedição = macacão + armadura Jupiter7; Blindado = traje justo + armadura Helios; Frota = uniforme galáctico; Piloto = uniforme + Helios), roupas pesadas reduzidas para a web (10 MB por sexo). Flora alienígena viva: árvores-aljava (Poly Haven, CC0), aglomerados de cristais luminosos ciano/violeta, plantas de bulbo brilhante e fungos; lápides removidas. Próximo: monstros alienígenas.
- 25/11 (8): criaturas de Dante a partir do bestiário 2D (`src/three/creatures.ts`), corpos procedurais com quitina, placas e órgãos luminosos e patas com passada procedural. Bioma da chegada: Rastejante Hollow (persegue, brilha antes da mordida), Saltador (anuncia linha e investe), Cuspidor (mantém distância, infla o saco e cospe ácido; rochas bloqueiam), Casco Errante (carapaça resistente, varredura em setor). Avisos âmbar no chão fixam a direção como no 2D. Próximos biomas: Nascentes, Vale, Caldeira, Degelo, Siroco (+ chefes).
- 25/11 (9): biomas de Dante (`src/three/biomes.ts` + `World.setBiome`): Acampamento da Chegada, Bacia das Nascentes (poças d'água animadas, juncos, esporos), Vale da Ressonância (cristais gigantes, monólitos de ressonância, partículas violetas), Caldeira de Dante (lava animada, obsidiana, cinzas), Fratura Boreal (neve, cristais de gelo, montes de neve, nevasca) e Bacia do Siroco (dunas, espinhos de vidro âmbar, costelas gigantes, areia ao vento). Chão PBR do Poly Haven por bioma, rochas/árvores tingidas. Bestiário completo do 2D com corpos procedurais (anfíbio, cão de brasa, espinhante, golem, alado, verme) e ataques (mordida, investida, cuspe, leque, arremesso, impacto, varredura, sopro, marcas, mergulho). Chefes por região após 10 abates: O Incandescente (Caldeira), Vésper (Boreal), O Soterrado (Siroco), com barra de vida e anúncio. Seletor de região no HUD.
- 25/11 (10): Warden (Domínio do Guardião): construto flutuante com auréolas e lâminas, varredura/impacto/marcas e segunda fase abaixo de 50% (leque de 5, investida, 5 marcas, preparo mais rápido) em arena com círculo rúnico e obeliscos. Portais de pedra entre regiões (norte avança, sul volta) com chegada ao lado do portal de retorno. Controles de toque (segurar no chão para andar; botões Atacar, Q, Esquiva, Elemento com mira automática no mais próximo) e seletor de região compacto no celular. O botão "Experiência 3D" do jogo agora abre `3d.html` (o 3D antigo continua acessível pelo endereço próprio).
- 26/11: Warden novo modelado no Blender (`scripts/asset-tools/3d-new/make_warden.py`) a partir da arte 2D (golem de lascas de arenito sobre carne roxa escamada, núcleo violeta, tubo no topo, cristais âmbar, garras em foice), partes animadas no jogo (braços, pernas). Trajes no esquema do guarda-roupa 2D: Sem proteção / Básico / Reforçado (+ Tripulação), cor "Da classe" com a paleta 2D de cada classe, capacete com visor (ciano; âmbar no Caçador) e mochila de expedição. Celular: joystick, botão de habilidade com nome e arrastar para mirar, Opções (☰) com controles, qualidade e mudar personagem; ajuda aparece só na primeira vez.
- 26/11 (2): som (`src/three/audio.ts`, Tone.js 15): efeitos sintetizados para golpes, tiros, feixe, elementos (fogo, água, terra, energia), esquiva, dano, criaturas (aviso, cuspe, mordida, impacto, morte), rugido de chefe, portal, cura e interface; ambiente por região (fogueira, nascentes, vento, lava, nevasca, areia, zumbido do domínio); trilhas do 2D por região e por chefe com transição suave. Liga no primeiro toque/tecla (regra dos navegadores). Opções: música e efeitos liga/desliga (salvo no aparelho).
- 26/11 (3): acampamento como no 2D (`src/three/camp.ts`): nave de pouso DANTE-01 modelada por seções (casco em painéis gastos com normal map, faixas laranja, cabine, motores laterais e superiores, aletas, trem de pouso e rampa aberta com luz interna), três tendas-módulo (Enfermaria, Oficina, Expedições com mapa holográfico), caixas, barris, arco de descontaminação e refletores; área segura no centro. Pessoas da base: Nara, Dra. Lia e Ivo (personagens MPFB com roupa de trabalho tingida) e os colonos Elisa e Tio Gui (2D), com marcador !/?. Missões (`src/three/missions.ts`): sete missões com os textos do 2D (Primeiro reconhecimento, Condições de sobrevivência, Energia desconhecida, Antes de acender as forjas, Um abrigo contra a geada, Sob a pele das dunas, Além da fissura) espalhadas pelas regiões; objetivos de visitar, analisar (segurar F) e chefe (o chefe da região desperta quando as leituras terminam); diálogo com retrato 2D, aceitar/entregar relatório, créditos, rastreador, diário e seta-guia (objetivo, portal ou pessoa). Gráficos: luz de ambiente por região (reflexos), chão sem repetição visível, vinheta mais leve, lava com crosta e rachaduras, grama alienígena ao vento (Acampamento, Nascentes, Vale), avisos de ataque com borda, preenchimento e setas. Criaturas refeitas pela arte 2D: material com relevo, manchas e contorno de luz; volumes esculpidos por ruído; cascos de placas sobrepostas; patas musculosas com pé e garras; Hollow (casco violeta com olho dourado), Casco Errante (pinças), Cuspidor (bolsa e cristais), Rasga-brasa (cão com espinhos de rocha), Incandescente (placas de rocha sobre magma), Vésper (fera-dragão com placas brancas, asas de penas e cauda) e Warden suavizado com pedra cáqui, líquen e carne violeta.
- 26/11 (4): pedido do usuário — trajes do 2D, monstros restantes, desempenho ("muito lento") e Dante parecido com a Terra (sem vegetação alienígena, menos sombrio). Desempenho: medição por QA (`__d3.perf`) mostrou que as luzes pontuais (tocha do herói, fogueira, lâmpadas, porta) multiplicavam o custo de cada pixel (acampamento 140 ms → 13 ms por quadro no SwiftShader; celular 142 → 9 ms); trocadas por luz pintada no chão. NPCs sem sombra e escondidos longe; partes estáticas das criaturas fundidas por material (cache por espécie); bloom desligado no celular e resolução inicial 1x; folhagem com recorte alfa e lotes por setor de 40 m. Biomas terrestres com luz de dia por região: árvores, arbustos, samambaias, urtigas, dentes-de-leão, grama e penhascos do Poly Haven (CC0, folhas reduzidas folha a folha em `decimate_earth.py`), chão de grama/terra; cristais, bulbos, fungos e grama roxa removidos. Trajes do 2D (`src/three/outfit.ts`): peças moldadas ao corpo a partir da superfície visível de cada osso — Guerreiro (placas brancas com friso dourado), Caçador (macacão marinho, suspensório laranja, joelheiras), Astral (placas creme, macacão marinho), Domador (placas camufladas), botas; Básico e Reforçado como no 2D. NPCs: jaleco da Dra. Lia, jaqueta e lenço da Nara, avental do Ivo. Monstros: Espinhante (bípede com papo roxo e penas-espinho), Vigia das Margens (salamandra), Soterrado (caranguejo de areia que se enterra, como no 2D) e o Simbionte do Domador.
- 26/11 (5): correções pedidas pelo usuário. **Troncos invisíveis**: `decimate_earth.py` reduzia a árvore inteira de uma vez e apagava/achatava a casca (pinheiro com 3 vértices de tronco). Agora separa por material e por partes grandes: madeira (casca, ou o material opaco de uma planta com folhas) soldada e reduzida com ~40% do orçamento; folhas afinadas folha a folha e ampliadas (até 3×). Peças da mesma planta ficam sob um nó único. **Árvore do 3D antigo**: Tree Small 02 (Poly Haven, CC0) reprocessada do original + as duas copas em planos cruzados do primeiro 3D (`tree-canopy-0/1.webp`), no Acampamento, Nascentes e Vale. **Braços invisíveis** (herói sem proteção e pessoas da base): ao montar o personagem, as máscaras de todas as roupas eram aplicadas ao corpo, que ficava só com cabeça e mãos. `build_character.py` mantém o corpo inteiro e exporta uma máscara por roupa (`_H_<roupa>`); `character.ts` esconde a pele só sob a roupa visível (Tripulação usa a máscara do macacão). Personagens 11,0 → 11,7 MB. **Monstros**: material com escamas (Voronoi) por tipo (forte na quitina, leve nas patas e placas, some quando fica pequena na tela), barriga mais escura, bordas gastas, brilho irregular, contorno mais forte; contorno desenhado (casca invertida, largura constante na tela) em todos os monstros, chefes e no Simbionte. Custo medido: +~16 chamadas de desenho por criatura; render ~10 ms com 6 criaturas (SwiftShader). Limitações: casca do carvalho ainda facetada de perto; pele do Warden com leve granulação; aprovação visual pendente do playtest.
- 26/11 (6): pedido do usuário após o playtest das correções. **Habitats como no 2D** (estudo de `src/config/forest.ts`, `valley.ts`, `HollowCrawler.ts`, `GameScene.renew*Habitats`: pontos fixos com IDs estáveis, grupos de 1–3, detecção ~350 px, volta para casa, renovação após 90 s longe do jogador, sem ondas): `World.makeHabitats` gera 6–8 grupos fixos por região (semente por região, longe da chegada, dos portais e do acampamento); `Creature` ganhou casa, detecção de 9,5 m, grupo que acorda junto, desistência (18 m da casa ou jogador a mais de 2,2× a detecção) com retorno curando, e pausa de 0,9–1,7 s entre ataques; cuspidores recuam menos. `main.ts` povoa os habitats ao entrar e ao trocar de região e renova um grupo após 60 s se o jogador estiver a mais de 20 m. O surgimento aleatório perto do jogador foi removido. Portais escurecem a tela na troca. **Barra de vida** com nome sobre cada monstro em combate ou ferido (chefes mantêm a barra grande). **Guerreiro**: Investida do vazio (alvo a até 9 m fora do alcance do sabre, 20 m/s, intocável, golpe ×1,4, recarga 2,2 s), Esquiva do vazio 13 m/s por 0,32 s com recarga 0,85 s, 25% menos dano, 6% do dano causado vira vida, sabre 30 de dano e 3 m de alcance, 140 de vida. QA: duelo automatizado (bot ingênuo) Guerreiro × Warden vencido em 118 s com 27 de vida. **Monstros, estilo Perfect World/MU** (textura pintada à mão, sombras de contato marcadas, claros quentes e sombras frias, brilho forte, silhuetas vivas): oclusão de contato assada por vértice a partir das outras partes do corpo (oclusão analítica de esferas) e do chão, luz pintada no material e respiração/balanço. Limitações: sem placa de vídeo, a máquina de QA ficou lenta durante esta etapa por um processo externo; o custo medido por quadro continuou ~2–12 ms de lógica e ~25–35 ms de desenho no SwiftShader. A próxima etapa reorganiza regiões e chefes (Floresta → Warden, árido, gelo, lava).
- 26/11 (7): pedido do usuário — monstros todos parecidos entre mapas, mouse estranho. **Modelos de verdade** (pesquisa: Quaternius Ultimate Monsters é CC0 mas no estilo fofo/chibi, descartado; repositório de arte do Flare tem criaturas CC BY/BY-SA com textura pintada à mão, no espírito de MU/Perfect World; a aranha Easyforge do 3D antigo já tinha módulo incorporado): `make_flare.py` converte antlion, antlion couraçado, larva, wyvern e wyvern-chefe (cor procedural assada; peles ar/fogo/água em JPEG 1024); `creatures.ts` ganhou `MODEL_DEF`/`buildModel` (clone com esqueleto, encaixe por tamanho, clipes por nome ou faixa de quadros, animação por estado, contorno que segue o esqueleto com normais suavizadas) e mantém o corpo procedural se o modelo falhar. Rastejante Hollow = aranha; Siroco = Formiga-leão, Formiga-leão couraçada, Larva de areia; Fratura Boreal = Serpe da Geada (pele água) e Vésper = wyvern matriarca (pele ar). **Elenco por região sem repetição de espécie**; variantes regionais com enfeites (gelo: cristais; magma: colunas de basalto e fendas acesas). Corrigido: criaturas corpo a corpo paravam fora do alcance da própria mordida. **Mouse no PC**: esquerdo ataca para o cursor (segurar continua), direito = habilidade, andar só por WASD/setas (sem clicar para andar). QA: capturas por modelo e por região, cliques reais de mouse, celular com toque, combate e morte simulados. Limitações: antlions do Flare são de baixa contagem de polígonos; demais regiões seguem com corpos procedurais próprios.
- 27/11: pedido do usuário — trocar os monstros procedurais restantes por modelos prontos (gostou dos modelos da etapa anterior). Ultimate Monsters da Quaternius (CC0) baixado do espelho oficial no Poly Pizza (o Google Drive do autor estava com cota excedida). O estilo original é cartunesco; `menace()` adapta: olho escuro com pupila acesa na cor da criatura, cores menos saturadas (e tom opcional), pele de criatura com escamas suaves, coroas escondidas, línguas escurecidas. Três famílias de esqueleto mapeadas para os estados da IA (voadores, bípedes, andarilhos). Espécies: Saltador → alienígena de tentáculos; Vigia das Margens → sapo; Fole dos Juncos → lula voadora; Espinhante → dinossauro; Casco Errante → bola de espinhos; Rasga-brasa → dragãozinho; Fole de Magma → demônio voador; Dorso de Basalto → bruto com porrete (o golem alado foi testado e descartado por parecer boneco); Rasga-gelo → Alpaking; Casco Glacial → yeti. Monstros a mais de 30 m do herói (45 m chefes) não são desenhados: ~230 chamadas e ~9 ms de desenho perto de um grupo (SwiftShader). Chefes (Incandescente, Soterrado, Warden) mantêm seus corpos; próxima etapa: reorganização de regiões e chefes.
- 27/11 (2): pedido do usuário — trocar a fera do Domador, salvar o personagem com nome e organizar o mapa na ordem do 2D. **Feras** (`src/three/pets.ts`): três companheiras com os papéis e comandos do 2D (`src/config/companions.ts`), modelos Ultimate Monsters (CC0) que não aparecem em nenhum mapa, adaptados por `menace()` com tom próprio: Simbionte de Dante (gato → felino de musgo; Q = salto até o ponto mirado, dano em área no pouso e cura de 8% se o herói estiver perto), Broto Guardião (cogumelo encouraçado; Q = abalo em área e 40% menos dano por 5 s, domo âmbar), Filhote da Geada (filhote de penas geladas; ataca de longe com gelo que deixa lento; Q = gelo que explode no primeiro alvo). Escolha no criador (prévia ao lado do herói) e troca no abrigo das feras do acampamento (cercado com lanterna verde, tecla F). O Simbionte procedural fica só como reserva se o modelo falhar. **Personagens salvos** (`src/three/save.ts`): lista "Seus personagens" (entrar, editar aparência, excluir, novo); cada personagem tem nome (até 18 letras), aparência, classe (fixa depois de criada), fera e diário próprio (`dante3d.missions.<id>`, com chefes vencidos). O look e o diário antigos viram o personagem "Explorador" sem apagar as chaves antigas; uma missão antiga ativa numa região ainda fechada volta para quem a deu. **Ordem do mapa**: Acampamento → Profundezas do Guardião (o antigo Domínio virou floresta funda com Cuspidores e Cascos Errantes e o Warden no círculo de pedra, despertando no centro) → Nascentes → Vale (Espinhante + Cuspidor vítreo) → Siroco (Soterrado) → Fratura Boreal (Vésper) → Caldeira (Incandescente). Missões reordenadas com os textos do 2D (Profundezas: sobrevivência, Ecos, Warden; Nascentes: Água para permanecer; Vale: Uma caravana atravessa o vale; depois Soterrado, Vésper e Incandescente). O portal norte de uma região com chefe fica selado (cinza) até o chefe cair; o seletor de regiões mostra cadeados; `?livre` abre tudo para testes. QA: perfil limpo, migração, dois personagens, edição/volta/recarregar, as três feras em combate, escudo, troca no abrigo, portal selado e aberto depois do Warden. Limitações: feras sem vida própria (não morrem); aprovação visual e de jogabilidade pendente do playtest.
- 27/11 (3): pedido do usuário — ir direto do Warden para o Siroco. `BIOME_ORDER` passa a ser Acampamento → Profundezas do Guardião (Warden) → Siroco (Soterrado) → Fratura Boreal (Vésper) → Caldeira (Incandescente) → Nascentes → Vale. Nascentes e Vale, sem chefe, fecham a jornada depois da Caldeira. Missões: "Sob a pele das dunas" passa a exigir "Além da fissura"; "Água para permanecer" exige "Antes de acender as forjas"; "Uma caravana atravessa o vale" encerra a cadeia. Textos de ligação ajustados: o relatório do Warden aponta para as dunas, o da Caldeira aponta para a água e o da caravana encerra a jornada. Ids mantidos: progresso salvo continua valendo. QA: portais e cadeados em sequência, encadeamento de missões. Aprovação de ritmo pendente do playtest. **Aprovado pelo usuário em 27/11.**
- 27/11 (4): próxima etapa da fatia S4 (jogo): **nível, saque e equipamento**, com as regras do 2D reaproveitadas sem cópia (`src/config/progression.ts`, `equipment.ts`/`equipment-catalog.json`, `economy.ts`, `src/systems/Equipment.ts`, `BaseEconomy.ts`), como pede a arquitetura de núcleo compartilhado. `src/three/gear.ts` guarda por personagem (`dante3d.gear.<id>`) XP, mochila (24), equipamento vestido (7 encaixes), créditos, materiais, poções e cofre. **Nível**: curva de XP do 2D (níveis 1–10), vida +10% por nível até o 5 e +5% depois (a curva do 2D aplicada à vida da classe); XP por criatura segundo a região correspondente do 2D (`threat.ts`), chefes uma vez (Warden 120, Soterrado 180, Vésper 220, Incandescente 260), pontos de missão 20 e Ecos 40. **Saque**: toda criatura deixa material da região (Liga da floresta, Carapaça âmbar, Núcleo boreal; 4 créditos por nível; chefes 6 peças e 25 por nível) que é puxado até o herói; a cada 12 abates cai uma peça do nível da região (feixe na cor da raridade, coletada ao passar por cima); a primeira derrota de cada chefe deixa o acessório do nível. O que fica no chão vai para a mochila ao trocar de região. **Equipamento** (tecla I ou botão da mochila): vida, redução de dano, dano (em todo golpe da expedição, inclusive a fera) e dano do Q. **Base**: Lia vende poções (12 créditos, 35% da vida, 8 s de recarga, tecla R ou botão ao lado da vida) e cura de graça; Ivo fabrica (receitas do 2D), vende e desmonta; Nara guarda até 48 peças no cofre. Créditos das missões entram na mesma carteira; personagens antigos começam com os créditos já ganhos e as três poções iniciais do 2D. Limitações: as peças ainda não mudam o visual do herói; melhorias de habilidade por nível (2D) e vida própria das feras ficam para depois. QA: abate, coleta, 12º abate, subida de nível, vestir/tirar, bônus de dano e de resistência medidos, poção e recarga, oficina, enfermaria, cofre, Warden, recarga da página, migração de personagem antigo, celular. **Aprovado pelo usuário em 27/11.**
- 27/11 (5): o usuário vai continuar o projeto no Antigravity. Passagem completa (estado, regras, próximos passos, como testar, lições) em [HANDOFF.md](HANDOFF.md).
- 27/11 (6): o usuário seguiu aqui mesmo com o passo 1 do HANDOFF, **equipamento visível no herói**. A armadura de placas (`outfit.ts`) foi dividida nas partes do visual de equipamento do 2D (`config/appearance.ts`): torso (peito, ombros, cinto; reforçado acrescenta costas, abdômen e braço), luvas (braçadeiras), calça (joelho e canela; reforçada acrescenta coxas) e botas. Cada peça vestida troca a sua parte: nível 1 = básico, níveis 2 e 3 = reforçado com o acabamento na cor da raridade do 2D (âmbar e roxo). Partes sem peça seguem a vestimenta escolhida no criador, então quem não tem equipamento continua igual. Capacete vestido mostra o capacete com visor (níveis 2 e 3 ganham protetores laterais e crista acesa); acessório vira um pingente aceso no peito, preso ao pescoço. A tela "Seus personagens" mostra o herói equipado; o criador mostra a roupa base. Equipamento não entra no `Look` salvo (`Character.setArmour`). Limitações: na camuflagem do Domador a cor da raridade não aparece nas bordas (o tecido camuflado pinta a peça inteira); a arma ainda não muda de visual por nível (o 2D tem `weaponStyle`). QA: as quatro classes sem peças, níveis 1, 2 e 3 completos e mistura (frente e costas); seleção, edição e volta; tirar peça em jogo; regressão completa da etapa anterior.
- 27/11 (7): pedido do usuário — um teste com personagem pronto para vestir os conjuntos completos. **Provador** `3d.html?provador=<classe>` (warrior, hunter, astral, xenobinder; `&sex=female` opcional): personagem temporário fora da lista, diário e mochila só em memória, com as 21 peças do 2D (níveis 1 a 3) e botões na ficha para vestir cada conjunto ou tirar tudo. QA: Guerreiro e Domador vestindo os conjuntos 1 e 2 (vida 140 → 163 → 182 no Guerreiro); armazenamento do personagem real idêntico antes e depois.
- 27/11 (8), lote grande feito com o usuário ausente, que pediu "mete bala" e um commit final "pronto para teste":
  - **Pedidos:**
    - polir os conjuntos e dar sensação de evolução de um para o outro (o conjunto 1 era o 2 com peças faltando; de costas aparecia a farda);
    - aproximar o 3D da história do 2D, mapa a mapa e momento a momento;
    - aumentar a interação, o tempo de jogo e a retenção;
    - preparar o coop online com o render do próprio 3D;
    - celular deitado: o painel da missão cobria a tela e a poção não parecia poção.
  - **Feito:**
    1. Os conjuntos viraram três roupas próprias, que cobrem as costas (`outfit.ts` `setKit`, `character.ts`):
       - Expedição: colete, gola, calça, joelheiras e mochila;
       - Âmbar: carapaça segmentada, linhas acesas, gerador nas costas e capacete com cristas;
       - Boreal: aço polido, gorjal, ombreiras em camadas, faldas, cristais nas costas e nos joelhos, e capacete com chifres.

       As bordas das placas ficaram nítidas e em relevo (linhas duplicadas em `wrapGeo`). As ombreiras cobrem só o alto do braço (`Wrap.up`).
    2. A poção virou um frasco num encaixe, com recarga circular. Com o celular deitado, o rastreador fica numa linha no canto.
    3. 8 expedições regionais do 2D (`expeditions.ts`), paralelas à história:
       - a NPC mostra os dois assuntos na conversa;
       - os achados são guardados por criaturas;
       - cada achado abre um Registro de Dante (cartão e aba do diário);
       - a entrega dá uma peça de equipamento.
    4. Atlas de Dante, com a arte do 2D, na tecla M e no botão de mapa. Prólogo do 2D para personagem novo.
    5. Coop, primeiro passo:
       - `server/relay3d.mjs` no caminho `/coop3d` (Vite, `web.mjs` e o serviço do Render), com o protocolo 16 do 2D intacto;
       - `net.ts`: salas por código ou pelo link `?sala=`; os outros jogadores são desenhados com personagem, armadura, animação, nome, nível e vida.
    6. Fim da história do 2D: "Uma rota segura" e "O primeiro abrigo" nos Terraços (Nascentes). O módulo instalado aparece no mundo (`World.settlement`).
    7. Personagem de teste `?teste=fim`, que não salva nada.
    8. `docs/3d-new/STORY_AUDIT.md`: o que é igual, o que foi adaptado e o que falta (permanência, segunda equipe).
  - **QA técnico:**
    - capturas dos conjuntos nas 4 classes e nos 2 corpos;
    - fluxo completo de uma expedição, até recarregar a página;
    - rota e abrigo, até recarregar;
    - atlas e prólogo no computador e no celular deitado;
    - sala com 2 navegadores;
    - relé avulso servindo `/coop3d` e o 2D ao mesmo tempo;
    - armazenamento real intacto no `?teste=fim`;
    - build.
  - **Limites:**
    - a imagem do filme não sai nas capturas do SwiftShader;
    - o coop publicado depende de o Render reimplantar `server/coop.mjs`;
    - inimigos, saque e missões ainda não são compartilhados.
  - **Aprovação humana:** pendente.
- 28/11, coop: ataques e feras visíveis para a sala.
  - O usuário jogou Domador + Astral e nenhum via o ataque nem a fera do outro: o jogo só enviava posição e animação.
  - `net.ts`/`relay3d.mjs`: o estado leva a fera (`p`: posição, altura, direção e movimento); eventos novos `shot`, `slash`, `dash`, `beam`, `field`, `twist` e `pet` (pouso e golpe no chão).
  - `main.ts`: `fire()` envia todo projétil do herói e da fera; quem recebe desenha um projétil fantasma (sem dano) e os efeitos de cada classe; a fera do outro é a mesma criatura (`Pet`), guiada pelo estado.
  - Corrigido antes: a janela da sala reabria sozinha para o anfitrião (64f73c0).
  - **QA técnico:** Domador + Astral e Guerreiro + Caçador em dois navegadores, capturas dos dois lados, regressão da sala, build.
  - **Limites:** só visual, as criaturas ainda são de cada um; o Render não reimplanta sozinho e precisa de deploy manual.
  - **Aprovação humana:** pendente.
- 29/11, coop: criaturas compartilhadas (segundo passo do coop).
  - **Dono da região:** o relé escolhe um "dono" por região. É o jogo v2 que está nela há mais tempo, desde que siga mandando estado.
    - O dono é trocado se ficar mais de 5 s calado (`COOP3D_STALE`), se esconder a aba (`away`), se sair da região ou se fechar o jogo.
    - Jogos antigos nunca viram donos.
  - **Mensagens:** o dono roda a IA e manda `mobs`:
    - `l`: momentos;
    - `d`: definições, a cada 1,2 s (a lista completa);
    - `e`: eventos `wind` e `die`.
    - Os outros jogos mostram marionetes que deslizam até as posições e repetem as preparações de ataque. Cada jogo julga o dano no próprio herói.
    - Os acertos, o pedido de guardião e os guardas de achado voltam ao dono como `ask`.
  - **Troca de dono:** `adoptMobs()` torna as marionetes reais no ponto e com a vida em que estavam.
  - **Recompensas:** individuais. A até 35 m, ou o guardião para todos, e uma vez por jogo (conjunto `paid`).
  - **Envio do estado:** passou a contar no relógio real, com reforço a cada 0,7 s. Antes contava no tempo do jogo, e quadros lentos deixavam o jogo calado e faziam o dono trocar.
  - Limite do relé subiu para 80 mensagens por segundo.
  - **QA técnico:**

    | Teste | Resultado |
    |---|---|
    | Regras do relé | 11/11 |
    | Parte 1, com dono real de 5 s | 22/22 |
    | Parte 2, por classe, troca no meio da luta, guardas e guardião | 20/20 |
    | Domador seguidor | 6/6 |
    | 6 duplas visuais | 48/48 |
    | Regressão solo | sem erros |
    | tsc e build | ok |

    - Neste PC (SwiftShader, sem GPU), dois navegadores lutando chegam a ficar 6 a 11 s sem desenhar. Por isso os testes de golpe por classe rodam com `COOP3D_STALE=60000`, e a troca de dono é testada à parte.
    - Uma bateria em sequência logo depois de religar o servidor falhou: os acertos não chegaram e uma criatura nova sumiu. A causa não foi isolada. Rodados de novo, cada um sozinho, e num rastreio passo a passo, passaram.
  - **Limites:**
    - missões continuam individuais.
  - **No site (29/11, Render em 29e28c0):** regras do relé 11/11; parte 1 com dois navegadores no Vercel 22/22.
  - **Aprovação humana:** pendente.
- 29/11, interface: barra de ação no estilo da referência do usuário (vida, poderes e poção juntos).
  - Antes, a vida ficava num canto, a energia no outro e os poderes eram texto no meio.
  - `main.ts`: `#dock` reúne o orbe de vida com a poção na borda, os quadrados dos poderes e a XP no meio, e o orbe de energia.
    - `skillBar()` monta os quadrados uma vez por classe, elemento ou fera e só atualiza a recarga (`--cd`).
    - Ícones SVG em `ICONS`.
    - Os botões de toque ganharam ícone e recarga.
  - `style.css`:
    - no toque, os orbes e a poção ficam juntos à esquerda e a XP numa linha embaixo;
    - corrigido um seletor que mostrava os botões "Falar" e de elemento fora de hora.
  - **QA técnico:**
    - capturas das 4 classes no PC, no celular deitado e no celular em pé;
    - recarga visível;
    - poção clicada e tocada;
    - elemento trocado no teclado e no toque;
    - "Falar" perto e longe da Nara;
    - regressão de equipamento;
    - build.
  - **Aprovação humana:** pendente.
- 29/11, correção: os pés sumiam com a roupa de Tripulação (relato do usuário).
  - `outfitfleet0` acaba no tornozelo e não tem sapato.
  - O `updateCover` usa a máscara de `outfitbasic0`, que esconde o pé.
  - `outfit.ts` (`specOf`): a Tripulação ganha as botas da classe enquanto não houver botas vestidas.
  - **QA técnico:** ponto mais baixo medido antes (roupa a 0,13 m, sem pé) e depois (botas a −0,04 m, igual ao Básico); fotos de lado, de frente e correndo; build.
  - **Aprovação humana:** pendente.
- 29/11, portais: só quando a jornada pede (pedido do usuário, que achava o anel de pedra feio e fácil de atravessar sem terminar nada).
  - `world.ts`: `portal()` virou selo no chão, feixe e três cristais, escondido por padrão; `show(dir,on)` desenha ou apaga, e `isOpen(dir)` diz se ele está aberto. Saiu o `seal()` (portal selado cinza).
  - `main.ts`: `wantPortals()` abre o portal para onde a seta aponta (`guideTarget().dir`), se a região estiver liberada, com som e aviso; ele fica aberto até trocar de região. `sealPortals()` zera tudo na chegada; `?livre` abre todos.
  - Só portal aberto leva a outra região.
  - **QA técnico:** fluxo de personagem novo (`portal-flow.mjs`) 12/12, fotos e build.
  - **Aprovação humana:** pendente.
- 29/11, celular: sem zoom e segurar para atacar (pedido do usuário: tocar repetido no Atacar dava zoom; quer segurar como no mouse).
  - `3d.html`: `maximum-scale=1,user-scalable=no`.
  - `style.css`: `touch-action:manipulation` na página (as janelas continuam rolando) e `touch-action:none` no HUD e nos botões, sem seleção nem menu de toque longo.
  - `main.ts`:
    - `touchstart` com `preventDefault` (`passive:false`) nos botões;
    - `dblclick` e `gesturestart` bloqueados;
    - `atkHold` guarda o dedo no Atacar, e o `tick` repete `autoAim()` + `tryAttack()` enquanto ele estiver lá.
  - **QA técnico:** `touch-hold.mjs` 14/14 (Guerreiro e Caçador, toque via CDP); regressão `hud-click.mjs`; build.
  - **Limite:** o Safari do iPhone ignora parte das travas de zoom; testar lá.
  - **Aprovação humana:** pendente.
- 29/11, Guerreiro: Carga cinética na hora (pedido do usuário: ele luta colado nos bichos, cada golpe levado cortava a carga e ele não pode se afastar para carregar).
  - `main.ts`:
    - `skillDown` do Guerreiro chama `twistSlash()` na hora, com o nível 1 (o máximo de antes: raio 3,9, 1 s, (50+60)/4 por toque) e recarga de 3,2 s; o `skillUp` ficou vazio;
    - o redemoinho ignora o tropeço e o próprio golpe em andamento;
    - durante o giro, `damage()` tira vida sem tropeço, empurrão ou animação de dano;
    - o HUD passou a atualizar no relógio real (`raw`).
  - Texto da ajuda e dica da classe atualizados.
  - **QA técnico:** `warrior-q.mjs` 12/12 (tecla, botão direito e toque, cercado e depois de apanhar); `touch-hold.mjs` 14/14; `hud-click.mjs`; build.
  - **Limite:** força máxima sempre deixa o Guerreiro mais forte; avaliar o equilíbrio no playtest.
  - **Aprovação humana:** pendente.
- 29/11, classes com identidade própria (pedido do usuário). As proporções do 2D deixam de valer aqui.
  - `classes.ts`: `crit` {chance, mult} e `closeTaken`.
    - Guerreiro: vida 180, defesa 0,35, golpe 22, crítico 5% ×1,5.
    - Caçador: crítico 25% ×2, +35% de dano de perto.
    - Astral: crítico 8% ×1,5.
    - Domador: vida 72, defesa −0,15, crítico 5% ×1,5.
  - `creatures.ts`:
    - `damagePlayer(d,from,close)` marca mordida, varrida, investida e pancada como golpes de perto;
    - `hit()` aplica o crítico só nos golpes do próprio jogo (nunca nos silenciosos, como a queimadura) e mostra "!" em amarelo;
    - na sala, o seguidor manda o dano já com o crítico.
  - `main.ts`: o redemoinho do Guerreiro passa a (40+40)/4 = 20 por toque; o card do criador mostra os números; o gancho de teste `hurt(d,close)`.
  - **QA técnico:** `roles.mjs` 6/6, `warrior-q.mjs` 12/12, regressão de equipamento, build.
  - **Aberto:** o Domador frágil sofre porque os bichos o caçam direto. Possível próximo passo: a fera chamar a atenção dos bichos, ganhando vida própria (já previsto no HANDOFF).
  - **Aprovação humana:** pendente.
- 29/11, Domador: a fera chama a atenção e tem vida própria (pedido do usuário, junto com o Domador de papel).
  - `pets.ts`: `hp` (120 / 200 / 90) e `guard` (Broto 0,3).
  - `creatures.ts`:
    - `Ctx.beast()`/`hurtBeast()`; `strike()` aplica cada golpe e tiro no herói e na fera, cada um se estiver dentro;
    - `prey(from,c)` recebe a criatura, e `taunt` diz até quando a mordida da fera a segura.
  - `main.ts`:
    - `preyFor` mira a fera se ela é a mais perto ou mordeu há menos de 4 s (até 14 m);
    - `Pet`: `hpMax` (curva de vida do herói, sem o equipamento), `hurt`, `fall` (12 s, `PET_DOWN`), `rise` (60%), recuperação de 4%/s depois de 5 s sem apanhar e `restore()` ao entrar e trocar de região;
    - barra verde `#petbar`;
    - o comando não gasta com a fera caída;
    - a fera caída não vai no estado da sala e some para os outros.
  - **QA técnico:** `beast.mjs` 28/28; Domador seguidor na sala (`sprint-coop-tamer.mjs`) 6/6, com o dono fixo; build.
  - **Causa achada da falha "sem causa" das criaturas compartilhadas:** o herói do teste morria entre um passo e outro (o jogo segue rodando sozinho enquanto o outro navegador trava), e o `__d3.safe()` devolvia a vida sem levantá-lo. Agora o `safe()` também o levanta (só gancho de teste).
  - **Limite:** na sala, o dono das criaturas não vê a fera dos outros.
  - **Aprovação humana:** pendente.
- 03/12, acampamento de vitrine, etapa 1: estilo estilizado pintado, escolhido pelo usuário. Só liga com `?estilo=pintado`.
  - **Pacote:** Stylized Nature MegaKit da Quaternius (CC0; versão grátis com 68 dos 116 modelos). 44 modelos vão num só `nature/nature-kit.glb` de 3,3 MB, montado por `scripts/asset-tools/3d-new/stylized-kit/` (texturas WebP de 1024/512 px e geometria meshopt).
  - `world.ts`:
    - `PAINTED`;
    - tipos `p_*` em `SRC`, com `pick` (os modelos do kit pelo nome) e `own` (sem tingimento);
    - variantes guardadas por tipo, porque vários tipos usam o mesmo arquivo;
    - `GLTFLoader` com `MeshoptDecoder`;
    - `floatGeometry()` volta a geometria comprimida para números decimais antes de mover os modelos (sem isso eles saíam em cacos);
    - as cores por vértice do kit são máscaras de vento e ficam desligadas (a grama saía preta);
    - chão pintado num canvas de 1024 px sobre o disco inteiro;
    - céu e luz mais claros, névoa 0,0035.
  - **QA técnico:** fotos do atual e do pintado, desempenho igual, regressões de equipamento e portais, build.
  - **Próximas etapas do acampamento:**
    1. estruturas (nave, tendas, caixas) no mesmo estilo;
    2. relevo do chão;
    3. layout fora do código;
    4. luz calculada no Blender e acabamento, no notebook com RTX.
  - **Aprovação humana:** pendente.
- 03/12, acampamento de vitrine, etapa 1b: retorno do usuário ("o piso parece respingo de tinta"; "não sei como vai ficar depois do acabamento").
  - **Chão:** material próprio (`paintedGround`). A cor vem do shader (grama em fbm de várias escalas), e o canvas virou só a máscara da terra. A borda tem limiar com ruído e contorno escuro; a terra tem partes gastas, grãos e tufos. Clareira menor e trilhas mais finas.
  - **Céu e folhagem:** céu em degradê (`sky`, segue o herói, dentro dos 200 m da câmera); variação de tom por instância nos modelos do kit.
  - **`?acabamento`:**
    - GTAO sem os efeitos transparentes (antes saíam quadrados escuros);
    - sombra de 4096 px, 1100 tufos de grama e resolução 2× sem o `adapt()`.
  - **Correção do que dissemos antes:** a imagem por software sai igual à da GPU; falta só velocidade. Fotos paradas de acabamento são possíveis no PC antigo.
  - **Lição:** neste estilo, o acabamento técnico (oclusão, sombra, resolução) muda pouco. O salto vem da arte: estruturas no estilo, vento e luz na folhagem, relevo, composição e cor. A luz calculada no Blender deixa de ser prioridade.
  - **Aprovação humana:** pendente.
- 03/12, acampamento de vitrine, etapa 2: estruturas no estilo pintado (só com `?estilo=pintado`).
  - `artstyle.ts` guarda as chaves `PAINTED`/`FINISH` (o `world.ts` reexporta).
  - `camp.ts`: em modo pintado, o `hullMat` troca o metal gasto por painéis largos pintados (`paintedPanels`), a cor pela paleta `PAINT` e o tecido por uma lona pintada. O `paintRamp` escurece perto do chão e clareia no alto, no espaço do mundo. Sem brilho metálico; as luzes acesas continuam como eram.
  - `world.ts`: contorno `ink()` marrom-escuro (`#2b241c`) na nave, nas tendas, nas caixas, nos barris, no arco e nos postes.
  - **QA técnico:** fotos (o casco estourava com o brilho e foi escurecido), regressões de portais e de cliques do HUD, build.
  - **Ainda destoa:** os humanos realistas (herói e pessoas da base).
  - **Próxima etapa:** relevo do chão e layout fora do código.
  - **Aprovação humana:** etapas 1 e 2 aprovadas em 03/12 ("gostei bastante"). O `?acabamento=1` ficou "impossível de jogar".
- 03/12, acabamento jogável (pedido do usuário, antes do relevo): `?acabamento=jogavel`.
  - Mesmo visual do `?acabamento=1` (que continua como modo foto, sem redução). Começa em resolução 2x e desce um recurso por vez quando o quadro passa de 1/40 s: resolução até 1x, depois sem oclusão (GTAO), depois sombra 2K, depois os degraus normais.
  - Placa fraca demais (8 quadros seguidos abaixo de 12 fps, pelo tempo real do quadro): corta oclusão e resolução de uma vez.
  - `world.finishStep(n)`, gancho `__d3.finish(passo, resolução)`. O jogo sem parâmetro não muda.
  - **QA técnico (headless, 1920×1080, acampamento):** a oclusão é o recurso mais caro (2x: 47–63 fps com ela, cerca de 118 sem); sombra 4K → 2K quase não muda. RTX 5060 (Chrome em Vulkan): estabiliza em 1,5x com oclusão, 43–80 fps. Intel integrada: o modo foto roda a 3,8 fps (provável causa do playtest); o jogável chega a cerca de 53 fps em 15 s, no modo leve. Regressões de portais e de cliques do HUD, typecheck e build.
  - **Aprovação humana:** aprovado em 03/12 ("ficou liso").
- 04/12, acampamento de vitrine, relevo (moldura): escolha do usuário entre moldura e relevo jogável. Só com `?estilo=pintado`/`?acabamento`.
  - `world.heightAt(x,z)`: 0 até ARENA+2 (o jogo assume y=0); fora disso, encosta de 12 m até 6–11 m de altura, com ondulação por ângulo e subida leve até a borda.
  - Chão do acampamento pintado em anéis (`hillGeo`, 160 setores, denso de 42 a 56 m); as outras regiões continuam no disco plano (`flatGeo`).
  - Modelos instanciados assentam na altura do terreno. Floresta nas encostas com semente própria (`rng(907)`): 170 árvores, 60 arbustos, 24 pedras; o layout interno não muda.
  - **QA técnico:** fotos amplas (vale cercado de colinas com floresta) e da câmera de jogo nas bordas norte, leste e sul; sem erros de página; regressões de portais e de cliques do HUD, typecheck e build.
  - **Limite:** a câmera de jogo mostra cerca de 12 m em volta do herói, que não passa de uns 36 m do centro. Jogando, a moldura quase não aparece; ela aparece em vistas mais abertas. O ganho na tela de jogo depende do relevo jogável.
  - **Aprovação humana:** o usuário "não viu diferença alguma" (04/12) e escolheu morros como obstáculo, em vez do relevo jogável.
- 04/12, acampamento de vitrine, relevo (morros como obstáculo). Só com `?estilo=pintado`/`?acabamento`.
  - 6 platôs (2,4–3,4 m, elipses de 5–7 m) entre o acampamento e a borda, e 4 barrancos alongados encostados na borda (a 36 m, a leste, oeste, nordeste e sudoeste), longe da estrada norte-sul e dos portais. Contorno ondulado, topo plano e encosta íngreme.
  - Malha própria por morro, com o material do chão pintado (a cor continua sem emenda), afundada 4 cm na borda. `heightAt` = maior valor entre `borderAt` (moldura) e os morros; os modelos assentam por ela.
  - Colisão: círculos sobrepostos ao longo do eixo maior, a 86% da meia largura. Herói, criaturas e fera param no pé; os ninhos (`makeHabitats`) e os pontos de coleta já desviam das colisões.
  - Em cima: 1–2 árvores pequenas (4–6 m; árvore inteira tapava a câmera), uma pedra e arbustos, com semente própria (`rng(613)`).
  - Shader do chão pintado: inclinação pela derivada da posição. Encosta íngreme vira barranco de terra em camadas, o topo clareia e o pé escurece. O chão plano não muda.
  - **QA técnico (Intel em Vulkan, 1280×720):** fotos da câmera de jogo ao lado de cinco morros e vista aberta; 6 ninhos gerados; o herói andando contra 4 morros e 2 barrancos para no pé, sem afundar (y=0); render cerca de 11 ms; sem erros de página; regressões de portais e de cliques do HUD (0 falhas), typecheck e build.
  - **Limites:** projéteis e efeitos passam através dos morros (não há linha de visada); criaturas perseguindo em volta de um morro não foram testadas. Na borda leste, uma árvore antiga da faixa externa ainda tapa a câmera (já existia).
  - **Aprovação humana:** aprovado em 04/12 ("gostei, aprovado").
- 04/12, acampamento de vitrine, layout fora do código: editor dentro do jogo (escolha do usuário, contra arquivo editado à mão ou Blender).
  - `src/three/layouts/camp.json` (um item por linha, `layout-format.ts`) guarda nave, tendas, fogueira, cercado, arco, caixas, barris, holofotes, morros e 94 árvores, pedras, rochas e arbustos. Foi gerado do sorteio anterior, então o lugar começa igual. Grama, flores, samambaias, cogumelos, seixos, trilha de pedras e a floresta das colinas continuam sorteados.
  - `layout.ts` (`LAYOUT`, `propCollider`) e `camp.ts` (`applyLayout`, só com `PAINTED`). Os NPCs (`missions.ts`) leem o `CAMP` já com o layout. O jogo padrão continua com o `CAMP` do código.
  - `world.ts`: as árvores e pedras vêm do layout, com colisão por tipo; os enfeites de cada morro têm semente própria (`rng(613+i*101)`) e andam com ele. A terra batida (`drawMask`) e a fogueira se refazem a cada reconstrução.
  - `editor.ts` (`3d.html?editor`, implica o estilo pintado): vista de cima com zoom e vista da câmera de jogo; arrastar move; Girar, Maior/Menor, Mais alto/baixo e Mais comprido/curto (morros); Duplicar, Apagar; paleta para adicionar; Desfazer (Ctrl+Z); círculos vermelhos mostram os ninhos, que se recalculam sozinhos. Salvar manda para o Vite (`vite.config.ts`, rota `/__layout/camp`, só no servidor de desenvolvimento), que grava o JSON e recarrega a página na mesma vista. Sem o Vite, baixa o `camp.json`.
  - **QA técnico (Intel em Vulkan):** `editor-check.mjs` 13/13: abre sem herói e HUD; arrasta a fogueira com o mouse; botões e Ctrl+Z; adiciona e apaga; Salvar grava o arquivo, recarrega no layout salvo e o jogo pintado o usa (arquivo restaurado no fim). `camp-mounds.mjs`: 6 ninhos, colisões iguais, sem erros. Portais, HUD (0 falhas) e build.
  - **Mudança visível sem edição:** a grama, as flores e os enfeites em cima dos morros mudaram de lugar (outro sorteio); árvores, pedras, estruturas e morros ficaram onde estavam.
  - **Limites:** NPCs só mudam de lugar depois de salvar (a página recarrega); de cima, a nave e as tendas aparecem estouradas de brilho (o brilho pintado sobe com a altura e o bloom pega); só o acampamento tem layout.
  - **Primeiro layout do usuário (04/12), salvo pelo editor:** tirou o morro a oeste da nave, pôs um morro ao sul, a oeste da Oficina e junto à estrada, e apagou uma árvore retorcida e uma rocha grande ao norte. QA: 6 ninhos, sem erros, e o herói anda pela estrada sul ao lado do morro novo sem ser barrado.
  - **Aprovação humana:** aprovado em 04/12 (o usuário arrumou, salvou e mandou seguir para o acabamento).
- 04/12, ferramentas externas: avaliação de uma lista de 20 repositórios em `docs/3d-new/FERRAMENTAS-EXTERNAS.md`. MCP for Blender fica para a etapa dos humanos (não instalado); ACE-Step anotado para a trilha; Three.js Game Skills usado só como referência para o vento.
- 04/12, acampamento de vitrine, acabamento 1: vento, pólen e folhas caindo (só no estilo pintado).
  - `world.ts`, `windMat`: cópia do material do kit com o vértice inclinado pelo vento (`onBeforeCompile`, `#ifdef USE_INSTANCING`). A base fica parada e a inclinação cresce com a altura em metros (`.1·h/(1+.25·h)`: cerca de 4 cm na grama e 25 cm na copa). Cada planta tem uma fase própria pela posição, e rajadas cruzam o campo como ondas lentas. Uma direção só (`WIND_DIR`) para plantas, pólen e folhas. Vale para árvores, pinheiros, retorcidas, secas, arbustos, grama, samambaias, plantas, flores e trevos; pedras, seixos, cogumelos e trilha ficam parados. A sombra continua parada.
  - Pólen: 260 pontos redondos e macios de luz quente (antes eram quadradinhos), levados pelo vento.
  - Folhas: 46 folhas verdes, amarelas e ruivas, de 26 cm, caindo e girando perto do herói, que recomeçam do alto a favor do vento.
  - **QA técnico (Intel em Vulkan):** `camp-wind.mjs` compara duas fotos com 0,8 s de diferença no modo foto. Só grama, plantas, árvores, arbustos, pólen e folhas mudam; estruturas, pedras e chão ficam parados. Render na mesma faixa de antes (cerca de 14 ms com o ajuste automático); 8 programas de shader a mais. Sem erros de página; morros, ninhos e editor (0 falhas), portais, HUD (0 falhas) e build.
  - **Limites:** o balanço só se julga em movimento, e este PC (Intel) não mostra isso tão liso quanto a RTX. A sombra das plantas não balança. O jogo padrão não muda.
  - **Aprovação humana:** aprovado em 04/12.
- 04/12, acampamento de vitrine, acabamento 2: luz e cor (só no acampamento pintado).
  - Antes: imagem clara e lavada (luz média 148–168 de 255), toldos das tendas estourados em branco puro (5,9% da tela perto da fogueira), sombras fracas e grama verde-limão uniforme.
  - `world.ts`, `setBiome`: sol mais baixo e mais quente (`sunOff` −17, 20, 12, cerca de 42° em vez de 56°; `#ffe2b4`, 3,4) e céu mais fraco e mais azul (hemisfério `#c4dcf4`/`#5c6a34`, 1,05; reflexo do ambiente 0,4). Sombras mais longas, frias e fundas.
  - Bloom: limiar 1,6 no acampamento pintado (0,8 no resto), para brilhar só o que emite luz (fogueira, holofotes), e não o tecido ao sol. Isso resolve o estouro da nave e das tendas vistas de cima, anotado no editor.
  - Tratamento final (`GRADE`, `paint`): sombra puxada para o azul, luz para o quente e um pouco mais de contraste em torno do cinza médio. Antes da curva de tom.
  - Chão: grama de oliva fresco a amarelado, com manchas de 6 m e 20 m, para não ficar um verde só.
  - **QA técnico (Intel em Vulkan):** `camp-light.mjs` tira fotos da câmera de jogo na fogueira, nas tendas e no campo, e uma ampla, com números de brilho. Modo foto: luz média 121–135, estouro 0,1% em todas (antes até 5,9%), saturação 0,41–0,50. Modo de jogo: luz 131–146, estouro até 0,6%. Render igual (cerca de 20 ms no modo foto). Sem erros de página; vento (só a folhagem se mexe), portais e HUD (0 falhas), build. O jogo padrão e as outras regiões mantêm a luz, o bloom e o tratamento de antes.
  - **Limites:** só o acampamento pintado tem essa luz; as outras regiões recebem a sua quando forem feitas. A área das tendas fica um pouco mais escura que o resto.
  - **Aprovação humana:** aprovado em 04/12.
- 04/12, acampamento de vitrine, acabamento 3: limite no celular.
  - Medida (`camp-phone.mjs`, celular deitado 844×390 simulado, mesma resolução 1× e sombra ligada nos dois): antes, o pintado custava como o acampamento atual (fogueira: 581 chamadas com sombra e 340 sem; atual 517 e 277; cerca de 1,3 milhão de triângulos com sombra nos dois).
  - De onde vem o custo: pessoas (herói, base e colonos, cerca de 145 chamadas por quadro e 160 mil triângulos só nos corpos MPFB), troncos do kit (2 a 4,5 mil triângulos cada), estruturas montadas peça por peça com contorno, e a sombra, que desenha quase tudo de novo.
  - `world.ts`, `mergeCamp` (vale para todo o acampamento pintado, PC também): nave, tendas, caixas, barris, holofotes, cercado, fogueira e os contornos viram uma malha por material. A imagem não muda (os números de luz e cor saem idênticos). Ficam de fora o que é transparente ou aditivo (brilhos, mapa holográfico, letreiros) e peças espelhadas.
  - Só no celular (`PHONE` em `artstyle.ts`: ponteiro grosso, ou `?celular` no computador): grama 240 em vez de 420; grama, samambaias e plantas sem projetar sombra; floresta além da borda com 60% das árvores e arbustos; contorno das estruturas mais grosso (`ink(..., w)`, 0,005 em vez de 0,0032), porque a 1× numa tela densa ele virava pontilhado. Bloom já era desligado.
  - Testado e desfeito: limitar a duas variantes de planta por tipo quase não mudou as chamadas e aumentou os triângulos.
  - **QA técnico (Intel em Vulkan, celular simulado):** fogueira 413 chamadas com sombra e 244 sem (antes 581/340; atual 517/277); triângulos com sombra 1,06 milhão (antes 1,32 milhão); render 9,2 ms (antes 12). No PC, o modo foto caiu de cerca de 20 para 15,5 ms. Editor (0 falhas, `camp.json` restaurado), morros e colisão, portais, HUD e toque (0 falhas), build, sem erros de página.
  - **Limites:** um celular de verdade não foi medido (a GPU não se simula); o custo maior que sobra são as pessoas, para a etapa dos humanos. O jogo continua desenhando a 1× no celular e só sobe para 1,25× se estiver folgado.
  - **Aprovação humana:** aprovado em 04/12. **Acampamento de vitrine fechado.**
- 04/12, próxima região combinada: **Profundezas do Guardião** (`domain`), com a mesma receita do acampamento e aprovação a cada etapa:
  1. natureza do kit e chão pintado: trocar carvalhos, abetos, olmos, tocos, troncos, galhos, samambaias e arbustos do Poly Haven (`setBiome`, ramo `domain`) por tipos `p_*`; floresta mais densa e fechada que a do acampamento; repintar a arena do Warden (12 pilares com runas a 22 m, círculo rúnico de 36 m, 24 pedras flutuantes em `domainArena`) no estilo, com contorno, sem mudar colisões, `keepOut` 24, ninhos (`avoid` r 25) e portais;
  2. relevo: morros e barrancos fora da arena;
  3. layout no editor: `layouts/domain.json`;
  4. vento, esporos e folhas;
  5. luz e cor: floresta funda e fresca, mas de dia;
  6. celular.
  - Pontos do código que hoje só valem para o acampamento e precisam virar por região: `relief`, `paintedGround`, `sky.visible` e luzes (`setBiome`, linhas ~181–190: luz, bloom, `GRADE.paint`, `sunOff`); o ramo pintado `id==='camp'&&PAINTED` (~202); `makeAir`/folhas (~690, `biome==='camp'`); o editor e o `layout.ts` (só `camp.json`; `vite.config.ts` aceita só o nome `camp`); `mergeCamp` serve de modelo para a arena.
- 05/12, Profundezas do Guardião, etapa 1: natureza do kit, chão pintado e arena (só com `?estilo=pintado`).
  - Kit regerado (`build-kit.mjs`, a partir do MegaKit em `.local/stylized-nature/x/glTF`): mais `TwistedTree_4/5`, `DeadTree_3/4/5` e `Mushroom_Laetiporus` (cogumelo de prateleira). Tipos novos `p_twisted2`, `p_dead2` e `p_shelf`; os tipos do acampamento continuam com os mesmos modelos. O arquivo foi de 3,3 para 4,3 MB.
  - `world.ts`: `PAINT_IDS` (acampamento e Profundezas) liga o estilo pintado por região: chão pintado, moldura de colinas, céu, luz, bloom, tratamento e ar (pólen e folhas).
  - Floresta: cerca de 73 árvores entre 27 m e a borda (folhosas, pinheiros, poucas retorcidas e secas), cogumelos de prateleira ao pé de parte delas, 40 arbustos, samambaias, plantas, cogumelos, trevos, flores e seixos; grama só fora da arena; floresta além da borda com 240 árvores (semente própria).
  - Chão (`uForest` no shader do chão pintado): musgo mais escuro e frio, com manchas de folhas secas. A máscara das Profundezas desenha um anel de terra batida sob o anel rúnico do meio e trilhas para os dois portais.
  - Arena (`paintedArena`): os 12 obeliscos viraram monolitos de seis faces, afinando para cima, com pedra gasta, musgo no pé e nas faces de cima, três anéis de runa ciano e contorno; 14 pedras flutuantes menores e mais altas, com musgo. Tudo junto por material (`mergeStatic`, antes `mergeCamp`). O círculo rúnico do chão ficou com metade da força no pintado (`runeCircle(dim)`), porque inteiro parecia neon. Mesmos lugares e colisões; ninhos e portais não mudam.
  - **QA técnico (Intel em Vulkan):** `region-style.mjs` fotografa o visual atual e o pintado (centro, pilares, mata, portal, vista ampla e lateral). Pintado: 151 chamadas e 428 mil triângulos, contra 325 e 879 mil no atual. As Profundezas atuais e o acampamento pintado não mudaram (mesmos números de render e de luz). Portais, HUD, editor e toque com 0 falhas; build; sem erros de página.
  - **Limites:** luz e cor ainda são as do acampamento (etapa 5); relevo dentro da floresta (etapa 2) e layout no editor (etapa 3) ainda não. O vento, o pólen e as folhas já valem aqui porque vêm do kit; os esporos próprios ficam para a etapa 4. O kit maior também pesa no acampamento (+1 MB de download).
  - **Aprovação humana:** aprovado em 07/12 ("gostei").
- 07/12, câmera orbital como no World of Warcraft (pedido do usuário; vale para o jogo todo, PC e celular). Começa exatamente na vista antiga (10,5 m acima e 8,6 m ao sul do herói) e só muda quando o jogador mexe.
  - `main.ts`: giro em volta do herói, inclinação (cerca de 22° a 78°) e distância (0,35 a 1,5 da antiga, de por cima do ombro até bem alto). A escolha fica salva no aparelho (`dante3d.cam`); **Home** ou Opções > "Câmera padrão" voltam ao padrão.
  - Andar é em relação à câmera: W, setas, joystick e o arraste de mira da habilidade no celular giram junto (`toView`). A mira do mouse já seguia a câmera.
  - PC (escolha do usuário: botão direito arrastando): **arrastar com o direito** gira (para os lados) e inclina (para cima e para baixo), sem soltar nada; **clique no direito** solta a habilidade ao soltar o botão (antes saía ao apertar; como não existe mais carga segurada, nada se perde). Roda do mouse aproxima e afasta.
  - Celular: **dois dedos** na área do jogo, pinça aproxima e afasta e arrastar gira e inclina. Só começa quando os dedos se mexem, para um toque perdido não parar a caminhada; um dedo continua andando.
  - Ajuda de controles atualizada. Gancho de QA `__d3.orbit(giro, inclinação, zoom)`.
  - **QA técnico:** `camera-orbit.mjs`, 12 verificações e 0 falhas: câmera padrão igual à antiga, clique direito solta a habilidade, arrastar gira, inclina e não solta, W anda para frente na tela com a câmera girada, limites da roda, memória ao recarregar, Home, pinça, giro com dois dedos e caminhada com um dedo. `warrior-q` atualizado para o clique (0 falhas), HUD, toque e portais com 0 falhas, build, sem erros de página. Fotos de perto, de longe, girada e no horizonte (acampamento e Fratura atuais e Profundezas pintadas): a neblina esconde a borda do mundo.
  - **Limites:** com a câmera baixa, uma árvore entre a câmera e o herói pode tapar a visão (dá para deixar transparente o que fica na frente, depois). Com a câmera baixa e longe, a sombra só cobre uns 22 m em volta do herói e aparece mais coisa na tela, que pesa mais. O minimapa continua com o norte para cima.
  - **Aprovação humana:** aprovada em 08/12 ("Aprovada, segue").
- 08/12, Profundezas do Guardião, etapa 2: relevo (só com `?estilo=pintado`).
  - `world.ts`: `DOMAIN_MOUNDS`, seis morros e cristas compridas na mata de fora (33–39 m do centro), acompanhando a curva da arena e longe das duas trilhas dos portais. A faixa de 26–31 m fica livre para os ninhos.
  - `paintedMounds(place, morros, floresta)` agora serve às duas regiões. Nas Profundezas, cada morro ganha 3 samambaias e 2 cogumelos de prateleira nas encostas, além das árvores pequenas, da pedra e dos arbustos de cima. As árvores grandes do anel pulam os morros, porque uma árvore inteira em cima de um morro de 3 m tapava a câmera.
  - Morros são obstáculos (colisão pelo relevo, como no acampamento). Ficam fixos no código por enquanto; vão para `layouts/domain.json` na etapa 3.
  - **QA técnico (Intel em Vulkan):** `domain-mounds.mjs` fotografa a câmera de jogo ao lado de cada morro, uma vista de cima e uma lateral. Os 8 ninhos continuam 8; o herói andando contra 4 morros para no pé (3,5–4,7 m do centro), sem subir. Na vista padrão de `region-style`: 152 chamadas e 465 mil triângulos (antes 151 e 428 mil). As Profundezas atuais (336 chamadas) e o acampamento pintado (mesma luz) não mudaram. Portais, HUD, toque e editor com 0 falhas; build; sem erros de página.
  - **Limites:** projéteis passam através dos morros, como no acampamento. Os morros só aparecem na mata de fora, então numa luta perto da arena quase não se veem.
  - **Aprovação humana:** aprovada em 08/12 ("boa continua").
- 08/12, Profundezas do Guardião, etapa 3: layout no editor (`3d.html?editor=domain`).
  - `layouts/domain.json`: os 6 morros e os 101 adereços que o código sorteava em volta da arena (58 árvores, 16 pedras, 22 cogumelos de prateleira junto das árvores e 5 arvorezinhas), extraídos do jogo com as posições exatas. A arena (pilares, círculo rúnico, pedras flutuantes), as plantas, a grama e a floresta além da borda continuam no código.
  - Para nada mudar de lugar, o sorteio que vem depois (plantas, grama e alturas dos pilares) continua do mesmo ponto da sequência (`rngAt(seed, 607)`). As pedras das Profundezas bloqueiam a partir do tamanho 1,4, como antes (`propCollider(p, rockMin)`).
  - `layout.ts`: `RegionLayout` (morros e adereços), `DOMAIN` e `LAYOUTS`; `setLayout(alvo, layout)`. `editor.ts` recebe a região: título, paleta (com retorcida 2, seca 2 e cogumelo; sem caixas, barris e holofotes), câmera salva por região e um círculo azul a 24 m marcando a arena do Warden. Salvar grava `domain.json` (`vite.config.ts` aceita `camp` e `domain`). `main.ts`: `?editor=domain` entra nas Profundezas sem criaturas.
  - **QA técnico (Intel em Vulkan):** `editor-domain.mjs`, 11 verificações e 0 falhas: abre nas Profundezas sem criaturas nem herói, 107 itens, paleta própria, arrastar move o morro, girar e Ctrl+Z, adicionar e apagar cogumelo, salvar grava `domain.json` sem tocar no `camp.json`, recarrega no layout salvo e o jogo pintado lê o arquivo (restaurado no fim). Profundezas pintadas iguais a antes: 152 chamadas e 465.153 triângulos (idênticos) e fotos com as mesmas plantas, pedras e árvores (mudam só a criatura e o vento).
  - **Limites:** mover um morro não tira as árvores que estiverem em cima dele (antes o código pulava); o editor mostra isso e dá para apagar ou mover a árvore. Os pilares e as pedras flutuantes da arena não se movem no editor.
  - **Aprovação humana:** aprovada em 08/12, sem mudanças ("não precisa alterar nada pode seguir").
- 08/12, Profundezas do Guardião, etapa 4: vento, esporos e folhas (só com `?estilo=pintado`).
  - O vento nas árvores, arbustos, samambaias e grama já valia desde a etapa 1 (vem do kit) e não mudou.
  - `world.ts`: `AIR`, o ar pintado por região. O acampamento mantém exatamente os valores de antes (pólen dourado, 46 folhas). Nas Profundezas: 320 esporos claros e esverdeados, menores que o pólen, subindo devagar do musgo e pouco levados pelo vento; 64 folhas em tons de mata (verde-escuro, ocre e marrom), caindo mais devagar e menos empurradas pelo vento sob as copas, que ficam de 2 a 6 s deitadas no chão (encolhendo no último meio segundo) antes de voltar a cair.
  - Os esporos começaram com tamanho 0,13 e quase não apareciam contra a grama clara; ficaram com 0,18 e opacidade 0,85.
  - **QA técnico (Intel em Vulkan):** `domain-air.mjs`: 320 esporos, 64 folhas com parte deitada no chão (6 de 64 na hora da medida), mapas do que muda em 0,8 s na câmera de jogo, rasante e aberta (árvores, grama, folhas e esporos; estruturas e chão parados), 141 chamadas, sem erros de página. Acampamento pintado (`camp-wind.mjs`) com o mesmo movimento de antes. Profundezas atuais iguais (325 chamadas). Portais, HUD e toque com 0 falhas; build.
  - **Limites:** os esporos ficam discretos com a luz de agora; a luz da floresta (etapa 5) deve deixá-los mais visíveis na sombra. No celular, as folhas e os esporos ainda não foram reduzidos (etapa 6).
  - **Aprovação humana:** aprovada em 08/12 ("gostei, aprovado").
- 08/12, Profundezas do Guardião, etapa 5: luz e cor (só com `?estilo=pintado`).
  - `setBiome`: as Profundezas pintadas têm luz própria. Neblina azul-esverdeada mais densa entre os troncos (`#a7c4bf`, 0,0085 contra 0,0035), luz do céu mais fraca e fria (0,9), chão do hemisfério mais escuro, sol um pouco mais pálido (3,1) e reflexos de ambiente mais fracos. O céu pintado recebe as cores por uniforme (`skyU`): mais enevoado e verde-azulado nas Profundezas, igual ao de antes no acampamento.
  - Tratamento de cor (`GRADE`, `paint` = 2 nas Profundezas): sombra mais funda e azul-esverdeada, um pouco menos de saturação no verde, luz quente onde o sol entra, contraste mais firme e moldura um pouco mais escura.
  - Chão: musgo um pouco mais escuro e frio, e uma sombra salpicada de copa no chão da mata a partir de 22–30 m do centro. A clareira da arena fica ao sol.
  - `lightShafts`: 11 fachos de sol entre as copas (15–39 m, fora das trilhas dos portais), meio inclinados para o lado do sol, mais fortes embaixo e no meio, com poeira lenta. Uma malha só, aditiva, com semente própria. Inclinados como o sol, viravam riscos compridos na câmera de jogo; a primeira força (0,075) não aparecia.
  - **QA técnico (Intel em Vulkan):** `domain-light.mjs` (arena, pilares, mata, morro, portal, vista aberta e rasante, antes e depois). Luz média: arena 108 → 95, mata 95 → 77, morro 104 → 86, portal 127 → 100, aberta 116 → 114; estouro no máximo 0,4%; render cerca de 5 ms. O acampamento pintado manteve exatamente a mesma luz (141/129/145/133); Profundezas atuais sem mudança. Ar, portais, HUD e toque com 0 falhas; build; sem erros de página.
  - **Limites:** a sombra salpicada é pintada no chão; a grama e as plantas da mata continuam com a luz normal. Os fachos se veem melhor na vista aberta e rasante; na câmera de jogo aparecem quando o herói passa perto de um. No celular, fachos, sombra e cor ainda não foram medidos (etapa 6).
  - **Aprovação humana:** aprovada em 11/12 ("aprovado, segue pra etapa 6").
- 11/12, Profundezas do Guardião, etapa 6: celular (só com `?estilo=pintado` e no celular ou com `?celular`; o modo foto não muda).
  - Medida antes (`domain-phone.mjs`, celular deitado 844×390 simulado, 1×, sombra ligada): as pintadas já tinham a grama e a floresta distante reduzidas, mas custavam mais que as atuais (arena 335 chamadas e 0,92 milhão de triângulos; morro 397 e 0,89; portal 337 e 0,70; atuais 316/0,93, 385/0,67, 239/0,63).
  - O que pesava (`domain-calls.mjs`, `domain-breakdown.mjs`): o cogumelo e o fungo de prateleira do kit têm cerca de 2.400 triângulos cada (51 fungos nos troncos), mais que muitas árvores; o passe de sombra fazia mais da metade das chamadas.
  - `LITE` em `world.ts` (= `PHONE` e sem modo foto), só nas Profundezas:
    - cogumelos e fungos com a malha simplificada para um terço (`SimplifyModifier`, carregado só no celular; cache próprio, o acampamento usa o kit inteiro);
    - metade dos cogumelos soltos, cortada depois de todo o sorteio (nada mais muda de lugar);
    - floresta além da borda com 45% (era 60%) e sem sombra (`far` na posição; lotes separados só no celular);
    - arbustos sem sombra; 7 fachos de luz em vez de 11 (os mesmos 7 primeiros); metade das folhas e esporos.
  - Testado e descartado: lotes de 80 m para a floresta distante (menos chamadas, mas a tela desenhava mais triângulos).
  - **QA técnico (Intel em Vulkan, celular simulado):** arena 299 chamadas com sombra e 138 sem, 0,68 milhão de triângulos (0,34 sem sombra); mata 254/119, 0,46; morro 366/182, 0,63; portal 270/130, 0,49; render de 5 a 8 ms. Agora iguais às atuais ou abaixo, salvo o portal (+31 chamadas, com 22% menos triângulos). Acampamento pintado no celular idêntico ao aprovado (fogueira 413/244, 1,06 milhão); luz das Profundezas no PC igual (diferença de 1 ponto, ar aleatório); portais, HUD, toque (0 falhas), build, sem erros de página.
  - **Limites:** um celular de verdade não foi medido. A árvore que tapa a câmera baixa continua (ideia futura). O que mais custa no celular segue sendo o passe de sombra e as pessoas (etapa dos humanos).
  - **Aprovação humana:** aprovada em 11/12 ("aprovado"). Profundezas pintadas fechadas (etapas 1 a 6).
- 11/12, Bacia do Siroco, etapa 1: natureza, chão e estruturas no estilo pintado (só com `?estilo=pintado`). Pedido: "pode começar o Siroco". Mesma receita das Profundezas, em seis etapas com aprovação entre elas.
  - `PAINT_IDS` agora inclui `dunes`: chão pintado, moldura de colinas, céu e acabamento do estilo. Luz e cor ainda são as do acampamento (etapa 5); só a luz que sobe do chão ficou cor de areia (`#8a6c46`), em vez do verde do acampamento.
  - Chão (`uDesert` no shader do chão pintado): areia quente em ondulações de vento, manchas cor de ferrugem e placas de barro seco com rachaduras em polígonos (`cells`, com um hash sem `sin`: o ruído antigo cortava as rachaduras em blocos retos). Trilhas batidas até os dois portais. As encostas das colinas da borda viraram arenito em camadas claras e ferrugem, e o alto delas é areia.
  - Natureza do kit, seca: tipos `d_*` em `world.ts`. Árvores mortas descoloridas, árvores retorcidas com copa verde-oliva (como acácias), arbustos e capim secos. Cores trocadas por `re` (recolorir mantendo a luz e a sombra da textura, também com o vento) e pedras com a textura de deserto do próprio kit (`map`, `nature/rocks-desert.webp`, CC0, crédito registrado). Rochedos na borda e, além dela, a bacia segue rala (semente própria).
  - O kit não tem plantas de deserto: `src/three/desert.ts` desenha cactos no estilo (colunares com braços, redondos com flores amarelas ou rosa, e palmas), com costelas, cor pintada nos vértices e contorno.
  - Estruturas: as seis costelas gigantes repintadas como ossos que afinam, com uma espinha contínua, pontas fechadas e algumas costelas quebradas, marfim em cima e manchadas de areia embaixo. A maior fica no ponto da missão "Examinar as nervuras da depressão" (13, −11): o herói entra sob o arco, e as costelas dos lados bloqueiam.
  - Colisões: árvores, pedras grandes, rochedos, cactos e costelas têm colisão; nenhuma fica nas trilhas dos portais. Ninhos e portais não mudam. As colinas internas (dunas) e o morro da missão "Registrar a encosta norte" ficam para a etapa 2.
  - `mergeStatic` mantém a cor dos vértices quando o material usa (cactos e ossos); nas outras regiões nada muda.
  - **QA técnico (Intel em Vulkan):** `region-style.mjs` (antes e depois: centro, pilares, mata, portal, vista ampla e lateral) e `dunes-ribs-shot.mjs`. Pintado: 141 chamadas e 0,40 milhão de triângulos, contra 315 e 0,54 no atual; com `?celular`, 120 e 0,31. `dunes-walk.mjs`: entra andando sob a costela da missão (a 0,3 m do ponto), as costelas do lado param o herói, as duas trilhas chegam retas até a boca dos portais. Acampamento e Profundezas pintados com a mesma luz de antes (diferença de 1 a 2 pontos, ar aleatório); portais, HUD, toque (0 falhas), build, sem erros de página.
  - **Limites:** a luz ainda é a do acampamento, por isso a areia parece estourada (etapa 5). O ar continua sendo a areia soprada antiga (etapa 4). Sem relevo interno (etapa 2), sem editor (etapa 3) e sem o ajuste de celular (etapa 6). O jogo padrão não muda.
  - **Aprovação humana:** pendente.
  - **Aprovação humana:** não aprovada em 11/12: "ficou muito desenhado, parece infantil". O usuário gostou de todos os outros ambientes, os pintados (acampamento e Profundezas) e os do visual atual, menos a Caldeira. O Siroco pintado fica parado atrás de `?estilo=pintado` e será refeito menos "desenhado" (sem contorno preto nas plantas e nos ossos, cores mais terrosas) quando entrar no mundo contínuo.
- 11/12, pedido do usuário: o mundo parece "um círculo fechado, como um ringue"; quer a continuidade do World of Warcraft e escolheu **mundo contínuo, sem portais**. Proposta em fases em [WORLD_PLAN.md](WORLD_PLAN.md), começando por um protótipo que liga o acampamento às Profundezas. Aguarda aprovação.
- 11/12, mundo contínuo, fase 0: acampamento e Profundezas ligados por uma trilha, sem portal (só com `?mundo`, que liga também o estilo pintado). Pedido: "pode começar a fase 0, segue o atlas atual ... vamos fazer um WOW adaptado ao nosso mundo". Plano em [WORLD_PLAN.md](WORLD_PLAN.md).
  - `src/three/worldmap.ts` (novo): zonas onde o Atlas as desenha (0,55 m por unidade do Atlas; Profundezas em 129, −165 do acampamento), trilha entre vizinhas da jornada (curva cúbica do portão norte de uma ao portão sul da outra, pontos a cada 2 m, 12 m de largura), `walkDist`/`walkBack` (terra andável), `rimAt` (as colinas nascem 2 m além da terra andável, como a borda antiga).
  - `world.ts`: `setBiome` separado em luz (`lookOf`/`applyLook`, os mesmos valores de antes) e conteúdo (`buildRegion`). Com `?mundo`, `buildWorld` monta as zonas ligadas uma vez, cada uma no seu grupo e nas suas coordenadas; `enter(id)` põe a zona na origem (origem flutuante) e devolve o deslocamento; colisores, fogueiras e montes de todas as zonas viram coordenadas da zona atual. O portal entre zonas ligadas não é criado; o chão onde ele ficava continua limpo, e nada alto fica na trilha (árvores altas a mais de 13 m do centro dela, para não tapar a câmera).
  - Chão: uma grade única (2 m; 3 m no celular) em coordenadas do mundo. O shader do chão pintado ganhou `uOrigin`, `uMaskBox` e até 4 zonas (`uZ`): musgo da floresta e deserto misturados pela distância. Em `?mundo` o ruído usa um hash inteiro (o de `sin` fazia blocos longe do centro, e um hash de ponto flutuante deixava uma emenda reta na borda da trilha). A máscara de terra batida cobre o mundo (2048 px; 1024 no celular) com a trilha gasta no meio.
  - Luz: céu, névoa, luz do céu e do sol, intensidade do ambiente e o acabamento (`paint` de 1 a 2, o shader agora mistura os dois) passam aos poucos de uma zona à outra; o ar (pólen, esporos e folhas) e o mapa de ambiente trocam no ponto de cruzamento.
  - Trilha: árvores do acampamento virando retorcidas e mortas perto da floresta, arbustos, samambaias e capim na margem, pedras, flores no lado do acampamento e cogumelos no da floresta (`trailFlora`, semente própria).
  - `main.ts`: `crossTo()` cruza quando o herói passa de 60% do peso da zona vizinha (volta só abaixo de 40%), recolhe os itens do chão, renova criaturas, locais de missão, marcadores e música, sem tela de carregamento. `portalTo` aponta "Trilha · <zona>" quando não há portal. `sealPortals` fecha a trilha para zona ainda não liberada (`lockTrail`).
  - **QA técnico (Intel em Vulkan):** `world-walk.mjs` atravessa andando acampamento → Profundezas (cruza em 24 s do portão) e volta, PC e `?celular`; a margem da trilha segura o herói nas quatro direções; `world-lock.mjs` (trilha fechada para na borda); `world-portal.mjs` (Profundezas → Siroco → Profundezas pelos portais, seletor de regiões). `world-cost.mjs`, câmera do jogo: PC acampamento 244 chamadas/0,88 M triângulos, Profundezas 143/0,52, trilha 126–141/0,42–0,66; celular acampamento 231/0,72 (separado 223/0,65), Profundezas 127/0,33 (122/0,31), trilha 99–114/0,27–0,30. Pintado antigo comparado com o commit anterior (`region-style.mjs` nas duas versões): só as criaturas mudam; `portal-flow`, `hud-click` e `touch-hold` passam; build ok.
  - **Limites:** as criaturas só existem na zona atual; coop sem tratamento de zona; a borda fora da trilha ainda é o anel de colinas; celular de verdade não medido. Música e efeitos sonoros: o usuário acha os de hoje "muito ruins"; fica para uma frente própria.
  - **Aprovação humana:** pendente.
  - 12/12, ajuste pedido pelo usuário ("como eu vou aprovar se não tem nada para ver"): abrindo `?mundo` o herói nascia no meio do acampamento de sempre, sem nada indicando a trilha. Agora há placas de madeira na boca da trilha em cada zona ("Profundezas →", "Acampamento →"), e `?mundo=trilha` faz o herói começar no portão norte do acampamento, com a placa e a trilha à vista. O link da biblioteca de testes usa esse início. `world-start.mjs` fotografa o início; `world-walk.mjs` passa no site publicado.
  - **Aprovação humana (12/12):** "a sensação de ringue foi embora". Não conseguiu testar a fundo: "tá muito lento". Medida no SwiftShader (sem placa): o mundo contínuo custa o mesmo que as regiões separadas (render ruidoso de 18 a 130 ms nas duas), mas a trilha desenha mais triângulos no PC (1,3 a 1,7 milhão contra cerca de 1,0). Falta saber o aparelho e se o modo pintado separado também fica lento nele.
  - 12/12, desempenho no PC antigo do usuário (é a máquina onde o agente roda: Celeron N5105, Intel UHD, D3D11). `real-fps.mjs` mede quadros por segundo de verdade em 1920×1080, andando. Antes: jogo padrão ~30 fps, pintado separado 10–18, `?mundo` 3–6 com travadas de vários segundos. `world-diag.mjs` (liga e desliga partes): o processador ficava ocioso; o peso era o shader do chão pintado.
    - O chão pintado calculava deserto (areia, barro rachado com 9 células), terra batida e barrancos em todo pixel, mesmo onde não aparecem. Agora cada parte só é calculada onde mostra (`if(de>0.)`, terra só perto da máscara, barranco só acima de 5 cm, sombra da copa só na floresta). O resultado é o mesmo: os pesos zero davam exatamente a cor de antes.
    - No `?mundo`: o hash inteiro custava um terço do quadro nesse vídeo. Trocado por uma tabela de ruído 256×256 lida com filtro (exata, sem emendas, um acesso por ruído). A mistura entre zonas foi para o vértice.
    - Depois: pintado separado 31–34 fps, `?mundo` 30–31 parado e andando, sem as travadas. As fotos da trilha não mudaram; `world-walk` (PC e celular), `world-portal` e build passam.
- 12/12, mundo contínuo, fase 1: sistema de zonas (pedido: "segue pro proximo passo"). Só com `?mundo`. O jogo padrão não muda de aparência. As travadas abaixo foram medidas no PC antigo (Intel UHD, D3D11), que é a máquina do agente.
  - **Zonas sob demanda** (`world.ts`): ficam carregadas a zona do herói e as vizinhas de trilha. Uma vizinha nova é montada em segundo plano, um passo por quadro: `buildRegion` virou o gerador `regionSteps`, e o acampamento virou `campSteps`. O sorteio segue a mesma ordem, então a zona sai igual. Ela fica fora da cena até os shaders estarem prontos (`warm`), e as criaturas dela são preparadas também. Uma zona que deixa de ser vizinha sai 20 s depois.
  - **Chão em blocos** de 60 m numa grade fixa do mundo, cada bloco com o seu pedaço da máscara de terra batida, montados um por quadro. Antes era uma grade única e uma máscara 2048 sobre o mundo inteiro, o que não cresce para as 11 zonas. A altura vem de `rimAt` e as normais da inclinação em volta, então os blocos se encontram sem emenda. Os texels da máscara caem na borda de cada bloco. Fotos da trilha iguais às da versão anterior.
  - **Travadas tiradas:**
    - Troca automática para a qualidade leve: travada de 5,7 s, agora 0,46 s. Os shaders da qualidade leve são compilados em segundo plano antes da troca (`goLow`).
    - O aquecimento de shaders na carga compilava a variante da tela. Mas o jogo desenha pela cadeia de pós-processamento, que usa outra, então o 1º quadro compilava tudo de novo. Agora compila a variante certa (`compileNow`). A 1ª visita caiu de 21,9 s para 16,4 s. Com o cache do Chrome, 7 a 8 s.
    - Esse 1º quadro (13 s na 1ª visita) acontecia com o jogo já na tela, congelado, sem que os testes vissem. Agora fica sob a tela de carga, com o aviso "Preparando os gráficos…".
    - A luz de ambiente compilava um shader novo a cada cruzamento, até 2,4 s esperando outros shaders. Agora mantém o material.
  - **QA técnico:**
    - `world-stream.mjs`, com 3 zonas (`&zonas=camp,domain,dunes`), na qualidade leve onde este PC fica, em tempo real. O pior quadro: Siroco carregando 172 ms, cruzando 99 ms, acampamento saindo 30 ms, voltando 178 ms. Carrega, descarrega e recarrega certo.
    - `real-cross.mjs`: trilha andada em tempo real, cruzamento sem travada.
    - `real-load.mjs`: carga com cache do Chrome mantido entre visitas.
    - `world-walk.mjs` (PC e celular), `world-portal`, `world-lock`, `portal-flow`, `hud-click`, `touch-hold`: sem falhas. Jogo padrão e pintado iguais ao site.
  - **Limites:**
    - Música e ar ainda trocam no cruzamento: a música com fade de 1,5 s; a frente de áudio vem separada.
    - As criaturas da zona vizinha só aparecem ao cruzar.
    - O Siroco no mundo é o antigo, só para testar a carga. A transição floresta → deserto vem na fase 4.
    - Na 1ª visita a carga ainda leva ~16 s neste PC: são 112 shaders.
    - A troca para a qualidade leve ainda dá um quadro de ~0,5 s (o driver na 1ª vez que desenha).
  - **Aprovação humana:** aprovada em 13/12 ("segue pro proximo").
- 13/12, pedido do usuário (enquanto avalia a fase 1): "essas paradas quadradas que ficam voando ... não acho legal" e "de vez em quando uma chuvinha ... o terreno fica molhado, poças e tem animação de pisar em uma poça".
  - **Folhas caindo removidas** em todo lugar onde existiam (estilo pintado e `?mundo`): eram retângulos chapados de 26×16 cm. Custavam pouco (64 folhas), mas o usuário não gostou. O pólen e os esporos redondos continuam. Isso muda o ar aprovado em 08/12 nas Profundezas e no acampamento pintados, a pedido.
  - **Chuva, só no mundo contínuo** (`?mundo`):
    - De vez em quando: 2,5 a 5,5 min de tempo seco, 1 a 2,5 min de chuva. No Siroco não chove. `?chuva` começa chovendo e com as poças cheias.
    - O céu fecha: névoa e céu acinzentados, sol mais fraco.
    - Riscos de chuva numa caixa de 40 m que acompanha o herói, animados na GPU (1600; 700 no celular).
  - **O chão conversa com a chuva** (shader do chão pintado, só com `WORLD`):
    - Escurece e brilha conforme encharca (menos aspereza).
    - Poças aparecem nas partes planas, primeiro na terra batida e raramente na grama. Têm superfície lisa que reflete o céu e anéis onde os pingos caem.
    - Depois da chuva, o chão seca em ~3 min e as poças em ~4 min.
  - **Respingo ao pisar:** a cada passada (0,8 m), se o pé cai numa poça, sai um anel na água e um borrifo de gotas (`vfx.splash`). `World.puddleAt` calcula a poça na CPU do mesmo jeito que o shader (mesma tabela de ruído e mesmo pedaço da máscara do bloco), para o respingo cair onde a poça aparece.
  - **QA técnico:**
    - `world-rain.mjs`: começa chovendo com poças; acha poças no acampamento; pisar numa poça respinga; sem chuva não respinga. Tira fotos do acampamento, do respingo, da trilha e das Profundezas.
    - `real-rain.mjs`: no PC antigo, em D3D11 1920×1080, 30,6 fps com chuva contra 32,0 seco no acampamento, e 32,2 contra 33,2 na trilha.
    - Regressões sem falhas: `world-walk`, `world-stream`, `world-lock`, `world-portal`, `portal-flow`, `hud-click`, `touch-hold`. Jogo padrão e pintado sem erros e sem folhas.
  - **Limites:**
    - Sem som de chuva nem de passo na água (frente de áudio).
    - Árvores, pedras e personagens não ficam molhados; só o chão.
    - As criaturas não respingam.
    - Fora do `?mundo` não chove.
  - **Aprovação humana:** aprovada em 13/12: "aprovadissimo ficou mto bom". Pediu que a chuva não seja fixa: varia por região, e uma ou mais podem chover sempre (feito na fase 2).
- 13/12, **clima por região e fase 2 do mundo contínuo** ("chuvas devem ser variaveis ou um dos ambientes ou mais de um podem estar sempre chovendo ... segue pro proximo").
  - **Clima por região** (`CLIMATE` em `world.ts`): parcela do tempo com chuva, força e duração de cada pancada.
    - Acampamento 30% do tempo. Profundezas sempre, oscilando entre garoa e toró. Siroco, Fratura e Caldeira nunca. Nascentes 60% e Vale 30%, para quando entrarem.
    - Cada região tem o próprio tempo (chuva, chão molhado, poças). O que o herói vê é a mistura pela distância às regiões, a mesma do chão, então a chuva chega ao longo da trilha.
    - O chão calcula molhado, poças e anéis por vértice, a partir das regiões carregadas (`uZW`). `puddleAt` faz a mesma conta.
  - **Passagem fechada:** a trilha para uma região fechada tem uma barreira de energia da expedição, com dois postes, onde a trilha sai da região aberta (logo depois da linha que segura o herói).
    - Perto dela aparece "Passagem fechada · derrote …".
    - Quando o chefe cai (`bossDown`), a cortina pisca e apaga, os postes descem para dentro do chão e aparece "A passagem para … se abriu".
  - **Atlas no mundo:** as trilhas de verdade (aberta dourada, fechada tracejada), a barreira e uma seta com a posição e a direção do herói.
  - **Missões e expedições por zona:** os feixes dos objetivos das regiões vizinhas carregadas aparecem antes de chegar (`refreshMarkers` com `world.zoneOffset`). A seta-guia segue a trilha até a região do objetivo, como antes.
  - **Chegada:** o personagem guarda `at` (região e ponto) no `?mundo`, a cada 4 s e ao sair da página. Ao jogar de novo, ele aparece lá. `?mundo=trilha` continua começando na trilha.
  - **QA técnico:** `world-passage.mjs` sem falhas (barreira, aviso, herói segurado, Atlas, Warden cai e a barreira apaga, chegada salva e restaurada); `world-climate.mjs` sem falhas (agenda por região, chuva chegando pela trilha 0,04 → 0,5 → 0,95). Regressões `world-rain`, `world-walk`, `world-stream` (pior quadro 244 ms), `portal-flow`, `hud-click` e `touch-hold` passam; jogo padrão e `?estilo=pintado` sem erros e com o Atlas antigo; `tsc` e build sem erros. Fps da barreira não medido à parte.
  - **Aprovação humana:** aprovada em 20/12 ("aprovado, segue pra fase 3").
- 20/12, **fase 3 do mundo contínuo: jogar junto** ("aprovado, segue pra fase 3").
  - **Ver os outros pelo mundo:** um jogador da sala aparece também quando está numa região ligada carregada em volta (na trilha e do outro lado), desenhado na posição da região dele mais o deslocamento dela (`peerOff` com `world.zoneOffset`). Golpes, tiros e a fera do Domador usam o mesmo deslocamento. Quem atravessa continua andando na tela dos outros, sem pulo, e quando o próprio jogador atravessa os outros mudam de coordenada junto (`crossTo`).
  - **Dono por zona:** não mudou. O serviço de salas já escolhia um dono por região pelo `b` de cada jogador, e `crossTo` limpa as criaturas como o portal fazia. Quem entra numa região com dono passa a seguir as criaturas dele; quando o dono sai, quem fica adota as criaturas onde estão.
  - **Serviço de salas (`relay3d.mjs`):** posições de jogadores, golpes e criaturas cortadas em ±400 m (`SPAN`) em vez de ±60 e ±70. Na trilha o herói passa de 100 m do centro. **Online só depois do deploy manual no Render.** Os jogos antigos continuam funcionando com o serviço novo.
  - **Link da sala** leva `&mundo` quando a sala foi criada no mundo contínuo.
  - **Limites:** criaturas da vizinha não aparecem da trilha; criatura não segue ninguém entre regiões; progresso de cada um (uma passagem pode estar aberta para um e fechada para outro); sala mista (um com `?mundo`, outro sem) não é tratada.
  - **QA técnico:** `world-coop.mjs` (dois navegadores, `d3d11` neste PC; com SwiftShader os dois travam) sem falhas: um vê o outro no acampamento, na trilha a mais de 60 m e na vizinha, com diferença < 1 cm; atravessando, maior passo desenhado 0,53 m para 0,47 m real, desenho a no máximo 0,33 m do jogador (uma rodada de três teve um passo de 2,9 m longe da travessia, com a máquina engasgada); dono por região, seguir 12 criaturas, adoção quando o dono sai; link da sala com `&mundo`. `relay-mobs` 3/3 no serviço novo e no antigo (rodar com o serviço isolado: junto com outro teste e `COOP3D_STALE=60000` ele falha). `sprint-coop-mobs` e `sprint-coop-tamer` passam. `tsc` e build sem erros.
  - **Aprovação humana:** pendente.
