# Rellik Fight — Bíblia Viva do Projeto (v0.4)

## 1. Visão Geral e Engenharia Zero-GC (Anti-Crash Mobile)
- **Nome:** **Rellik Fight** (`https://rafa.pro.br/rellikfight/`).
- **Filosofia:** Fluidez absoluta a 60 Hz, visual 100% chapado (*cel-shaded / Arcade / Super Nintendo*, zero gradientes), conforto soberano para o jogador (botões totalmente configuráveis) e arquitetura **carrega tudo e reutiliza** (*Object Pooling* de partículas/projéteis, samples reais CC0 decodificados uma única vez em `AudioBuffer`, cenário estático WebP de 71 KB com micro-animações leves, zero `ctx.clip()` por frame, DPR limitado e pausa automática em aba oculta).

## 1.1 Cenário Brazilcore & Engenharia de Áudio Arcade (v0.4)
- **Cenário "Barzinho de Esquina" (`assets/stage-barzinho.webp`, 71 KB):** calçada brasileira com meio-fio amarelo/cinza, boteco com placa `BAR`, toldo listrado vermelho e branco, cadeiras de plástico amarelas empilhadas, poste de madeira e mangueira — desenhado com 1 único `drawImage` + apenas **3 micro-elementos vivos** (gambiarra de luzes piscando, bem-te-vi no céu e um **cachorrinho caramelo** no fundo que abana o rabo e pula animado no *Air Rave*!).
- **Motor `AudioManager` Zero-GC (`src/audio.js`):**
  - **29 SFX reais CC0 1.0 Public Domain em `.ogg` Mono 44.1 kHz (~180 KB no total)** provenientes dos pacotes **Kenney Impact Sounds, RPG Audio, Sci-Fi Sounds e Interface Sounds (CC0)** — cobrindo movimentação completa (passos, dash/rolamento, pulo, aterrissagem, knockdown, levantar), 4 níveis de *whoosh*, 5 tipos de impacto + *Launcher* e *Ground Slam*, 3 níveis de defesa, especiais e interface.
  - **Pool fixo de 12 canais (`GainNode` + `StereoPannerNode`)** pré-alocados no `unlock()`, com *panning* espacial suave acompanhando a posição `x` dos lutadores na arena.
  - **Barramento Master calibrado:** `sfxBus (0.75)` + `bgmBus (0.45)` passando por `DynamicsCompressorNode` (Limiter anti-clipping) + **Audio Ducking automático** no canal BGM durante `Hyper Flash`, impactos pesados e `K.O.`.
  - **Micro-variação algorítmica:** pitch contínuo (`0.93–1.07`) + volume (`0.90–1.00`) para combos naturais sem fadiga auditiva.
  - **Slots de Vozes & Locução prontos:** mapeados para gravações autorais seguindo [docs/ROTEIRO-VOZES.md](ROTEIRO-VOZES.md).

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
