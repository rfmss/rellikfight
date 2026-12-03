// Rellik Fight v0.3 — Renderizador Zero-GC + Cenário Estático Brazilcore Barzinho + Elementos Vivos Leves + Hyper Drama

import { PALETTE, STAGE } from './constants.js';

// Posições normalizadas das lampadinhas no varal do toldo de assets/stage-barzinho.webp
const BAR_BULBS = [
  [0.106, 0.518], [0.134, 0.525], [0.163, 0.514], [0.204, 0.522],
  [0.244, 0.515], [0.281, 0.524], [0.304, 0.516], [0.335, 0.506],
  [0.362, 0.512], [0.388, 0.508], [0.486, 0.515], [0.514, 0.528],
  [0.542, 0.534], [0.576, 0.541]
];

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

// Objeto de pose ÚNICO reutilizado todo frame (ZERO alocação no GC!)
const POSE = {
  bodyX: 0,
  bodyY: -66,
  bodyTilt: 0,
  bodyW: 54,
  bodyH: 88,
  baSx: -12, baSy: -84, baEx: 14, baEy: -62,
  faSx: 10, faSy: -82, faEx: 32, faEy: -68,
  blSx: -12, blSy: -30, blEx: -18, blEy: -8,
  flSx: 12, flSy: -30, flEx: 20, flEy: -8,
  hasSmear: false,
  smearX1: 0, smearY1: 0, smearX2: 0, smearY2: 0, smearColor: '#ffffff',
  isJumpBall: false,
  ballAngle: 0,
  eyes: 'normal'
};

