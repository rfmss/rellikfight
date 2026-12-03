# Rellik Fight

Jogo de luta 2D leve, fluido e focado em *game feel* para Android (PWA em tela cheia paisagem), unindo combos **Marvel vs. Capcom 2** (*Air Rave* + `LP→MP` / `LK→MK` + *Hyper Background*), controles físicos estilo **Super Nintendo / Arcade** sem gradientes e **Editor Livre** com 2 presets (**Arcade MvC2** e **KOF Allstar**).

- **Jogar / Testar no celular:** https://rafa.pro.br/rellikfight/
- **Bíblia do Projeto:** [docs/BIBLIA.md](docs/BIBLIA.md)

## Destaques da v0.2
- **Motor Zero-GC ("Carrega tudo e reutiliza"):** pools fixos de partículas/projéteis, 1 único `AudioBuffer` reutilizado, zero `ctx.clip()`, zero gradientes no canvas/UI e pausa automática em background para máxima estabilidade no Chrome Android.
- **Editor Livre de Controles (`EDITAR`):** arraste o D-pad e cada botão individualmente, ajuste tamanho e opacidade, e alterne com 1 toque entre os presets **ARCADE MvC2** e **KOF ALLSTAR**.
- **Combos Nível MvC2:**
  - `LP → LP` = Soco Fraco → **Soco Médio**
  - `LK → LK` = Chute Fraco → **Chute Médio**
  - **`↓ + HP`** ou **`HK`** = **Launcher** (sobe o dummy pro céu!) → aperte **Cima** para **Super Jump** e faça **Air Rave** no alto (terminando com **Air Slam + Ground Bounce** ou **Air Hadouken**)!
  - **`★ HYPER`:** troca o fundo inteiro por um vórtice dramático cel-shaded com fanfarra arcade e chuva de 6 hits!
