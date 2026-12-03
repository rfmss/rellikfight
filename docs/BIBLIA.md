# Rellik Fight — Bíblia Viva do Projeto (v0.2)

## 1. Visão Geral e Engenharia Zero-GC (Anti-Crash Mobile)
- **Nome:** **Rellik Fight** (`https://rafa.pro.br/rellikfight/`).
- **Filosofia:** Fluidez absoluta a 60 Hz, visual 100% chapado (*cel-shaded / Arcade / Super Nintendo*, zero gradientes), conforto soberano para o jogador (botões totalmente configuráveis) e arquitetura **carrega tudo e reutiliza** (*Object Pooling* de partículas/projéteis, 1 único `AudioBuffer` pré-alocado, zero `ctx.clip()` por frame, DPR limitado e pausa automática em aba oculta).

## 2. Controles Realistas SNES/Arcade + Editor Livre (2 Presets)
- **Botões físicos 100% chapados (sem gradientes):** D-pad SNES com ranhuras táteis, base 3D sólida e vibração diferenciada (`20ms` cardeais / `8ms` diagonais) + botões estilo Super Famicom/Arcade que afundam fisicamente ao toque.
- **Editor Livre (`EDITAR`):** arraste cada botão individualmente para qualquer ponto da tela, ajuste tamanho (`65%–155%`) e opacidade (`45%–100%`) e salve automaticamente no aparelho (`localStorage`).
- **2 Presets prontos:**
  1. **`ARCADE MvC2`:** 6 botões clássicos (`LP`, `HP`, `SP` / `LK`, `HK`, `★ HYPER` de 1 toque).
  2. **`KOF ALLSTAR`:** botão gigante `ATK` âncora no polegar (cadeia automática até Launcher), 3 Skills em arco (`S1 Hadou`, `S2 Forte`, `S3 Subir`), `DEF/ROLAR` (toque = Rolamento KOF com rastro; segurar = Guarda) e `★ HYPER` no alto.
- **Defesa Híbrida:** segurar para trás no D-pad OU 2 dedos livres na arena (e botão `DEF/ROLAR` no preset KOFAS).

## 3. Sistema de Combos (Nível Marvel vs. Capcom 2)
- **Auto-Escala Fraco → Médio:**
  - `LP` (1º toque = Soco Fraco) → `LP` (2º toque = **Soco Médio `MP`**).
  - `LK` (1º toque = Chute Fraco) → `LK` (2º toque = **Chute Médio `MK`**).
- **Magic Series + Launcher + Air Rave:**
  - Encadeia `LP → MP → LK → MK → HP → Launcher (↓+HP ou HK)`.
  - Ao acertar o **Launcher**, o dummy sobe alto no céu e a câmera acompanha! Aperte **Cima** para **Super Jump** e continue batendo no alto (`AIR_LP → AIR_MP → AIR_LK → AIR_MK → AIR_HP/HK Air Slam` com **Ground Bounce** ou **Air Hadouken / Air Hyper**!).
- **Hyper Combo Drama (`★ HYPER`):** congelamento dramático, **troca total do fundo** para a *Hyper Dimension* cel-shaded giratória com faixas de velocidade, fanfarra arcade, chuva de 6 hits e **HYPER RELLIK FINISH!!**