function computePose(fighter, tick) {
  const p = POSE;
  const idleBob = Math.sin(tick * 0.1 + (fighter.isDummy ? 1.8 : 0)) * 3.5;

  p.bodyX = 0;
  p.bodyY = -66 + idleBob;
  p.bodyTilt = 0.04;
  p.bodyW = 54;
  p.bodyH = 88;
  p.baSx = -12; p.baSy = -84 + idleBob; p.baEx = 14; p.baEy = -62 + idleBob;
  p.faSx = 10;  p.faSy = -82 + idleBob; p.faEx = 32; p.faEy = -68 + idleBob;
  p.blSx = -12; p.blSy = -30 + idleBob * 0.4; p.blEx = -18; p.blEy = -8;
  p.flSx = 12;  p.flSy = -30 + idleBob * 0.4; p.flEx = 20;  p.flEy = -8;
  p.hasSmear = false;
  p.isJumpBall = false;
  p.ballAngle = 0;
  p.eyes = 'normal';

  if (fighter.state === 'ROLL') {
    p.bodyY = -36;
    p.bodyW = 64;
    p.bodyH = 56;
    p.bodyTilt = tick * 0.55;
    p.baSx = -10; p.baSy = -36; p.baEx = 14; p.baEy = -20;
    p.faSx = 10;  p.faSy = -36; p.faEx = -12; p.faEy = -48;
    p.blSx = -10; p.blSy = -24; p.blEx = -20; p.blEy = -12;
    p.flSx = 10;  p.flSy = -24; p.flEx = 22;  p.flEy = -12;
    p.eyes = 'focus';
    return p;
  }

  if (fighter.state === 'WALK') {
    const stride = Math.sin(tick * 0.28) * 18;
    const lift = Math.abs(Math.cos(tick * 0.28)) * 6;
    p.bodyY = -64 - lift * 0.5;
    p.bodyTilt = fighter.vx * fighter.facing > 0 ? 0.14 : -0.1;
    p.blSx = -10; p.blSy = -30; p.blEx = -stride; p.blEy = -8 - Math.max(0, -stride * 0.35);
    p.flSx = 10;  p.flSy = -30; p.flEx = stride;  p.flEy = -8 - Math.max(0, stride * 0.35);
    p.baSx = -12; p.baSy = -82; p.baEx = 8 - stride * 0.5; p.baEy = -60;
    p.faSx = 12;  p.faSy = -80; p.faEx = 28 + stride * 0.4; p.faEy = -66;
    return p;
  }

  if (fighter.state === 'CROUCH') {
    p.bodyY = -44; p.bodyH = 66; p.bodyW = 60; p.bodyTilt = 0.16;
    p.blSx = -14; p.blSy = -20; p.blEx = -22; p.blEy = -8;
    p.flSx = 14;  p.flSy = -20; p.flEx = 24;  p.flEy = -8;
    p.baSx = -10; p.baSy = -54; p.baEx = 16;  p.baEy = -40;
    p.faSx = 12;  p.faSy = -52; p.faEx = 30;  p.faEy = -46;
    return p;
  }

  if (fighter.state === 'JUMP') {
    const spinDir = fighter.vx * fighter.facing < -0.5 ? -1 : 1;
    const spinSpeed = fighter.isSuperJumping ? 0.56 : 0.4;
    p.isJumpBall = true;
    p.bodyY = -58;
    p.bodyW = 58;
    p.bodyH = 58;
    p.ballAngle = fighter.stateFrame * spinSpeed * spinDir;
    p.eyes = 'focus';
    return p;
  }

  if (fighter.state === 'HITSTUN') {
    p.bodyX = -10; p.bodyY = -66; p.bodyTilt = -0.34;
    p.baSx = -14; p.baSy = -82; p.baEx = -36; p.baEy = -96;
    p.faSx = 6;   p.faSy = -82; p.faEx = 22;  p.faEy = -104;
    p.blSx = -10; p.blSy = -28; p.blEx = -24; p.blEy = -8;
    p.flSx = 10;  p.flSy = -28; p.flEx = 12;  p.flEy = -8;
    p.eyes = 'hurt';
    return p;
  }

  if (fighter.state === 'BLOCKSTUN' || fighter.guardActive) {
    const low = fighter.guardCrouching;
    p.bodyY = low ? -44 : -64; p.bodyH = low ? 66 : 84; p.bodyTilt = -0.1;
    p.baSx = -6; p.baSy = low ? -52 : -78; p.baEx = 24; p.baEy = low ? -56 : -84;
    p.faSx = 10; p.faSy = low ? -48 : -74; p.faEx = 28; p.faEy = low ? -62 : -92;
    p.eyes = 'focus';
    return p;
  }

  if (fighter.state === 'KNOCKDOWN') {
    p.bodyX = -12; p.bodyY = -24; p.bodyW = 86; p.bodyH = 44; p.bodyTilt = -0.08;
    p.baSx = -22; p.baSy = -24; p.baEx = -44; p.baEy = -12;
    p.faSx = 12;  p.faSy = -28; p.faEx = 30;  p.faEy = -16;
    p.blSx = 24;  p.blSy = -20; p.blEx = 48;  p.blEy = -10;
    p.flSx = 28;  p.flSy = -26; p.flEx = 50;  p.flEy = -22;
    p.eyes = 'hurt';
    return p;
  }

  if (fighter.state === 'ATTACK' && fighter.currentMove) {
    const m = fighter.currentMove;
    const isStartup = fighter.moveFrame < m.startup;
    const isActive = fighter.moveFrame >= m.startup && fighter.moveFrame < m.startup + m.active;
    const ext = isStartup ? 0.25 : isActive ? 1.0 : 0.65;
    p.eyes = 'focus';

    switch (m.pose) {
      case 'punchLight':
        p.bodyX = 8 * ext; p.bodyTilt = 0.18 * ext;
        p.faSx = 12; p.faSy = -84; p.faEx = 22 + 64 * ext; p.faEy = -88;
        p.baSx = -12; p.baSy = -82; p.baEx = -10; p.baEy = -62;
        if (isActive) { p.hasSmear = true; p.smearX1 = 34; p.smearY1 = -88; p.smearX2 = 90; p.smearY2 = -88; p.smearColor = '#ffffff'; }
        break;
      case 'punchMedium':
        p.bodyX = 12 * ext; p.bodyTilt = 0.22 * ext;
        p.faSx = 12; p.faSy = -84; p.faEx = 26 + 72 * ext; p.faEy = -94;
        p.baSx = -12; p.baSy = -82; p.baEx = -22; p.baEy = -64;
        if (isActive) { p.hasSmear = true; p.smearX1 = 30; p.smearY1 = -78; p.smearX2 = 102; p.smearY2 = -98; p.smearColor = '#28e7ff'; }
        break;
      case 'punchHeavy':
        p.bodyX = 16 * ext; p.bodyTilt = 0.28 * ext;
        p.faSx = 14; p.faSy = -84; p.faEx = 24 + 80 * ext; p.faEy = -86;
        p.baSx = -12; p.baSy = -80; p.baEx = -28; p.baEy = -68;
        if (isActive) { p.hasSmear = true; p.smearX1 = 30; p.smearY1 = -86; p.smearX2 = 110; p.smearY2 = -86; p.smearColor = '#ffe14d'; }
        break;
      case 'kickLight':
        p.bodyTilt = -0.14 * ext;
        p.flSx = 10; p.flSy = -30; p.flEx = 20 + 68 * ext; p.flEy = -26;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -26; p.smearX2 = 94; p.smearY2 = -26; p.smearColor = '#66f7b4'; }
        break;
      case 'kickMedium':
        p.bodyX = 8 * ext; p.bodyTilt = -0.18 * ext;
        p.flSx = 12; p.flSy = -38; p.flEx = 22 + 76 * ext; p.flEy = -62;
        if (isActive) { p.hasSmear = true; p.smearX1 = 28; p.smearY1 = -44; p.smearX2 = 104; p.smearY2 = -66; p.smearColor = '#28e7ff'; }
        break;
      case 'kickHeavy':
        p.bodyX = 10 * ext; p.bodyY = -74; p.bodyTilt = -0.24 * ext;
        p.flSx = 12; p.flSy = -44; p.flEx = 24 + 78 * ext; p.flEy = -96 * ext - 14;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 104; p.smearY2 = -114; p.smearColor = '#ff8c38'; }
        break;
      case 'crouchPunch':
        p.bodyY = -44; p.bodyH = 66; p.bodyW = 60; p.bodyTilt = 0.2;
        p.faSx = 12; p.faSy = -54; p.faEx = 22 + 64 * ext; p.faEy = -52;
        if (isActive) { p.hasSmear = true; p.smearX1 = 32; p.smearY1 = -52; p.smearX2 = 90; p.smearY2 = -52; p.smearColor = '#ffffff'; }
        break;
      case 'crouchKick':
      case 'sweep':
        p.bodyY = -36; p.bodyH = 60; p.bodyW = 62; p.bodyTilt = -0.26 * ext;
        p.flSx = 12; p.flSy = -18; p.flEx = 24 + 80 * ext; p.flEy = -12;
        p.blSx = -14; p.blSy = -18; p.blEx = -24; p.blEy = -8;
        if (isActive) { p.hasSmear = true; p.smearX1 = 34; p.smearY1 = -14; p.smearX2 = 110; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;
      case 'uppercut':
        p.bodyY = -76 - 20 * ext; p.bodyTilt = -0.14 * ext;
        p.faSx = 14; p.faSy = -86; p.faEx = 34 + 22 * ext; p.faEy = -80 - 76 * ext;
        p.baSx = -12; p.baSy = -78; p.baEx = -24; p.baEy = -58;
        if (isActive) { p.hasSmear = true; p.smearX1 = 40; p.smearY1 = -44; p.smearX2 = 58; p.smearY2 = -156; p.smearColor = '#ff5c9b'; }
        break;
      case 'airKick':
        p.bodyY = -66; p.bodyTilt = -0.22;
        p.flSx = 10; p.flSy = -36; p.flEx = 24 + 66 * ext; p.flEy = -18;
        p.blSx = -10; p.blSy = -36; p.blEx = -24; p.blEy = -26;
        if (isActive) { p.hasSmear = true; p.smearX1 = 26; p.smearY1 = -34; p.smearX2 = 94; p.smearY2 = -14; p.smearColor = '#ffe14d'; }
        break;
      case 'hadouken':
      case 'superBeam':
        p.bodyX = isStartup ? -12 : 14; p.bodyTilt = isStartup ? -0.18 : 0.24;
        p.baSx = -8; p.baSy = -80; p.baEx = isStartup ? -16 : 56; p.baEy = -78;
        p.faSx = 10; p.faSy = -80; p.faEx = isStartup ? -8 : 60;  p.faEy = -74;
        break;
      default:
        break;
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

    // Cenário estático Brazilcore (carrega UMA ÚNICA VEZ em textura estática -> economia máxima de RAM/CPU!)
    this.stageImg = new Image();
    this.stageImgReady = false;
    this.stageImg.onload = () => {
      this.stageImgReady = true;
    };
    this.stageImg.src = './assets/stage-barzinho.webp';
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    // Cap inteligente de DPR (máx 1.25 em telas largas) para manter Chrome Android leve e frio!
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

    // 1. Fundo: NORMAL (céu/mar cel-shaded chapado) OU HYPER DIMENSION (troca dramática no Super!)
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
    } else {
      // Mantém apenas o meio-fio/calçada estilizado em alto-contraste durante o Hyper para referência de chão!
      this._drawHyperDeck(ctx);
    }

    // 2. Sombras de contato no chão
    this._drawShadow(ctx, state.dummy);
    this._drawShadow(ctx, state.hero);

    // 3. Rastros fantasmas (Super Jump & Rolamento KOF)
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

    // 1. Extensão do céu alto para Air Rave (emenda sem costura com o topo #54cbbe da imagem do barzinho!)
    ctx.fillStyle = '#0d4e66';
    ctx.fillRect(-180, -460, STAGE.width + 360, 145);
    ctx.fillStyle = '#187c94';
    ctx.fillRect(-180, -315, STAGE.width + 360, 100);
    ctx.fillStyle = '#31aeb4';
    ctx.fillRect(-180, -215, STAGE.width + 360, 62);
    ctx.fillStyle = '#54cbbe';
    ctx.fillRect(-180, -153, STAGE.width + 360, 46);

    // Nuvens altas no céu do Air Rave (movimento suave, zero peso!)
    ctx.fillStyle = '#e8f9e4';
    const highCloudX1 = ((160 + tick * 0.14 - camOffset * 0.2) % (STAGE.width + 300)) - 150;
    const highCloudX2 = ((560 + tick * 0.1 - camOffset * 0.2) % (STAGE.width + 300)) - 150;
    drawRoundedRect(ctx, highCloudX1, -245, 165, 28, 14);
    ctx.fill();
    drawRoundedRect(ctx, highCloudX2, -172, 130, 22, 11);
    ctx.fill();

    // 2. Imagem estática única do Barzinho Brazilcore (1 único drawImage -> levíssimo em RAM e GPU!)
    if (this.stageImgReady) {
      ctx.drawImage(this.stageImg, stageX, stageY, stageW, stageH);
      // Asfalto seguro abaixo do meio-fio durante tremidas de câmera
      ctx.fillStyle = '#484c52';
      ctx.fillRect(-180, stageY + stageH - 2, STAGE.width + 360, 120);
    } else {
      // Fallback imediato antes de terminar o 1º frame de carregamento
      ctx.fillStyle = '#54cbbe';
      ctx.fillRect(-160, -120, STAGE.width + 320, 440);
      ctx.fillStyle = '#d9b587';
      ctx.fillRect(-160, 320, STAGE.width + 320, 110);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(-160, 430, STAGE.width + 320, 24);
    }

    // 3. ELEMENTO VIVO #1: Varal de lâmpadas (gambiarra) do barzinho piscando quente!
    for (let i = 0; i < BAR_BULBS.length; i++) {
      const bx = stageX + stageW * BAR_BULBS[i][0];
      const by = stageY + stageH * BAR_BULBS[i][1];
      const pulse = 0.45 + 0.55 * Math.sin(tick * 0.08 + i * 0.85);
      ctx.fillStyle = pulse > 0.65 ? '#fff5b0' : '#ffcf54';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + pulse * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. ELEMENTO VIVO #2: Bem-te-vi amarelo cruzando lá no alto do céu de vez em quando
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

    // 5. ELEMENTO VIVO #3: Cachorrinho Caramelo raiz assistindo a briga na calçada do fundo!
    this._drawCarameloDog(ctx, 646, 368, tick, state.dummy.y < STAGE.floorY - 70 || state.shakeFrames > 0);
  }

  _drawCarameloDog(ctx, x, y, tick, excited) {
    const hop = excited ? Math.abs(Math.sin(tick * 0.42)) * 10 : 0;
    const wag = Math.sin(tick * (excited ? 0.55 : 0.18)) * 7;
    const blink = tick % 180 > 172;

    ctx.save();
    ctx.translate(x, y - hop);

    // Sombra no chão
    ctx.fillStyle = 'rgba(30, 20, 15, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, hop + 2, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rabinho abanando
    ctx.strokeStyle = '#221324';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(18 + wag * 0.4, -20 + wag * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#d88c3a';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Corpo sentado caramelo chapado
    ctx.fillStyle = '#d88c3a';
    ctx.strokeStyle = '#221324';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -12, -24, 24, 24, 10);
    ctx.fill();
    ctx.stroke();

    // Peitinho creme
    ctx.fillStyle = '#f2c785';
    ctx.beginPath();
    ctx.ellipse(-4, -10, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabeça virada pra luta (olha pra cima no Air Rave!)
    ctx.save();
    ctx.translate(-7, -27);
    ctx.rotate(excited ? 0.24 : 0);
    ctx.fillStyle = '#d88c3a';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Focinho
    ctx.fillStyle = '#f2c785';
    ctx.beginPath();
    ctx.ellipse(-7, 2, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#221324';
    ctx.beginPath();
    ctx.arc(-10.5, 1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Orelha caidinha caramelo
    ctx.fillStyle = '#b56a20';
    drawRoundedRect(ctx, 2, -5, 6, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Olhinho (pisca de vez em quando)
    if (!blink) {
      ctx.fillStyle = '#221324';
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // === HYPER BACKGROUND DRAMÁTICO (TROCA TOTAL DE FUNDO ESTILO MvC2!) ===
  _drawHyperBackground(ctx, cw, ch, tick, superFreeze, hyperFinishTimer) {
    // Flash estroboscópico limpo no Hyper Finish ou entrada do Super
    if ((superFreeze > 17 && superFreeze % 2 === 0) || (hyperFinishTimer > 28 && hyperFinishTimer % 2 === 0)) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      return;
    }

    // Fundo índigo dramático
    ctx.fillStyle = PALETTE.hyperBg1;
    ctx.fillRect(0, 0, cw, ch);

    // Vórtex giratório de 12 raios chapados cel-shaded (ultra leve!)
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

    // Faixas horizontais de velocidade passando em alta rotação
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
      ctx.globalAlpha = img.alpha;
      ctx.translate(img.x, img.y);
      ctx.scale(img.facing, 1);
      ctx.fillStyle = '#28e7ff';
      drawRoundedRect(ctx, -26, -108, 52, 86, 26);
      ctx.fill();
      ctx.restore();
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

    // Pulo em bolinha giratória estilo arcade / liga mórfica!
    if (pose.isJumpBall) {
      const r = 30;
      ctx.save();
      ctx.translate(0, pose.bodyY);
      ctx.rotate(pose.ballAngle);

      // Esfera chapada com contorno forte
      ctx.fillStyle = base;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Faixa interna cel-shaded que gira junto para dar leitura deliciosa de rotação!
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, 0.35, Math.PI + 0.35);
      ctx.fill();

      // Brilho chapado girando na bolinha
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-6, -13, 11, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Contorno externo nítido
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Dois arcos externos de velocidade giratória (ciano no Super Jump, branco no pulo normal)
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

    // 1. Membros traseiros
    drawCapsuleLimb(ctx, pose.blSx, pose.blSy, pose.blEx, pose.blEy, 18, shade, outline);
    drawCapsuleLimb(ctx, pose.baSx, pose.baSy, pose.baEx, pose.baEy, 16, shade, outline);

    // 2. Perna da frente
    drawCapsuleLimb(ctx, pose.flSx, pose.flSy, pose.flEx, pose.flEy, 19, base, outline);

    // 3. Tronco + Cabeça unibody estilo Fall Guys (ZERO ctx.clip()!)
    ctx.save();
    ctx.translate(pose.bodyX, pose.bodyY);
    ctx.rotate(pose.bodyTilt);

    const bw = pose.bodyW;
    const bh = pose.bodyH;
    const radius = Math.min(bw, bh) * 0.49;

    // Base chapada
    drawRoundedRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, radius);
    ctx.fillStyle = base;
    ctx.fill();

    // Faixa de sombra cel-shaded interna sem usar clip() (muito mais leve na GPU Android!)
    ctx.fillStyle = shade;
    drawRoundedRect(ctx, -bw * 0.44, -bh * 0.34, bw * 0.34, bh * 0.72, bw * 0.17);
    ctx.fill();

    // Brilho suave chapado na testa/ombro
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(bw * 0.08, -bh * 0.33, bw * 0.22, bh * 0.1, -0.14, 0, Math.PI * 2);
    ctx.fill();

    // Contorno externo forte
    drawRoundedRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, radius);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Expressão limpa
    if (!fighter.isDummy) {
      const eyeY = -bh * 0.2;
      if (pose.eyes === 'hurt') {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(4, eyeY - 4); ctx.lineTo(11, eyeY); ctx.lineTo(4, eyeY + 4);
        ctx.moveTo(21, eyeY - 4); ctx.lineTo(15, eyeY); ctx.lineTo(21, eyeY + 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = outline;
        const eh = pose.eyes === 'focus' ? 9 : 11;
        drawRoundedRect(ctx, 5, eyeY - eh * 0.5, 6, eh, 3);
        ctx.fill();
        drawRoundedRect(ctx, 16, eyeY - eh * 0.5, 6, eh, 3);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8.5, eyeY - 2.2, 1.7, 0, Math.PI * 2);
        ctx.arc(19.5, eyeY - 2.2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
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
    }

    ctx.restore();

    // 4. Braço da frente
    drawCapsuleLimb(ctx, pose.faSx, pose.faSy, pose.faEx, pose.faEy, 17, base, outline);

    // 5. Rastro de impacto chapado
    if (pose.hasSmear) {
      ctx.strokeStyle = pose.smearColor;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pose.smearX1, pose.smearY1);
      ctx.lineTo(pose.smearX2, pose.smearY2);
      ctx.stroke();
    }

    // 6. Escudo chapado de defesa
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

    // Emblema central VS chapado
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

    // Barra de Hyper (100% chapada, sem gradiente!)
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

    // Contador de Combo estilo MvC2 / Killer Instinct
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

    // Banner gigante de HYPER COMBO / HYPER FINISH!
    if (state.superBannerTimer > 0 || state.hyperFinishTimer > 0) {
      const isFinish = state.hyperFinishTimer > 0;
      const text = isFinish ? 'HYPER RELLIK FINISH!!' : 'HYPER RELLIK COMBO!!';
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.34);
      ctx.rotate(-0.04);

      // Faixa diagonal chapada atrás do texto (puro drama arcade!)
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

    // Dica relâmpago após acertar Launcher ("APERTE CIMA -> AIR RAVE!")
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
