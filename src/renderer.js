// Rellik Fight v0.5 — Renderizador Zero-GC:
// - Personagem Rosa "3 Bolas de Sinuca dentro de um Balão" (silhueta unificada sem contornos internos!)
// - Animação em 3 estados mínimos (Animator's Survival Kit: Antecipação/Inércia -> Extremo/Smear -> Assentamento)
// - Camada Acetato "Teatrinho de Papel" estilo Fiona Staples (torcida Verde/Amarelo + Vermelho/Estrela + Caramelo)

import { PALETTE, STAGE } from './constants.js';

// Posições normalizadas das lampadinhas no varal do toldo de assets/stage-barzinho.webp
const BAR_BULBS = [
  [0.106, 0.518], [0.134, 0.525], [0.163, 0.514], [0.204, 0.522],
  [0.244, 0.515], [0.281, 0.524], [0.304, 0.516], [0.335, 0.506],
  [0.362, 0.512], [0.388, 0.508], [0.486, 0.515], [0.514, 0.528],
  [0.542, 0.534], [0.576, 0.541]
];

// Geometria exata das peças articuladas da Camada Acetato (Teatrinho de Papel)
const ACETATE_PARTS = {
  crowdLeft: {
    x: 48, yBase: 365, w: 218, h: 161,
    arm: {
      pivotBaseX: 0.8780, pivotBaseY: 0.2460,
      rectW: 0.1333, rectH: 0.2684,
      pivotPartX: 0.0850, pivotPartY: 0.9167
    }
  },
  crowdRight: {
    x: 572, yBase: 366, w: 220, h: 172,
    arm: {
      pivotBaseX: 0.9180, pivotBaseY: 0.2280,
      rectW: 0.0917, rectH: 0.2427,
      pivotPartX: 0.5827, pivotPartY: 0.9396
    }
  },
  caramelo: {
    x: 438, yBase: 372, w: 50, h: 72,
    tail: {
      pivotBaseX: 0.8050, pivotBaseY: 0.7850,
      rectW: 0.2545, rectH: 0.2508,
      pivotPartX: 0.2339, pivotPartY: 0.7927
    }
  }
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCapsuleLimb(ctx, x1, y1, x2, y2, thickness, fill, outline) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = outline;
  ctx.lineWidth = thickness + 8;
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.stroke();
}

/**
 * Desenha uma ponte elástica suave ("membrana de balão") envolvendo duas bolas (x1,y1,r1) e (x2,y2,r2).
 * Usa tangentes externas + leve cintura orgânica via curva quadrática — ZERO linhas internas!
 */
function fillBalloonBridge(ctx, x1, y1, r1, x2, y2, r2, waistPinch) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return;

  const angle = Math.atan2(dy, dx);
  const sinA = Math.max(-0.92, Math.min(0.92, (r1 - r2) / dist));
  const spread = Math.acos(sinA);

  const a1 = angle + spread;
  const a2 = angle - spread;

  const p1x = x1 + Math.cos(a1) * r1;
  const p1y = y1 + Math.sin(a1) * r1;
  const p2x = x2 + Math.cos(a1) * r2;
  const p2y = y2 + Math.sin(a1) * r2;

  const p3x = x2 + Math.cos(a2) * r2;
  const p3y = y2 + Math.sin(a2) * r2;
  const p4x = x1 + Math.cos(a2) * r1;
  const p4y = y1 + Math.sin(a2) * r1;

  // Ponto médio com leve tensão de látex (cintura elástica do balão)
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const pinch = waistPinch || 0.14;
  const c1x = (p1x + p2x) * 0.5 + (midX - (p1x + p2x) * 0.5) * pinch;
  const c1y = (p1y + p2y) * 0.5 + (midY - (p1y + p2y) * 0.5) * pinch;
  const c2x = (p3x + p4x) * 0.5 + (midX - (p3x + p4x) * 0.5) * pinch;
  const c2y = (p3y + p4y) * 0.5 + (midY - (p3y + p4y) * 0.5) * pinch;

  ctx.beginPath();
  ctx.moveTo(p1x, p1y);
  ctx.quadraticCurveTo(c1x, c1y, p2x, p2y);
  ctx.lineTo(p3x, p3y);
  ctx.quadraticCurveTo(c2x, c2y, p4x, p4y);
  ctx.closePath();
  ctx.fill();
}

function strokeBalloonLimb(ctx, x1, y1, cx, cy, x2, y2, width) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();
}

// =========================================================
// OBJETO DE POSE ÚNICO (ZERO-GC):
// Guarda as 3 "bolas de sinuca" (Head, Chest, Hip) + membros elásticos
// + estados de animação (Antecipação / Extremo / Assentamento)
// =========================================================
const POSE = {
  // 3 Bolas de Sinuca internas do Balão
  headX: 4, headY: -108, headR: 22,
  chestX: 2, chestY: -72, chestR: 26,
  hipX: -2, hipY: -36, hipR: 24,

  // Legacy body fields (para Dummy cinza)
  bodyX: 0, bodyY: -66, bodyTilt: 0, bodyW: 54, bodyH: 88,

  // Membros (origem -> cotovelo/joelho -> ponta)
  baSx: -10, baSy: -78, baCx: -18, baCy: -62, baEx: 10, baEy: -58,
  faSx: 12,  faSy: -78, faCx: 18,  faCy: -64, faEx: 34, faEy: -70,
  blSx: -12, blSy: -32, blCx: -18, blCy: -18, blEx: -20, blEy: -8,
  flSx: 10,  flSy: -32, flCx: 18,  flCy: -18, flEx: 22,  flEy: -8,

  // Espessuras elásticas
  faW: 18, baW: 16, flW: 20, blW: 18,

  // Smear de ação extrema (Animator's Survival Kit)
  hasSmear: false,
  smearX1: 0, smearY1: 0, smearX2: 0, smearY2: 0, smearColor: '#ffffff',
  isJumpBall: false,
  ballAngle: 0,
  eyes: 'normal'
};

// Auxiliar de curva de 3 estados (Animator's Survival Kit):
// Retorna um valor contínuo onde:
// - Startup (Inércia / Antecipação): vai para NEGATIVO (-0.55..-0.85) puxando contra o golpe!
// - Active (Extremo / Breakdown): dispara para +1.05 (overshoot elástico!)
// - Recovery (Assentamento / Follow-through): desacelera suavemente de +0.85 -> 0
function computeThreeStateFactor(moveFrame, m) {
  if (moveFrame < m.startup) {
    const t = moveFrame / Math.max(1, m.startup);
    // Ease-out na antecipação: comprime rápido e segura a mola
    return -Math.sin(t * Math.PI * 0.5) * 0.72;
  }
  if (moveFrame < m.startup + m.active) {
    const t = (moveFrame - m.startup) / Math.max(1, m.active);
    // Extremo com leve overshoot no 1º frame ativo!
    return 1.08 - t * 0.10;
  }
  const t = Math.min(1, (moveFrame - m.startup - m.active) / Math.max(1, m.recovery));
  // Assentamento elástico com leve retorno suave
  return (1 - t) * (1 - t) * 0.82;
}

