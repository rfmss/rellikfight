// Rellik Fight — Renderizador Cel-Shaded 2D (Estética Toon + Manequim Fall Guys/Stick + HUD)

import { PALETTE, STAGE } from './constants.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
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

function getFighterPose(fighter, tick) {
  const t = tick * 0.1;
  const idleBob = Math.sin(t + (fighter.isDummy ? 1.8 : 0)) * 3.5;

  // Coordenadas locais relativas ao pé (0, 0), assumindo facing = +1 (espelhamos no canvas se -1)
  const pose = {
    bodyX: 0,
    bodyY: -66 + idleBob,
    bodyTilt: 0.04,
    bodyW: 54,
    bodyH: 88,
    backArm: { sx: -12, sy: -84 + idleBob, ex: 14, ey: -62 + idleBob },
    frontArm: { sx: 10, sy: -82 + idleBob, ex: 32, ey: -68 + idleBob },
    backLeg: { sx: -12, sy: -30 + idleBob * 0.4, ex: -18, ey: -8 },
    frontLeg: { sx: 12, sy: -30 + idleBob * 0.4, ex: 20, ey: -8 },
    smear: null,
    eyes: 'normal'
  };

  if (fighter.state === 'WALK') {
    const stride = Math.sin(tick * 0.28) * 18;
    const lift = Math.abs(Math.cos(tick * 0.28)) * 6;
    pose.bodyY = -64 - lift * 0.5;
    pose.bodyTilt = fighter.vx * fighter.facing > 0 ? 0.14 : -0.1;
    pose.backLeg = { sx: -10, sy: -30, ex: -stride, ey: -8 - Math.max(0, -stride * 0.35) };
    pose.frontLeg = { sx: 10, sy: -30, ex: stride, ey: -8 - Math.max(0, stride * 0.35) };
    pose.backArm = { sx: -12, sy: -82, ex: 8 - stride * 0.5, ey: -60 };
    pose.frontArm = { sx: 12, sy: -80, ex: 28 + stride * 0.4, ey: -66 };
  } else if (fighter.state === 'CROUCH') {
    pose.bodyY = -44;
    pose.bodyH = 66;
    pose.bodyW = 60;
    pose.bodyTilt = 0.16;
    pose.backLeg = { sx: -14, sy: -20, ex: -22, ey: -8 };
    pose.frontLeg = { sx: 14, sy: -20, ex: 24, ey: -8 };
    pose.backArm = { sx: -10, sy: -54, ex: 16, ey: -40 };
    pose.frontArm = { sx: 12, sy: -52, ex: 30, ey: -46 };
  } else if (fighter.state === 'JUMP') {
    pose.bodyY = -70;
    pose.bodyTilt = fighter.vy < 0 ? 0.1 : -0.06;
    pose.backLeg = { sx: -12, sy: -34, ex: -22, ey: -16 };
    pose.frontLeg = { sx: 12, sy: -34, ex: 18, ey: -20 };
    pose.backArm = { sx: -12, sy: -86, ex: -24, ey: -106 };
    pose.frontArm = { sx: 12, sy: -86, ex: 28, ey: -104 };
  } else if (fighter.state === 'HITSTUN') {
    pose.bodyX = -10;
    pose.bodyY = -66;
    pose.bodyTilt = -0.34;
    pose.backArm = { sx: -14, sy: -82, ex: -36, ey: -96 };
    pose.frontArm = { sx: 6, sy: -82, ex: 22, ey: -104 };
    pose.backLeg = { sx: -10, sy: -28, ex: -24, ey: -8 };
    pose.frontLeg = { sx: 10, sy: -28, ex: 12, ey: -8 };
    pose.eyes = 'hurt';
  } else if (fighter.state === 'BLOCKSTUN' || fighter.guardActive) {
    const low = fighter.guardCrouching;
    pose.bodyY = low ? -44 : -64;
    pose.bodyH = low ? 66 : 84;
    pose.bodyTilt = -0.1;
    pose.backArm = { sx: -6, sy: low ? -52 : -78, ex: 24, ey: low ? -56 : -84 };
    pose.frontArm = { sx: 10, sy: low ? -48 : -74, ex: 28, ey: low ? -62 : -92 };
    pose.eyes = 'focus';
  } else if (fighter.state === 'KNOCKDOWN') {
    pose.bodyX = -12;
    pose.bodyY = -24;
    pose.bodyW = 86;
    pose.bodyH = 44;
    pose.bodyTilt = -0.08;
    pose.backArm = { sx: -22, sy: -24, ex: -44, ey: -12 };
    pose.frontArm = { sx: 12, sy: -28, ex: 30, ey: -16 };
    pose.backLeg = { sx: 24, sy: -20, ex: 48, ey: -10 };
    pose.frontLeg = { sx: 28, sy: -26, ex: 50, ey: -22 };
    pose.eyes = 'hurt';
  } else if (fighter.state === 'ATTACK' && fighter.currentMove) {
    const m = fighter.currentMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;
    const ext = isStartup ? 0.25 : isActive ? 1.0 : 0.65;
    pose.eyes = 'focus';

    switch (m.pose) {
      case 'punchLight':
        pose.bodyX = 8 * ext;
        pose.bodyTilt = 0.18 * ext;
        pose.frontArm = { sx: 12, sy: -84, ex: 22 + 64 * ext, ey: -88 };
        pose.backArm = { sx: -12, sy: -82, ex: -10, ey: -62 };
        if (isActive) pose.smear = { x1: 36, y1: -88, x2: 92, y2: -88, color: '#ffffff' };
        break;
      case 'punchHeavy':
        pose.bodyX = 16 * ext;
        pose.bodyTilt = 0.28 * ext;
        pose.frontArm = { sx: 14, sy: -84, ex: 24 + 78 * ext, ey: -86 };
        pose.backArm = { sx: -12, sy: -80, ex: -26, ey: -68 };
        if (isActive) pose.smear = { x1: 32, y1: -86, x2: 108, y2: -86, color: '#ffe14d' };
        break;
      case 'kickLight':
        pose.bodyTilt = -0.14 * ext;
        pose.frontLeg = { sx: 10, sy: -30, ex: 20 + 68 * ext, ey: -26 };
        pose.backLeg = { sx: -12, sy: -30, ex: -18, ey: -8 };
        if (isActive) pose.smear = { x1: 30, y1: -26, x2: 94, y2: -26, color: '#79f5c4' };
        break;
      case 'kickHeavy':
        pose.bodyX = 10 * ext;
        pose.bodyY = -72;
        pose.bodyTilt = -0.22 * ext;
        pose.frontLeg = { sx: 12, sy: -42, ex: 24 + 78 * ext, ey: -74 * ext - 12 };
        pose.backLeg = { sx: -12, sy: -32, ex: -20, ey: -8 };
        if (isActive) pose.smear = { x1: 28, y1: -44, x2: 106, y2: -86, color: '#ff9c42' };
        break;
      case 'crouchPunch':
        pose.bodyY = -44;
        pose.bodyH = 66;
        pose.bodyW = 60;
        pose.bodyTilt = 0.2;
        pose.frontArm = { sx: 12, sy: -54, ex: 22 + 64 * ext, ey: -52 };
        if (isActive) pose.smear = { x1: 34, y1: -52, x2: 90, y2: -52, color: '#ffffff' };
        break;
      case 'crouchKick':
      case 'sweep':
        pose.bodyY = -36;
        pose.bodyH = 60;
        pose.bodyW = 62;
        pose.bodyTilt = -0.26 * ext;
        pose.frontLeg = { sx: 12, sy: -18, ex: 24 + 80 * ext, ey: -12 };
        pose.backLeg = { sx: -14, sy: -18, ex: -24, ey: -8 };
        if (isActive) pose.smear = { x1: 34, y1: -14, x2: 110, y2: -14, color: '#ffe14d' };
        break;
      case 'uppercut':
        pose.bodyY = -74 - 16 * ext;
        pose.bodyTilt = -0.14 * ext;
        pose.frontArm = { sx: 14, sy: -86, ex: 36 + 22 * ext, ey: -80 - 66 * ext };
        pose.backArm = { sx: -12, sy: -78, ex: -24, ey: -58 };
        if (isActive) pose.smear = { x1: 42, y1: -54, x2: 58, y2: -148, color: '#ff5e9c' };
        break;
      case 'airKick':
        pose.bodyY = -66;
        pose.bodyTilt = -0.2;
        pose.frontLeg = { sx: 10, sy: -36, ex: 24 + 58 * ext, ey: -18 };
        pose.backLeg = { sx: -10, sy: -36, ex: -24, ey: -26 };
        if (isActive) pose.smear = { x1: 28, y1: -34, x2: 86, y2: -16, color: '#ffffff' };
        break;
      case 'hadouken':
      case 'superBeam':
        pose.bodyX = isStartup ? -12 : 14;
        pose.bodyTilt = isStartup ? -0.18 : 0.24;
        pose.backArm = { sx: -8, sy: -80, ex: isStartup ? -16 : 56, ey: -78 };
        pose.frontArm = { sx: 10, sy: -80, ex: isStartup ? -8 : 60, ey: -74 };
        break;
      default:
        break;
    }
  }

  return pose;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camX = STAGE.width / 2;
    this.camZoom = 1;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }

  render(state) {
    const { ctx, canvas } = this;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / STAGE.width, ch / STAGE.height);

    // Câmera suave acompanhando o ponto médio dos dois lutadores
    const targetCamX = (state.hero.x + state.dummy.x) * 0.5;
    this.camX += (targetCamX - this.camX) * 0.12;
    const targetZoom = state.superFreeze > 0 ? 1.07 : 1.0;
    this.camZoom += (targetZoom - this.camZoom) * 0.14;

    const shakeMag = state.shakeFrames > 0 ? state.shakeStrength * (state.shakeFrames / 10) : 0;
    this.shakeX = shakeMag ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    this.shakeY = shakeMag ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    ctx.save();
    // Preenchimento de fundo seguro
    ctx.fillStyle = PALETTE.skyTop;
    ctx.fillRect(0, 0, cw, ch);

    // Transformação de câmera cobrindo toda a viewport arredondada (cover leve para zero faixa interna)
    const coverScale = Math.max(cw / STAGE.width, ch / STAGE.height) * this.camZoom;
    ctx.translate(cw / 2 + this.shakeX * scale, ch / 2 + this.shakeY * scale);
    ctx.scale(coverScale, coverScale);
    const camOffset = (this.camX - STAGE.width / 2) * 0.24;
    ctx.translate(-STAGE.width / 2 - camOffset, -STAGE.height / 2);

    // 1. Cenário cel-shaded com parallax
    this._drawStage(ctx, state.tick, camOffset, state.superFreeze);

    // 2. Sombras de contato no chão
    this._drawShadow(ctx, state.dummy);
    this._drawShadow(ctx, state.hero);

    // 3. Lutadores (Fall Guys + Stickman unibody sem quinas)
    this._drawFighter(ctx, state.dummy, state.tick);
    this._drawFighter(ctx, state.hero, state.tick);

    // 4. Projéteis (Hadouken e Super)
    state.projectiles.forEach((p) => this._drawProjectile(ctx, p, state.tick));

    // 5. Partículas cel-shaded (faíscas de impacto, bloqueio e poeira)
    state.particles.forEach((pt) => this._drawParticle(ctx, pt));

    // 6. Debug de Hitboxes/Hurtboxes opcional (botão BOX)
    if (state.showHitboxes) {
      this._drawHitboxes(ctx, state.hero, state.dummy, state.projectiles);
    }

    ctx.restore();

    // 7. HUD sobreposta dentro da viewport arredondada (sempre nítida e fixa)
    this._drawHUD(ctx, cw, ch, state);
  }

  _drawStage(ctx, tick, camOffset, superFreeze) {
    // Céu cel-shaded em gradiente limpo
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 290);
    skyGrad.addColorStop(0, PALETTE.skyTop);
    skyGrad.addColorStop(0.55, PALETTE.skyMid);
    skyGrad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-140, -60, STAGE.width + 280, 360);

    // Sol suave toon
    ctx.fillStyle = PALETTE.sunGlow;
    ctx.beginPath();
    ctx.arc(STAGE.width * 0.72 - camOffset * 0.15, 118, 44, 0, Math.PI * 2);
    ctx.fill();

    // Nuvens estilizadas chapadas com parallax lento
    ctx.fillStyle = 'rgba(235, 253, 255, 0.42)';
    const clouds = [
      { x: 140, y: 88, w: 120, h: 24 },
      { x: 420, y: 64, w: 150, h: 26 },
      { x: 690, y: 108, w: 110, h: 22 }
    ];
    clouds.forEach((c, idx) => {
      const cx = ((c.x + tick * (0.08 + idx * 0.03) - camOffset * 0.25) % (STAGE.width + 240)) - 120;
      drawRoundedRect(ctx, cx, c.y, c.w, c.h, c.h / 2);
      ctx.fill();
    });

    // Ilhotas distantes com névoa atmosférica (parallax)
    ctx.fillStyle = '#157f94';
    ctx.beginPath();
    ctx.moveTo(-120, 292);
    ctx.quadraticCurveTo(60 - camOffset * 0.35, 224, 210 - camOffset * 0.35, 292);
    ctx.quadraticCurveTo(420 - camOffset * 0.35, 248, 560 - camOffset * 0.35, 292);
    ctx.quadraticCurveTo(730 - camOffset * 0.35, 212, 960 - camOffset * 0.35, 292);
    ctx.closePath();
    ctx.fill();

    // Oceano azul-petróleo / ciano em camadas chapadas
    ctx.fillStyle = PALETTE.seaMid;
    ctx.fillRect(-140, 286, STAGE.width + 280, 120);
    ctx.fillStyle = PALETTE.seaDeep;
    ctx.fillRect(-140, 355, STAGE.width + 280, 180);

    // Linhas de onda cel-shaded suaves
    ctx.fillStyle = 'rgba(121, 230, 235, 0.34)';
    for (let i = 0; i < 6; i++) {
      const wy = 300 + i * 16;
      const wx = 40 + ((i * 155 + Math.sin(tick * 0.03 + i) * 18) % 680) - camOffset * 0.5;
      drawRoundedRect(ctx, wx, wy, 90 + (i % 3) * 32, 5, 3);
      ctx.fill();
    }

    // Plataforma / Deck flutuante amarelo vibrante (aceno ao bote amarelo da referência!)
    const deckX = 30;
    const deckY = STAGE.floorY - 12;
    const deckW = STAGE.width - 60;
    const deckH = 54;

    // Reflexo na água
    ctx.fillStyle = 'rgba(242, 193, 78, 0.16)';
    drawRoundedRect(ctx, deckX + 18, deckY + deckH + 4, deckW - 36, 18, 9);
    ctx.fill();

    // Base escura do deck
    ctx.fillStyle = PALETTE.deckTrim;
    drawRoundedRect(ctx, deckX - 4, deckY + 12, deckW + 8, deckH, 20);
    ctx.fill();

    // Tampo amarelo cel-shaded
    ctx.fillStyle = PALETTE.deckTop;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, deckX, deckY, deckW, 38, 16);
    ctx.fill();
    ctx.stroke();

    // Faixa de sombra do deck (dá profundidade 2D)
    ctx.fillStyle = PALETTE.deckShadow;
    drawRoundedRect(ctx, deckX + 4, deckY + 22, deckW - 8, 14, 10);
    ctx.fill();

    // Marcação central discreta da arena
    ctx.fillStyle = 'rgba(36, 21, 38, 0.16)';
    drawRoundedRect(ctx, STAGE.width / 2 - 4, deckY + 5, 8, 26, 4);
    ctx.fill();

    // Flash cinematográfico no Super Freeze
    if (superFreeze > 0) {
      ctx.fillStyle = 'rgba(11, 14, 34, 0.62)';
      ctx.fillRect(-160, -80, STAGE.width + 320, STAGE.height + 160);

      // Linhas de velocidade cel-shaded
      ctx.strokeStyle = 'rgba(54, 241, 255, 0.32)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const y = 30 + i * 38;
        ctx.beginPath();
        ctx.moveTo(-100, y);
        ctx.lineTo(STAGE.width + 100, y);
        ctx.stroke();
      }
    }
  }

  _drawShadow(ctx, fighter) {
    const heightAboveFloor = Math.max(0, STAGE.floorY - fighter.y);
    const factor = Math.max(0.45, 1 - heightAboveFloor / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(18, 30, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, STAGE.floorY + 3, 40 * factor, 10 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawFighter(ctx, fighter, tick) {
    const pose = getFighterPose(fighter, tick);
    const isFlash = fighter.hitFlash > 0 && fighter.hitFlash % 2 === 1;

    const base = isFlash ? '#ffffff' : fighter.isDummy ? PALETTE.dummyBase : PALETTE.heroBase;
    const shade = isFlash ? '#ffe6f0' : fighter.isDummy ? PALETTE.dummyShade : PALETTE.heroShade;
    const light = isFlash ? '#ffffff' : fighter.isDummy ? PALETTE.dummyLight : PALETTE.heroLight;
    const outline = PALETTE.outline;

    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing * fighter.scaleX, fighter.scaleY);

    // 1. Perna e braço de trás (tom levemente sombreado para dar profundidade 2D)
    drawCapsuleLimb(ctx, pose.backLeg.sx, pose.backLeg.sy, pose.backLeg.ex, pose.backLeg.ey, 18, shade, outline);
    drawCapsuleLimb(ctx, pose.backArm.sx, pose.backArm.sy, pose.backArm.ex, pose.backArm.ey, 16, shade, outline);

    // 2. Perna da frente
    drawCapsuleLimb(ctx, pose.frontLeg.sx, pose.frontLeg.sy, pose.frontLeg.ex, pose.frontLeg.ey, 19, base, outline);

    // 3. Tronco + Cabeça unibody (feijão estilo Fall Guys — zero quinas!)
    ctx.save();
    ctx.translate(pose.bodyX, pose.bodyY);
    ctx.rotate(pose.bodyTilt);

    const bw = pose.bodyW;
    const bh = pose.bodyH;
    const radius = Math.min(bw, bh) * 0.49;

    // Contorno principal do corpo
    drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, radius);
    ctx.fillStyle = base;
    ctx.fill();

    // Sombra cel-shaded na lateral esquerda/inferior (clip dentro do feijão)
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(-bw * 0.3, bh * 0.14, bw * 0.46, bh * 0.62, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Brilho suave no topo da liga mórfica
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(bw * 0.08, -bh * 0.34, bw * 0.24, bh * 0.12, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Traço externo limpo
    drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, radius);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Expressão limpa (leitura imediata de direção e reação!)
    if (!fighter.isDummy) {
      // Olhinhos estilo Fall Guys (cápsulas escuras com ponto de brilho)
      const eyeY = -bh * 0.2;
      if (pose.eyes === 'hurt') {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(4, eyeY - 4);
        ctx.lineTo(11, eyeY);
        ctx.lineTo(4, eyeY + 4);
        ctx.moveTo(21, eyeY - 4);
        ctx.lineTo(15, eyeY);
        ctx.lineTo(21, eyeY + 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = outline;
        const eh = pose.eyes === 'focus' ? 9 : 11;
        drawRoundedRect(ctx, 5, eyeY - eh / 2, 6, eh, 3);
        ctx.fill();
        drawRoundedRect(ctx, 16, eyeY - eh / 2, 6, eh, 3);
        ctx.fill();

        // Pontinho de brilho nos olhos
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8.5, eyeY - 2.2, 1.7, 0, Math.PI * 2);
        ctx.arc(19.5, eyeY - 2.2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Dummy cinza: costura/visor minimalista de manequim de treino
      const faceY = -bh * 0.2;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, faceY);
      ctx.lineTo(22, faceY);
      ctx.moveTo(12, faceY - 8);
      ctx.lineTo(12, faceY + 8);
      ctx.stroke();

      // Alvo discreto no peito do dummy
      ctx.strokeStyle = 'rgba(36, 21, 38, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(6, 8, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 4. Braço da frente
    drawCapsuleLimb(ctx, pose.frontArm.sx, pose.frontArm.sy, pose.frontArm.ex, pose.frontArm.ey, 17, base, outline);

    // 5. Rastro de impacto/velocidade do golpe (smear cel-shaded)
    if (pose.smear) {
      ctx.save();
      ctx.strokeStyle = pose.smear.color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pose.smear.x1, pose.smear.y1);
      ctx.lineTo(pose.smear.x2, pose.smear.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Escudo translúcido quando defendendo (D-pad para trás ou 2 dedos livres)
    if (fighter.guardActive && fighter.state !== 'ATTACK' && fighter.state !== 'HITSTUN') {
      const shieldY = fighter.guardCrouching ? -44 : -72;
      const shieldH = fighter.guardCrouching ? 42 : 62;
      ctx.save();
      ctx.strokeStyle = fighter.twoFingerGuard ? '#36f1ff' : 'rgba(130, 238, 255, 0.72)';
      ctx.lineWidth = fighter.twoFingerGuard ? 6 : 4;
      ctx.beginPath();
      ctx.arc(24, shieldY, shieldH * 0.78, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawProjectile(ctx, proj, tick) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    const pulse = 1 + Math.sin(tick * 0.45) * 0.1;

    // Cauda de energia
    ctx.fillStyle = proj.colorOuter;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(-proj.facing * proj.radius * 0.9, 0, proj.radius * 1.4, proj.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Esfera externa cel-shaded
    ctx.globalAlpha = 1;
    ctx.fillStyle = proj.colorOuter;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Núcleo brilhante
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
    const drawBox = (box, color) => {
      if (!box) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color.replace('1)', '0.22)');
      ctx.lineWidth = 2.5;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      ctx.restore();
    };

    drawBox(hero.hurtbox, 'rgba(60, 240, 140, 1)');
    drawBox(dummy.hurtbox, 'rgba(60, 240, 140, 1)');
    drawBox(hero.getActiveHitbox(), 'rgba(255, 65, 95, 1)');
    projectiles.forEach((p) => {
      drawBox({ x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 }, 'rgba(255, 195, 40, 1)');
    });
  }

  _drawHUD(ctx, cw, ch, state) {
    const padX = Math.max(14, cw * 0.035);
    const topY = Math.max(12, ch * 0.036);
    const barW = (cw - padX * 2 - 44) * 0.5;
    const barH = Math.max(14, ch * 0.036);

    ctx.save();

    // --- BARRA DE VIDA DO HERÓI (ESQUERDA) ---
    this._drawHealthBar(ctx, padX, topY, barW, barH, state.hero, false);

    // --- BARRA DE VIDA DO DUMMY (DIREITA) ---
    this._drawHealthBar(ctx, cw - padX - barW, topY, barW, barH, state.dummy, true);

    // --- EMBLEMA CENTRAL "VS" ---
    ctx.fillStyle = '#101824';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cw / 2 - 18, topY - 2, 36, barH + 4, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffbe2e';
    ctx.font = `900 ${Math.max(11, Math.round(barH * 0.65))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', cw / 2, topY + barH / 2 + 1);

    // --- BARRA DE SUPER DO HERÓI (ABAIXO DA VIDA) ---
    const superY = topY + barH + 7;
    const superH = Math.max(8, Math.round(barH * 0.48));
    const superW = barW * 0.78;
    const superPct = Math.max(0, Math.min(1, state.hero.superMeter / 100));
    const isFull = superPct >= 1;

    ctx.fillStyle = 'rgba(12, 18, 28, 0.78)';
    drawRoundedRect(ctx, padX, superY, superW, superH, superH / 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(padX, 0, padX + superW, 0);
    grad.addColorStop(0, '#36f1ff');
    grad.addColorStop(1, isFull ? '#ffbe2e' : '#ff5e9c');
    ctx.fillStyle = grad;
    if (superPct > 0.01) {
      drawRoundedRect(ctx, padX + 1.5, superY + 1.5, (superW - 3) * superPct, superH - 3, superH / 2);
      ctx.fill();
    }

    ctx.fillStyle = isFull ? '#fff3b0' : 'rgba(255,255,255,0.72)';
    ctx.font = `800 ${Math.max(9, Math.round(superH * 0.95))}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isFull ? 'SUPER PRONTO: DESLIZE SP ▼ ⚡' : `SUPER ${Math.floor(state.hero.superMeter)}%`, padX, superY + superH + 4);

    // --- CONTADOR DE COMBO ESTILO KILLER INSTINCT ---
    if (state.combo.displayTimer > 0 && state.combo.hits > 0) {
      const pop = Math.min(1, state.combo.popScale);
      const comboX = padX + 4;
      const comboY = topY + barH + superH + 34;

      ctx.save();
      ctx.translate(comboX, comboY);
      ctx.scale(1 + pop * 0.16, 1 + pop * 0.16);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const bigSize = Math.max(22, Math.round(ch * 0.072));
      ctx.font = `900 italic ${bigSize}px system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = PALETTE.outline;
      const hitText = `${state.combo.hits} ${state.combo.hits === 1 ? 'HIT' : 'HITS'}`;
      ctx.strokeText(hitText, 0, 0);
      ctx.fillStyle = state.combo.hits >= 4 ? '#ffbe2e' : '#ff5e9c';
      ctx.fillText(hitText, 0, 0);

      if (state.combo.callout) {
        const subSize = Math.max(11, Math.round(ch * 0.032));
        ctx.font = `900 italic ${subSize}px system-ui, sans-serif`;
        ctx.strokeText(state.combo.callout, 0, bigSize + 2);
        ctx.fillStyle = '#36f1ff';
        ctx.fillText(state.combo.callout, 0, bigSize + 2);
      }

      const dmgSize = Math.max(10, Math.round(ch * 0.026));
      ctx.font = `800 ${dmgSize}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillText(`${state.combo.damage} DANO`, 2, bigSize + Math.max(16, ch * 0.044));
      ctx.restore();
    }

    // --- BANNER DO SUPER FREEZE ---
    if (state.superBannerTimer > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sz = Math.max(24, Math.round(ch * 0.088));
      ctx.font = `900 italic ${sz}px system-ui, sans-serif`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = PALETTE.outline;
      ctx.strokeText('RELLIK OVERDRIVE!', cw / 2, ch * 0.34);
      ctx.fillStyle = '#ffbe2e';
      ctx.fillText('RELLIK OVERDRIVE!', cw / 2, ch * 0.34);
      ctx.restore();
    }

    // --- TELEMETRIA DISCRETA QUANDO "BOX" ESTÁ LIGADO ---
    if (state.showHitboxes) {
      const info = `${state.fps} FPS | HERO: ${state.hero.state}${state.hero.currentMove ? ` (${state.hero.currentMove.id} f${state.hero.moveFrame})` : ''} | DUMMY: ${state.dummy.state}`;
      ctx.fillStyle = 'rgba(8, 14, 22, 0.72)';
      drawRoundedRect(ctx, cw / 2 - 190, ch - 28, 380, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#9cf5ff';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info, cw / 2, ch - 18);
    }

    ctx.restore();
  }

  _drawHealthBar(ctx, x, y, w, h, fighter, flipRight) {
    const pct = Math.max(0, Math.min(1, fighter.hp / fighter.maxHp));
    const trailPct = Math.max(pct, Math.min(1, fighter.displayHp / fighter.maxHp));

    ctx.fillStyle = 'rgba(12, 18, 28, 0.82)';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();

    const innerW = w - 6;
    const innerH = h - 6;

    // Rastro amarelo de dano recente
    if (trailPct > 0.005) {
      const tw = innerW * trailPct;
      const tx = flipRight ? x + 3 : x + 3 + (innerW - tw);
      ctx.fillStyle = '#ffbe2e';
      drawRoundedRect(ctx, tx, y + 3, tw, innerH, innerH / 2);
      ctx.fill();
    }

    // Vida atual
    if (pct > 0.005) {
      const fw = innerW * pct;
      const fx = flipRight ? x + 3 : x + 3 + (innerW - fw);
      ctx.fillStyle = fighter.isDummy ? '#9aa7b8' : '#ff5e9c';
      drawRoundedRect(ctx, fx, y + 3, fw, innerH, innerH / 2);
      ctx.fill();
    }
  }
}
