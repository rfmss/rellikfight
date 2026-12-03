# Rellik Fight — Roteiro de Gravação (Vozes & Locução)

Este roteiro cobre **todas as falas e grunhidos** previstos na especificação de áudio do **Rellik Fight v0.4**.
Os ganchos já estão prontos no `AudioManager` ([src/audio.js](../src/audio.js)): assim que os arquivos entrarem em `assets/sfx/`, eles começam a tocar automaticamente com *panning*, variação sutil de *pitch* e *ducking* de BGM.

---

## Como gravar sem complicação (no celular mesmo!)
- **Pode mandar tudo num único áudio** (`.wav`, `.m4a`, `.mp3` ou `.ogg`): faça **2 ou 3 tomadas** de cada item com 1 segundo de pausa entre elas, e depois eu corto a melhor tomada, limpo ruído de fundo, normalizo o volume, aplico reverb leve onde precisa (ex.: `voice_ko` e `announcer_*`) e exporto em **`.ogg` Mono 44.1 kHz**.
- **Ambiente:** quarto com cortina, tapete ou de frente pro guarda-roupa aberto (mata o eco de parede).
- **Distância:** ~15–20 cm do microfone, um pouco de lado (45°) para evitar estouro de sopro no "P/T/B".
- **Tom/Identidade:** você pode escolher a linha **Arcade Clássico (inglês estilo Capcom/SNK)** ou **Brazilcore de Ringue/Barzinho (português BR com energia de fliperama)** — ou misturar (ex.: locução em inglês clássico + falas do lutador em português!).

---

## Bloco 1 — Vozes do Lutador (Rellik)

### Obrigatórios (Especificação Oficial)
| # | Arquivo final em `assets/sfx/` | Quando toca | Duração ideal | Sugestão de fala / intenção |
|---|---|---|---|---|
| 1 | `voice_attack_light.ogg` | Ataques leves/médios (`LP`, `MP`, `LK`, `MK`, aéreos leves) | `0.15s – 0.25s` | Grunhido seco e ágil: *"Hup!"*, *"Tch!"*, *"Há!"* (sem alongar) |
| 2 | `voice_attack_heavy.ogg` | Ataques pesados (`HP`, `HK`, `LAUNCHER`, `SWEEP`, `AIR SLAM`) | `0.30s – 0.50s` | Esforço explosivo saindo do diafragma: *"HRAAH!"*, *"YAAAH!"*, *"TOMA!"* |
| 3 | `voice_hurt_light.ogg` | Ao tomar golpe fraco/médio | `0.15s – 0.25s` | Impacto seco no estômago: *"Ugh!"*, *"Ah!"*, *"Tsc!"* |
| 4 | `voice_hurt_heavy.ogg` | Ao tomar golpe pesado, *Launcher* ou *Ground Slam* | `0.35s – 0.60s` | Dor forte / arremesso: *"GUAAH!"*, *"AAARGH!"*, *"OOF!"* |
| 5 | `voice_ko.ogg` | Nocaute (HP chega a 0) | `0.80s – 1.40s` | Grito longo e dramático caindo: *"UAAAAARGH..."* / *"NÃÃÃO..."* *(coloco reverb arcade na edição)* |

### Bônus opcionais (Dão MUITA identidade nos Especiais!)
| # | Arquivo final em `assets/sfx/` | Quando toca | Duração ideal | Sugestão de fala / intenção |
|---|---|---|---|---|
| 6 | `voice_special_fireball.ogg` | Ao soltar `SP` / `AIR_SP` (projétil) | `0.45s – 0.75s` | Grito do golpe especial (ex.: *"HADOUKEN!"*, *"RELLIK WAVE!"* ou nome autoral!) |
| 7 | `voice_super_start.ogg` | No congelamento do `★ HYPER` (`superFreeze`) | `0.60s – 1.10s` | Grito épico de ativação: *"RELLIK OVERDRIVE!"* / *"SEGURA ESSA!"* / *"AGORA É MEU!"* |

---

## Bloco 2 — Locução (Announcer)

Voz mais grave/projetada, estilo narrador de arcade dos anos 90 (ou locutor carismático de ringue).

### Obrigatórios (Especificação Oficial)
| # | Arquivo final em `assets/sfx/` | Quando toca | Duração ideal | Sugestão de fala |
|---|---|---|---|---|
| 8 | `announcer_round1.ogg` | Início do 1º Round | `0.70s – 1.10s` | *"ROUND ONE!"* ou *"PRIMEIRO ROUND!"* |
| 9 | `announcer_fight.ogg` | Liberação do combate | `0.50s – 0.85s` | *"FIGHT!"* ou *"VALENDO!"* / *"LUTEM!"* (curto, explosivo!) |
| 10 | `announcer_ko.ogg` | Nocaute (ativa *ducking* da BGM!) | `0.80s – 1.30s` | *"K.O.!!"* ou *"NOCAUTE!!"* (com peso e final firme) |

### Bônus opcionais (Para combos MvC2)
| # | Arquivo final em `assets/sfx/` | Quando toca | Duração ideal | Sugestão de fala |
|---|---|---|---|---|
| 11 | `announcer_hyper_finish.ogg` | Finalização no último hit do Hyper | `1.00s – 1.50s` | *"HYPER RELLIK FINISH!!"* |
| 12 | `announcer_amazing.ogg` | Combos grandes (5+ hits / *Air Rave*) | `0.70s – 1.10s` | *"MARVELOUS!"* / *"ESPETACULAR!"* / *"BRABO DEMAIS!"* |

---

## Checklist rápido de entrega
- **Mínimo essencial:** itens **1 a 5** (vozes do lutador) + **8 a 10** (locução).
- **Pacote completo arcade:** adicionar **6, 7, 11 e 12**.
- Quando você me passar o(s) arquivo(s) gravado(s), eu trato, corto, converto em `.ogg` Mono 44.1 kHz, coloco em `assets/sfx/` e adiciono ao cache do PWA (`sw.js`).