function computePose(fighter, tick) {
  const p = POSE;
  const phaseOffset = fighter.isDummy ? 1.8 : 0;
  const breath = Math.sin(tick * 0.1 + phaseOffset);
  const idleBob = breath * 3.6;
  const lagBob = Math.sin(tick * 0.1 + phaseOffset - 0.55) * 3.2; // Follow-through na cabeça!

  // Inércia horizontal sutil das bolas internas
  const velDrag = Math.max(-10, Math.min(10, -fighter.vx * fighter.facing * 0.65));

  // Posição base das 3 Bolas de Sinuca (guarda relaxada e elástica)
  p.hipX = -2;
  p.hipY = -36 + idleBob * 0.45;
  p.hipR = 23;

  p.chestX = 3 + velDrag * 0.25;
  p.chestY = -72 + idleBob;
  p.chestR = 26;

  p.headX = 6 + velDrag * 0.5;
  p.headY = -110 + lagBob;
  p.headR = 22;

  // Campos legados para o Dummy
  p.bodyX = 0; p.bodyY = -66 + idleBob; p.bodyTilt = 0.04; p.bodyW = 54; p.bodyH = 88;

  // Membros padrão
  p.baSx = p.chestX - 10; p.baSy = p.chestY - 6; p.baCx = -8; p.baCy = -58 + idleBob; p.baEx = 14; p.baEy = -62 + idleBob;
  p.faSx = p.chestX + 10; p.faSy = p.chestY - 4; p.faCx = 20; p.faCy = -58 + idleBob; p.faEx = 34; p.faEy = -72 + lagBob;
  p.blSx = p.hipX - 10;   p.blSy = p.hipY + 6;   p.blCx = -20; p.blCy = -20; p.blEx = -22; p.blEy = -9;
  p.flSx = p.hipX + 10;   p.flSy = p.hipY + 6;   p.flCx = 18;  p.flCy = -20; p.flEx = 22;  p.flEy = -9;
  p.faW = 18; p.baW = 16; p.flW = 20; p.blW = 18;

  p.hasSmear = false;
  p.isJumpBall = false;
  p.ballAngle = 0;
  p.eyes = (tick % 210 > 203) ? 'blink' : 'normal';

  // === DASH (3 estados mínimos: Inércia -> Torpedo Esticado -> Freio/Assentamento!) ===
  if (fighter.state === 'DASH') {
    const total = fighter.dashForward ? 12 : 11;
    const t = Math.min(1, fighter.stateFrame / total);
    p.eyes = 'focus';

    if (fighter.dashForward) {
      if (t < 0.25) {
        // Estado 1: Inércia — quadril arranca, cabeça atrasa esticando o balão!
        p.hipX = 14; p.hipY = -36; p.hipR = 23;
        p.chestX = 4; p.chestY = -64; p.chestR = 25;
        p.headX = -10; p.headY = -92; p.headR = 21;
      } else if (t < 0.72) {
        // Estado 2: Movimento Intermediário — linha de ação horizontal veloz!
        p.hipX = -14; p.hipY = -44; p.hipR = 22;
        p.chestX = 14; p.chestY = -60; p.chestR = 25;
        p.headX = 36; p.headY = -74; p.headR = 21;
        p.faEx = 52; p.faEy = -66; p.faCx = 32; p.faCy = -64;
        p.baEx = -30; p.baEy = -52; p.baCx = -12; p.baCy = -58;
        p.blEx = -42; p.blEy = -14; p.blCx = -28; p.blCy = -28;
        p.flEx = 10; p.flEy = -10; p.flCx = 4; p.flCy = -26;
      } else {
        // Estado 3: Assentamento — pés freiam e tronco/cabeça passam à frente!
        p.hipX = -2; p.hipY = -34; p.hipR = 24;
        p.chestX = 16; p.chestY = -66; p.chestR = 25;
        p.headX = 24; p.headY = -98; p.headR = 22;
        p.flEx = 32; p.flEy = -9; p.flCx = 20; p.flCy = -22;
        p.blEx = -22; p.blEy = -9;
      }
    } else {
      // Backdash evasivo em 3 tempos
      const arc = Math.sin(t * Math.PI);
      p.hipX = -12 * arc; p.hipY = -42 - arc * 12; p.hipR = 23;
      p.chestX = -22 * arc; p.chestY = -72 - arc * 10; p.chestR = 25;
      p.headX = -14 * arc + (t > 0.7 ? 10 : -8); p.headY = -104 - arc * 6; p.headR = 21;
      p.faEx = 22; p.faEy = -68; p.faCx = 4; p.faCy = -68;
      p.baEx = -34; p.baEy = -62; p.baCx = -22; p.baCy = -68;
      p.flEx = 18; p.flEy = -14 - arc * 10; p.flCx = 6; p.flCy = -28;
      p.blEx = -28; p.blEy = -18 - arc * 12; p.blCx = -20; p.blCy = -30;
    }
    p.faSx = p.chestX + 8; p.faSy = p.chestY - 4;
    p.baSx = p.chestX - 8; p.baSy = p.chestY - 4;
    p.flSx = p.hipX + 8; p.flSy = p.hipY + 4;
    p.blSx = p.hipX - 8; p.blSy = p.hipY + 4;
    return p;
  }

  // === ROLL KOF ===
  if (fighter.state === 'ROLL') {
    p.isJumpBall = true;
    p.bodyY = -34;
    p.ballAngle = tick * 0.58 * (fighter.rollDir * fighter.facing);
    p.eyes = 'focus';
    return p;
  }

  // === WALK (Ciclo de caminhada com passagem e queda do Animator's Survival Kit!) ===
  if (fighter.state === 'WALK') {
    const t = tick * 0.28;
    const stride = Math.sin(t) * 22;
    const contactLift = Math.abs(Math.cos(t)) * 8; // Sobe na passada intermediária, desce no contato!
    const forward = fighter.vx * fighter.facing > 0;
    const lean = forward ? 10 : -8;

    p.hipX = 0; p.hipY = -36 - contactLift * 0.6; p.hipR = 23;
    p.chestX = lean * 0.65; p.chestY = -72 - contactLift; p.chestR = 26;
    p.headX = lean * 1.15; p.headY = -109 - Math.abs(Math.cos(t - 0.35)) * 7; p.headR = 22;

    p.bodyY = -64 - contactLift * 0.5;
    p.bodyTilt = forward ? 0.14 : -0.1;

    p.blSx = p.hipX - 8; p.blSy = p.hipY + 6;
    p.blCx = -stride * 0.55; p.blCy = -20 - Math.max(0, -stride * 0.25);
    p.blEx = -stride; p.blEy = -9 - Math.max(0, -stride * 0.45);

    p.flSx = p.hipX + 8; p.flSy = p.hipY + 6;
    p.flCx = stride * 0.55; p.flCy = -20 - Math.max(0, stride * 0.25);
    p.flEx = stride; p.flEy = -9 - Math.max(0, stride * 0.45);

    p.baSx = p.chestX - 10; p.baSy = p.chestY - 4;
    p.baCx = -4 - stride * 0.3; p.baCy = -58;
    p.baEx = 10 - stride * 0.6; p.baEy = -62;

    p.faSx = p.chestX + 10; p.faSy = p.chestY - 4;
    p.faCx = 18 + stride * 0.25; p.faCy = -58;
    p.faEx = 32 + stride * 0.5; p.faEy = -68;
    return p;
  }

  // === CROUCH (As 3 bolas comprimem juntinhas num balão compacto!) ===
  if (fighter.state === 'CROUCH') {
    p.hipX = -6; p.hipY = -26; p.hipR = 25;
    p.chestX = 6; p.chestY = -48; p.chestR = 26;
    p.headX = 14; p.headY = -76; p.headR = 22;
    p.bodyY = -44; p.bodyH = 66; p.bodyW = 60; p.bodyTilt = 0.16;

    p.blSx = -14; p.blSy = -22; p.blCx = -22; p.blCy = -14; p.blEx = -24; p.blEy = -8;
    p.flSx = 12;  p.flSy = -22; p.flCx = 24;  p.flCy = -14; p.flEx = 26;  p.flEy = -8;
    p.baSx = -4;  p.baSy = -50; p.baCx = 8;   p.baCy = -42; p.baEx = 20;  p.baEy = -44;
    p.faSx = 14;  p.faSy = -50; p.faCx = 24;  p.faCy = -44; p.faEx = 34;  p.faEy = -52;
    return p;
  }

  // === JUMP (Bolinha giratória cel-shaded + giro turbo ciano no Super Jump!) ===
  if (fighter.state === 'JUMP') {
    const spinDir = fighter.vx * fighter.facing < -0.5 ? -1 : 1;
    const spinSpeed = fighter.isSuperJumping ? 0.58 : 0.42;
    p.isJumpBall = true;
    p.bodyY = -58;
    p.bodyW = 58;
    p.bodyH = 58;
    p.ballAngle = fighter.stateFrame * spinSpeed * spinDir;
    p.eyes = 'focus';
    return p;
  }

  // === HITSTUN (Chicote de inércia para trás — C-curve expressiva!) ===
  if (fighter.state === 'HITSTUN') {
    p.hipX = 4; p.hipY = -36; p.hipR = 23;
    p.chestX = -14; p.chestY = -70; p.chestR = 26;
    p.headX = -28; p.headY = -102; p.headR = 22;
    p.bodyX = -10; p.bodyY = -66; p.bodyTilt = -0.34;

    p.baSx = -16; p.baSy = -74; p.baCx = -32; p.baCy = -86; p.baEx = -42; p.baEy = -98;
    p.faSx = -4;  p.faSy = -74; p.faCx = 14;  p.faCy = -92; p.faEx = 26;  p.faEy = -106;
    p.blSx = -4;  p.blSy = -30; p.blCx = -18; p.blCy = -18; p.blEx = -24; p.blEy = -8;
    p.flSx = 10;  p.flSy = -30; p.flCx = 14;  p.flCy = -18; p.flEx = 16;  p.flEy = -8;
    p.eyes = 'hurt';
    return p;
  }

  // === BLOCK / GUARD ===
  if (fighter.state === 'BLOCKSTUN' || fighter.guardActive) {
    const low = fighter.guardCrouching;
    p.hipX = -6; p.hipY = low ? -26 : -36; p.hipR = 24;
    p.chestX = -4; p.chestY = low ? -48 : -68; p.chestR = 26;
    p.headX = -6; p.headY = low ? -74 : -102; p.headR = 22;
    p.bodyY = low ? -44 : -64; p.bodyH = low ? 66 : 84; p.bodyTilt = -0.1;

    p.baSx = -6; p.baSy = low ? -48 : -72; p.baCx = 12; p.baCy = low ? -50 : -72; p.baEx = 26; p.baEy = low ? -58 : -88;
    p.faSx = 6;  p.faSy = low ? -46 : -70; p.faCx = 20; p.faCy = low ? -48 : -70; p.faEx = 30; p.faEy = low ? -64 : -96;
    p.eyes = 'focus';
    return p;
  }

  // === KNOCKDOWN (As 3 bolas achatadas no chão!) ===
  if (fighter.state === 'KNOCKDOWN') {
    p.headX = -38; p.headY = -22; p.headR = 20;
    p.chestX = -8; p.chestY = -24; p.chestR = 24;
    p.hipX = 24;   p.hipY = -22; p.hipR = 22;
    p.bodyX = -12; p.bodyY = -24; p.bodyW = 86; p.bodyH = 44; p.bodyTilt = -0.08;

    p.baSx = -16; p.baSy = -24; p.baCx = -32; p.baCy = -16; p.baEx = -48; p.baEy = -12;
    p.faSx = 4;   p.faSy = -28; p.faCx = 18;  p.faCy = -22; p.faEx = 30;  p.faEy = -16;
    p.blSx = 24;  p.blSy = -20; p.blCx = 38;  p.blCy = -14; p.blEx = 52;  p.blEy = -10;
    p.flSx = 26;  p.flSy = -24; p.flCx = 40;  p.flCy = -22; p.flEx = 54;  p.flEy = -20;
    p.eyes = 'hurt';
    return p;
  }

  // === ATTACK (Animator's Survival Kit: Antecipação [-] -> Extremo [+1.08] -> Assentamento [->0]) ===
  if (fighter.state === 'ATTACK' && fighter.currentMove) {
    const m = fighter.currentMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;
    const k = computeThreeStateFactor(fighter.moveFrame, m); // Negativo na inércia/antecipação, +1 no extremo!
    const posK = Math.max(0, k);
    p.eyes = 'focus';

    switch (m.pose) {
      case 'punchLight':
        p.hipX = -2 + k * 4;
        p.chestX = 4 + k * 12; p.chestY = -72 - posK * 2;
        p.headX = 6 + k * 14;  p.headY = -108 - posK * 2;
        p.faSx = p.chestX + 10; p.faSy = p.chestY - 6;
        p.faCx = p.chestX + 14 + k * 28; p.faCy = -84;
        p.faEx = 22 + k * 66; p.faEy = -88;
        p.faW = isActive ? 21 : 18;
        p.baEx = -10 - posK * 14; p.baEy = -62;
        if (isActive) { p.hasSmear = true; p.smearX1 = 36; p.smearY1 = -88; p.smearX2 = 94; p.smearY2 = -88; p.smearColor = '#ffffff'; }
        break;

      case 'punchMedium':
        p.hipX = -2 + k * 6;
        p.chestX = 4 + k * 18; p.chestY = -72 - posK * 4;
        p.headX = 6 + k * 20;  p.headY = -108;
        p.faSx = p.chestX + 10; p.faSy = p.chestY - 6;
        p.faCx = p.chestX + 18 + k * 34; p.faCy = -88;
        p.faEx = 24 + k * 76; p.faEy = -94;
        p.faW = isActive ? 22 : 18;
        p.baEx = -18 - posK * 16; p.baEy = -66;
        if (isActive) { p.hasSmear = true; p.smearX1 = 32; p.smearY1 = -78; p.smearX2 = 104; p.smearY2 = -98; p.smearColor = '#28e7ff'; }
        break;

      case 'punchHeavy':
        // Antecipação bem marcada (recua pra trás na mola) -> Esticamento elástico gigante -> Assenta!
        p.hipX = k * 8; p.hipY = -36 + (isStartup ? 5 : 0);
        p.chestX = k * 24; p.chestY = -70 + (isStartup ? 8 : -4);
        p.headX = k * 28;  p.headY = -106 + (isStartup ? 10 : -4);
        p.faSx = p.chestX + 10; p.faSy = p.chestY - 6;
        p.faCx = p.chestX + 16 + k * 42; p.faCy = -84;
        p.faEx = 22 + k * 86; p.faEy = -86;
        p.faW = isActive ? 25 : 19;
        p.baSx = p.chestX - 10; p.baSy = p.chestY - 4;
        p.baEx = -22 - posK * 18; p.baEy = -68;
        if (isActive) { p.hasSmear = true; p.smearX1 = 30; p.smearY1 = -86; p.smearX2 = 114; p.smearY2 = -86; p.smearColor = '#ffe14d'; }
        break;

      case 'kickLight':
        p.hipX = -2 + k * 4;
        p.chestX = -2 - k * 10; p.chestY = -72;
        p.headX = -4 - k * 14;  p.headY = -108;
        p.flSx = p.hipX + 8; p.flSy = p.hipY + 4;
        p.flCx = 14 + k * 32; p.flCy = -26;
        p.flEx = 20 + k * 70; p.flEy = -26;
        p.flW = isActive ? 23 : 20;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -26; p.smearX2 = 96; p.smearY2 = -26; p.smearColor = '#66f7b4'; }
        break;

      case 'kickMedium':
        p.hipX = 2 + k * 8;
        p.chestX = -4 - k * 14; p.chestY = -72;
        p.headX = -8 - k * 18;  p.headY = -108;
        p.flSx = p.hipX + 10; p.flSy = p.hipY;
        p.flCx = 16 + k * 36; p.flCy = -48;
        p.flEx = 22 + k * 78; p.flEy = -62;
        p.flW = isActive ? 24 : 20;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -44; p.smearX2 = 104; p.smearY2 = -66; p.smearColor = '#28e7ff'; }
        break;

      case 'kickHeavy':
        // Chute lançador: agacha na antecipação e chicoteia a perna pro céu!
        p.hipX = 4 + k * 10; p.hipY = -36 - posK * 10 + (isStartup ? 8 : 0);
        p.chestX = -6 - k * 16; p.chestY = -72 - posK * 8 + (isStartup ? 10 : 0);
        p.headX = -14 - k * 20; p.headY = -106 - posK * 6 + (isStartup ? 12 : 0);
        p.flSx = p.hipX + 10; p.flSy = p.hipY - 4;
        p.flCx = 18 + k * 38; p.flCy = -64 - posK * 24;
        p.flEx = 24 + k * 78; p.flEy = -28 - posK * 88;
        p.flW = isActive ? 25 : 20;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 106; p.smearY2 = -118; p.smearColor = '#ff8c38'; }
        break;

      case 'crouchPunch':
        p.hipX = -6; p.hipY = -26; p.hipR = 25;
        p.chestX = 6 + k * 14; p.chestY = -48; p.chestR = 26;
        p.headX = 12 + k * 14; p.headY = -76; p.headR = 22;
        p.faSx = p.chestX + 8; p.faSy = p.chestY - 4;
        p.faCx = 20 + k * 30; p.faCy = -52;
        p.faEx = 22 + k * 66; p.faEy = -52;
        p.blEx = -24; p.blEy = -8; p.flEx = 24; p.flEy = -8;
        if (isActive) { p.hasSmear = true; p.smearX1 = 32; p.smearY1 = -52; p.smearX2 = 92; p.smearY2 = -52; p.smearColor = '#ffffff'; }
        break;

      case 'crouchKick':
      case 'sweep':
        p.hipX = -4 + k * 10; p.hipY = -24; p.hipR = 24;
        p.chestX = -10 - k * 16; p.chestY = -44; p.chestR = 25;
        p.headX = -16 - k * 20; p.headY = -70; p.headR = 21;
        p.flSx = p.hipX + 10; p.flSy = -18;
        p.flCx = 20 + k * 40; p.flCy = -14;
        p.flEx = 24 + k * 82; p.flEy = -12;
        p.flW = isActive ? 24 : 20;
        p.blEx = -26; p.blEy = -8;
        if (isActive) { p.hasSmear = true; p.smearX1 = 34; p.smearY1 = -14; p.smearX2 = 112; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;

      case 'uppercut':
        // Clássico Richard Williams: compressão funda no chão na antecipação -> esticão vertical absurdo no ativo!
        if (isStartup) {
          p.hipX = 2; p.hipY = -26; p.hipR = 26;
          p.chestX = 10; p.chestY = -46; p.chestR = 27;
          p.headX = 16; p.headY = -72; p.headR = 22;
          p.faSx = 14; p.faSy = -48; p.faCx = 18; p.faCy = -32; p.faEx = 26; p.faEy = -28;
        } else {
          p.hipX = 4; p.hipY = -46 - posK * 22; p.hipR = 22;
          p.chestX = 10; p.chestY = -88 - posK * 26; p.chestR = 24;
          p.headX = 8; p.headY = -126 - posK * 24; p.headR = 21;
          p.faSx = 14; p.faSy = p.chestY - 6;
          p.faCx = 34 + posK * 14; p.faCy = p.chestY - 38 * posK;
          p.faEx = 34 + posK * 22; p.faEy = -84 - posK * 78;
          p.faW = isActive ? 25 : 19;
          p.baEx = -22; p.baEy = -58 - posK * 14;
        }
        if (isActive) { p.hasSmear = true; p.smearX1 = 40; p.smearY1 = -44; p.smearX2 = 58; p.smearY2 = -160; p.smearColor = '#ff5c9b'; }
        break;

      case 'airKick':
        p.hipX = 0; p.hipY = -44; p.hipR = 23;
        p.chestX = -10 - k * 8; p.chestY = -72; p.chestR = 25;
        p.headX = -14 - k * 10; p.headY = -104; p.headR = 21;
        p.flSx = p.hipX + 8; p.flSy = p.hipY + 4;
        p.flCx = 16 + k * 34; p.flCy = -28;
        p.flEx = 24 + k * 68; p.flEy = -16;
        p.flW = isActive ? 24 : 20;
        p.blEx = -26; p.blEy = -26;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 96; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;

      case 'hadouken':
      case 'superBeam':
        if (isStartup) {
          // Estado 1: Carrega as duas mãos perto da cintura, tronco recuado!
          p.hipX = -6; p.hipY = -34; p.hipR = 24;
          p.chestX = -16; p.chestY = -66; p.chestR = 26;
          p.headX = -18; p.headY = -102; p.headR = 22;
          p.baSx = -16; p.baSy = -66; p.baCx = -24; p.baCy = -64; p.baEx = -14; p.baEy = -72;
          p.faSx = -6;  p.faSy = -66; p.faCx = -14; p.faCy = -62; p.faEx = -4;  p.faEy = -70;
        } else {
          // Estado 2 & 3: Projeta as 3 bolas à frente disparando a energia!
          p.hipX = 6 * posK; p.hipY = -36; p.hipR = 23;
          p.chestX = 18 * posK; p.chestY = -68; p.chestR = 26;
          p.headX = 24 * posK; p.headY = -102; p.headR = 22;
          p.baSx = p.chestX - 4; p.baSy = -72; p.baCx = 28 * posK; p.baCy = -76; p.baEx = 58 * posK; p.baEy = -78;
          p.faSx = p.chestX + 8; p.faSy = -70; p.faCx = 32 * posK; p.faCy = -72; p.faEx = 64 * posK; p.faEy = -74;
        }
        break;

      default:
        break;
    }

    // Atualiza origens dos braços/pernas se não foram fixados manualmente
    if (m.pose !== 'uppercut' && m.pose !== 'hadouken' && m.pose !== 'superBeam') {
      p.baSx = p.chestX - 10; p.baSy = p.chestY - 4;
      p.blSx = p.hipX - 10;   p.blSy = p.hipY + 6;
    }
  }

  return p;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    // alpha:false economiza memória GPU e evita composição transparente pesada no Chrome Android!
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.camX = STAGE.width * 0.5;
    this.camY = STAGE.height * 0.5;
    this.camZoom = 1;
    this.shakeX = 0;
    this.shakeY = 0;

    // 1. Cenário estático Brazilcore (1 único drawImage!)
    this.stageImg = this._loadImage('./assets/stage-barzinho.webp');

    // 2. Camada Acetato "Teatrinho de Papel" estilo Fiona Staples (Saga)
    this.crowdLeftImg = this._loadImage('./assets/crowd-left.webp');
    this.crowdLeftArmImg = this._loadImage('./assets/crowd-left-arm.webp');
    this.crowdRightImg = this._loadImage('./assets/crowd-right.webp');
    this.crowdRightArmImg = this._loadImage('./assets/crowd-right-arm.webp');
    this.carameloImg = this._loadImage('./assets/caramelo.webp');
    this.carameloTailImg = this._loadImage('./assets/caramelo-tail.webp');
  }

  _loadImage(src) {
    const img = new Image();
    img._ready = false;
    img.onload = () => { img._ready = true; };
    img.src = src;
    return img;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const rawDpr = window.devicePixelRatio || 1;
    const maxDpr = rect.width > 700 ? 1.25 : 1.5;
    const dpr = Math.min(rawDpr, maxDpr);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(state) {
    const { ctx, canvas } = this;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / STAGE.width, ch / STAGE.height);

    // Câmera acompanha horizontalmente E sobe para o céu durante Air Rave (MvC2!)
    const targetCamX = (state.hero.x + state.dummy.x) * 0.5;
    const highestY = Math.min(state.hero.y, state.dummy.y);
    const liftAmount = Math.max(0, STAGE.floorY - 125 - highestY);
    const targetCamY = STAGE.height * 0.5 - Math.min(260, liftAmount * 0.88);

    this.camX += (targetCamX - this.camX) * 0.14;
    this.camY += (targetCamY - this.camY) * 0.16;

    const targetZoom = state.superFreeze > 0 ? 1.09 : state.hyperBgTimer > 0 ? 1.03 : 1.0;
    this.camZoom += (targetZoom - this.camZoom) * 0.16;

    const shakeMag = state.shakeFrames > 0 ? state.shakeStrength * (state.shakeFrames / 10) : 0;
    this.shakeX = shakeMag ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    this.shakeY = shakeMag ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    ctx.save();
    ctx.fillStyle = state.hyperBgTimer > 0 ? PALETTE.hyperBg1 : PALETTE.skyBand1;
    ctx.fillRect(0, 0, cw, ch);

    const coverScale = Math.max(cw / STAGE.width, ch / STAGE.height) * this.camZoom;
    const camOffsetX = (this.camX - STAGE.width * 0.5) * 0.24;
    const camOffsetY = this.camY - STAGE.height * 0.5;

    if (state.hyperBgTimer > 0) {
      this._drawHyperBackground(ctx, cw, ch, state.tick, state.superFreeze, state.hyperFinishTimer);
    }

    ctx.translate(cw * 0.5 + this.shakeX * scale, ch * 0.5 + this.shakeY * scale);
    ctx.scale(coverScale, coverScale);
    ctx.translate(-STAGE.width * 0.5 - camOffsetX, -STAGE.height * 0.5 - camOffsetY);

    if (state.hyperBgTimer <= 0) {
      this._drawStage(ctx, state, camOffsetX);
      // Camada Acetato "Teatrinho de Papel" (Torcida Verde/Amarelo + Vermelho/Estrela + Caramelo Fiona Staples!)
      this._drawAcetateCrowdLayer(ctx, state);
    } else {
      this._drawHyperDeck(ctx);
    }

    // 2. Sombras de contato no chão
    this._drawShadow(ctx, state.dummy);
    this._drawShadow(ctx, state.hero);

    // 3. Rastros fantasmas (Super Jump, Dash e Rolamento KOF)
    this._drawAfterimages(ctx, state.hero);

    // 4. Lutadores (Zero clip!)
    this._drawFighter(ctx, state.dummy, state.tick);
    this._drawFighter(ctx, state.hero, state.tick);

    // 5. Projéteis (Pool fixo)
    for (let i = 0; i < state.projectiles.length; i++) {
      const p = state.projectiles[i];
      if (p.active) this._drawProjectile(ctx, p, state.tick);
    }

    // 6. Partículas (Pool fixo)
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      if (pt.active) this._drawParticle(ctx, pt);
    }

    // 7. Debug opcional de Hitboxes
    if (state.showHitboxes) {
      this._drawHitboxes(ctx, state.hero, state.dummy, state.projectiles);
    }

    ctx.restore();

    // 8. HUD limpa 100% chapada dentro da viewport arredondada
    this._drawHUD(ctx, cw, ch, state);
  }

  _drawStage(ctx, state, camOffset) {
    const tick = state.tick;
    const stageX = -110;
    const stageY = -120;
    const stageW = 1060;
    const stageH = 592;

    // 1. Extensão do céu alto para Air Rave
    ctx.fillStyle = '#0d4e66';
    ctx.fillRect(-180, -460, STAGE.width + 360, 145);
    ctx.fillStyle = '#187c94';
    ctx.fillRect(-180, -315, STAGE.width + 360, 100);
    ctx.fillStyle = '#31aeb4';
    ctx.fillRect(-180, -215, STAGE.width + 360, 62);
    ctx.fillStyle = '#54cbbe';
    ctx.fillRect(-180, -153, STAGE.width + 360, 46);

    ctx.fillStyle = '#e8f9e4';
    const highCloudX1 = ((160 + tick * 0.14 - camOffset * 0.2) % (STAGE.width + 300)) - 150;
    const highCloudX2 = ((560 + tick * 0.1 - camOffset * 0.2) % (STAGE.width + 300)) - 150;
    drawRoundedRect(ctx, highCloudX1, -245, 165, 28, 14);
    ctx.fill();
    drawRoundedRect(ctx, highCloudX2, -172, 130, 22, 11);
    ctx.fill();

    // 2. Cenário estático Barzinho Brazilcore
    if (this.stageImg._ready) {
      ctx.drawImage(this.stageImg, stageX, stageY, stageW, stageH);
      ctx.fillStyle = '#484c52';
      ctx.fillRect(-180, stageY + stageH - 2, STAGE.width + 360, 120);
    } else {
      ctx.fillStyle = '#54cbbe';
      ctx.fillRect(-160, -120, STAGE.width + 320, 440);
      ctx.fillStyle = '#d9b587';
      ctx.fillRect(-160, 320, STAGE.width + 320, 110);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(-160, 430, STAGE.width + 320, 24);
    }

    // 3. Gambiarra de lâmpadas piscando quente
    for (let i = 0; i < BAR_BULBS.length; i++) {
      const bx = stageX + stageW * BAR_BULBS[i][0];
      const by = stageY + stageH * BAR_BULBS[i][1];
      const pulse = 0.45 + 0.55 * Math.sin(tick * 0.08 + i * 0.85);
      ctx.fillStyle = pulse > 0.65 ? '#fff5b0' : '#ffcf54';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + pulse * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Bem-te-vi amarelo no alto do céu
    const birdCycle = (tick * 1.35) % 1650;
    if (birdCycle < 1050) {
      const birdX = -90 + birdCycle;
      const birdY = 26 + Math.sin(tick * 0.12) * 8;
      const wing = Math.sin(tick * 0.42) * 6;
      ctx.strokeStyle = '#221324';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(birdX - 8, birdY - wing);
      ctx.lineTo(birdX, birdY);
      ctx.lineTo(birdX + 8, birdY - wing);
      ctx.stroke();
      ctx.fillStyle = '#ffd633';
      ctx.beginPath();
      ctx.arc(birdX, birdY + 1, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Camada "Acetato / Teatrinho de Papel" por cima do cenário:
   * - Esquerda: torcida Verde e Amarelo (camisa da seleção) respirando + 1 braço se mexendo
   * - Direita: torcida Vermelha com estrela branca respirando + 1 braço se mexendo
   * - Centro-fundo: cachorro Caramelo brasileiro (estilo Fiona Staples) respirando + abanando o rabo!
   */
  _drawAcetateCrowdLayer(ctx, state) {
    const tick = state.tick;
    const excited = state.dummy.y < STAGE.floorY - 70 || state.shakeFrames > 0 || state.combo.hits >= 3;
    const waveSpeed = excited ? 0.24 : 0.085;
    const waveAmp = excited ? 0.16 : 0.095;

    // 1. Torcida Esquerda (Verde e Amarelo — Seleção)
    if (this.crowdLeftImg._ready) {
      const cfg = ACETATE_PARTS.crowdLeft;
      const breathScaleY = 1 + Math.sin(tick * 0.055) * 0.014;
      const hop = excited ? Math.abs(Math.sin(tick * 0.22)) * 3.5 : 0;

      // Sombra sutil ancorando o recorte de papel na calçada
      ctx.fillStyle = 'rgba(30, 20, 15, 0.20)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.49, cfg.yBase - 2, cfg.w * 0.44, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase - hop);
      ctx.scale(1, breathScaleY);
      ctx.drawImage(this.crowdLeftImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);

      // 1 braço erguido articulado no estilo teatrinho de papel
      if (this.crowdLeftArmImg._ready) {
        const a = cfg.arm;
        const px = -cfg.w * 0.5 + a.pivotBaseX * cfg.w;
        const py = -cfg.h + a.pivotBaseY * cfg.h;
        const aw = a.rectW * cfg.w;
        const ah = a.rectH * cfg.h;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.sin(tick * waveSpeed) * waveAmp);
        ctx.drawImage(this.crowdLeftArmImg, -a.pivotPartX * aw, -a.pivotPartY * ah, aw, ah);
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. Torcida Direita (Vermelho com Estrela Branca)
    if (this.crowdRightImg._ready) {
      const cfg = ACETATE_PARTS.crowdRight;
      const breathScaleY = 1 + Math.sin(tick * 0.055 + 2.1) * 0.014;
      const hop = excited ? Math.abs(Math.sin(tick * 0.22 + 1.2)) * 3.5 : 0;

      ctx.fillStyle = 'rgba(30, 20, 15, 0.20)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.51, cfg.yBase - 2, cfg.w * 0.44, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase - hop);
      ctx.scale(1, breathScaleY);
      ctx.drawImage(this.crowdRightImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);

      // 1 braço erguido articulado no estilo teatrinho de papel
      if (this.crowdRightArmImg._ready) {
        const a = cfg.arm;
        const px = -cfg.w * 0.5 + a.pivotBaseX * cfg.w;
        const py = -cfg.h + a.pivotBaseY * cfg.h;
        const aw = a.rectW * cfg.w;
        const ah = a.rectH * cfg.h;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.sin(tick * waveSpeed + 1.6) * waveAmp);
        ctx.drawImage(this.crowdRightArmImg, -a.pivotPartX * aw, -a.pivotPartY * ah, aw, ah);
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. Cachorro Caramelo Brasileiro (estilo Fiona Staples)
    if (this.carameloImg._ready) {
      const cfg = ACETATE_PARTS.caramelo;
      const hop = excited ? Math.abs(Math.sin(tick * 0.34)) * 7 : 0;
      const breathScaleY = 1 + Math.sin(tick * 0.09 + 0.8) * 0.018;
      const tailWag = Math.sin(tick * (excited ? 0.5 : 0.19)) * (excited ? 0.26 : 0.14);

      ctx.fillStyle = 'rgba(30, 20, 15, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.45, cfg.yBase - 1, cfg.w * 0.42, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase - hop);
      ctx.scale(1, breathScaleY);

      // Rabo recortado atrás do corpo abanando!
      if (this.carameloTailImg._ready) {
        const t = cfg.tail;
        const px = -cfg.w * 0.5 + t.pivotBaseX * cfg.w;
        const py = -cfg.h + t.pivotBaseY * cfg.h;
        const tw = t.rectW * cfg.w;
        const th = t.rectH * cfg.h;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(tailWag);
        ctx.drawImage(this.carameloTailImg, -t.pivotPartX * tw, -t.pivotPartY * th, tw, th);
        ctx.restore();
      }

      ctx.drawImage(this.carameloImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);
      ctx.restore();
    }
  }

  // === HYPER BACKGROUND DRAMÁTICO (TROCA TOTAL DE FUNDO ESTILO MvC2!) ===
  _drawHyperBackground(ctx, cw, ch, tick, superFreeze, hyperFinishTimer) {
    if ((superFreeze > 17 && superFreeze % 2 === 0) || (hyperFinishTimer > 28 && hyperFinishTimer % 2 === 0)) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      return;
    }

    ctx.fillStyle = PALETTE.hyperBg1;
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(cw * 0.5, ch * 0.5);
    const baseRot = tick * 0.09;
    const rayLen = Math.hypot(cw, ch);
    for (let i = 0; i < 12; i++) {
      const a0 = baseRot + (i * Math.PI * 2) / 12;
      const a1 = a0 + Math.PI / 16;
      ctx.fillStyle = i % 3 === 0 ? PALETTE.hyperRayA : i % 3 === 1 ? PALETTE.hyperRayB : PALETTE.hyperBg2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * rayLen, Math.sin(a0) * rayLen);
      ctx.lineTo(Math.cos(a1) * rayLen, Math.sin(a1) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    for (let i = 0; i < 8; i++) {
      const y = ((i * 67 + tick * 7) % ch);
      const w = cw * (0.28 + (i % 3) * 0.16);
      const x = ((tick * (28 + i * 4) + i * 190) % (cw + w)) - w;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.hyperRayC : '#ffffff';
      ctx.fillRect(x, y, w, 5 + (i % 3) * 3);
    }
  }

  _drawHyperDeck(ctx) {
    const deckX = 30;
    const deckY = STAGE.floorY - 12;
    const deckW = STAGE.width - 60;
    ctx.fillStyle = '#181033';
    ctx.strokeStyle = '#28e7ff';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, deckX, deckY, deckW, 34, 14);
    ctx.fill();
    ctx.stroke();
  }

  _drawShadow(ctx, fighter) {
    const heightAboveFloor = Math.max(0, STAGE.floorY - fighter.y);
    const factor = Math.max(0.32, 1 - heightAboveFloor / 340);
    ctx.fillStyle = 'rgba(18, 28, 40, 0.34)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, STAGE.floorY + 3, 40 * factor, 10 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAfterimages(ctx, fighter) {
    for (let i = 0; i < fighter.afterimages.length; i++) {
      const img = fighter.afterimages[i];
      if (!img.active) continue;
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.72;
      ctx.translate(img.x, img.y);
      ctx.scale(img.facing, 1);
      ctx.fillStyle = fighter.state === 'DASH' ? '#ff9ec4' : '#28e7ff';
      ctx.beginPath();
      ctx.arc(-2, -38, 22, 0, Math.PI * 2);
      ctx.arc(4, -72, 24, 0, Math.PI * 2);
      ctx.arc(8, -106, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Desenha o Hero Rosa no conceito "3 Bolas de Sinuca dentro de um Balão":
   * ZERO contornos internos entre cabeça/torso/quadril/braços/pernas!
   * Apenas a membrana contínua elástica envolvendo as 3 massas em movimento.
   */
  _drawBalloonHero(ctx, pose, base, shade, light, outline) {
    const pad = 5.5; // Espessura da silhueta externa ÚNICA do balão

    // === PASSADA 1: SILHUETA EXTERNA ÚNICA (O CONTORNO DO BALÃO) ===
    ctx.fillStyle = outline;
    ctx.strokeStyle = outline;

    // Membros traseiros + dianteiros (engrossados para formar a borda externa unificada)
    strokeBalloonLimb(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW + pad * 2);
    strokeBalloonLimb(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW + pad * 2);
    strokeBalloonLimb(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW + pad * 2);
    strokeBalloonLimb(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW + pad * 2);

    // Membrana elástica envolvendo as 3 bolas de sinuca (Quadril <-> Peito <-> Cabeça)
    fillBalloonBridge(ctx, pose.hipX, pose.hipY, pose.hipR + pad, pose.chestX, pose.chestY, pose.chestR + pad, 0.16);
    fillBalloonBridge(ctx, pose.chestX, pose.chestY, pose.chestR + pad, pose.headX, pose.headY, pose.headR + pad, 0.22);

    ctx.beginPath();
    ctx.arc(pose.hipX, pose.hipY, pose.hipR + pad, 0, Math.PI * 2);
    ctx.arc(pose.chestX, pose.chestY, pose.chestR + pad, 0, Math.PI * 2);
    ctx.arc(pose.headX, pose.headY, pose.headR + pad, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 2: PELE UNIFICADA DO BALÃO (100% SEM LINHAS INTERNAS!) ===
    // Membros traseiros em sombra suave (profundidade sem contorno preto cortando a forma!)
    ctx.strokeStyle = shade;
    strokeBalloonLimb(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW);
    strokeBalloonLimb(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW);

    // Perna da frente + Membrana das 3 bolas + Braço da frente todos na MESMA superfície contínua!
    ctx.fillStyle = base;
    ctx.strokeStyle = base;
    strokeBalloonLimb(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW);

    fillBalloonBridge(ctx, pose.hipX, pose.hipY, pose.hipR, pose.chestX, pose.chestY, pose.chestR, 0.16);
    fillBalloonBridge(ctx, pose.chestX, pose.chestY, pose.chestR, pose.headX, pose.headY, pose.headR, 0.22);

    ctx.beginPath();
    ctx.arc(pose.hipX, pose.hipY, pose.hipR, 0, Math.PI * 2);
    ctx.arc(pose.chestX, pose.chestY, pose.chestR, 0, Math.PI * 2);
    ctx.arc(pose.headX, pose.headY, pose.headR, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 3: VOLUME ORGÂNICO DO LÁTEX (SOMBRA CONTÍNUA + BRILHO ESPECULAR) ===
    // Faixa de sombra cel-shaded contínua na borda posterior das 3 massas
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(pose.hipX - 6, pose.hipY + 2, pose.hipR * 0.62, 0, Math.PI * 2);
    ctx.arc(pose.chestX - 8, pose.chestY + 2, pose.chestR * 0.62, 0, Math.PI * 2);
    ctx.arc(pose.headX - 7, pose.headY + 1, pose.headR * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Reafirma o núcleo frontal limpo de cada bola para a sombra virar uma meia-lua suave e contínua!
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(pose.hipX + 2, pose.hipY - 1, pose.hipR * 0.72, 0, Math.PI * 2);
    ctx.arc(pose.chestX + 2, pose.chestY - 1, pose.chestR * 0.76, 0, Math.PI * 2);
    ctx.arc(pose.headX + 2, pose.headY - 1, pose.headR * 0.74, 0, Math.PI * 2);
    ctx.fill();

    // Braço da frente fundido por cima sem linha interna dividindo o ombro!
    ctx.strokeStyle = base;
    strokeBalloonLimb(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW);

    // Brilho de borracha/balão na curva superior da cabeça e no punho/ombro
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(pose.headX - 3, pose.headY - pose.headR * 0.52, 8.5, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(pose.chestX + 6, pose.chestY - pose.chestR * 0.42, 7, 3.5, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Expressão limpa na bola da cabeça
    const ex = pose.headX + 6;
    const ey = pose.headY - 2;
    if (pose.eyes === 'hurt') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 5, ey - 4); ctx.lineTo(ex + 2, ey); ctx.lineTo(ex - 5, ey + 4);
      ctx.moveTo(ex + 11, ey - 4); ctx.lineTo(ex + 5, ey); ctx.lineTo(ex + 11, ey + 4);
      ctx.stroke();
    } else if (pose.eyes === 'blink') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey); ctx.lineTo(ex + 2, ey);
      ctx.moveTo(ex + 6, ey); ctx.lineTo(ex + 12, ey);
      ctx.stroke();
    } else {
      ctx.fillStyle = outline;
      const eh = pose.eyes === 'focus' ? 8.5 : 10.5;
      drawRoundedRect(ctx, ex - 4, ey - eh * 0.5, 5.5, eh, 2.8);
      ctx.fill();
      drawRoundedRect(ctx, ex + 6, ey - eh * 0.5, 5.5, eh, 2.8);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 2.2, 1.6, 0, Math.PI * 2);
      ctx.arc(ex + 9.2, ey - 2.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawFighter(ctx, fighter, tick) {
    const pose = computePose(fighter, tick);
    const isFlash = fighter.hitFlash > 0 && fighter.hitFlash % 2 === 1;

    const base = isFlash ? '#ffffff' : fighter.isDummy ? PALETTE.dummyBase : PALETTE.heroBase;
    const shade = isFlash ? '#ffe6f0' : fighter.isDummy ? PALETTE.dummyShade : PALETTE.heroShade;
    const light = isFlash ? '#ffffff' : fighter.isDummy ? PALETTE.dummyLight : PALETTE.heroLight;
    const outline = PALETTE.outline;

    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing * fighter.scaleX, fighter.scaleY);

    // Pulo / Rolamento em bolinha giratória elástica (sem contornos internos!)
    if (pose.isJumpBall) {
      const r = 30;
      ctx.save();
      ctx.translate(0, pose.bodyY);
      ctx.rotate(pose.ballAngle);

      ctx.fillStyle = base;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, 0.35, Math.PI + 0.35);
      ctx.fill();

      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-6, -13, 11, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fighter.isSuperJumping ? '#28e7ff' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, -0.6, 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, Math.PI - 0.6, Math.PI + 0.85);
      ctx.stroke();

      ctx.restore();
      ctx.restore();
      return;
    }

    if (!fighter.isDummy) {
      // === PERSONAGEM ROSA: 3 BOLAS DE SINUCA NO BALÃO (PLASTICIDADE TOTAL!) ===
      this._drawBalloonHero(ctx, pose, base, shade, light, outline);
    } else {
      // === DUMMY DE TREINO ===
      drawCapsuleLimb(ctx, pose.blSx, pose.blSy, pose.blEx, pose.blEy, 18, shade, outline);
      drawCapsuleLimb(ctx, pose.baSx, pose.baSy, pose.baEx, pose.baEy, 16, shade, outline);
      drawCapsuleLimb(ctx, pose.flSx, pose.flSy, pose.flEx, pose.flEy, 19, base, outline);

      ctx.save();
      ctx.translate(pose.bodyX, pose.bodyY);
      ctx.rotate(pose.bodyTilt);

      const bw = pose.bodyW;
      const bh = pose.bodyH;
      const radius = Math.min(bw, bh) * 0.49;

      drawRoundedRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, radius);
      ctx.fillStyle = base;
      ctx.fill();

      ctx.fillStyle = shade;
      drawRoundedRect(ctx, -bw * 0.44, -bh * 0.34, bw * 0.34, bh * 0.72, bw * 0.17);
      ctx.fill();

      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(bw * 0.08, -bh * 0.33, bw * 0.22, bh * 0.1, -0.14, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, radius);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
      ctx.stroke();

      const faceY = -bh * 0.2;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, faceY); ctx.lineTo(22, faceY);
      ctx.moveTo(12, faceY - 8); ctx.lineTo(12, faceY + 8);
      ctx.stroke();

      ctx.strokeStyle = '#586475';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(6, 8, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      drawCapsuleLimb(ctx, pose.faSx, pose.faSy, pose.faEx, pose.faEy, 17, base, outline);
    }

    // Rastro de impacto chapado (smear)
    if (pose.hasSmear) {
      ctx.strokeStyle = pose.smearColor;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pose.smearX1, pose.smearY1);
      ctx.lineTo(pose.smearX2, pose.smearY2);
      ctx.stroke();
    }

    // Escudo chapado de defesa
    if (fighter.guardActive && fighter.state !== 'ATTACK' && fighter.state !== 'HITSTUN') {
      const shieldY = fighter.guardCrouching ? -44 : -72;
      const shieldH = fighter.guardCrouching ? 42 : 62;
      ctx.strokeStyle = fighter.twoFingerGuard ? '#28e7ff' : '#96f2ff';
      ctx.lineWidth = fighter.twoFingerGuard ? 6 : 4;
      ctx.beginPath();
      ctx.arc(24, shieldY, shieldH * 0.78, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawProjectile(ctx, proj, tick) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    const pulse = 1 + Math.sin(tick * 0.5) * 0.1;

    ctx.fillStyle = proj.colorOuter;
    ctx.beginPath();
    ctx.ellipse(-proj.facing * proj.radius * 0.9, 0, proj.radius * 1.45, proj.radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = proj.colorInner;
    ctx.beginPath();
    ctx.arc(proj.facing * 4, -2, proj.radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawParticle(ctx, pt) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);

    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (1.8 - alpha), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -pt.size, -pt.size * 0.34, pt.size * 2, pt.size * 0.68, pt.size * 0.34);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHitboxes(ctx, hero, dummy, projectiles) {
    const drawBox = (box, stroke, fill) => {
      if (!box) return;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    };

    drawBox(hero.hurtbox, '#3cf08c', 'rgba(60,240,140,0.2)');
    drawBox(dummy.hurtbox, '#3cf08c', 'rgba(60,240,140,0.2)');
    drawBox(hero.getActiveHitbox(), '#ff415f', 'rgba(255,65,95,0.28)');
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (p.active) {
        drawBox({ x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 }, '#ffbe2e', 'rgba(255,190,46,0.25)');
      }
    }
  }

  _drawHUD(ctx, cw, ch, state) {
    const padX = Math.max(14, cw * 0.035);
    const topY = Math.max(10, ch * 0.032);
    const barW = (cw - padX * 2 - 44) * 0.5;
    const barH = Math.max(14, ch * 0.038);

    ctx.save();

    this._drawHealthBar(ctx, padX, topY, barW, barH, state.hero, false);
    this._drawHealthBar(ctx, cw - padX - barW, topY, barW, barH, state.dummy, true);

    ctx.fillStyle = '#121824';
    ctx.strokeStyle = '#3e4c60';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cw * 0.5 - 18, topY - 2, 36, barH + 4, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5bf22';
    ctx.font = `900 ${Math.max(11, Math.round(barH * 0.65))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', cw * 0.5, topY + barH * 0.5 + 1);

    const superY = topY + barH + 6;
    const superH = Math.max(8, Math.round(barH * 0.5));
    const superW = barW * 0.8;
    const superPct = Math.max(0, Math.min(1, state.hero.superMeter / 100));
    const isFull = superPct >= 1;

    ctx.fillStyle = '#101620';
    ctx.strokeStyle = isFull ? '#ffffff' : '#313d4d';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, padX, superY, superW, superH, superH * 0.5);
    ctx.fill();
    ctx.stroke();

    if (superPct > 0.01) {
      ctx.fillStyle = isFull ? (state.tick % 16 < 8 ? '#ffbe22' : '#ff3b9a') : '#28e7ff';
      drawRoundedRect(ctx, padX + 2, superY + 2, (superW - 4) * superPct, superH - 4, superH * 0.5);
      ctx.fill();
    }

    ctx.fillStyle = isFull ? '#ffe378' : '#d2e2ee';
    ctx.font = `900 ${Math.max(9, Math.round(superH * 0.92))}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isFull ? 'HYPER PRONTO! APERTE ★' : `HYPER ${Math.floor(state.hero.superMeter)}%`, padX, superY + superH + 4);

    if (state.combo.displayTimer > 0 && state.combo.hits > 0) {
      const pop = Math.min(1, state.combo.popScale);
      const comboX = padX + 4;
      const comboY = topY + barH + superH + 30;

      ctx.save();
      ctx.translate(comboX, comboY);
      ctx.scale(1 + pop * 0.18, 1 + pop * 0.18);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const bigSize = Math.max(22, Math.round(ch * 0.075));
      ctx.font = `900 italic ${bigSize}px system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = PALETTE.outline;
      const hitText = `${state.combo.hits} ${state.combo.hits === 1 ? 'HIT' : 'HITS'}`;
      ctx.strokeText(hitText, 0, 0);
      ctx.fillStyle = state.combo.hits >= 5 ? '#ffbe22' : '#ff5c9b';
      ctx.fillText(hitText, 0, 0);

      if (state.combo.callout) {
        const subSize = Math.max(11, Math.round(ch * 0.034));
        ctx.font = `900 italic ${subSize}px system-ui, sans-serif`;
        ctx.strokeText(state.combo.callout, 0, bigSize + 2);
        ctx.fillStyle = '#28e7ff';
        ctx.fillText(state.combo.callout, 0, bigSize + 2);
      }

      const dmgSize = Math.max(10, Math.round(ch * 0.026));
      ctx.font = `800 ${dmgSize}px system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${state.combo.damage} DANO`, 2, bigSize + Math.max(16, ch * 0.046));
      ctx.restore();
    }

    if (state.superBannerTimer > 0 || state.hyperFinishTimer > 0) {
      const isFinish = state.hyperFinishTimer > 0;
      const text = isFinish ? 'HYPER RELLIK FINISH!!' : 'HYPER RELLIK COMBO!!';
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.34);
      ctx.rotate(-0.04);

      ctx.fillStyle = isFinish ? '#ff3b9a' : '#150d2e';
      ctx.fillRect(-cw * 0.6, -26, cw * 1.2, 52);
      ctx.fillStyle = '#ffbe22';
      ctx.fillRect(-cw * 0.6, -26, cw * 1.2, 4);
      ctx.fillRect(-cw * 0.6, 22, cw * 1.2, 4);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sz = Math.max(20, Math.round(ch * 0.082));
      ctx.font = `900 italic ${sz}px system-ui, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText(text, 0, 1);
      ctx.fillStyle = isFinish ? '#ffffff' : '#ffbe22';
      ctx.fillText(text, 0, 1);
      ctx.restore();
    }

    if (state.launcherHintTimer > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 italic ${Math.max(13, Math.round(ch * 0.04))}px system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText('▲ APERTE CIMA PARA AIR RAVE!', cw * 0.5, ch * 0.22);
      ctx.fillStyle = '#28e7ff';
      ctx.fillText('▲ APERTE CIMA PARA AIR RAVE!', cw * 0.5, ch * 0.22);
    }

    if (state.showHitboxes) {
      const info = `${state.fps} FPS | HERO: ${state.hero.state}${state.hero.currentMove ? ` (${state.hero.currentMove.id})` : ''} | Y:${Math.round(STAGE.floorY - state.hero.y)}`;
      ctx.fillStyle = '#0e141f';
      drawRoundedRect(ctx, cw * 0.5 - 180, ch - 26, 360, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#7bf5ff';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info, cw * 0.5, ch - 17);
    }

    ctx.restore();
  }

  _drawHealthBar(ctx, x, y, w, h, fighter, flipRight) {
    const pct = Math.max(0, Math.min(1, fighter.hp / fighter.maxHp));
    const trailPct = Math.max(pct, Math.min(1, fighter.displayHp / fighter.maxHp));

    ctx.fillStyle = '#121824';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, x, y, w, h, h * 0.5);
    ctx.fill();
    ctx.stroke();

    const innerW = w - 6;
    const innerH = h - 6;

    if (trailPct > 0.005) {
      const tw = innerW * trailPct;
      const tx = flipRight ? x + 3 : x + 3 + (innerW - tw);
      ctx.fillStyle = '#f5bf22';
      drawRoundedRect(ctx, tx, y + 3, tw, innerH, innerH * 0.5);
      ctx.fill();
    }

    if (pct > 0.005) {
      const fw = innerW * pct;
      const fx = flipRight ? x + 3 : x + 3 + (innerW - fw);
      ctx.fillStyle = fighter.isDummy ? '#98a6b8' : '#ff5c9b';
      drawRoundedRect(ctx, fx, y + 3, fw, innerH, innerH * 0.5);
      ctx.fill();
    }
  }
}
