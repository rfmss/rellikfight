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

function drawFourPointStar(ctx, x, y, outerR, innerR, rot) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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

function strokeBalloonSegment(ctx, x1, y1, x2, y2, width) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Ossatura mínima articulada de brinquedo (2 ossinhos por membro: Ombro->Cotovelo->Pulso / Quadril->Joelho->Tornozelo).
 * Calcula a junta (cotovelo/joelho) por cinemática inversa 2D (Zero-GC, grava direto em outObj!).
 * bendDir: +1 dobra pra frente (joelho), -1 dobra pra trás/baixo (cotovelo).
 */
function solveTwoBone(sx, sy, ex, ey, l1, l2, bendDir, outXKey, outYKey, target) {
  const dx = ex - sx;
  const dy = ey - sy;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  // Se esticou muito (golpe elástico!), acompanha esticando proporcionalmente os 2 ossinhos
  const maxReach = l1 + l2;
  let a = l1;
  let b = l2;
  let dist = rawDist;
  if (rawDist > maxReach * 0.98) {
    const scale = rawDist / (maxReach * 0.98);
    a *= scale;
    b *= scale;
  } else if (rawDist < Math.abs(l1 - l2) + 2) {
    dist = Math.abs(l1 - l2) + 2;
  }

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle = Math.max(-1, Math.min(1, (a * a + dist * dist - b * b) / (2 * a * dist)));
  const offset = Math.acos(cosAngle) * bendDir;
  const jointAngle = baseAngle + offset;

  target[outXKey] = sx + Math.cos(jointAngle) * a;
  target[outYKey] = sy + Math.sin(jointAngle) * a;
}

/**
 * Desenha uma MÃO / PUNHO FECHADO morfo no estilo balão (usada na Passada 1 com pad e na Passada 2 sem pad!).
 * Presente sempre na ponta dos dois braços (ossatura de brinquedo) e cresce conforme a potência do golpe!
 */
