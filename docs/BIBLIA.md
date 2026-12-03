# Rellik Fight — Bíblia Viva do Projeto

## 1. Visão Geral e Premissas
- **Nome:** **Rellik Fight** (*Rellik* = *killer* ao contrário, homenagem ao ritmo e energia de *Killer Instinct*).
- **Alvo:** Android (mobile paisagem, instalável como PWA direto do GitHub Pages — e empacotável em APK futuramente se desejado).
- **Endereço publicado:** `https://rafa.pro.br/rellikfight/` (branch `main` de `rfmss/rellikfight`).
- **Filosofia:** Fluidez absoluta acima de tudo, máxima leveza (*truques visuais em vez de peso*), simplicidade de manutenção e requinte visual.
- **Escopo v0.1 (Vertical Slice):** **1 lutador rosa vs. 1 dummy cinza**, focando 100% em *game feel* (60 Hz fixos, *input buffer*, *hitstop*, cancelamentos, *hitboxes/hurtboxes*, leitura clara e resposta imediata no toque).

## 2. Decisão Técnica Consolidada
- **Stack:** HTML5 Canvas 2D + JavaScript modular (ES Modules, zero dependências pesadas) + Web Audio API (efeitos sintetizados em tempo real, zero MP3 pesado) + PWA offline (`manifest.webmanifest` + `sw.js`).
- **Motivo:** Carregamento instantâneo (< 150 KB), 60 FPS determinísticos para *frame data* real de jogo de luta, teste imediato no Android pelo navegador/PWA sem compilar APK a cada ajuste e vibração da direcional via `navigator.vibrate()`.

## 3. Estética e Personagens
- **Atmosfera:** Cores chapadas / *cel-shaded / toon*, água azul-petróleo/ciano, horizonte limpo com névoa suave, profundidade 2D por camadas/parallax e sombras falsas no chão.
- **Lutador principal:** Manequim rosa de corpo único sem quinas, proporções simpáticas e legíveis no estilo **Stick + Fall Guys** (cápsulas arredondadas, 2 tons cel-shaded, brilho suave e *squash & stretch* orgânico).
- **Dummy:** Versão cinza na mesma linguagem visual, alternando entre **parado**, **bloqueio (em pé/agachado)** e **recuperação rápida**.

## 4. Tela, Moldura e Ergonomia
- **Orientação:** Paisagem.
- **Moldura intencional:** **15% de margem preta pura de cada lado** e área de arena central (70%) recortada em **retângulo arredondado** (evita cortes de câmera/notch e cria assinatura estética).
- **Controles:** Ocupam confortavelmente toda a largura da tela, ancorados nas bordas pretas e avançando suavemente sobre as laterais da arena para máximo alcance dos polegares.

## 5. Controles, Háptica e Combate
- **Esquerda — D-pad estilo Super Nintendo:**
  - 8 direções com leitura contínua por arraste do polegar.
  - Vibração háptica diferenciada ao trocar de direção: **firme nos 4 eixos cardeais** (`20ms`) e **suave nas 4 diagonais** (`7ms`).
- **Direita — 6 Botões (2 linhas × 3 colunas):**
  - Linha de cima: **Soco Fraco (`LP`)**, **Soco Forte (`HP`)**, **Especial / Hadouken (`SP`)**.
  - Linha de baixo: **Chute Fraco (`LK`)**, **Chute Forte (`HK`)**, **Botão Coringa (`⚡`)**.
  - **Botão Coringa (`⚡`):**
    - Toque simples: liga/desliga o modo **Auto-Combo** (sequência rítmica estilo *Killer Instinct*: *Opener → Auto-Double → Linker → Ender*).
    - Deslizar o dedo de cima para baixo saindo de **`SP` (Hadouken) → `⚡` (Coringa)**: dispara o **SUPER**!
- **Defesa Híbrida:**
  - Segurar **para trás** no D-pad (defesa em pé) ou **baixo-trás** (defesa agachada).
  - Segurar **com 2 dedos na área livre da tela** (fora do D-pad e dos 6 botões) para ativar defesa instantânea estilo *Skullgirls Mobile*.

## 6. Evolução Futura (Fora da v0.1)
- Personalização com 3 estilos visuais (inspiração *Mo.co*).
- Novos lutadores, cenários, *Combo Breaker* ativo e modos de jogo.
