# Rellik Fight

Jogo de luta 2D leve, fluido e focado em *game feel* para Android (PWA em tela cheia paisagem), unindo combos **Marvel vs. Capcom 2** (*Air Rave* + `LP→MP` / `LK→MK` + *Hyper Background*), controles físicos estilo **Super Nintendo / Arcade** sem gradientes e **Editor Livre** com 2 presets (**Arcade MvC2** e **KOF Allstar**).

- **Jogar / Testar no celular:** https://rafa.pro.br/rellikfight/
- **Bíblia do Projeto:** [docs/BIBLIA.md](docs/BIBLIA.md)
- **Roteiro de Vozes e Locução:** [docs/ROTEIRO-VOZES.md](docs/ROTEIRO-VOZES.md)

## Destaques da v0.4
- **Engenharia de Áudio Arcade Zero-GC:** 29 SFX reais CC0 1.0 (Kenney Impact / RPG / Sci-Fi / Interface) em `.ogg` **Mono** (~180 KB no total), pool fixo de 12 canais com *panning* espacial pela posição na arena, Limiter (`DynamicsCompressorNode`) no Master Bus (`SFX 0.75 / BGM 0.45`), *Audio Ducking* automático e slots prontos para vozes/locução.
- **Motor Zero-GC ("Carrega tudo e reutiliza"):** pools fixos de partículas/projéteis, cenário estático Brazilcore Barzinho (WebP 71 KB) + bolinha giratória no pulo, zero `ctx.clip()`, zero gradientes no canvas/UI e pausa automática em background para máxima estabilidade no Chrome Android.
- **Editor Livre de Controles (`EDITAR`):** arraste o D-pad e cada botão individualmente, ajuste tamanho e opacidade, e alterne com 1 toque entre os presets **ARCADE MvC2** e **KOF ALLSTAR**.
- **Combos Nível MvC2:**
  - `LP → LP` = Soco Fraco → **Soco Médio**
  - `LK → LK` = Chute Fraco → **Chute Médio**
  - **`↓ + HP`** ou **`HK`** = **Launcher** (sobe o dummy pro céu!) → aperte **Cima** para **Super Jump** e faça **Air Rave** no alto (terminando com **Air Slam + Ground Bounce** ou **Air Hadouken**)!
  - **`★ HYPER`:** troca o fundo inteiro por um vórtice dramático cel-shaded com fanfarra arcade e chuva de 6 hits!