function fillMorphHand(ctx, x, y, angle, size, pad) {
  const s = size;
  const p = pad || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Palma/punho fechado parrudo
  drawRoundedRect(ctx, -s * 0.56 - p, -s * 0.64 - p, s * 1.42 + p * 2, s * 1.28 + p * 2, s * 0.54 + p);
  ctx.fill();

  // Polegarzinho dobrado em cima marcando a silhueta clara de mão fechada!
  ctx.beginPath();
  ctx.ellipse(s * 0.06, -s * 0.62, s * 0.42 + p, s * 0.28 + p, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Nós frontais dos dedos
  ctx.beginPath();
  ctx.ellipse(s * 0.68, -s * 0.22, s * 0.26 + p, s * 0.32 + p, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.68, s * 0.20, s * 0.24 + p, s * 0.30 + p, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Desenha um PÉ MORFO (calcanhar + arco + bico dos dedos + sola) no estilo balão!
 * Presente sempre na ponta das duas pernas (ossatura de brinquedo) e cresce conforme a potência do chute!
 */
function fillMorphFoot(ctx, x, y, angle, size, pad) {
  const s = size;
  const p = pad || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Calcanhar arredondado atrás
  ctx.beginPath();
  ctx.arc(-s * 0.42, -s * 0.14, s * 0.46 + p, 0, Math.PI * 2);
  ctx.fill();

  // Sola horizontal firme apontando pra frente (+X) com bico arredondado
  drawRoundedRect(ctx, -s * 0.72 - p, -s * 0.52 - p, s * 1.62 + p * 2, s * 0.86 + p * 2, s * 0.40 + p);
  ctx.fill();

  // Ponta gordinha dos dedos na frente
  ctx.beginPath();
  ctx.ellipse(s * 0.72, -s * 0.04, s * 0.44 + p, s * 0.38 + p, -0.10, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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

  faW: 15, baW: 14, flW: 17, blW: 15,
  // Ossatura mínima: mãozinhas e pézinhos SEMPRE presentes nas 4 extremidades (crescem no golpe!)
  baHandSize: 10.5, baHandAngle: 0,
  faHandSize: 11.5, faHandAngle: -0.25,
  blFootSize: 12.0, blFootAngle: 0,
  flFootSize: 12.5, flFootAngle: 0,
  attackEnd: 'none', // 'none' | 'hand' | 'foot'
  attackEndSize: 0,
  attackEndAngle: 0,

  isJumpBall: false,
  ballAngle: 0,
  opticMorph: 0, // 0 = normal, 0..1 = virando canhão Rage, -1..0 = voltando metamórfico!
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

  // Bracinhos e perninhas curtinhos com ossatura mínima (cotovelo/joelho + mãozinhas e pézinhos!)
  p.baSx = p.midX - 12; p.baSy = p.midY - 3; p.baEx = 10; p.baEy = -60 + idleBob;
  p.faSx = p.midX + 12; p.faSy = p.midY - 2; p.faEx = 27; p.faEy = -68 + lagBob;
  p.blSx = p.botX - 11; p.blSy = p.botY + 12; p.blEx = -16; p.blEy = -6;
  p.flSx = p.botX + 11; p.flSy = p.botY + 12; p.flEx = 18;  p.flEy = -6;
  p.faW = 15; p.baW = 14; p.flW = 17; p.blW = 15;
  p.baHandSize = 10.5; p.baHandAngle = -0.15;
  p.faHandSize = 11.5; p.faHandAngle = -0.35;
  p.blFootSize = 12.0; p.blFootAngle = 0;
  p.flFootSize = 12.5; p.flFootAngle = 0;
  p.attackEnd = 'none';
  p.attackEndSize = 0;
  p.attackEndAngle = 0;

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
    p.blEx = -stride; p.blEy = -6 - Math.max(0, -stride * 0.45);
    p.blFootAngle = -stride * 0.018;

    p.flSx = p.botX + 10; p.flSy = p.botY + 10;
    p.flEx = stride; p.flEy = -6 - Math.max(0, stride * 0.45);
    p.flFootAngle = stride * 0.018;

    p.baSx = p.midX - 12; p.baSy = p.midY - 2;
    p.baEx = 6 - stride * 0.45; p.baEy = -60;

    p.faSx = p.midX + 12; p.faSy = p.midY - 2;
    p.faEx = 26 + stride * 0.45; p.faEy = -66;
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
        // Soco FRACO: mãozinha morfa compacta (size ~15)
        p.botX = -1 + k * 4;
        p.midX = 3 + k * 9;  p.midY = -69 - posK * 2;
        p.topX = 6 + k * 12; p.topY = -96 - posK * 2;
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 16 + k * 24; p.faCy = -82;
        p.faEx = 26 + k * 54; p.faEy = -84;
        p.faW = 16;
        if (posK > 0.15) {
          p.attackEnd = 'hand';
          p.attackEndSize = 11 + posK * 5.5; // Fraco: ~16.5
          p.attackEndAngle = 0;
        }
        p.baEx = -6 - posK * 12; p.baEy = -62;
        break;

      case 'punchMedium':
        // Soco MÉDIO: mão morfa visivelmente maior (size ~23)
        p.botX = -1 + k * 6;
        p.midX = 4 + k * 14; p.midY = -69 - posK * 3;
        p.topX = 7 + k * 17; p.topY = -96;
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 18 + k * 28; p.faCy = -86;
        p.faEx = 26 + k * 60; p.faEy = -90;
        p.faW = 18;
        if (posK > 0.15) {
          p.attackEnd = 'hand';
          p.attackEndSize = 14 + posK * 9.5; // Médio: ~23.5
          p.attackEndAngle = -0.10;
        }
        p.baEx = -14 - posK * 14; p.baEy = -64;
        break;

      case 'punchHeavy':
        // Soco FORTE: MÃOZONA / PUNHO GIGANTE (size ~32) sem nenhum traço colorido por cima!
        p.botX = k * 7; p.botY = -41 + (isStartup ? 5 : 0);
        p.midX = k * 18; p.midY = -68 + (isStartup ? 7 : -3);
        p.topX = k * 22; p.topY = -94 + (isStartup ? 8 : -3);
        p.faSx = p.midX + 12; p.faSy = p.midY - 6;
        p.faCx = p.midX + 18 + k * 34; p.faCy = -82;
        p.faEx = 24 + k * 68; p.faEy = -84;
        p.faW = 20;
        if (posK > 0.12) {
          p.attackEnd = 'hand';
          p.attackEndSize = 17 + posK * 15.0; // Forte: ~32!
          p.attackEndAngle = 0;
        }
        p.baSx = p.midX - 10; p.baSy = p.midY - 4;
        p.baEx = -18 - posK * 16; p.baEy = -66;
        break;

      case 'kickLight':
        // Chute FRACO: pézinho morfo compacto (size ~15)
        p.botX = -1 + k * 4;
        p.midX = -2 - k * 9; p.midY = -69;
        p.topX = -4 - k * 13; p.topY = -96;
        p.flSx = p.botX + 10; p.flSy = p.botY + 8;
        p.flCx = 14 + k * 26; p.flCy = -26;
        p.flEx = 22 + k * 56; p.flEy = -26;
        p.flW = 17;
        if (posK > 0.15) {
          p.attackEnd = 'foot';
          p.attackEndSize = 11 + posK * 5.5; // Fraco: ~16.5
          p.attackEndAngle = -Math.PI * 0.42; // Sola pra frente, bico pra cima!
        }
        break;

      case 'kickMedium':
        // Chute MÉDIO: pé morfo maior (size ~23)
        p.botX = 2 + k * 7;
        p.midX = -4 - k * 12; p.midY = -69;
        p.topX = -8 - k * 16; p.topY = -96;
        p.flSx = p.botX + 10; p.flSy = p.botY + 4;
        p.flCx = 16 + k * 30; p.flCy = -46;
        p.flEx = 24 + k * 62; p.flEy = -58;
        p.flW = 19;
        if (posK > 0.15) {
          p.attackEnd = 'foot';
          p.attackEndSize = 14 + posK * 9.5; // Médio: ~23.5
          p.attackEndAngle = -Math.PI * 0.58;
        }
        break;

      case 'kickHeavy':
        // Chute FORTE / Lançador: PEZÃO GIGANTE pra cima (size ~31)!
        p.botX = 4 + k * 9; p.botY = -41 - posK * 8 + (isStartup ? 7 : 0);
        p.midX = -5 - k * 14; p.midY = -69 - posK * 7 + (isStartup ? 8 : 0);
        p.topX = -12 - k * 18; p.topY = -95 - posK * 5 + (isStartup ? 10 : 0);
        p.flSx = p.botX + 10; p.flSy = p.botY;
        p.flCx = 18 + k * 32; p.flCy = -60 - posK * 20;
        p.flEx = 24 + k * 62; p.flEy = -28 - posK * 78;
        p.flW = 21;
        if (posK > 0.12) {
          p.attackEnd = 'foot';
          p.attackEndSize = 16 + posK * 15.0; // Forte: ~31!
          p.attackEndAngle = -Math.PI * 0.75;
        }
        break;

      case 'crouchPunch':
        // Jab Baixo FRACO: mãozinha compacta
        p.botX = -3; p.botY = -30; p.botR = 32;
        p.midX = 5 + k * 10; p.midY = -50; p.midR = 31;
        p.topX = 10 + k * 11; p.topY = -72; p.topR = 26;
        p.faSx = p.midX + 10; p.faSy = p.midY - 2;
        p.faCx = 20 + k * 24; p.faCy = -52;
        p.faEx = 24 + k * 54; p.faEy = -52;
        p.faW = 16;
        if (posK > 0.15) {
          p.attackEnd = 'hand';
          p.attackEndSize = 11 + posK * 5.5;
          p.attackEndAngle = 0;
        }
        p.blEx = -20; p.blEy = -8; p.flEx = 20; p.flEy = -8;
        break;

      case 'crouchKick':
      case 'sweep': {
        const isSweep = m.pose === 'sweep';
        p.botX = -2 + k * 8; p.botY = -28; p.botR = 30;
        p.midX = -8 - k * 14; p.midY = -48; p.midR = 29;
        p.topX = -14 - k * 18; p.topY = -70; p.topR = 25;
        p.flSx = p.botX + 10; p.flSy = -18;
        p.flCx = 20 + k * 32; p.flCy = -14;
        p.flEx = 24 + k * (isSweep ? 66 : 56); p.flEy = -14;
        p.flW = isSweep ? 20 : 17;
        if (posK > 0.14) {
          p.attackEnd = 'foot';
          p.attackEndSize = isSweep ? (16 + posK * 14.0) : (11 + posK * 6.0);
          p.attackEndAngle = -Math.PI * 0.35;
        }
        p.blEx = -22; p.blEy = -8;
        break;
      }

      case 'uppercut':
        // Gancho Celeste (LAUNCHER): MÃOZONA GIGANTE socando pro céu!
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
          p.faCx = 30 + posK * 12; p.faCy = p.midY - 30 * posK;
          p.faEx = 34 + posK * 18; p.faEy = -84 - posK * 68;
          p.faW = 20;
          if (posK > 0.12) {
            p.attackEnd = 'hand';
            p.attackEndSize = 17 + posK * 15.0; // Forte gigante!
            p.attackEndAngle = -Math.PI * 0.44;
          }
          p.baEx = -18; p.baEy = -58 - posK * 14;
        }
        break;

      case 'airKick': {
        const isHeavyAir = m.damage >= 75;
        p.botX = 0; p.botY = -46; p.botR = 28;
        p.midX = -8 - k * 7; p.midY = -70; p.midR = 29;
        p.topX = -12 - k * 9; p.topY = -95; p.topR = 25;
        p.flSx = p.botX + 10; p.flSy = p.botY + 6;
        p.flCx = 16 + k * 28; p.flCy = -28;
        p.flEx = 24 + k * (isHeavyAir ? 58 : 50); p.flEy = -18;
        p.flW = isHeavyAir ? 20 : 17;
        if (posK > 0.14) {
          p.attackEnd = 'foot';
          p.attackEndSize = isHeavyAir ? (16 + posK * 15.0) : (11 + posK * 6.0);
          p.attackEndAngle = -Math.PI * 0.25;
        }
        p.blEx = -22; p.blEy = -26;
        break;
      }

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

  // === HYPER BACKGROUND AFK JOURNEY + SUPERCELL (CORES RICAS SEM CONTORNO INTERNO!) ===
  _drawHyperBackground(ctx, cw, ch, tick, superFreeze, hyperFinishTimer) {
    if ((superFreeze > 21 && superFreeze % 2 === 0) || (hyperFinishTimer > 44 && hyperFinishTimer % 2 === 0)) {
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(0, 0, cw, ch);
      return;
    }

    // Céu noturno ameixa profundo
    ctx.fillStyle = PALETTE.hyperBg1;
    ctx.fillRect(0, 0, cw, ch);

    // Aura central suave em camadas de cor (sem contorno!)
    ctx.save();
    ctx.translate(cw * 0.5, ch * 0.5);
    const maxR = Math.hypot(cw, ch) * 0.65;
    ctx.fillStyle = 'rgba(232, 50, 78, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(247, 195, 60, 0.10)';
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Raios luminosos translúcidos girando (estética AFK Journey!)
    const baseRot = tick * 0.065;
    for (let i = 0; i < 14; i++) {
      const a0 = baseRot + (i * Math.PI * 2) / 14;
      const a1 = a0 + (i % 2 === 0 ? 0.14 : 0.08);
      ctx.fillStyle = i % 3 === 0
        ? 'rgba(232, 50, 78, 0.30)'
        : i % 3 === 1
          ? 'rgba(247, 195, 60, 0.22)'
          : 'rgba(40, 216, 245, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * maxR * 1.4, Math.sin(a0) * maxR * 1.4);
      ctx.lineTo(Math.cos(a1) * maxR * 1.4, Math.sin(a1) * maxR * 1.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Estrelas de 4 pontas e faixas finas douradas correndo em velocidade
    for (let i = 0; i < 10; i++) {
      const y = ((i * 59 + tick * 6) % ch);
      const w = cw * (0.20 + (i % 3) * 0.12);
      const x = ((tick * (26 + i * 4) + i * 190) % (cw + w)) - w;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(247, 195, 60, 0.55)' : 'rgba(255, 248, 220, 0.45)';
      ctx.fillRect(x, y, w, 3 + (i % 2) * 2);
      if (i % 2 === 0) {
        ctx.fillStyle = '#fff2b0';
        drawFourPointStar(ctx, x + w, y + 2, 7 + (i % 3) * 2, 2.2, tick * 0.08 + i);
      }
    }
  }

  _drawHyperDeck(ctx) {
    const deckX = 30;
    const deckY = STAGE.floorY - 12;
    const deckW = STAGE.width - 60;
    ctx.fillStyle = '#201138';
    drawRoundedRect(ctx, deckX, deckY, deckW, 34, 14);
    ctx.fill();
    // Filete dourado superior luminoso (sem stroke preto interno!)
    ctx.fillStyle = PALETTE.gold;
    drawRoundedRect(ctx, deckX + 6, deckY + 2, deckW - 12, 5, 3);
    ctx.fill();
  }

  _drawShadow(ctx, fighter) {
    const heightAboveFloor = Math.max(0, STAGE.floorY - fighter.y);
    const factor = Math.max(0.32, 1 - heightAboveFloor / 340);
    ctx.fillStyle = 'rgba(28, 16, 26, 0.32)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, STAGE.floorY + 3, 40 * factor, 10 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAfterimages(ctx, fighter) {
    for (let i = 0; i < fighter.afterimages.length; i++) {
      const img = fighter.afterimages[i];
      if (!img.active) continue;
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.55;
      ctx.translate(img.x, img.y);
      ctx.scale(img.facing, 1);
      ctx.fillStyle = fighter.state === 'DASH' ? PALETTE.heroLight : '#3ee6ff';
      drawRoundedRect(ctx, -28, -118, 56, 98, 28);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * MEGA OPTIC BLAST (AFK Journey + Supercell — ZERO CONTORNO INTERNO! As cores fazem a divisão!)
   * - 'charge': vórtice de sucção dourado-rubi puxando o Biro pra perto + estrela brilhante
   * - 'fire': feixe monumental em camadas puras de luz (aura rubi -> vermelho -> dourado -> branco cegante)
   * - 'retract': recolhe suavemente em filamento de luz pro corpo metamórfico do Tral!
   */
  _drawOpticBlast(ctx, beam, tick, dummy) {
    const { x, y, facing, halfHeight, phase, progress } = beam;
    const beamLen = 960;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    if (phase === 'charge') {
      const r = 16 + progress * 38;
      // Halo externo translúcido de sucção
      ctx.fillStyle = 'rgba(232, 50, 62, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Anéis convergindo pra dentro (vórtice de sucção sem stroke preto!)
      ctx.strokeStyle = 'rgba(247, 195, 60, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * (2.0 - progress * 0.9), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff3b4e';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffdf2';
      drawFourPointStar(ctx, 0, 0, r * 1.45, r * 0.35, tick * 0.25);
      ctx.restore();
      return;
    }

    const scaleH = phase === 'retract'
      ? Math.max(0.04, 1 - progress)
      : Math.min(1, 0.35 + progress * 9.0);
    const pulse = Math.sin(tick * 1.35) * 9 * scaleH;
    const auraH = (halfHeight * 1.48) * scaleH + pulse;
    const outerH = (halfHeight * 1.12) * scaleH + pulse * 0.85;
    const midH = (halfHeight * 0.74) * scaleH + pulse * 0.55;
    const coreH = (halfHeight * 0.38) * scaleH + pulse * 0.3;

    // 1. Aura translúcida externa rubi-quente (ZERO contorno preto!)
    ctx.fillStyle = 'rgba(232, 50, 62, 0.28)';
    drawRoundedRect(ctx, -36, -auraH, beamLen + 50, auraH * 2, auraH);
    ctx.fill();

    // 2. Corpo externo vermelho-rubi vibrante
    ctx.fillStyle = tick % 4 < 2 ? '#e8293f' : '#ff4054';
    drawRoundedRect(ctx, -26, -outerH, beamLen + 40, outerH * 2, outerH);
    ctx.fill();

    // 3. Camada energética dourada-solar (as cores dividem o feixe com clareza!)
    ctx.fillStyle = tick % 6 < 3 ? '#ffbe2e' : '#ffda57';
    drawRoundedRect(ctx, -18, -midH, beamLen + 32, midH * 2, midH);
    ctx.fill();

    // 4. Filamentos ciano-turquesa sutis dentro do dourado para toque Supercell
    ctx.fillStyle = 'rgba(56, 232, 255, 0.45)';
    const waveOff = Math.sin(tick * 0.9) * (midH * 0.24);
    drawRoundedRect(ctx, -10, -coreH * 1.35 + waveOff, beamLen + 20, coreH * 0.45, coreH * 0.22);
    ctx.fill();
    drawRoundedRect(ctx, -10, coreH * 0.9 - waveOff, beamLen + 20, coreH * 0.45, coreH * 0.22);
    ctx.fill();

    // 5. Núcleo branco-marfim cegante
    ctx.fillStyle = '#fffdf4';
    drawRoundedRect(ctx, -12, -coreH, beamLen + 24, coreH * 2, coreH);
    ctx.fill();

    // 6. Flor de energia na origem (onde o Tral metamórfico dispara o raio — sem stroke preto!)
    ctx.fillStyle = 'rgba(255, 190, 46, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 44 * scaleH, auraH * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffbe2e';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 28 * scaleH, outerH * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffdf4';
    drawFourPointStar(ctx, 2, 0, 48 * scaleH, 16 * scaleH, tick * 0.18);

    // 7. Anéis elípticos translúcidos dourados/marfim correndo pelo feixe (ZERO contorno preto!)
    if (phase === 'fire') {
      for (let i = 0; i < 6; i++) {
        const rx = ((tick * 34 + i * 165) % beamLen);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 253, 240, 0.85)' : 'rgba(247, 195, 60, 0.72)';
        ctx.lineWidth = i % 2 === 0 ? 5 : 7;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 15, outerH * 1.08, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Estrela monumental + halo no ponto de impacto triturando o Biro!
      const hitDist = (dummy.x - x) * facing;
      if (hitDist > -10 && hitDist < beamLen) {
        const br = 42 + (tick % 4) * 9;
        ctx.fillStyle = 'rgba(255, 70, 88, 0.36)';
        ctx.beginPath();
        ctx.arc(hitDist, 0, br * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffbe2e';
        drawFourPointStar(ctx, hitDist, 0, br * 1.35, br * 0.45, tick * 0.35);

        ctx.fillStyle = '#fffdf4';
        drawFourPointStar(ctx, hitDist, 0, br * 0.92, br * 0.32, -tick * 0.25);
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
      ctx.fillStyle = PALETTE.heroCheek;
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

      // Brilho dourado-rubi escorrendo pelo corpo metamórfico enquanto dispara o raio (sem stroke interno!)
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(pose.topX + 4, pose.topY, pose.topR * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf4';
      ctx.beginPath();
      ctx.arc(pose.topX + 8, pose.topY, pose.topR * 0.45, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // === OSSATURA MÍNIMA DE BRINQUEDO (2 ossinhos por braço/perna + mãos e pés articulados!) ===
    // Resolve automaticamente cotovelos (dobram pra trás/baixo) e joelhos (dobram pra frente) por IK 2D!
    solveTwoBone(pose.baSx, pose.baSy, pose.baEx, pose.baEy, 14, 14, 1, 'baCx', 'baCy', pose);
    solveTwoBone(pose.faSx, pose.faSy, pose.faEx, pose.faEy, 15, 15, 1, 'faCx', 'faCy', pose);
    solveTwoBone(pose.blSx, pose.blSy, pose.blEx, pose.blEy, 15, 15, -1, 'blCx', 'blCy', pose);
    solveTwoBone(pose.flSx, pose.flSy, pose.flEx, pose.flEy, 15, 15, -1, 'flCx', 'flCy', pose);

    const faHandSz = pose.attackEnd === 'hand' && pose.attackEndSize > 0 ? pose.attackEndSize : pose.faHandSize;
    const faHandAng = pose.attackEnd === 'hand' && pose.attackEndSize > 0 ? pose.attackEndAngle : pose.faHandAngle;
    const flFootSz = pose.attackEnd === 'foot' && pose.attackEndSize > 0 ? pose.attackEndSize : pose.flFootSize;
    const flFootAng = pose.attackEnd === 'foot' && pose.attackEndSize > 0 ? pose.attackEndAngle : pose.flFootAngle;

    // === PASSADA 1: SILHUETA EXTERNA ÚNICA (O CONTORNO DO BALÃO ENVOLVENDO TODA A OSSATURA!) ===
    ctx.fillStyle = outline;
    ctx.strokeStyle = outline;

    // Ossinhos traseiros (ombro->cotovelo->pulso + mão, quadril->joelho->tornozelo + pé)
    strokeBalloonSegment(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blW + pad * 2);
    strokeBalloonSegment(ctx, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW * 0.9 + pad * 2);
    fillMorphFoot(ctx, pose.blEx, pose.blEy, pose.blFootAngle, pose.blFootSize, pad);

    strokeBalloonSegment(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baW + pad * 2);
    strokeBalloonSegment(ctx, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW * 0.9 + pad * 2);
    fillMorphHand(ctx, pose.baEx, pose.baEy, pose.baHandAngle, pose.baHandSize, pad);

    // Ossinhos dianteiros (perna + pé + braço + mão — crescem no golpe!)
    strokeBalloonSegment(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flW + pad * 2);
    strokeBalloonSegment(ctx, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW * 0.92 + pad * 2);
    fillMorphFoot(ctx, pose.flEx, pose.flEy, flFootAng, flFootSz, pad);

    strokeBalloonSegment(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faW + pad * 2);
    strokeBalloonSegment(ctx, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW * 0.92 + pad * 2);
    fillMorphHand(ctx, pose.faEx, pose.faEy, faHandAng, faHandSz, pad);

    // Feijão gordinho contínuo (bulge negativo = sem pescoço nem cintura marcada!)
    fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR + pad, pose.midX, pose.midY, pose.midR + pad, -0.06);
    fillBeanBridge(ctx, pose.midX, pose.midY, pose.midR + pad, pose.topX, pose.topY, pose.topR + pad, -0.04);

    ctx.beginPath();
    ctx.arc(pose.botX, pose.botY, pose.botR + pad, 0, Math.PI * 2);
    ctx.arc(pose.midX, pose.midY, pose.midR + pad, 0, Math.PI * 2);
    ctx.arc(pose.topX, pose.topY, pose.topR + pad, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 2: PELE UNIFICADA DO BALÃO (100% ZERO CONTORNOS INTERNOS!) ===
    // Membros traseiros + mãozinha e pézinho de trás em sombra suave
    ctx.fillStyle = shade;
    ctx.strokeStyle = shade;
    strokeBalloonSegment(ctx, pose.blSx, pose.blSy, pose.blCx, pose.blCy, pose.blW);
    strokeBalloonSegment(ctx, pose.blCx, pose.blCy, pose.blEx, pose.blEy, pose.blW * 0.9);
    fillMorphFoot(ctx, pose.blEx, pose.blEy, pose.blFootAngle, pose.blFootSize, 0);

    strokeBalloonSegment(ctx, pose.baSx, pose.baSy, pose.baCx, pose.baCy, pose.baW);
    strokeBalloonSegment(ctx, pose.baCx, pose.baCy, pose.baEx, pose.baEy, pose.baW * 0.9);
    fillMorphHand(ctx, pose.baEx, pose.baEy, pose.baHandAngle, pose.baHandSize, 0);

    // Corpo inteiro de feijão + perna/pé dianteiros na mesma pele vermelha!
    ctx.fillStyle = base;
    ctx.strokeStyle = base;
    strokeBalloonSegment(ctx, pose.flSx, pose.flSy, pose.flCx, pose.flCy, pose.flW);
    strokeBalloonSegment(ctx, pose.flCx, pose.flCy, pose.flEx, pose.flEy, pose.flW * 0.92);
    fillMorphFoot(ctx, pose.flEx, pose.flEy, flFootAng, flFootSz, 0);

    fillBeanBridge(ctx, pose.botX, pose.botY, pose.botR, pose.midX, pose.midY, pose.midR, -0.06);
    fillBeanBridge(ctx, pose.midX, pose.midY, pose.midR, pose.topX, pose.topY, pose.topR, -0.04);

    ctx.beginPath();
    ctx.arc(pose.botX, pose.botY, pose.botR, 0, Math.PI * 2);
    ctx.arc(pose.midX, pose.midY, pose.midR, 0, Math.PI * 2);
    ctx.arc(pose.topX, pose.topY, pose.topR, 0, Math.PI * 2);
    ctx.fill();

    // === PASSADA 3: VOLUME CEL-SHADED DO FEIJÃO, MÃOS E PÉS (ZERO CONTORNO INTERNO!) ===
    ctx.fillStyle = shade;
    fillBeanBridge(ctx, pose.botX - 6, pose.botY + 1, pose.botR * 0.72, pose.midX - 6, pose.midY, pose.midR * 0.72, -0.04);
    fillBeanBridge(ctx, pose.midX - 6, pose.midY, pose.midR * 0.72, pose.topX - 5, pose.topY + 1, pose.topR * 0.68, -0.02);
    ctx.beginPath();
    ctx.arc(pose.botX - 6, pose.botY + 1, pose.botR * 0.72, 0, Math.PI * 2);
    ctx.arc(pose.topX - 5, pose.topY + 1, pose.topR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = base;
    fillBeanBridge(ctx, pose.botX + 4, pose.botY - 1, pose.botR * 0.80, pose.midX + 4, pose.midY - 1, pose.midR * 0.80, -0.04);
    fillBeanBridge(ctx, pose.midX + 4, pose.midY - 1, pose.midR * 0.80, pose.topX + 4, pose.topY - 1, pose.topR * 0.78, -0.02);
    ctx.beginPath();
    ctx.arc(pose.botX + 4, pose.botY - 1, pose.botR * 0.80, 0, Math.PI * 2);
    ctx.arc(pose.topX + 4, pose.topY - 1, pose.topR * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Braço dianteiro articulado + mãozinha/mãozona fundidos por cima
    ctx.fillStyle = base;
    ctx.strokeStyle = base;
    strokeBalloonSegment(ctx, pose.faSx, pose.faSy, pose.faCx, pose.faCy, pose.faW);
    strokeBalloonSegment(ctx, pose.faCx, pose.faCy, pose.faEx, pose.faEy, pose.faW * 0.92);
    fillMorphHand(ctx, pose.faEx, pose.faEy, faHandAng, faHandSz, 0);

    // Volume na mão dianteira (sombra inferior + brilho nos nós)
    ctx.save();
    ctx.translate(pose.faEx, pose.faEy);
    ctx.rotate(faHandAng);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(-faHandSz * 0.04, faHandSz * 0.34, faHandSz * 0.52, faHandSz * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(faHandSz * 0.20, -faHandSz * 0.30, faHandSz * 0.38, faHandSz * 0.16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Volume no pé dianteiro (sola sombreada + brilho no peito do pé)
    ctx.save();
    ctx.translate(pose.flEx, pose.flEy);
    ctx.rotate(flFootAng);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(flFootSz * 0.08, flFootSz * 0.22, flFootSz * 0.66, flFootSz * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(flFootSz * 0.26, -flFootSz * 0.22, flFootSz * 0.34, flFootSz * 0.15, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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

    // Escudo Cristalino AFK Journey + Supercell (ZERO contorno preto interno — pura luz em facetas!)
    if (fighter.guardActive && fighter.state !== 'ATTACK' && fighter.state !== 'HITSTUN') {
      this._drawGuardShield(ctx, fighter, tick);
    }

    ctx.restore();
  }

  _drawGuardShield(ctx, fighter, tick) {
    const sy = fighter.guardCrouching ? -46 : -74;
    const sh = fighter.guardCrouching ? 44 : 66;
    const isTwoFinger = fighter.twoFingerGuard;
    const pulse = 1 + Math.sin(tick * 0.25) * 0.05;
    const sx = 34;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(pulse, pulse);

    // 1. Halo translúcido externo suave
    ctx.fillStyle = isTwoFinger ? 'rgba(247, 195, 60, 0.22)' : 'rgba(46, 224, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 0, 22, sh * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Corpo do escudo em hexágono/losango alongado (estética cristal AFK Journey, sem stroke interno!)
    ctx.fillStyle = isTwoFinger ? 'rgba(247, 195, 60, 0.58)' : 'rgba(40, 216, 245, 0.56)';
    ctx.beginPath();
    ctx.moveTo(-4, -sh * 0.72);
    ctx.lineTo(14, -sh * 0.42);
    ctx.lineTo(18, 0);
    ctx.lineTo(14, sh * 0.42);
    ctx.lineTo(-4, sh * 0.72);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();

    // 3. Faceta luminosa interna (cor faz a divisão, zero linha preta!)
    ctx.fillStyle = isTwoFinger ? '#fff2b0' : '#b8f8ff';
    ctx.beginPath();
    ctx.moveTo(2, -sh * 0.56);
    ctx.lineTo(13, -sh * 0.30);
    ctx.lineTo(16, 0);
    ctx.lineTo(13, sh * 0.30);
    ctx.lineTo(2, sh * 0.56);
    ctx.lineTo(7, 0);
    ctx.closePath();
    ctx.fill();

    // 4. Fio de brilho branco puro na borda frontal
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(13, -sh * 0.16, 2.8, sh * 0.26, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 5. Duas estrelinhas de 4 pontas (runas mágicas) flutuando nos vértices do escudo!
    const bob = Math.sin(tick * 0.2) * 3;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, 12, -sh * 0.54 + bob, 8.5, 2.6, tick * 0.08);
    drawFourPointStar(ctx, 12, sh * 0.54 - bob, 7.0, 2.2, -tick * 0.08);

    ctx.restore();
  }

  /**
   * Hadouken / Orbe Solar estilo AFK Journey + Supercell:
   * ZERO contorno preto interno! Apenas aura quente + línguas de fogo + pétalas giratórias + estrela branca!
   */
  _drawProjectile(ctx, proj, tick) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.scale(proj.facing, 1);
    const r = proj.radius;
    const pulse = 1 + Math.sin(tick * 0.48) * 0.10;
    const wag = Math.sin(tick * 0.7) * 5;

    // 1. Aura translúcida externa rubi-laranja
    ctx.fillStyle = 'rgba(255, 82, 38, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.45, 0, r * 2.2, r * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Cauda de cometa em 3 línguas de chama ondulantes (sem contorno!)
    ctx.fillStyle = PALETTE.hadoukenOuter;
    ctx.beginPath();
    ctx.moveTo(4, -r * 0.92);
    ctx.quadraticCurveTo(-r * 1.3, -r * 0.9 + wag * 0.4, -r * 2.6, -r * 0.25 + wag);
    ctx.quadraticCurveTo(-r * 1.4, 0, -r * 2.9, wag * 0.5);
    ctx.quadraticCurveTo(-r * 1.4, r * 0.2, -r * 2.4, r * 0.35 - wag);
    ctx.quadraticCurveTo(-r * 1.2, r * 0.95, 4, r * 0.92);
    ctx.closePath();
    ctx.fill();

    // 3. Corpo externo ígneo + contorno externo sutil apenas na frente da esfera
    ctx.fillStyle = PALETTE.hadoukenOuter;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.08 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 4. Camada intermediária dourada-solar (cor dividindo sem risco preto!)
    ctx.fillStyle = PALETTE.hadoukenMid;
    ctx.beginPath();
    ctx.ellipse(-r * 0.35, 0, r * 1.35, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, 0, r * 0.80 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 5. Núcleo marfim-branco + estrela de 4 pontas girando no miolo!
    ctx.fillStyle = PALETTE.hadoukenInner;
    ctx.beginPath();
    ctx.arc(4, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    drawFourPointStar(ctx, 4, 0, r * 0.92 * pulse, r * 0.28, tick * 0.22);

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
      ctx.lineWidth = Math.max(1.5, 5 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (1.85 - alpha), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'star4') {
      ctx.fillStyle = pt.color;
      drawFourPointStar(ctx, 0, 0, pt.size * (0.6 + alpha * 0.6), pt.size * 0.24, alpha * 1.6);
    } else if (pt.kind === 'petal' || pt.kind === 'spark') {
      // Faísca em formato de diamante/pétala afiada (ZERO contorno preto!)
      ctx.fillStyle = pt.color;
      const len = pt.size * (0.7 + alpha * 0.6);
      const wid = pt.size * 0.36;
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(0, -wid);
      ctx.lineTo(-len * 0.7, 0);
      ctx.lineTo(0, wid);
      ctx.closePath();
      ctx.fill();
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
    const topY = Math.max(12, ch * 0.036);
    const barH = Math.max(16, ch * 0.042);
    const timerW = Math.max(54, Math.round(barH * 2.8));
    const timerH = Math.max(30, Math.round(barH * 1.62));
    const barW = (cw - padX * 2 - timerW - 14) * 0.5;

    ctx.save();

    this._drawHealthBar(ctx, padX, topY, barW, barH, state.hero, false);
    this._drawHealthBar(ctx, cw - padX - barW, topY, barW, barH, state.dummy, true);

    // Cronômetro central de 99s estilo AFK Journey + Supercell (100% chapado, stroke só por fora!)
    const timer = state.timer || { seconds: 99, timeOver: false, urgentPulse: 0 };
    const secs = Math.max(0, Math.min(99, Math.floor(timer.seconds)));
    const secStr = secs < 10 ? `0${secs}` : `${secs}`;
    const isUrgent = secs <= 10 && secs > 0;
    const isTimeOver = Boolean(timer.timeOver);
    const isFrozen = state.superFreeze > 0;
    const pulseScale = isUrgent ? 1 + (timer.urgentPulse / 14) * 0.14 : 1;

    const tx = cw * 0.5;
    const ty = topY + barH * 0.52;
    const tw = timerW;
    const th = timerH;
    const tr = Math.max(8, Math.round(th * 0.28));

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(pulseScale, pulseScale);

    // 1. Stroke externo único
    ctx.fillStyle = PALETTE.outline;
    drawRoundedRect(ctx, -tw * 0.5 - 3, -th * 0.5 - 3, tw + 6, th + 6, tr + 2.5);
    ctx.fill();

    // 2. Moldura dourada/latão (pisca rubi nos últimos 10s!)
    const urgentBlink = (isUrgent && state.tick % 16 < 8) || isTimeOver;
    ctx.fillStyle = urgentBlink ? '#ff4054' : isFrozen ? PALETTE.goldLight : PALETTE.gold;
    drawRoundedRect(ctx, -tw * 0.5, -th * 0.5, tw, th, tr);
    ctx.fill();

    // 3. Miolo ameixa escuro
    ctx.fillStyle = urgentBlink ? '#3d1020' : '#1b1124';
    drawRoundedRect(ctx, -tw * 0.5 + 3, -th * 0.5 + 3, tw - 6, th - 6, Math.max(4, tr - 2.5));
    ctx.fill();

    // 4. Filete superior chapado de brilho sutil (estilo Supercell, sem gradiente!)
    ctx.fillStyle = urgentBlink ? 'rgba(255, 128, 140, 0.22)' : 'rgba(255, 242, 176, 0.14)';
    drawRoundedRect(ctx, -tw * 0.5 + 5, -th * 0.5 + 4, tw - 10, Math.max(4, (th - 8) * 0.34), 3);
    ctx.fill();

    // 5. Dígitos grandes 99..00 com contorno externo nítido
    const timerFontSize = Math.max(16, Math.round(th * 0.68));
    ctx.font = `900 ${timerFontSize}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.outline;
    ctx.strokeText(secStr, 0, 1.5);
    ctx.fillStyle = isTimeOver ? '#ff525e' : isUrgent ? (state.tick % 16 < 8 ? '#fffdf4' : '#ff6b78') : PALETTE.goldLight;
    ctx.fillText(secStr, 0, 1.5);
    ctx.restore();

    // Barra de Especial estilo Supercell / AFK Journey (moldura latão + brilho interno sem stroke!)
    const superY = topY + barH + 7;
    const superH = Math.max(9, Math.round(barH * 0.52));
    const superW = barW * 0.80;
    const superPct = Math.max(0, Math.min(1, state.hero.superMeter / 100));
    const isFull = superPct >= 1;

    ctx.fillStyle = PALETTE.outline;
    drawRoundedRect(ctx, padX - 2, superY - 2, superW + 4, superH + 4, (superH + 4) * 0.5);
    ctx.fill();

    ctx.fillStyle = isFull ? PALETTE.gold : PALETTE.goldTrim;
    drawRoundedRect(ctx, padX, superY, superW, superH, superH * 0.5);
    ctx.fill();

    ctx.fillStyle = '#1b1124';
    drawRoundedRect(ctx, padX + 2, superY + 2, superW - 4, superH - 4, (superH - 4) * 0.5);
    ctx.fill();

    if (superPct > 0.01) {
      const fw = (superW - 4) * superPct;
      ctx.fillStyle = isFull ? (state.tick % 14 < 7 ? PALETTE.gold : '#ff4054') : '#28d8f5';
      drawRoundedRect(ctx, padX + 2, superY + 2, fw, superH - 4, (superH - 4) * 0.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      drawRoundedRect(ctx, padX + 4, superY + 3, Math.max(2, fw - 4), (superH - 6) * 0.42, 3);
      ctx.fill();
    }

    const prof = state.hero.profile || {
      rageReady: '★ RAGE AGAINST PRONTO!',
      rageBanner: 'RAGE AGAINST IT ALL!!',
      rageFinish: 'MEGA RAGE FINISH!!'
    };

    ctx.fillStyle = isFull ? PALETTE.goldLight : '#e6dcc8';
    ctx.font = `900 ${Math.max(9, Math.round(superH * 0.90))}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isFull ? prof.rageReady : `SUPER ${Math.floor(state.hero.superMeter)}%`, padX + 2, superY + superH + 4);

    if (state.combo.displayTimer > 0 && state.combo.hits > 0) {
      const pop = Math.min(1, state.combo.popScale);
      const comboX = padX + 4;
      const comboY = topY + barH + superH + 30;

      ctx.save();
      ctx.translate(comboX, comboY);
      ctx.scale(1 + pop * 0.18, 1 + pop * 0.18);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const bigSize = Math.max(22, Math.round(ch * 0.078));
      ctx.font = `900 italic ${bigSize}px system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = PALETTE.outline;
      const hitText = `${state.combo.hits} ${state.combo.hits === 1 ? 'HIT' : 'HITS'}`;
      ctx.strokeText(hitText, 0, 0);
      ctx.fillStyle = state.combo.hits >= 20 ? PALETTE.goldLight : state.combo.hits >= 5 ? PALETTE.gold : '#ff525e';
      ctx.fillText(hitText, 0, 0);

      if (state.combo.callout) {
        const subSize = Math.max(11, Math.round(ch * 0.034));
        ctx.font = `900 italic ${subSize}px system-ui, sans-serif`;
        ctx.strokeText(state.combo.callout, 0, bigSize + 2);
        ctx.fillStyle = '#3ee6ff';
        ctx.fillText(state.combo.callout, 0, bigSize + 2);
      }

      const dmgSize = Math.max(10, Math.round(ch * 0.026));
      ctx.font = `800 ${dmgSize}px system-ui, sans-serif`;
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(`${state.combo.damage} DANO`, 2, bigSize + Math.max(16, ch * 0.046));
      ctx.restore();
    }

    // Banner Monumental AFK Journey + Supercell (ZERO stroke interno, friso dourado + estrelas!)
    if (state.superBannerTimer > 0 || state.hyperFinishTimer > 0) {
      const isFinish = state.hyperFinishTimer > 0;
      const text = isFinish ? prof.rageFinish : prof.rageBanner;
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.29);
      ctx.rotate(-0.032);

      // Faixa rubi-ameixa translúcida elegante com friso dourado
      ctx.fillStyle = isFinish ? 'rgba(220, 36, 56, 0.92)' : 'rgba(24, 12, 42, 0.88)';
      ctx.fillRect(-cw * 0.58, -28, cw * 1.16, 56);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-cw * 0.58, -28, cw * 1.16, 4);
      ctx.fillRect(-cw * 0.58, 24, cw * 1.16, 4);
      ctx.fillStyle = 'rgba(255, 242, 176, 0.35)';
      ctx.fillRect(-cw * 0.58, -21, cw * 1.16, 2);

      // Estrelas de 4 pontas brilhando nas laterais do título
      ctx.fillStyle = PALETTE.goldLight;
      drawFourPointStar(ctx, -cw * 0.34, 0, 14, 4.5, state.tick * 0.12);
      drawFourPointStar(ctx, cw * 0.34, 0, 14, 4.5, -state.tick * 0.12);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sz = Math.max(20, Math.round(ch * 0.082));
      ctx.font = `900 italic ${sz}px system-ui, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText(text, 0, 1);
      ctx.fillStyle = isFinish ? '#fffdf4' : PALETTE.goldLight;
      ctx.fillText(text, 0, 1);
      ctx.restore();
    }

    // Banner Monumental TIME OVER! (quando a minutagem de 99s zera)
    if (state.timer && state.timer.timeOver) {
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.36);
      ctx.rotate(-0.025);

      ctx.fillStyle = 'rgba(24, 12, 42, 0.92)';
      ctx.fillRect(-cw * 0.58, -36, cw * 1.16, 72);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-cw * 0.58, -36, cw * 1.16, 4);
      ctx.fillRect(-cw * 0.58, 32, cw * 1.16, 4);

      ctx.fillStyle = PALETTE.goldLight;
      drawFourPointStar(ctx, -cw * 0.30, -4, 13, 4.2, state.tick * 0.1);
      drawFourPointStar(ctx, cw * 0.30, -4, 13, 4.2, -state.tick * 0.1);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const titleSize = Math.max(22, Math.round(ch * 0.084));
      ctx.font = `900 italic ${titleSize}px system-ui, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText('TIME OVER!', 0, -6);
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillText('TIME OVER!', 0, -6);

      if (state.timer.winnerText) {
        const subSize = Math.max(12, Math.round(ch * 0.038));
        ctx.font = `900 ${subSize}px system-ui, sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeText(state.timer.winnerText, 0, 21);
        ctx.fillStyle = '#3ee6ff';
        ctx.fillText(state.timer.winnerText, 0, 21);
      }
      ctx.restore();
    }

    if (state.launcherHintTimer > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 italic ${Math.max(13, Math.round(ch * 0.04))}px system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText('▲ CIMA PARA COMBO AÉREO!', cw * 0.5, ch * 0.22);
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillText('▲ CIMA PARA COMBO AÉREO!', cw * 0.5, ch * 0.22);
    }

    if (state.showHitboxes) {
      const info = `${state.fps} FPS | TRAL: ${state.hero.state}${state.hero.currentMove ? ` (${state.hero.currentMove.id})` : ''} | Y:${Math.round(STAGE.floorY - state.hero.y)}`;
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
    const r = h * 0.45;

    // 1. Stroke externo único + moldura dourada AFK Journey / Supercell
    ctx.fillStyle = PALETTE.outline;
    drawRoundedRect(ctx, x - 2.5, y - 2.5, w + 5, h + 5, r + 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.goldTrim;
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fill();

    // Fundo escuro interno
    const innerX = x + 2.5;
    const innerY = y + 2.5;
    const innerW = w - 5;
    const innerH = h - 5;
    ctx.fillStyle = '#1b1124';
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, Math.max(3, r - 2));
    ctx.fill();

    // Trilha dourada de dano recente
    if (trailPct > 0.005) {
      const tw = innerW * trailPct;
      const tx = flipRight ? innerX : innerX + (innerW - tw);
      ctx.fillStyle = PALETTE.gold;
      drawRoundedRect(ctx, tx, innerY, tw, innerH, Math.max(3, r - 2));
      ctx.fill();
    }

    // Barra de vida (cores dividindo brilho superior + corpo rico, zero stroke interno!)
    if (pct > 0.005) {
      const fw = innerW * pct;
      const fx = flipRight ? innerX : innerX + (innerW - fw);
      ctx.fillStyle = fighter.isDummy ? '#5b7296' : '#e8323e';
      drawRoundedRect(ctx, fx, innerY, fw, innerH, Math.max(3, r - 2));
      ctx.fill();

      // Faixa de brilho superior estilo Supercell
      ctx.fillStyle = fighter.isDummy ? 'rgba(186, 208, 238, 0.48)' : 'rgba(255, 148, 152, 0.52)';
      drawRoundedRect(ctx, fx + 2, innerY + 1.5, Math.max(2, fw - 4), innerH * 0.40, 3);
      ctx.fill();
    }

    // Nome do personagem (TRAL / BIRO) limpo e integrado!
    const nameSize = Math.max(10, Math.round(h * 0.62));
    ctx.font = `900 ${nameSize}px system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = PALETTE.outline;
    if (flipRight) {
      ctx.textAlign = 'right';
      ctx.strokeText(fighter.name, x + w - 8, y + h * 0.52);
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(fighter.name, x + w - 8, y + h * 0.52);
    } else {
      ctx.textAlign = 'left';
      ctx.strokeText(fighter.name, x + 8, y + h * 0.52);
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(fighter.name, x + 8, y + h * 0.52);
    }
  }
}
