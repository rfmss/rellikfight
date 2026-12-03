// Rellik Fight — Loop Principal Determinístico 60Hz, Hitstop, Projéteis, Partículas e UI

import { DUMMY_MODES, PALETTE, STAGE, STEP } from './constants.js';
import { SoundFX } from './audio.js';
import { InputController } from './input.js';
import { Fighter, rectsOverlap } from './fighter.js';
import { GameRenderer } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const arenaViewport = document.getElementById('arena-viewport');
const dpadZone = document.getElementById('dpad-zone');
const actionCluster = document.getElementById('action-cluster');
const twoFingerBadge = document.getElementById('two-finger-badge');

const btnDummyMode = document.getElementById('btn-dummy-mode');
const dummyModeLabel = document.getElementById('dummy-mode-label');
const btnHitbox = document.getElementById('btn-hitbox');
const btnSound = document.getElementById('btn-sound');
const btnFullscreen = document.getElementById('btn-fullscreen');
const portraitGuard = document.getElementById('portrait-guard');
const btnDismissPortrait = document.getElementById('btn-dismiss-portrait');

const sound = new SoundFX();
const renderer = new GameRenderer(canvas);

const hero = new Fighter({ id: 'hero', name: 'RELLIK', x: 280, facing: 1, isDummy: false });
const dummy = new Fighter({ id: 'dummy', name: 'DUMMY', x: 560, facing: -1, isDummy: true });

const state = {
  tick: 0,
  hero,
  dummy,
  projectiles: [],
  particles: [],
  hitstop: 0,
  superFreeze: 0,
  superBannerTimer: 0,
  shakeFrames: 0,
  shakeStrength: 0,
  showHitboxes: false,
  fps: 60,
  combo: {
    hits: 0,
    damage: 0,
    callout: '',
    displayTimer: 0,
    popScale: 0
  }
};

const input = new InputController({
  dpadZone,
  actionCluster,
  arenaViewport,
  twoFingerBadge,
  sound,
  getSuperReady: () => hero.superMeter >= 100,
  onAutoComboChange: () => {}
});

input.onAction = (action) => {
  input.enqueueAction(action, state.tick);
};

// =========================================================
// EFEITOS DE IMPACTO (PARTÍCULAS, HITSTOP E SCREEN SHAKE)
// =========================================================
function spawnImpact(x, y, blocked, heavy) {
  const color = blocked ? PALETTE.blockSpark : PALETTE.hitSpark;
  state.particles.push({
    kind: 'ring',
    x,
    y,
    vx: 0,
    vy: 0,
    size: heavy ? 34 : 22,
    rot: 0,
    color,
    life: 12,
    maxLife: 12
  });

  const count = heavy ? 11 : 7;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = (heavy ? 5.2 : 3.6) + Math.random() * 4.5;
    state.particles.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: heavy ? 11 : 8,
      rot: angle,
      color: i % 2 === 0 ? color : '#ffffff',
      life: 14 + Math.floor(Math.random() * 6),
      maxLife: 20
    });
  }
}

function getComboTitle(hits, moveTag) {
  if (moveTag && (moveTag.includes('!') || moveTag === 'SUPER!')) return moveTag;
  if (hits >= 7) return 'ULTRA RELLIK!!';
  if (hits >= 5) return 'MONSTER COMBO!';
  if (hits >= 4) return 'KILLER COMBO!';
  if (hits >= 3) return 'TRIPLE CHAIN!';
  if (hits === 2) return 'DOUBLE HIT!';
  return moveTag || '';
}

function registerHitOnDummy(hitSpec, impactX, impactY, moveTag) {
  const result = dummy.receiveHit(hitSpec, hero.facing);
  const heavy = (hitSpec.damage || 0) >= 80 || Boolean(hitSpec.isSuper);

  state.hitstop = Math.max(state.hitstop, hitSpec.hitstop || 4);
  state.shakeFrames = heavy ? 10 : 6;
  state.shakeStrength = result.blocked ? 3.5 : heavy ? 9.5 : 5.0;

  spawnImpact(impactX, impactY, result.blocked, heavy);

  if (result.blocked) {
    sound.playBlock();
    hero.superMeter = Math.min(100, hero.superMeter + (hitSpec.meterGain || 6) * 0.45);
  } else {
    sound.playHit(heavy);
    hero.superMeter = Math.min(100, hero.superMeter + (hitSpec.meterGain || 8));
    state.combo.hits += 1;
    state.combo.damage += result.damage;
    state.combo.callout = getComboTitle(state.combo.hits, moveTag);
    state.combo.displayTimer = 115;
    state.combo.popScale = 1;
  }
}

