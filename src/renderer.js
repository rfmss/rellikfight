// Rellik Fight v0.6 — Renderizador Zero-GC:
// - Hero: Fall Guy Autoral no estilo "Balão" (feijão gordinho sem contornos internos, membros curtos que esticam na pancada, rostinho simpático próprio)
// - Especial: Mega Optic Blast (Ciclope / MvC2) — 48 HITS + metamorfose de ida e volta + olhos arregalados!
// - Camada Acetato estilo Fiona Staples: torcida firme no chão (sem pular!), caramelo abanando o rabo e Mesa de Bar com cerveja & bolinhos de feijoada que chacoalha a cada pancada!

import { PALETTE, STAGE } from './constants.js';

// Posições normalizadas das lampadinhas no varal do toldo de assets/stage-barzinho.webp
const BAR_BULBS = [
  [0.106, 0.518], [0.134, 0.525], [0.163, 0.514], [0.204, 0.522],
  [0.244, 0.515], [0.281, 0.524], [0.304, 0.516], [0.335, 0.506],
  [0.362, 0.512], [0.388, 0.508], [0.486, 0.515], [0.514, 0.528],
  [0.542, 0.534], [0.576, 0.541]
];

// Geometria exata da Camada Acetato (Teatrinho de Papel — estilo Fiona Staples)
const ACETATE_PARTS = {
  crowdLeft: {
    x: 42, yBase: 365, w: 214, h: 158,
    arm: {
      pivotBaseX: 0.8780, pivotBaseY: 0.2460,
      rectW: 0.1333, rectH: 0.2684,
      pivotPartX: 0.0850, pivotPartY: 0.9167
    }
  },
  crowdRight: {
    x: 582, yBase: 366, w: 216, h: 169,
    arm: {
      pivotBaseX: 0.9180, pivotBaseY: 0.2280,
      rectW: 0.0917, rectH: 0.2427,
      pivotPartX: 0.5827, pivotPartY: 0.9396
    }
  },
  barTable: {
    x: 342, yBase: 374, w: 86, h: 110
  },
  caramelo: {
    x: 452, yBase: 372, w: 50, h: 72,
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
 * Ponte convexa/suave da membrana do balão envolvendo duas massas (sem estrangular pescoço/cintura!).
 * Com pinch levemente negativo (-0.05), cria o volume gordinho contínuo de um Fall Guy!
 */
function fillBeanBridge(ctx, x1, y1, r1, x2, y2, r2, bulge) {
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

  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const k = bulge !== undefined ? bulge : -0.05; // Negativo = barriguinha fofa sem pescoço!
  const c1x = (p1x + p2x) * 0.5 + (midX - (p1x + p2x) * 0.5) * k;
  const c1y = (p1y + p2y) * 0.5 + (midY - (p1y + p2y) * 0.5) * k;
  const c2x = (p3x + p4x) * 0.5 + (midX - (p3x + p4x) * 0.5) * k;
  const c2y = (p3y + p4y) * 0.5 + (midY - (p3y + p4y) * 0.5) * k;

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
// OBJETO DE POSE ÚNICO (ZERO-GC) — FALL GUY AUTORAL NO BALÃO
// 3 pontos internos bem sobrepostos formam um feijão gordinho único que dobra em C/S!
// =========================================================
const POSE = {
  // Centros internos do feijão (bem próximos para formar pílula gordinha contínua!)
  topX: 3, topY: -96, topR: 26,
  midX: 1, midY: -69, midR: 30,
  botX: -1, botY: -41, botR: 30,

  // Campos legados para o Dummy cinza
  bodyX: 0, bodyY: -66, bodyTilt: 0, bodyW: 54, bodyH: 88,

  // Bracinhos e perninhas curtos e gordinhos (que esticam como borracha ao bater/chutar!)
  baSx: -12, baSy: -72, baCx: -14, baCy: -62, baEx: 8,  baEy: -58,
  faSx: 14,  faSy: -70, faCx: 20,  faCy: -62, faEx: 27, faEy: -66,
  blSx: -12, blSy: -30, blCx: -15, blCy: -18, blEx: -16, blEy: -9,
  flSx: 12,  flSy: -30, flCx: 15,  flCy: -18, flEx: 17,  flEy: -9,

  faW: 17, baW: 15, flW: 19, blW: 17,
  fistR: 0, // Engrossa a ponta da mão/pé no extremo elástico!

  hasSmear: false,
  smearX1: 0, smearY1: 0, smearX2: 0, smearY2: 0, smearColor: '#ffffff',
  isJumpBall: false,
  ballAngle: 0,
  opticMorph: 0, // 0 = normal, 0..1 = virando canhão Optic Blast, -1..0 = voltando metamórfico!
  face: 'normal' // 'normal' | 'blink' | 'focus' | 'effort' | 'wide' | 'hurt' | 'relief'
};

// Curva de 3 estados (The Animator's Survival Kit):
// Startup -> Negativo (Antecipação/Inércia) | Active -> +1.08 (Extremo elástico) | Recovery -> 0 (Assentamento)
function computeThreeStateFactor(moveFrame, m) {
  if (moveFrame < m.startup) {
    const t = moveFrame / Math.max(1, m.startup);
    return -Math.sin(t * Math.PI * 0.5) * 0.72;
  }
  if (moveFrame < m.startup + m.active) {
    const t = (moveFrame - m.startup) / Math.max(1, m.active);
    return 1.08 - t * 0.10;
  }
  const t = Math.min(1, (moveFrame - m.startup - m.active) / Math.max(1, m.recovery));
  return (1 - t) * (1 - t) * 0.82;
}

function computePose(fighter, tick) {
  const p = POSE;
  const phaseOffset = fighter.isDummy ? 1.8 : 0;
  const breath = Math.sin(tick * 0.1 + phaseOffset);
  const idleBob = breath * 3.2;
  const lagBob = Math.sin(tick * 0.1 + phaseOffset - 0.5) * 2.8;
  const velDrag = Math.max(-9, Math.min(9, -fighter.vx * fighter.facing * 0.55));

  // === CORPO BASE: FEIJÃO GORDINHO FALL GUY (BASE CHEINHA + TOPO REDONDINHO SEM PESCOÇO) ===
  p.botX = -1;
  p.botY = -41 + idleBob * 0.4;
  p.botR = 30;

  p.midX = 1 + velDrag * 0.2;
  p.midY = -69 + idleBob * 0.85;
  p.midR = 30;

  p.topX = 3 + velDrag * 0.4;
  p.topY = -96 + lagBob;
  p.topR = 26;

  // Dummy legacy
  p.bodyX = 0; p.bodyY = -66 + idleBob; p.bodyTilt = 0.04; p.bodyW = 54; p.bodyH = 88;

  // Bracinhos e perninhas curtinhos & fofinhos no repouso!
  p.baSx = p.midX - 12; p.baSy = p.midY - 3; p.baCx = -8;  p.baCy = -58 + idleBob; p.baEx = 10; p.baEy = -60 + idleBob;
  p.faSx = p.midX + 13; p.faSy = p.midY - 2; p.faCx = 20;  p.faCy = -60 + idleBob; p.faEx = 27; p.faEy = -66 + lagBob;
  p.blSx = p.botX - 12; p.blSy = p.botY + 11; p.blCx = -15; p.blCy = -18; p.blEx = -16; p.blEy = -9;
  p.flSx = p.botX + 12; p.flSy = p.botY + 11; p.flCx = 16;  p.flCy = -18; p.flEx = 17;  p.flEy = -9;
  p.faW = 17; p.baW = 15; p.flW = 19; p.blW = 17;
  p.fistR = 0;

  p.hasSmear = false;
  p.isJumpBall = false;
  p.ballAngle = 0;
  p.opticMorph = 0;
  p.face = (tick % 200 > 193) ? 'blink' : 'normal';

  // === DASH (3 estados: Inércia -> Feijão Torpedo -> Freio) ===
  if (fighter.state === 'DASH') {
    const total = fighter.dashForward ? 12 : 11;
    const t = Math.min(1, fighter.stateFrame / total);
    p.face = 'effort';

    if (fighter.dashForward) {
      if (t < 0.25) {
        p.botX = 12; p.botY = -40; p.botR = 30;
        p.midX = 4;  p.midY = -65; p.midR = 29;
        p.topX = -6; p.topY = -90; p.topR = 25;
      } else if (t < 0.72) {
        p.botX = -12; p.botY = -44; p.botR = 28;
        p.midX = 12;  p.midY = -62; p.midR = 29;
        p.topX = 30;  p.topY = -78; p.topR = 25;
        p.faEx = 44;  p.faEy = -66; p.faCx = 28; p.faCy = -64;
        p.baEx = -26; p.baEy = -56; p.baCx = -12; p.baCy = -60;
        p.blEx = -32; p.blEy = -12; p.blCx = -22; p.blCy = -26;
        p.flEx = 10;  p.flEy = -9;  p.flCx = 4;   p.flCy = -24;
      } else {
        p.botX = -2; p.botY = -39; p.botR = 31;
        p.midX = 14; p.midY = -66; p.midR = 30;
        p.topX = 22; p.topY = -92; p.topR = 26;
        p.flEx = 26; p.flEy = -9;  p.flCx = 16; p.flCy = -22;
        p.blEx = -18; p.blEy = -9;
      }
    } else {
      const arc = Math.sin(t * Math.PI);
      p.botX = -10 * arc; p.botY = -44 - arc * 10; p.botR = 29;
      p.midX = -18 * arc; p.midY = -70 - arc * 9;  p.midR = 29;
      p.topX = -14 * arc + (t > 0.7 ? 8 : -6); p.topY = -96 - arc * 6; p.topR = 25;
      p.faEx = 18; p.faEy = -68; p.baEx = -26; p.baEy = -62;
      p.flEx = 14; p.flEy = -14 - arc * 9; p.blEx = -24; p.blEy = -18 - arc * 10;
    }
    p.faSx = p.midX + 12; p.faSy = p.midY - 2;
    p.baSx = p.midX - 10; p.baSy = p.midY - 2;
    p.flSx = p.botX + 10; p.flSy = p.botY + 10;
    p.blSx = p.botX - 10; p.blSy = p.botY + 10;
    return p;
  }

  // === ROLL KOF ===
  if (fighter.state === 'ROLL') {
    p.isJumpBall = true;
    p.bodyY = -34;
    p.ballAngle = tick * 0.58 * (fighter.rollDir * fighter.facing);
    p.face = 'focus';
    return p;
  }

  // === WALK (Passadinha fofa de Fall Guy com inclinação e quique!) ===
  if (fighter.state === 'WALK') {
    const t = tick * 0.30;
    const stride = Math.sin(t) * 16;
    const lift = Math.abs(Math.cos(t)) * 6.5;
    const forward = fighter.vx * fighter.facing > 0;
    const lean = forward ? 9 : -7;

    p.botX = 0; p.botY = -40 - lift * 0.55; p.botR = 30;
    p.midX = lean * 0.6; p.midY = -68 - lift * 0.9; p.midR = 30;
    p.topX = lean * 1.1; p.topY = -95 - Math.abs(Math.cos(t - 0.3)) * 6; p.topR = 26;

    p.bodyY = -64 - lift * 0.5;
    p.bodyTilt = forward ? 0.14 : -0.1;

    p.blSx = p.botX - 10; p.blSy = p.botY + 10;
    p.blCx = -stride * 0.5; p.blCy = -20 - Math.max(0, -stride * 0.25);
    p.blEx = -stride; p.blEy = -9 - Math.max(0, -stride * 0.45);

    p.flSx = p.botX + 10; p.flSy = p.botY + 10;
    p.flCx = stride * 0.5; p.flCy = -20 - Math.max(0, stride * 0.25);
    p.flEx = stride; p.flEy = -9 - Math.max(0, stride * 0.45);

    p.baSx = p.midX - 12; p.baSy = p.midY - 2;
    p.baCx = -6 - stride * 0.25; p.baCy = -58;
    p.baEx = 6 - stride * 0.45; p.baEy = -60;

    p.faSx = p.midX + 12; p.faSy = p.midY - 2;
    p.faCx = 18 + stride * 0.25; p.faCy = -60;
    p.faEx = 26 + stride * 0.45; p.faEy = -64;
    return p;
  }

  // === CROUCH (Feijão achatado e bem gordinho perto do chão!) ===
  if (fighter.state === 'CROUCH') {
    p.botX = -3; p.botY = -30; p.botR = 32;
    p.midX = 4;  p.midY = -50; p.midR = 31;
    p.topX = 10; p.topY = -72; p.topR = 26;
    p.bodyY = -44; p.bodyH = 66; p.bodyW = 60; p.bodyTilt = 0.16;

    p.blSx = -14; p.blSy = -22; p.blCx = -18; p.blCy = -14; p.blEx = -20; p.blEy = -8;
    p.flSx = 12;  p.flSy = -22; p.flCx = 18;  p.flCy = -14; p.flEx = 21;  p.flEy = -8;
    p.baSx = -4;  p.baSy = -52; p.baCx = 6;   p.baCy = -44; p.baEx = 16;  p.baEy = -46;
    p.faSx = 14;  p.faSy = -52; p.faCx = 22;  p.faCy = -46; p.faEx = 28;  p.faEy = -52;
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
    p.face = 'focus';
    return p;
  }

  // === HITSTUN (Feijão entorta em C-curve dramática!) ===
  if (fighter.state === 'HITSTUN') {
    p.botX = 4;   p.botY = -40; p.botR = 29;
    p.midX = -10; p.midY = -68; p.midR = 30;
    p.topX = -22; p.topY = -94; p.topR = 25;
    p.bodyX = -10; p.bodyY = -66; p.bodyTilt = -0.34;

    p.baSx = -16; p.baSy = -72; p.baCx = -28; p.baCy = -82; p.baEx = -36; p.baEy = -92;
    p.faSx = -2;  p.faSy = -72; p.faCx = 12;  p.faCy = -86; p.faEx = 22;  p.faEy = -98;
    p.blSx = -4;  p.blSy = -28; p.blCx = -16; p.blCy = -18; p.blEx = -20; p.blEy = -8;
    p.flSx = 10;  p.flSy = -28; p.flCx = 14;  p.flCy = -18; p.flEx = 16;  p.flEy = -8;
    p.face = 'hurt';
    return p;
  }

  // === BLOCK / GUARD ===
  if (fighter.state === 'BLOCKSTUN' || fighter.guardActive) {
    const low = fighter.guardCrouching;
    p.botX = -4; p.botY = low ? -30 : -40; p.botR = 31;
    p.midX = -4; p.midY = low ? -50 : -67; p.midR = 30;
    p.topX = -5; p.topY = low ? -72 : -93; p.topR = 26;
    p.bodyY = low ? -44 : -64; p.bodyH = low ? 66 : 84; p.bodyTilt = -0.1;

    p.baSx = -6; p.baSy = low ? -50 : -70; p.baCx = 10; p.baCy = low ? -50 : -70; p.baEx = 22; p.baEy = low ? -56 : -84;
    p.faSx = 6;  p.faSy = low ? -48 : -68; p.faCx = 18; p.faCy = low ? -48 : -68; p.faEx = 26; p.faEy = low ? -62 : -90;
    p.face = 'focus';
    return p;
  }

  // === KNOCKDOWN (Feijão deitado amassadinho!) ===
  if (fighter.state === 'KNOCKDOWN') {
    p.topX = -32; p.topY = -24; p.topR = 23;
    p.midX = -4;  p.midY = -26; p.midR = 26;
    p.botX = 24;  p.botY = -24; p.botR = 25;
    p.bodyX = -12; p.bodyY = -24; p.bodyW = 86; p.bodyH = 44; p.bodyTilt = -0.08;

    p.baSx = -14; p.baSy = -24; p.baCx = -28; p.baCy = -16; p.baEx = -40; p.baEy = -12;
    p.faSx = 4;   p.faSy = -28; p.faCx = 16;  p.faCy = -22; p.faEx = 26;  p.faEy = -16;
    p.blSx = 22;  p.blSy = -20; p.blCx = 34;  p.blCy = -14; p.blEx = 44;  p.blEy = -10;
    p.flSx = 24;  p.flSy = -24; p.flCx = 36;  p.flCy = -22; p.flEx = 46;  p.flEy = -20;
    p.face = 'hurt';
    return p;
  }

  // === ATTACK (Membros curtos que ESTICAM COMO BORRACHA + 3 estados do Animator's Survival Kit!) ===
  if (fighter.state === 'ATTACK' && fighter.currentMove) {
    const m = fighter.currentMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;
    const k = computeThreeStateFactor(fighter.moveFrame, m);
    const posK = Math.max(0, k);
    p.face = (m.damage >= 75 || m.isLauncher) ? 'effort' : 'focus';

    switch (m.pose) {
      case 'punchLight':
        p.botX = -1 + k * 4;
        p.midX = 3 + k * 10; p.midY = -69 - posK * 2;
        p.topX = 6 + k * 13; p.topY = -96 - posK * 2;
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 16 + k * 28; p.faCy = -82;
        p.faEx = 24 + k * 66; p.faEy = -84;
        p.faW = isActive ? 15 : 17; // Afina o braço esticando como borracha!
        p.fistR = isActive ? 14 : 0; // Punho gordinho na ponta do esticão!
        p.baEx = -6 - posK * 12; p.baEy = -62;
        if (isActive) { p.hasSmear = true; p.smearX1 = 36; p.smearY1 = -84; p.smearX2 = 94; p.smearY2 = -84; p.smearColor = '#ffffff'; }
        break;

      case 'punchMedium':
        p.botX = -1 + k * 6;
        p.midX = 4 + k * 15; p.midY = -69 - posK * 3;
        p.topX = 7 + k * 18; p.topY = -96;
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 18 + k * 34; p.faCy = -86;
        p.faEx = 24 + k * 76; p.faEy = -90;
        p.faW = isActive ? 15 : 17;
        p.fistR = isActive ? 16 : 0;
        p.baEx = -14 - posK * 14; p.baEy = -64;
        if (isActive) { p.hasSmear = true; p.smearX1 = 32; p.smearY1 = -76; p.smearX2 = 104; p.smearY2 = -94; p.smearColor = '#28e7ff'; }
        break;

      case 'punchHeavy':
        p.botX = k * 7; p.botY = -41 + (isStartup ? 5 : 0);
        p.midX = k * 20; p.midY = -68 + (isStartup ? 7 : -3);
        p.topX = k * 24; p.topY = -94 + (isStartup ? 8 : -3);
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 18 + k * 42; p.faCy = -82;
        p.faEx = 22 + k * 86; p.faEy = -84;
        p.faW = isActive ? 16 : 18;
        p.fistR = isActive ? 19 : 0;
        p.baSx = p.midX - 10; p.baSy = p.midY - 4;
        p.baEx = -18 - posK * 16; p.baEy = -66;
        if (isActive) { p.hasSmear = true; p.smearX1 = 30; p.smearY1 = -84; p.smearX2 = 114; p.smearY2 = -84; p.smearColor = '#ffe14d'; }
        break;

      case 'kickLight':
        p.botX = -1 + k * 4;
        p.midX = -2 - k * 9; p.midY = -69;
        p.topX = -4 - k * 13; p.topY = -96;
        p.flSx = p.botX + 10; p.flSy = p.botY + 8;
        p.flCx = 14 + k * 32; p.flCy = -26;
        p.flEx = 20 + k * 70; p.flEy = -26;
        p.flW = isActive ? 17 : 19;
        p.fistR = isActive ? 14 : 0;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -26; p.smearX2 = 96; p.smearY2 = -26; p.smearColor = '#66f7b4'; }
        break;

      case 'kickMedium':
        p.botX = 2 + k * 7;
        p.midX = -4 - k * 12; p.midY = -69;
        p.topX = -8 - k * 16; p.topY = -96;
        p.flSx = p.botX + 10; p.flSy = p.botY + 4;
        p.flCx = 16 + k * 36; p.flCy = -48;
        p.flEx = 22 + k * 78; p.flEy = -60;
        p.flW = isActive ? 17 : 19;
        p.fistR = isActive ? 15 : 0;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -44; p.smearX2 = 104; p.smearY2 = -64; p.smearColor = '#28e7ff'; }
        break;

      case 'kickHeavy':
        p.botX = 4 + k * 9; p.botY = -41 - posK * 8 + (isStartup ? 7 : 0);
        p.midX = -5 - k * 14; p.midY = -69 - posK * 7 + (isStartup ? 8 : 0);
        p.topX = -12 - k * 18; p.topY = -95 - posK * 5 + (isStartup ? 10 : 0);
        p.flSx = p.botX + 10; p.flSy = p.botY;
        p.flCx = 18 + k * 38; p.flCy = -62 - posK * 22;
        p.flEx = 24 + k * 78; p.flEy = -28 - posK * 86;
        p.flW = isActive ? 18 : 19;
        p.fistR = isActive ? 17 : 0;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 106; p.smearY2 = -116; p.smearColor = '#ff8c38'; }
        break;

      case 'crouchPunch':
        p.botX = -3; p.botY = -30; p.botR = 32;
        p.midX = 5 + k * 12; p.midY = -50; p.midR = 31;
        p.topX = 10 + k * 12; p.topY = -72; p.topR = 26;
        p.faSx = p.midX + 10; p.faSy = p.midY - 2;
        p.faCx = 20 + k * 30; p.faCy = -52;
        p.faEx = 22 + k * 66; p.faEy = -52;
        p.faW = isActive ? 15 : 17;
        p.fistR = isActive ? 14 : 0;
        p.blEx = -20; p.blEy = -8; p.flEx = 20; p.flEy = -8;
        if (isActive) { p.hasSmear = true; p.smearX1 = 32; p.smearY1 = -52; p.smearX2 = 92; p.smearY2 = -52; p.smearColor = '#ffffff'; }
        break;

      case 'crouchKick':
      case 'sweep':
        p.botX = -2 + k * 8; p.botY = -28; p.botR = 30;
        p.midX = -8 - k * 14; p.midY = -48; p.midR = 29;
        p.topX = -14 - k * 18; p.topY = -70; p.topR = 25;
        p.flSx = p.botX + 10; p.flSy = -18;
        p.flCx = 20 + k * 40; p.flCy = -14;
        p.flEx = 24 + k * 82; p.flEy = -12;
        p.flW = isActive ? 17 : 19;
        p.fistR = isActive ? 16 : 0;
        p.blEx = -22; p.blEy = -8;
        if (isActive) { p.hasSmear = true; p.smearX1 = 34; p.smearY1 = -14; p.smearX2 = 112; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;

      case 'uppercut':
        if (isStartup) {
          p.botX = 2; p.botY = -30; p.botR = 32;
          p.midX = 8; p.midY = -48; p.midR = 31;
          p.topX = 12; p.topY = -70; p.topR = 26;
          p.faSx = 14; p.faSy = -48; p.faCx = 18; p.faCy = -32; p.faEx = 24; p.faEy = -28;
        } else {
          p.botX = 4; p.botY = -48 - posK * 20; p.botR = 27;
          p.midX = 9; p.midY = -82 - posK * 24; p.midR = 28;
          p.topX = 8; p.topY = -114 - posK * 22; p.topR = 25;
          p.faSx = 14; p.faSy = p.midY - 6;
          p.faCx = 32 + posK * 14; p.faCy = p.midY - 36 * posK;
          p.faEx = 34 + posK * 22; p.faEy = -84 - posK * 78;
          p.faW = isActive ? 17 : 18;
          p.fistR = isActive ? 18 : 0;
          p.baEx = -18; p.baEy = -58 - posK * 14;
        }
        if (isActive) { p.hasSmear = true; p.smearX1 = 40; p.smearY1 = -44; p.smearX2 = 58; p.smearY2 = -160; p.smearColor = '#ff5c9b'; }
        break;

      case 'airKick':
        p.botX = 0; p.botY = -46; p.botR = 28;
        p.midX = -8 - k * 7; p.midY = -70; p.midR = 29;
        p.topX = -12 - k * 9; p.topY = -95; p.topR = 25;
        p.flSx = p.botX + 10; p.flSy = p.botY + 6;
        p.flCx = 16 + k * 34; p.flCy = -28;
        p.flEx = 24 + k * 68; p.flEy = -16;
        p.flW = isActive ? 17 : 19;
        p.fistR = isActive ? 16 : 0;
        p.blEx = -22; p.blEy = -26;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 96; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;

      case 'hadouken':
        p.face = 'effort';
        if (isStartup) {
          p.botX = -4; p.botY = -38; p.botR = 30;
          p.midX = -12; p.midY = -66; p.midR = 30;
          p.topX = -14; p.topY = -92; p.topR = 26;
          p.baSx = -12; p.baSy = -66; p.baCx = -20; p.baCy = -64; p.baEx = -10; p.baEy = -70;
          p.faSx = -2;  p.faSy = -66; p.faCx = -10; p.faCy = -62; p.faEx = 0;   p.faEy = -68;
        } else {
          p.botX = 5 * posK; p.botY = -40; p.botR = 29;
          p.midX = 14 * posK; p.midY = -67; p.midR = 30;
          p.topX = 18 * posK; p.topY = -94; p.topR = 26;
          p.baSx = p.midX; p.baSy = -70; p.baCx = 24 * posK; p.baCy = -74; p.baEx = 50 * posK; p.baEy = -76;
          p.faSx = p.midX + 8; p.faSy = -68; p.faCx = 28 * posK; p.faCy = -70; p.faEx = 56 * posK; p.faEy = -72;
        }
        break;

      case 'opticBlast':
        // === MEGA OPTIC BLAST (CICLOPE MvC2) ===
        // 1) Startup: OLHOS ARREGALADOS NO TALO + compressão de carga!
        // 2) Active: O BONECO VIRA O PRÓPRIO CANHÃO/FEIXE METAMÓRFICO!
        // 3) Recovery: VOLTA METAMÓRFICA ELÁSTICA pro Fall Guy com cara de alívio/esforço!
        if (isStartup) {
          const t = fighter.moveFrame / Math.max(1, m.startup);
          p.face = 'wide';
          p.opticMorph = t * 0.55;
          p.botX = -6 * t; p.botY = -38; p.botR = 32;
          p.midX = -8 * t; p.midY = -66; p.midR = 33 + t * 4;
          p.topX = -4 * t; p.topY = -94; p.topR = 28 + t * 5;
          p.faSx = p.midX + 10; p.faSy = -66; p.faCx = 16; p.faCy = -74; p.faEx = 22; p.faEy = -84;
          p.baSx = p.midX - 8;  p.baSy = -66; p.baCx = -20; p.baCy = -72; p.baEx = -26; p.baEy = -82;
        } else if (isActive) {
          p.face = 'wide';
          p.opticMorph = 1.0; // Totalmente transformado no emissor do Mega Optic Blast!
          const recoil = Math.sin(tick * 1.4) * 4;
          p.botX = -16 + recoil; p.botY = -42; p.botR = 26;
          p.midX = -6 + recoil;  p.midY = -74; p.midR = 34;
          p.topX = 24 + recoil;  p.topY = -78; p.topR = 36;
          p.faSx = 6; p.faSy = -78; p.faCx = 28; p.faCy = -96; p.faEx = 44; p.faEy = -104;
          p.baSx = 6; p.baSy = -78; p.baCx = 28; p.baCy = -58; p.baEx = 44; p.baEy = -52;
        } else {
          // Volta metamórfica elástica (estica -> amassa -> volta fofinho!)
          const t = Math.min(1, (fighter.moveFrame - m.startup - m.active) / Math.max(1, m.recovery));
          const wobble = Math.sin(t * Math.PI * 2.5) * (1 - t);
          p.opticMorph = -(1 - t);
          p.face = t < 0.55 ? 'effort' : 'relief';
          p.botX = -8 * (1 - t); p.botY = -41; p.botR = 30 + wobble * 5;
          p.midX = 2 * (1 - t);  p.midY = -69 - wobble * 6; p.midR = 30 - wobble * 4;
          p.topX = 12 * (1 - t); p.topY = -94 - wobble * 10; p.topR = 26 + wobble * 4;
          p.faSx = p.midX + 12; p.faSy = p.midY - 2; p.faCx = 22; p.faCy = -62; p.faEx = 28; p.faEy = -66;
          p.baSx = p.midX - 10; p.baSy = p.midY - 2; p.baCx = -8; p.baCy = -60; p.baEx = 10; p.baEy = -60;
        }
        break;

      default:
        break;
    }

    if (m.pose !== 'uppercut' && m.pose !== 'hadouken' && m.pose !== 'opticBlast') {
      p.baSx = p.midX - 12; p.baSy = p.midY - 2;
      p.blSx = p.botX - 10; p.blSy = p.botY + 10;
    }
  }

  return p;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.camX = STAGE.width * 0.5;
    this.camY = STAGE.height * 0.5;
    this.camZoom = 1;
    this.shakeX = 0;
    this.shakeY = 0;

    // 1. Cenário estático Barzinho Brazilcore
    this.stageImg = this._loadImage('./assets/stage-barzinho.webp');

    // 2. Camada Acetato "Teatrinho de Papel" estilo Fiona Staples (Saga)
    this.crowdLeftImg = this._loadImage('./assets/crowd-left.webp');
    this.crowdLeftArmImg = this._loadImage('./assets/crowd-left-arm.webp');
    this.crowdRightImg = this._loadImage('./assets/crowd-right.webp');
    this.crowdRightArmImg = this._loadImage('./assets/crowd-right-arm.webp');
    this.barTableImg = this._loadImage('./assets/bar-table.webp');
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

    const targetCamX = (state.hero.x + state.dummy.x) * 0.5;
    const highestY = Math.min(state.hero.y, state.dummy.y);
    const liftAmount = Math.max(0, STAGE.floorY - 125 - highestY);
    const targetCamY = STAGE.height * 0.5 - Math.min(260, liftAmount * 0.88);

    this.camX += (targetCamX - this.camX) * 0.14;
    this.camY += (targetCamY - this.camY) * 0.16;

    const targetZoom = state.superFreeze > 0 ? 1.12 : state.hyperBgTimer > 0 ? 1.03 : 1.0;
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
      // Camada Acetato: torcida firme no chão + mesa de bar com cerveja/bolinhos que chacoalha + caramelo!
      this._drawAcetateCrowdLayer(ctx, state);
    } else {
      this._drawHyperDeck(ctx);
    }

    // Sombras de contato no chão
    this._drawShadow(ctx, state.dummy);
    this._drawShadow(ctx, state.hero);

    // Rastros fantasmas (Super Jump, Dash, Roll)
    this._drawAfterimages(ctx, state.hero);

    // Lutadores
    this._drawFighter(ctx, state.dummy, state.tick);
    this._drawFighter(ctx, state.hero, state.tick);

    // MEGA OPTIC BLAST (Feixe gigante estilo Ciclope sobreposto em alta energia!)
    if (state.opticBeam && state.opticBeam.active) {
      this._drawOpticBlast(ctx, state.opticBeam, state.tick, state.dummy);
    }

    // Projéteis normais (Hadouken)
    for (let i = 0; i < state.projectiles.length; i++) {
      const p = state.projectiles[i];
      if (p.active) this._drawProjectile(ctx, p, state.tick);
    }

    // Partículas (Pool fixo)
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      if (pt.active) this._drawParticle(ctx, pt);
    }

    if (state.showHitboxes) {
      this._drawHitboxes(ctx, state.hero, state.dummy, state.projectiles);
    }

    ctx.restore();

    // HUD limpa 100% chapada
    this._drawHUD(ctx, cw, ch, state);
  }

  _drawStage(ctx, state, camOffset) {
    const tick = state.tick;
    const stageX = -110;
    const stageY = -120;
    const stageW = 1060;
    const stageH = 592;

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

    for (let i = 0; i < BAR_BULBS.length; i++) {
      const bx = stageX + stageW * BAR_BULBS[i][0];
      const by = stageY + stageH * BAR_BULBS[i][1];
      const pulse = 0.45 + 0.55 * Math.sin(tick * 0.08 + i * 0.85);
      ctx.fillStyle = pulse > 0.65 ? '#fff5b0' : '#ffcf54';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + pulse * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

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
   * Camada Acetato "Teatrinho de Papel" (estilo Fiona Staples):
   * - Torcida esquerda e direita: PÉS CRAVADOS NO CHÃO (zero pulinho nas colisões!), apenas respiração suave + 1 braço se mexendo
   * - Mesa de Bar com cerveja e bolinhos de feijoada: CHACOALHA E TREPIDA a cada pancada/impacto da luta!
   * - Caramelo brasileiro: firme na calçada abanando o rabo!
   */
  _drawAcetateCrowdLayer(ctx, state) {
    const tick = state.tick;
    const waveSpeed = 0.085;
    const waveAmp = 0.10;

    // 1. Torcida Esquerda (Verde e Amarelo — Seleção) — SEM PULAR!
    if (this.crowdLeftImg._ready) {
      const cfg = ACETATE_PARTS.crowdLeft;
      const breathScaleY = 1 + Math.sin(tick * 0.055) * 0.013;

      ctx.fillStyle = 'rgba(30, 20, 15, 0.20)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.49, cfg.yBase - 2, cfg.w * 0.44, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase);
      ctx.scale(1, breathScaleY);
      ctx.drawImage(this.crowdLeftImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);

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

    // 2. Torcida Direita (Vermelho com Estrela Branca) — SEM PULAR!
    if (this.crowdRightImg._ready) {
      const cfg = ACETATE_PARTS.crowdRight;
      const breathScaleY = 1 + Math.sin(tick * 0.055 + 2.1) * 0.013;

      ctx.fillStyle = 'rgba(30, 20, 15, 0.20)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.51, cfg.yBase - 2, cfg.w * 0.44, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase);
      ctx.scale(1, breathScaleY);
      ctx.drawImage(this.crowdRightImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);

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

    // 3. MESA DE BAR (Cerveja 600ml + Copos Americanos + Bolinhos de Feijoada) — CHACOALHA NAS PANCADAS!!
    if (this.barTableImg._ready) {
      const cfg = ACETATE_PARTS.barTable;
      const shakePower = state.tableShake > 0
        ? Math.min(1.5, state.tableShakeStrength * Math.min(1, state.tableShake / 8))
        : 0;
      const tilt = shakePower > 0 ? Math.sin(tick * 1.45) * 0.095 * shakePower : 0;
      const rattleX = shakePower > 0 ? Math.cos(tick * 1.9) * 3.2 * shakePower : 0;
      const rattleY = shakePower > 0 ? Math.abs(Math.sin(tick * 1.65)) * 5.5 * shakePower : 0;
      const squashX = 1 + (shakePower > 0 ? Math.sin(tick * 1.8) * 0.035 * shakePower : 0);
      const squashY = 1 - (shakePower > 0 ? Math.sin(tick * 1.8) * 0.035 * shakePower : 0);

      // Sombra no chão sob os pés da mesa
      ctx.fillStyle = 'rgba(30, 20, 15, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.5, cfg.yBase - 2, cfg.w * 0.44, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5 + rattleX, cfg.yBase - rattleY);
      ctx.rotate(tilt);
      ctx.scale(squashX, squashY);
      ctx.drawImage(this.barTableImg, -cfg.w * 0.5, -cfg.h, cfg.w, cfg.h);

      // Gotinhas de espuma de cerveja pulando quando a mesa treme forte!
      if (shakePower > 0.65) {
        ctx.fillStyle = '#fff9df';
        const d1 = ((tick * 3) % 14);
        ctx.beginPath();
        ctx.arc(-12, -cfg.h + 26 - d1, 2.3, 0, Math.PI * 2);
        ctx.arc(8, -cfg.h + 20 - ((tick * 4 + 5) % 14), 2.1, 0, Math.PI * 2);
        ctx.arc(20, -cfg.h + 34 - ((tick * 3 + 9) % 12), 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Cachorro Caramelo Brasileiro (estilo Fiona Staples) — firme na calçada, abanando o rabo!
    if (this.carameloImg._ready) {
      const cfg = ACETATE_PARTS.caramelo;
      const breathScaleY = 1 + Math.sin(tick * 0.09 + 0.8) * 0.015;
      const tailWag = Math.sin(tick * 0.20) * 0.16;

      ctx.fillStyle = 'rgba(30, 20, 15, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cfg.x + cfg.w * 0.45, cfg.yBase - 1, cfg.w * 0.42, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cfg.x + cfg.w * 0.5, cfg.yBase);
      ctx.scale(1, breathScaleY);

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

  // === HYPER BACKGROUND DRAMÁTICO ===
  _drawHyperBackground(ctx, cw, ch, tick, superFreeze, hyperFinishTimer) {
    if ((superFreeze > 20 && superFreeze % 2 === 0) || (hyperFinishTimer > 42 && hyperFinishTimer % 2 === 0)) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      return;
    }

    ctx.fillStyle = PALETTE.hyperBg1;
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(cw * 0.5, ch * 0.5);
    const baseRot = tick * 0.11;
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

    for (let i = 0; i < 9; i++) {
      const y = ((i * 63 + tick * 8) % ch);
      const w = cw * (0.30 + (i % 3) * 0.18);
      const x = ((tick * (32 + i * 5) + i * 190) % (cw + w)) - w;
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
      ctx.globalAlpha = img.alpha * 0.65;
      ctx.translate(img.x, img.y);
      ctx.scale(img.facing, 1);
      ctx.fillStyle = fighter.state === 'DASH' ? '#ff9ec4' : '#28e7ff';
      drawRoundedRect(ctx, -28, -118, 56, 98, 28);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * MEGA OPTIC BLAST (estilo Ciclope em Marvel vs. Capcom 2 — 48 HITS!):
   * - 'charge': globo de energia concentrado nos olhos arregalados + raios convergindo
   * - 'fire': canhão gigante rasgando a tela inteira com núcleo branco, borda rosa/ciano e anéis de choque!
   * - 'retract': feixe fecha num fio de energia puxando de volta para o corpo metamórfico!
   */
  _drawOpticBlast(ctx, beam, tick, dummy) {
    const { x, y, facing, halfHeight, phase, progress } = beam;
    const beamLen = 960;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    if (phase === 'charge') {
      const r = 14 + progress * 34;
      // Anéis de energia convergindo pro rosto do Rellik
      ctx.strokeStyle = '#28e7ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.8 - progress * 0.6), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff3b9a';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const scaleH = phase === 'retract'
      ? Math.max(0.05, 1 - progress)
      : Math.min(1, 0.35 + progress * 8.0);
    const pulse = Math.sin(tick * 1.4) * 10 * scaleH;
    const outerH = (halfHeight * 1.12) * scaleH + pulse;
    const midH = (halfHeight * 0.78) * scaleH + pulse * 0.7;
    const coreH = (halfHeight * 0.42) * scaleH + pulse * 0.4;

    // 1. Cone externo rosa-choque vibrante + contorno forte (estilo Ciclope cel-shaded!)
    ctx.fillStyle = PALETTE.outline;
    drawRoundedRect(ctx, -28, -(outerH + 6), beamLen + 40, (outerH + 6) * 2, outerH + 6);
    ctx.fill();

    ctx.fillStyle = tick % 4 < 2 ? '#ff2a85' : '#ff5c9b';
    drawRoundedRect(ctx, -24, -outerH, beamLen + 36, outerH * 2, outerH);
    ctx.fill();

    // 2. Camada intermediária ciano / dourado pulsante
    ctx.fillStyle = tick % 6 < 3 ? '#28e7ff' : '#ffcb36';
    drawRoundedRect(ctx, -16, -midH, beamLen + 28, midH * 2, midH);
    ctx.fill();

    // 3. Núcleo branco cegante no centro do feixe
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, -10, -coreH, beamLen + 22, coreH * 2, coreH);
    ctx.fill();

    // 4. Bola explosiva na boca/canhão metamórfico do Rellik
    ctx.fillStyle = '#ff3b9a';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 34 * scaleH, outerH * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(2, 0, 22 * scaleH, coreH * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5. Anéis de choque ovais correndo ao longo do Mega Optic Blast!
    if (phase === 'fire') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        const rx = ((tick * 34 + i * 165) % beamLen);
        ctx.beginPath();
        ctx.ellipse(rx, 0, 14, outerH * 1.12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Explosão de impacto brilhando exatamente onde o feixe atravessa o Dummy!
      const hitDist = (dummy.x - x) * facing;
      if (hitDist > 0 && hitDist < beamLen) {
        const br = 36 + (tick % 4) * 9;
        ctx.fillStyle = '#ffcb36';
        ctx.beginPath();
        ctx.arc(hitDist, 0, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hitDist, 0, br * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * Rostinho Autoral & Super Simpático do Rellik (sem plágio de Fall Guys!):
   * Olhos expressivos + sobrancelhas móveis + bochechinhas + boquinha que reage à luta!
   */
  _drawHeroFace(ctx, x, y, face, tick, outline) {
    // Bochechinhas coradas sutis (muito simpáticas!)
    if (face !== 'wide') {
      ctx.fillStyle = '#ff85b7';
      ctx.beginPath();
      ctx.ellipse(x - 10, y + 6, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 17, y + 6, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (face === 'wide') {
      // === OLHOS ARREGALADOS NO TALO (ESPECIAL MEGA OPTIC BLAST!) ===
      const jitter = Math.sin(tick * 2.1) * 1.4;
      const lx = x - 3;
      const rx = x + 13;

      // Sobrancelhas erguidas lá em cima no susto/poder!
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx - 7, y - 14); ctx.quadraticCurveTo(lx, y - 19, lx + 6, y - 13);
      ctx.moveTo(rx - 6, y - 13); ctx.quadraticCurveTo(rx, y - 19, rx + 7, y - 14);
      ctx.stroke();

      // Duas esferas brancas ENORMES arregaladas!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(lx, y - 2, 7.8, 10.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(rx, y - 2, 7.8, 10.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Pupilas contraídas energizadas (brilhando ciano/escuro!)
      ctx.fillStyle = tick % 4 < 2 ? '#28e7ff' : outline;
      ctx.beginPath();
      ctx.arc(lx + 1 + jitter, y - 2, 3.0, 0, Math.PI * 2);
      ctx.arc(rx + 1 - jitter, y - 2, 3.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx - 1.5, y - 5.5, 1.8, 0, Math.PI * 2);
      ctx.arc(rx - 1.5, y - 5.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Boca aberta num grito épico de carregamento!
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 12, 6.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9ec4';
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 14.5, 3.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (face === 'hurt') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 5); ctx.lineTo(x, y - 1); ctx.lineTo(x - 7, y + 3);
      ctx.moveTo(x + 15, y - 5); ctx.lineTo(x + 8, y - 1); ctx.lineTo(x + 15, y + 3);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 1, y + 10);
      ctx.quadraticCurveTo(x + 4, y + 6, x + 9, y + 10);
      ctx.stroke();
      return;
    }

    if (face === 'blink' || face === 'relief') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x - 2, y, 4.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 10, y, 4.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 4, y + 7, 3.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
      return;
    }

    // Normal / Focus / Effort (dando duro na luta!)
    const isEffort = face === 'effort';
    const isFocus = face === 'focus';
    const lx = x - 2;
    const rx = x + 10;

    // Olhinhos expressivos redondos-ovais com brilho duplo
    ctx.fillStyle = outline;
    const eh = isEffort ? 8.5 : isFocus ? 9.5 : 10.5;
    drawRoundedRect(ctx, lx - 3.2, y - eh * 0.5, 6.4, eh, 3.2);
    ctx.fill();
    drawRoundedRect(ctx, rx - 3.2, y - eh * 0.5, 6.4, eh, 3.2);
    ctx.fill();

    // Brilho duplo fofo nos olhos
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx + 1.1, y - 2.3, 2.0, 0, Math.PI * 2);
    ctx.arc(rx + 1.1, y - 2.3, 2.0, 0, Math.PI * 2);
    ctx.arc(lx - 1.0, y + 1.6, 1.0, 0, Math.PI * 2);
    ctx.arc(rx - 1.0, y + 1.6, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelhas expressivas!
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    if (isEffort) {
      // Determinado ("dando duro na luta!")
      ctx.beginPath();
      ctx.moveTo(lx - 5, y - 10); ctx.lineTo(lx + 4, y - 6.5);
      ctx.moveTo(rx + 5, y - 10); ctx.lineTo(rx - 4, y - 6.5);
      ctx.stroke();
      // Boca aberta de esforço/grito
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(x + 4, y + 9.5, 4.6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isFocus) {
      ctx.beginPath();
      ctx.moveTo(lx - 4, y - 9.5); ctx.lineTo(lx + 3, y - 7.5);
      ctx.moveTo(rx + 4, y - 9.5); ctx.lineTo(rx - 3, y - 7.5);
      ctx.stroke();
      // Boquinha séria concentrada
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 9); ctx.lineTo(x + 8, y + 8.2);
      ctx.stroke();
    } else {
      // Simpático & tranquilo!
      ctx.beginPath();
      ctx.moveTo(lx - 3, y - 9.5); ctx.quadraticCurveTo(lx, y - 11.5, lx + 3, y - 9.5);
      ctx.moveTo(rx - 3, y - 9.5); ctx.quadraticCurveTo(rx, y - 11.5, rx + 3, y - 9.5);
      ctx.stroke();
      // Sorrisinho fofo!
      ctx.beginPath();
      ctx.arc(x + 4, y + 7.2, 4.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  /**
   * Desenha o Hero Rosa — Fall Guy Autoral no estilo "Balão":
   * Silhueta contínua gordinha (sem contornos internos colidindo!) + membros curtos que esticam no golpe!
   */
  _drawBalloonHero(ctx, pose, tick, base, shade, light, outline) {
    const pad = 5.2;

    // Durante o disparo total do Mega Optic Blast (opticMorph >= 0.95),
    // o próprio boneco rosa se derrete metamorficamente num funil/canhão luminoso!
    if (pose.opticMorph >= 0.95) {
      const pulse = Math.sin(tick * 1.4) * 4;
      ctx.fillStyle = outline;
      fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR + pad, pose.topX + 6, pose.topY, pose.topR + pad + pulse, -0.05);
      ctx.beginPath();
      ctx.arc(pose.botX, pose.botY, pose.botR + pad, 0, Math.PI * 2);
      ctx.arc(pose.topX + 6, pose.topY, pose.topR + pad + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = base;
      fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR, pose.topX + 6, pose.topY, pose.topR + pulse, -0.05);
      ctx.beginPath();
      ctx.arc(pose.botX, pose.botY, pose.botR, 0, Math.PI * 2);
      ctx.arc(pose.topX + 6, pose.topY, pose.topR + pulse, 0, Math.PI * 2);
      ctx.fill();

      // Brilho ciano/branco escorrendo pelo corpo metamórfico enquanto dispara o raio!
      ctx.fillStyle = '#ff9ec4';
      ctx.beginPath();
      ctx.arc(pose.topX + 4, pose.topY, pose.topR * 0.75, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // === PASSADA 1: SILHUETA EXTERNA ÚNICA (O CONTORNO DO BALÃO) ===
    ctx.fillStyle = outline;
    ctx.strokeStyle = outline;

    strokeBalloonLimb(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW + pad * 2);
    strokeBalloonLimb(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW + pad * 2);
    strokeBalloonLimb(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW + pad * 2);
    strokeBalloonLimb(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW + pad * 2);

    // Punho/pé elástico engrossado no extremo do golpe!
    if (pose.fistR > 0) {
      const isKick = pose.flEx > 48 || pose.flEy < -48;
      const fx = isKick ? pose.flEx : pose.faEx;
      const fy = isKick ? pose.flEy : pose.faEy;
      ctx.beginPath();
      ctx.arc(fx, fy, pose.fistR + pad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Feijão gordinho contínuo (bulge negativo = sem pescoço nem cintura marcada!)
    fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR + pad, pose.midX, pose.midY, pose.midR + pad, -0.06);
    fillBeanBridge(ctx, pose.midX, pose.midY, pose.midR + pad, pose.topX, pose.topY, pose.topR + pad, -0.04);

    ctx.beginPath();
    ctx.arc(pose.botX, pose.botY, pose.botR + pad, 0, Math.PI * 2);
    ctx.arc(pose.midX, pose.midY, pose.midR + pad, 0, Math.PI * 2);
    ctx.arc(pose.topX, pose.topY, pose.topR + pad, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 2: PELE UNIFICADA DO BALÃO (100% ZERO CONTORNOS INTERNOS!) ===
    // Membros traseiros em sombra suave para profundidade sem risco preto!
    ctx.strokeStyle = shade;
    strokeBalloonLimb(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW);
    strokeBalloonLimb(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW);

    // Corpo inteiro de feijão + perna da frente na mesma pele rosa!
    ctx.fillStyle = base;
    ctx.strokeStyle = base;
    strokeBalloonLimb(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW);

    fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR, pose.midX, pose.midY, pose.midR, -0.06);
    fillBeanBridge(ctx, pose.midX, pose.midY, pose.midR, pose.topX, pose.topY, pose.topR, -0.04);

    ctx.beginPath();
    ctx.arc(pose.botX, pose.botY, pose.botR, 0, Math.PI * 2);
    ctx.arc(pose.midX, pose.midY, pose.midR, 0, Math.PI * 2);
    ctx.arc(pose.topX, pose.topY, pose.topR, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 3: UMA ÚNICA FAIXA DE SOMBRA CEL-SHADED + 1 BRILHO DE BALÃO ===
    // Sombra contínua acompanhando a curva traseira inteira do feijão (sem parecer 3 bolinhas!)
    ctx.fillStyle = shade;
    fillBeanBridge(ctx, pose.botX - 6, pose.botY + 1, pose.botR * 0.72, pose.midX - 6, pose.midY, pose.midR * 0.72, -0.04);
    fillBeanBridge(ctx, pose.midX - 6, pose.midY, pose.midR * 0.72, pose.topX - 5, pose.topY + 1, pose.topR * 0.68, -0.02);
    ctx.beginPath();
    ctx.arc(pose.botX - 6, pose.botY + 1, pose.botR * 0.72, 0, Math.PI * 2);
    ctx.arc(pose.topX - 5, pose.topY + 1, pose.topR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Núcleo frontal limpo de feijão único recortando a sombra numa meia-lua contínua e lisa!
    ctx.fillStyle = base;
    fillBeanBridge(ctx, pose.botX + 4, pose.botY - 1, pose.botR * 0.80, pose.midX + 4, pose.midY - 1, pose.midR * 0.80, -0.04);
    fillBeanBridge(ctx, pose.midX + 4, pose.midY - 1, pose.midR * 0.80, pose.topX + 4, pose.topY - 1, pose.topR * 0.78, -0.02);
    ctx.beginPath();
    ctx.arc(pose.botX + 4, pose.botY - 1, pose.botR * 0.80, 0, Math.PI * 2);
    ctx.arc(pose.topX + 4, pose.topY - 1, pose.topR * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Braço da frente fundido liso por cima (e punho/pé elástico se ativo)
    ctx.strokeStyle = base;
    strokeBalloonLimb(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW);
    if (pose.fistR > 0) {
      const isKick = pose.flEx > 48 || pose.flEy < -48;
      const fx = isKick ? pose.flEx : pose.faEx;
      const fy = isKick ? pose.flEy : pose.faEy;
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.arc(fx, fy, pose.fistR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(fx - 2, fy - pose.fistR * 0.35, pose.fistR * 0.42, pose.fistR * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1 brilho suave de látex/balão no topo do feijão
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(pose.topX - 4, pose.topY - pose.topR * 0.56, 10, 4.5, -0.32, 0, Math.PI * 2);
    ctx.fill();

    // Rostinho autoral simpático do Rellik!
    this._drawHeroFace(ctx, pose.topX + 5, pose.topY + 2, pose.face, tick, outline);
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
      this._drawBalloonHero(ctx, pose, tick, base, shade, light, outline);
    } else {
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

    if (pose.hasSmear) {
      ctx.strokeStyle = pose.smearColor;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pose.smearX1, pose.smearY1);
      ctx.lineTo(pose.smearX2, pose.smearY2);
      ctx.stroke();
    }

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
    ctx.fillText(isFull ? 'OPTIC BLAST PRONTO! ★' : `HYPER ${Math.floor(state.hero.superMeter)}%`, padX, superY + superH + 4);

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
      ctx.fillStyle = state.combo.hits >= 20 ? '#28e7ff' : state.combo.hits >= 5 ? '#ffbe22' : '#ff5c9b';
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
      const text = isFinish ? 'MEGA OPTIC FINISH!!' : 'MEGA OPTIC BLAST!!';
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.30);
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
