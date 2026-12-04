# Ferramentas externas avaliadas (04/12/2026)

O usuário trouxe uma lista de 20 repositórios para "estúdio de jogos com IA". Lidos com atenção, só três servem a este projeto. Os números abaixo são os da página do GitHub em 04/12.

## MCP for Blender: usar na etapa dos humanos, não antes
- Repositório: `github.com/ahujasid/mcp-for-blender` (cerca de 37 mil estrelas). Licença GPL-3.0; o addon não vai para o jogo, então a GPL não contamina o código do Dante.
- Deixa o agente controlar o Blender: ver a cena, rodar código e importar modelos. A ferramenta `execute_blender_code` roda **qualquer Python** dentro do Blender, e o servidor do addon não tem senha. Fica só em `localhost`.
- Coleta estatística anônima por padrão. Desligar com `DISABLE_TELEMETRY=true`. Modo seguro opcional: `BLENDER_MCP_SAFE_MODE=1` (bloqueia acesso a arquivos, programas e rede pelo código).
- Geradores pagos ou com chave (Hyper3D, Meshy, Tripo, Sketchfab, etc.) são opcionais. Não usar: a arte do jogo vem do kit pintado e de modelagem própria.
- Instalação manual, sem rodar o script remoto `install.ps1`:
  1. `winget install --id=astral-sh.uv -e`
  2. `uvx mcp-for-blender install-addon`, depois em Blender: Preferências > Add-ons > ativar "Interface: MCP for Blender"; na vista 3D, tecla N > aba "MCP for Blender" > Start MCP Server.
  3. `claude mcp add blender --env DISABLE_TELEMETRY=true -- uvx mcp-for-blender` e reiniciar o Claude Code.
  4. Se o Smart App Control bloquear o `uvx`: `py -m pip install mcp-for-blender`, `py -m blender_mcp install-addon` e `claude mcp add blender -- py -m blender_mcp`.
- Blender: 4.5.17 neste PC e 4.5.15 no notebook (`.local/blender`). Ainda não instalado: só faz sentido quando a etapa dos humanos começar.

## ACE-Step 1.5: música, quando chegar a vez da trilha
- `github.com/ACE-Music/ACE-Step-1.5` (cerca de 15 mil estrelas). Código e pesos em MIT; o cartão do modelo diz que a música gerada pode ser usada comercialmente. Sem exigência de atribuição.
- Roda no Windows com placa NVIDIA; com 8 GB (RTX 5060 do notebook) fica no limite dos níveis 3–4 do guia (modelo de linguagem 0,6B, quantização INT8, parte na CPU). Testar antes de contar com ele. No PC antigo, não.

## Three.js Game Skills: só como referência
- `github.com/majidmanzarpour/threejs-game-skills` (MIT). Não instalar como skill: trazem regras próprias que brigam com o `AGENTS.md`.
- Aproveitado no acabamento: vento por `onBeforeCompile` com fase por instância e altura a partir da base (adaptado em `world.ts`, `windMat`). Ideias guardadas para depois: limitar a resolução no celular a 1,25–1,5 e medir o bloom desligado; partículas em `InstancedMesh` com ciclo por `fract`.

## Descartados
Studios com dezenas de agentes (atrapalham o processo com aprovação por etapa), MCPs de Unity/Godot/Unreal (outra engine), TRELLIS.2 (não cabe em 8 GB e destoa do kit), pixelfx (pixel art), Rapier (o jogo não usa física), Universal Modder (mods de jogos alheios). Three.js e Playwright já são usados.