const fighterCallbacks = {
  onWhiff: (heavy) => sound.playWhiff(heavy),
  onSuperStart: (_fighter, move) => {
    state.superFreeze = move.superFreeze || 18;
    state.superBannerTimer = 46;
    state.shakeFrames = 12;
    state.shakeStrength = 7;
    sound.playSuper();
  },
  onSpawnProjectile: (fighter, move) => {
    const p = move.projectile;
    state.projectiles.push({
      owner: fighter.id,
      facing: fighter.facing,
      x: fighter.x + fighter.facing * p.offsetX,
      y: fighter.y + p.offsetY,
      vx: fighter.facing * p.speed,
      radius: p.radius,
      damage: p.damage,
      chip: p.chip,
      hitstun: p.hitstun,
      blockstun: p.blockstun,
      hitstop: p.hitstop,
      pushback: p.pushback,
      launchY: p.launchY || 0,
      colorOuter: p.colorOuter,
      colorInner: p.colorInner,
      hitsLeft: p.hits || 1,
      hitCooldown: 0,
      isSuper: Boolean(p.isSuper),
      tag: move.tag
    });
    if (!p.isSuper) {
      sound.playHadouken();
    }
  },
  onDummyRecover: () => {
    state.combo.hits = 0;
    state.combo.damage = 0;
  }
};

// =========================================================
// RESOLUÇÃO DE PUSHBOX (EVITA ATRAVESSAR O DUMMY)
// =========================================================
function resolvePushboxes() {
  const a = hero.pushbox;
  const b = dummy.pushbox;
  if (!rectsOverlap(a, b)) return;

  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  if (overlapX <= 0) return;

  const pushDir = hero.x <= dummy.x ? -1 : 1;
  hero.x += pushDir * overlapX * 0.5;
  dummy.x -= pushDir * overlapX * 0.5;

  // Garante paredes
  hero.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, hero.x));
  dummy.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, dummy.x));
}

// =========================================================
// STEP FIXO DE 60Hz
// =========================================================
function stepSimulation() {
  state.tick++;

  if (state.shakeFrames > 0) state.shakeFrames--;
  if (state.superBannerTimer > 0) state.superBannerTimer--;
  if (state.combo.displayTimer > 0) state.combo.displayTimer--;
  state.combo.popScale *= 0.82;

  // Atualiza partículas mesmo durante hitstop leve para dar vida
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
    pt.life--;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Congelamento dramático do Super
  if (state.superFreeze > 0) {
    state.superFreeze--;
    return;
  }

  // Hitstop (congelamento tátil no impacto — alma do game feel!)
  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }

  hero.updateHero(input, dummy, state.tick, fighterCallbacks);
  dummy.updateDummy(hero, fighterCallbacks);
  resolvePushboxes();

  // Atualiza visual da barra Super pronta no cluster de botões
  input.updateSuperReadyUI(hero.superMeter >= 100);

  // Colisão de golpe corpo-a-corpo do Herói no Dummy
  const activeHitbox = hero.getActiveHitbox();
  if (activeHitbox && rectsOverlap(activeHitbox, dummy.hurtbox)) {
    hero.moveHasHit = true;
    hero.moveHitConnected = true;
    const impactX = (Math.max(activeHitbox.x, dummy.hurtbox.x) + Math.min(activeHitbox.x + activeHitbox.w, dummy.hurtbox.x + dummy.hurtbox.w)) * 0.5;
    const impactY = (Math.max(activeHitbox.y, dummy.hurtbox.y) + Math.min(activeHitbox.y + activeHitbox.h, dummy.hurtbox.y + dummy.hurtbox.h)) * 0.5;
    registerHitOnDummy(hero.currentMove, impactX, impactY, hero.currentMove.tag);
  }

  // Atualiza e testa projéteis (Hadouken & Super)
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.x += p.vx;
    if (p.hitCooldown > 0) p.hitCooldown--;

    // Faísca leve de rastro
    if (state.tick % 2 === 0) {
      state.particles.push({
        kind: 'dot',
        x: p.x - p.facing * p.radius * 0.6,
        y: p.y + (Math.random() - 0.5) * p.radius,
        vx: -p.facing * 1.4,
        vy: (Math.random() - 0.5) * 1.2,
        size: p.isSuper ? 9 : 6,
        rot: 0,
        color: p.colorInner,
        life: 10,
        maxLife: 10
      });
    }

    const pBox = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    if (p.hitCooldown <= 0 && rectsOverlap(pBox, dummy.hurtbox)) {
      hero.moveHitConnected = true;
      registerHitOnDummy(
        {
          damage: p.damage,
          chip: p.chip,
          hitstun: p.hitstun,
          blockstun: p.blockstun,
          hitstop: p.hitstop,
          pushback: p.pushback,
          launchY: p.hitsLeft === 1 ? p.launchY : 0,
          knockdown: p.isSuper && p.hitsLeft === 1,
          meterGain: p.isSuper ? 0 : 8,
          hitHeight: 'mid',
          isSuper: p.isSuper
        },
        p.x,
        p.y,
        p.isSuper ? 'SUPER!' : 'HADOUKEN!'
      );
      p.hitsLeft--;
      p.hitCooldown = 5;
      if (p.hitsLeft <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    if (p.x < -80 || p.x > STAGE.width + 80) {
      state.projectiles.splice(i, 1);
    }
  }
}

