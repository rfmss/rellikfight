# Rellik Fight

Jogo de luta 2D leve, fluido e focado em *game feel* para Android (PWA em tela cheia paisagem), unindo combos **Marvel vs. Capcom 2** (*Air Rave* + `LP→MP` / `LK→MK` + *Hyper Background*), controles físicos estilo **Super Nintendo / Arcade** sem gradientes e **Editor Livre** com 2 presets (**Arcade MvC2** e **KOF Allstar**).

- **Jogar / Testar no celular:** https://rafa.pro.br/rellikfight/
- **Bíblia do Projeto:** [docs/BIBLIA.md](docs/BIBLIA.md)
- **Roteiro de Vozes e Locução:** [docs/ROTEIRO-VOZES.md](docs/ROTEIRO-VOZES.md)

## Destaques da v0.6
- **Hero Rosa Fall Guy Autoral no Balão:** feijão gordinho inteiriço sem contornos internos colidindo, bracinhos/perninhas curtos que esticam como borracha na hora de bater/chutar e rostinho próprio simpático (expressão de esforço na luta e **olhos arregalados** ao carregar o Especial).
- **Especial `★ HYPER` — MEGA OPTIC BLAST (48 HITS!):** metamorfose estilo Ciclope (*MvC2*), feixe gigante de **48 hits** (+1s de duração), anéis de choque e volta elástica ao formato normal.
- **Áudio Real de Luta CC0 (31 `.ogg` Mono, ~216 KB):** pancadas reais (`37 hits/punches` OpenGameArt CC0), cortes marciais (`Swishes` CC0) e raio contínuo real do *Optic Blast* (`Laser Beam` CC0), tocados em pool Zero-GC com Limiter e panning.
- **Camada Acetato (estilo Fiona Staples / *Saga*):** torcida verde/amarela e vermelha/estrela + caramelo firmes no chão (sem pular!) + **Mesa de Bar com cerveja e bolinhos de feijoada** que chacoalha e trepida a cada pancada!
- **Motor Zero-GC ("Carrega tudo e reutiliza"):** pools fixos de partículas/projéteis, cenário estático Brazilcore Barzinho (WebP 71 KB) + bolinha giratória no pulo, zero `ctx.clip()`, zero gradientes no canvas/UI e pausa automática em background para máxima estabilidade no Chrome Android.
- **Editor Livre de Controles (`EDITAR`):** arraste o D-pad e cada botão individualmente, ajuste tamanho e opacidade, e alterne com 1 toque entre os presets **ARCADE MvC2** e **KOF ALLSTAR**.
- **Combos Nível MvC2:**
  - `LP → LP` = Soco Fraco → **Soco Médio**
  - `LK → LK` = Chute Fraco → **Chute Médio**
  - **`↓ + HP`** ou **`HK`** = **Launcher** (sobe o dummy pro céu!) → aperte **Cima** para **Super Jump** e faça **Air Rave** no alto (terminando com **Air Slam + Ground Bounce** ou **Air Hadouken**)!
  - **`★ HYPER`:** troca o fundo inteiro por um vórtice dramático cel-shaded com fanfarra arcade e chuva de 6 hits!