// =========================================================
// LOOP DE ANIMAÇÃO (FIXED TIMESTEP ACCUMULATOR)
// =========================================================
let lastTime = performance.now();
let accumulator = 0;
let fpsFrames = 0;
let fpsTimer = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += dt;

  while (accumulator >= STEP) {
    stepSimulation();
    accumulator -= STEP;
  }

  renderer.render(state);

  fpsFrames++;
  if (now - fpsTimer >= 500) {
    state.fps = Math.round((fpsFrames * 1000) / (now - fpsTimer));
    fpsFrames = 0;
    fpsTimer = now;
  }

  requestAnimationFrame(loop);
}

// =========================================================
// CONTROLES DA BARRA SUPERIOR, ORIENTAÇÃO E PWA
// =========================================================
let dummyModeIndex = 0;
btnDummyMode.addEventListener('click', () => {
  sound.unlock();
  dummyModeIndex = (dummyModeIndex + 1) % DUMMY_MODES.length;
  const mode = DUMMY_MODES[dummyModeIndex];
  dummy.dummyMode = mode.id;
  dummy.dummyBlockTimer = mode.id === 'MISTO' ? 60 : 0;
  dummyModeLabel.textContent = mode.label;
  sound.playToggle(true);
});

btnHitbox.addEventListener('click', () => {
  sound.unlock();
  state.showHitboxes = !state.showHitboxes;
  btnHitbox.classList.toggle('active', state.showHitboxes);
  btnHitbox.setAttribute('aria-pressed', String(state.showHitboxes));
  sound.playToggle(state.showHitboxes);
});

btnSound.addEventListener('click', () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  if (next) sound.unlock();
  btnSound.classList.toggle('active', next);
  btnSound.setAttribute('aria-pressed', String(next));
  if (next) sound.playToggle(true);
});

btnFullscreen.addEventListener('click', async () => {
  sound.unlock();
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      await document.exitFullscreen();
    }
  } catch (_) {
    // Alguns navegadores móveis restringem fullscreen/orientation lock
  }
});

let portraitDismissed = false;
function checkOrientation() {
  const isPortrait = window.innerHeight > window.innerWidth * 1.05;
  portraitGuard.hidden = !isPortrait || portraitDismissed;
  renderer.resize();
}

btnDismissPortrait.addEventListener('click', () => {
  portraitDismissed = true;
  portraitGuard.hidden = true;
  renderer.resize();
});

window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', () => window.setTimeout(checkOrientation, 120));

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

checkOrientation();
requestAnimationFrame(loop);
