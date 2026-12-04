// Rellik Fight v0.2 — Motor 60Hz Zero-GC (Object Pooling, Visibility Pause, Air Rave MvC2, Hyper Drama e Editor de HUD)

import { CHARACTERS, DUMMY_MODES, FPS, PALETTE, ROUND_TIME_FRAMES, ROUND_TIME_SECONDS, STAGE, STEP } from './constants.js';
import { SoundFX } from './audio.js';
import { InputController } from './input.js';
import { HudEditor } from './hud-editor.js';
import { Fighter, rectsOverlap } from './fighter.js';
import { GameRenderer } from './renderer.js';

const appShell = document.getElementById('app');
const canvas = document.getElementById('game-canvas');
const arenaViewport = document.getElementById('arena-viewport');
const controlsLayer = document.getElementById('controls-layer');
const dpadZone = document.getElementById('dpad-zone');
const twoFingerBadge = document.getElementById('two-finger-badge');
const hudEditorPanel = document.getElementById('hud-editor-panel');

const btnDummyMode = document.getElementById('btn-dummy-mode');
const dummyModeLabel = document.getElementById('dummy-mode-label');
const btnAutoChain = document.getElementById('btn-auto-chain');
const btnRoundReset = document.getElementById('btn-round-reset');
const btnEditHud = document.getElementById('btn-edit-hud');
const btnHitbox = document.getElementById('btn-hitbox');
const btnVibrate = document.getElementById('btn-vibrate');
const vibrateModeLabel = document.getElementById('vibrate-mode-label');
const btnVibAll = document.getElementById('btn-vib-all');
const btnVibDpad = document.getElementById('btn-vib-dpad');
const btnVibButtons = document.getElementById('btn-vib-buttons');
const btnSound = document.getElementById('btn-sound');
const btnFullscreen = document.getElementById('btn-fullscreen');
const portraitGuard = document.getElementById('portrait-guard');
const btnDismissPortrait = document.getElementById('btn-dismiss-portrait');

const sound = new SoundFX();
const renderer = new GameRenderer(canvas);

const hero = new Fighter({ id: 'hero', name: CHARACTERS.TRAL.name, x: 280, facing: 1, isDummy: false });
hero.profile = CHARACTERS.TRAL;
const dummy = new Fighter({ id: 'dummy', name: CHARACTERS.BIRO.name, x: 560, facing: -1, isDummy: true });
dummy.profile = CHARACTERS.BIRO;

// =========================================================
// OBJECT POOLS PRÉ-ALOCADOS (CARREGA TUDO E REUTILIZA!)
// Zero .push() / .splice() durante a luta -> Chrome Android ultra estável!
// =========================================================
const PARTICLE_POOL_SIZE = 48;
const particles = [];
for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
  particles.push({ active: false, kind: 'spark', x: 0, y: 0, vx: 0, vy: 0, size: 8, rot: 0, color: '#fff', life: 0, maxLife: 1 });
}
let particleCursor = 0;

const PROJECTILE_POOL_SIZE = 8;
const projectiles = [];
for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
  projectiles.push({
    active: false, owner: '', facing: 1, x: 0, y: 0, vx: 0, vy: 0, radius: 20,
    damage: 0, chip: 0, hitstun: 0, blockstun: 0, hitstop: 0, pushback: 0, launchY: 0,
    colorOuter: '#ffbe2e', colorInner: '#fff', hitsLeft: 0, hitCooldown: 0, isSuper: false
  });
}

// Retângulo reutilizável para colisão de projétil (Zero-GC)
const projRect = { x: 0, y: 0, w: 0, h: 0 };

const state = {
  tick: 0,
  paused: false,
  hero,
  dummy,
  projectiles,
  particles,
  hitstop: 0,
  superFreeze: 0,
  hyperBgTimer: 0,
  superBannerTimer: 0,
  hyperFinishTimer: 0,
  launcherHintTimer: 0,
  shakeFrames: 0,
  shakeStrength: 0,
  tableShake: 0,
  tableShakeStrength: 0,
  opticBeam: {
    active: false,
    phase: 'off', // 'charge' | 'fire' | 'retract'
    progress: 0,
    x: 0,
    y: 0,
    facing: 1,
    halfHeight: 72
  },
  showHitboxes: false,
  fps: 60,
  combo: {
    hits: 0,
    damage: 0,
    callout: '',
    displayTimer: 0,
    popScale: 0
  },
  timer: {
    seconds: ROUND_TIME_SECONDS,
    framesLeft: ROUND_TIME_FRAMES,
    timeOver: false,
    timeOverTimer: 0,
    winnerText: '',
    urgentPulse: 0
  }
};

let input = null;

// Editor livre de posição, tamanho e 2 presets (Arcade MvC2 / KOF Allstar)
const hudEditor = new HudEditor({
  appShell,
  panel: hudEditorPanel,
  controlsLayer,
  onEditingChange: (isEditing) => {
    state.paused = isEditing;
  },
  onPresetChange: (preset) => {
    if (input) input.setPreset(preset);
  },
  onUiSound: (kind) => {
    sound.unlock();
    if (kind === 'confirm') sound.playUiConfirm();
    else sound.playUiCursor();
  }
});

input = new InputController({
  dpadZone,
  controlsLayer,
  arenaViewport,
  twoFingerBadge,
  sound,
  isEditing: () => hudEditor.editing
});
input.setPreset(hudEditor.preset);

input.onAction = (action) => {
  if (state.timer.timeOver) return;
  input.enqueueAction(action, state.tick);
};

function resetRound() {
  hero.resetForRound(280, 1);
  dummy.resetForRound(560, -1);

  for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
    projectiles[i].active = false;
  }
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    particles[i].active = false;
  }

  state.hitstop = 0;
  state.superFreeze = 0;
  state.hyperBgTimer = 0;
  state.superBannerTimer = 0;
  state.hyperFinishTimer = 0;
  state.launcherHintTimer = 0;
  state.shakeFrames = 0;
  state.shakeStrength = 0;
  state.tableShake = 0;
  state.tableShakeStrength = 0;
  state.opticBeam.active = false;
  state.opticBeam.phase = 'off';
  state.opticBeam.progress = 0;

  state.combo.hits = 0;
  state.combo.damage = 0;
  state.combo.callout = '';
  state.combo.displayTimer = 0;
  state.combo.popScale = 0;

  state.timer.seconds = ROUND_TIME_SECONDS;
  state.timer.framesLeft = ROUND_TIME_FRAMES;
  state.timer.timeOver = false;
  state.timer.timeOverTimer = 0;
  state.timer.winnerText = '';
  state.timer.urgentPulse = 0;

  if (input && input.buffer) {
    input.buffer.length = 0;
  }
  input.updateSuperReadyUI(hero.superMeter >= 100);
}

// =========================================================
// FUNÇÕES DE POOL DE PARTÍCULAS E PROJÉTEIS (ZERO ALOCAÇÃO)
// =========================================================
function spawnParticle(kind, x, y, vx, vy, size, rot, color, life) {
  const pt = particles[particleCursor];
  particleCursor = (particleCursor + 1) % PARTICLE_POOL_SIZE;
  pt.active = true;
  pt.kind = kind;
  pt.x = x;
  pt.y = y;
  pt.vx = vx;
  pt.vy = vy;
  pt.size = size;
  pt.rot = rot;
  pt.color = color;
  pt.life = life;
  pt.maxLife = life;
}

function spawnImpact(x, y, blocked, heavy) {
  const color = blocked ? PALETTE.blockSpark : PALETTE.hitSpark;
  const accent = blocked ? '#ffffff' : '#ff4d5a';
  spawnParticle('ring', x, y, 0, 0, heavy ? 40 : 24, 0, color, 13);
  if (heavy) {
    spawnParticle('ring', x, y, 0, 0, 26, 0, '#ffffff', 9);
    spawnParticle('star4', x, y, 0, 0, 22, 0.2, '#ffffff', 10);
  }
  const count = heavy ? 10 : 6;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const speed = (heavy ? 6.0 : 4.0) + Math.random() * 4.4;
    const kind = i % 3 === 0 ? 'star4' : 'petal';
    const c = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? color : accent;
    spawnParticle(kind, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, heavy ? 12 : 8.5, angle, c, 14);
  }
}

function spawnProjectileFromPool(fighter, move) {
  const spec = move.projectile;
  let slot = null;
  for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
    if (!projectiles[i].active) {
      slot = projectiles[i];
      break;
    }
  }
  if (!slot) slot = projectiles[0];

  slot.active = true;
  slot.owner = fighter.id;
  slot.facing = fighter.facing;
  slot.x = fighter.x + fighter.facing * spec.offsetX;
  slot.y = fighter.y + spec.offsetY;
  slot.vx = fighter.facing * spec.speed;
  slot.vy = spec.vy || 0;
  slot.radius = spec.radius;
  slot.damage = spec.damage;
  slot.chip = spec.chip;
  slot.hitstun = spec.hitstun;
  slot.blockstun = spec.blockstun;
  slot.hitstop = spec.hitstop;
  slot.pushback = spec.pushback;
  slot.launchY = spec.launchY || 0;
  slot.colorOuter = spec.colorOuter;
  slot.colorInner = spec.colorInner;
  slot.hitsLeft = spec.hits || 1;
  slot.hitCooldown = 0;
  slot.isSuper = Boolean(spec.isSuper);
}

function triggerTableShake(strength = 0.85, frames = 16) {
  state.tableShake = Math.max(state.tableShake, frames);
  state.tableShakeStrength = Math.max(state.tableShakeStrength, strength);
}

function getComboTitle(hits, moveTag) {
  const prof = hero.profile || CHARACTERS.TRAL;
  if (hits >= 48) return prof.rageFinish;
  if (hits >= 30) return prof.rageBanner;
  if (hits >= 18) return 'MEGA RAGE!!';
  if (hits >= 10) return 'OVERDRIVE RAGE!!';
  if (hits >= 7) return 'SUPER RAGE!!';
  if (hits >= 5) return 'PURE RAGE!';
  if (hits >= 3) return 'RAGE CHAIN!';
  if (hits === 2) return 'DOUBLE HIT!';
  return moveTag || '';
}

function registerHitOnDummy(hitSpec, impactX, impactY, moveTag) {
  const result = dummy.receiveHit(hitSpec, hero.facing);
  const heavy = (hitSpec.damage || 0) >= 80 || Boolean(hitSpec.isSuper) || Boolean(hitSpec.isLauncher);
  const medium = (hitSpec.damage || 0) >= 48;

  if (hitSpec.hitstop !== 0) {
    state.hitstop = Math.max(state.hitstop, hitSpec.hitstop || 4);
  }
  state.shakeFrames = Math.max(state.shakeFrames, heavy ? 10 : 5);
  state.shakeStrength = Math.max(state.shakeStrength, result.blocked ? 3.5 : heavy ? 10 : 4.8);

  if (heavy || hitSpec.isHyperFinish) {
    triggerTableShake(hitSpec.isHyperFinish ? 1.45 : 1.0, hitSpec.isHyperFinish ? 28 : 16);
  } else if (medium) {
    triggerTableShake(0.55, 10);
  }

  spawnImpact(impactX, impactY, result.blocked, heavy);

  if (result.blocked) {
    if (!hitSpec.quietAudio) {
      sound.playBlock(heavy || Boolean(hitSpec.isProjectile), impactX);
    }
    hero.superMeter = Math.min(100, hero.superMeter + (hitSpec.meterGain || 6) * 0.45);
  } else {
    if (hitSpec.isLauncher) {
      sound.playLauncher(impactX);
      sound.playVoice('voice_hurt_heavy', impactX);
      hero.canSuperJumpCancel = true;
      hero.canSuperJumpCancelTimer = 34;
      state.launcherHintTimer = 48;
    } else if (hitSpec.isHyperFinish) {
      sound.playHyperFinish(impactX);
      sound.playVoice('voice_hurt_heavy', impactX);
    } else if (hitSpec.isBeamTick) {
      if (!hitSpec.quietAudio) {
        sound.playBeamTick(impactX);
      }
    } else if (hitSpec.isProjectile && !hitSpec.isSuper) {
      sound.playFireballHit(impactX);
      sound.playVoice('voice_hurt_heavy', impactX);
    } else if (hitSpec.id === 'CROUCH_HK' || hitSpec.pose === 'sweep') {
      sound.playHit('sweep', impactX);
      sound.playVoice('voice_hurt_heavy', impactX);
    } else {
      const dmg = hitSpec.damage || 0;
      const tier = heavy ? 'heavy' : dmg >= 48 ? 'medium' : 'light';
      sound.playHit(tier, impactX);
      sound.playVoice(tier === 'heavy' ? 'voice_hurt_heavy' : 'voice_hurt_light', impactX);
    }

    // No ar, mantemos o Herói flutuando APENAS se o Dummy também estiver no ar (Air Rave real!)
    // Em jump-in contra oponente no chão, o herói pousa naturalmente para emendar o combo de chão!
    if (hitSpec.heroFloat && !hero.grounded && !dummy.grounded && hero.airFloatCount < 7) {
      const decay = 1 - Math.max(0, hero.airFloatCount - 2) * 0.08;
      hero.vy = Math.min(hero.vy, hitSpec.heroFloat * decay);
      hero.airFloatCount++;
    }

    hero.superMeter = Math.min(100, hero.superMeter + (hitSpec.meterGain || 8));
    state.combo.hits += 1;
    state.combo.damage += result.damage;
    state.combo.callout = getComboTitle(state.combo.hits, moveTag);
    state.combo.displayTimer = 120;
    state.combo.popScale = 1;

    if (state.combo.hits === 5) {
      sound.playAnnouncer('announcer_amazing');
    }
  }
}

const fighterCallbacks = {
  onStep: (fighter) => sound.playStep(fighter.x),
  onDash: (fighter, forward) => {
    sound.playDash(forward, fighter.x);
    // Poeirinha na calçada ao dar Dash!
    for (let i = 0; i < 4; i++) {
      spawnParticle(
        'dot',
        fighter.x - fighter.dashDir * (14 + i * 8),
        STAGE.floorY - 4 - Math.random() * 8,
        -fighter.dashDir * (1.8 + Math.random() * 2.2),
        -0.8 - Math.random() * 1.4,
        6 + Math.random() * 3,
        0,
        '#f5e0b8',
        12
      );
    }
  },
  onJump: (fighter) => sound.playJump(fighter.x),
  onLand: (fighter, heavy) => sound.playLand(fighter.x, heavy),
  onKnockdown: (fighter) => {
    sound.playKnockdown(fighter.x);
    triggerTableShake(0.95, 16);
  },
  onGetup: (fighter) => sound.playGetup(fighter.x),
  onWhiff: (tier, fighter) => {
    const x = fighter ? fighter.x : STAGE.width * 0.5;
    sound.playWhiff(tier, x);
    if (tier === 'heavy') {
      sound.playVoice('voice_attack_heavy', x);
    } else if ((tier === 'light' || tier === 'medium') && Math.random() < 0.45) {
      sound.playVoice('voice_attack_light', x);
    }
  },
  onSuperJump: (fighter) => {
    sound.playSuperJump(fighter.x);
    state.launcherHintTimer = 0;
    for (let i = 0; i < 6; i++) {
      spawnParticle('spark', fighter.x + (i - 2.5) * 14, STAGE.floorY - 6, (i - 2.5) * 1.4, -3.5 - Math.random() * 3, 9, -Math.PI * 0.5, '#28e7ff', 14);
    }
  },
  onSuperStart: (fighter, move) => {
    state.superFreeze = move.superFreeze || 26;
    state.hyperBgTimer = move.hyperBgDuration || 174;
    state.superBannerTimer = 64;
    state.shakeFrames = 18;
    state.shakeStrength = 9;
    // Dá um "respiro" dramático no ar: suspende a queda do Biro durante a carga do Especial aéreo!
    if (!fighter.grounded || !dummy.grounded) {
      dummy.airSuspendFrames = (move.startup || 10) + 8;
      dummy.vy = Math.min(dummy.vy, 0) * 0.2;
      dummy.stunFrames = Math.max(dummy.stunFrames, 36);
    }
    triggerTableShake(1.15, 24);
    sound.playHyperDrama(fighter ? fighter.x : STAGE.width * 0.5);
  },
  onBeamFire: (fighter) => {
    sound.playOpticBeam(fighter ? fighter.x : STAGE.width * 0.5);
    triggerTableShake(1.1, 24);
  },
  onSpawnProjectile: (fighter, move) => {
    spawnProjectileFromPool(fighter, move);
    if (!move.projectile.isSuper) {
      sound.playHadouken(fighter.x);
    }
  },
  onGroundBounce: (fighter) => {
    sound.playGroundSlam(fighter.x);
    state.shakeFrames = 11;
    state.shakeStrength = 9;
    triggerTableShake(1.25, 22);
    spawnImpact(fighter.x, STAGE.floorY - 12, false, true);
  },
  onDummyRecover: () => {
    state.combo.hits = 0;
    state.combo.damage = 0;
  }
};

function resolvePushboxes() {
  if (hero.state === 'ROLL') return; // Rolamento KOF atravessa sem travar!
  const a = hero.pushbox;
  const b = dummy.pushbox;
  if (!rectsOverlap(a, b)) return;

  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  if (overlapX <= 0) return;

  const pushDir = hero.x <= dummy.x ? -1 : 1;
  hero.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, hero.x + pushDir * overlapX * 0.5));
  dummy.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, dummy.x - pushDir * overlapX * 0.5));
}

function stepSimulation() {
  state.tick++;

  if (state.shakeFrames > 0) state.shakeFrames--;
  if (state.tableShake > 0) {
    state.tableShake--;
    if (state.tableShake <= 0) state.tableShakeStrength = 0;
  } else {
    state.tableShakeStrength *= 0.85;
  }
  if (state.hyperBgTimer > 0) state.hyperBgTimer--;
  if (state.superBannerTimer > 0) state.superBannerTimer--;
  if (state.hyperFinishTimer > 0) state.hyperFinishTimer--;
  if (state.launcherHintTimer > 0) state.launcherHintTimer--;
  if (state.combo.displayTimer > 0) state.combo.displayTimer--;
  if (state.timer.urgentPulse > 0) state.timer.urgentPulse--;
  state.combo.popScale *= 0.82;

  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    const pt = particles[i];
    if (!pt.active) continue;
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
    pt.life--;
    if (pt.life <= 0) pt.active = false;
  }

  // Fim de tempo (TIME OVER!): exibe resultado e reinicia o round de 99s automaticamente
  if (state.timer.timeOver) {
    state.timer.timeOverTimer--;
    if (state.timer.timeOverTimer <= 0) {
      resetRound();
    }
    return;
  }

  if (state.superFreeze > 0) {
    state.superFreeze--;
    return;
  }

  // Cronômetro oficial de 99s (60Hz fixos; pausa durante Super Freeze estilo MvC2!)
  if (state.timer.framesLeft > 0) {
    state.timer.framesLeft--;
    const nextSec = Math.ceil(state.timer.framesLeft / FPS);
    if (nextSec !== state.timer.seconds) {
      state.timer.seconds = nextSec;
      if (nextSec > 0 && nextSec <= 10) {
        state.timer.urgentPulse = 14;
      }
      if (nextSec > 0 && nextSec <= 5) {
        sound.playTimerTick();
      }
      if (nextSec <= 0) {
        state.timer.timeOver = true;
        state.timer.timeOverTimer = 150;
        state.timer.winnerText = hero.hp > dummy.hp
          ? `${hero.name} VENCEU!`
          : dummy.hp > hero.hp
            ? `${dummy.name} VENCEU!`
            : 'EMPATE!';
        state.opticBeam.active = false;
        state.opticBeam.phase = 'off';
        for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
          projectiles[i].active = false;
        }
        state.shakeFrames = Math.max(state.shakeFrames, 8);
        state.shakeStrength = Math.max(state.shakeStrength, 5);
        sound.playTimeOver();
        return;
      }
    }
  }

  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }

  hero.updateHero(input, dummy, state.tick, fighterCallbacks);
  dummy.updateDummy(hero, fighterCallbacks);
  resolvePushboxes();

  input.updateSuperReadyUI(hero.superMeter >= 100);

  // Colisão corpo-a-corpo
  const activeHitbox = hero.getActiveHitbox();
  if (activeHitbox && rectsOverlap(activeHitbox, dummy.hurtbox)) {
    hero.moveHasHit = true;
    hero.moveHitConnected = true;
    const impactX = (Math.max(activeHitbox.x, dummy.hurtbox.x) + Math.min(activeHitbox.x + activeHitbox.w, dummy.hurtbox.x + dummy.hurtbox.w)) * 0.5;
    const impactY = (Math.max(activeHitbox.y, dummy.hurtbox.y) + Math.min(activeHitbox.y + activeHitbox.h, dummy.hurtbox.y + dummy.hurtbox.h)) * 0.5;
    registerHitOnDummy(hero.currentMove, impactX, impactY, hero.currentMove.tag);
  }

  // MEGA OPTIC BLAST (Feixe contínuo estilo Ciclope — 48 HITS + metamorfose!)
  const beamState = state.opticBeam;
  if (hero.state === 'ATTACK' && hero.currentMove && hero.currentMove.beam) {
    const m = hero.currentMove;
    const b = m.beam;
    beamState.active = true;
    beamState.x = hero.x + hero.facing * b.offsetX;
    beamState.y = hero.y + b.offsetY;
    beamState.facing = hero.facing;
    beamState.halfHeight = b.halfHeight;

    if (hero.moveFrame < m.startup) {
      beamState.phase = 'charge';
      beamState.progress = hero.moveFrame / m.startup;
      // Vórtice de sucção já na carga: puxa o Biro suavemente pra frente e alinha a altura no ar!
      const pullTargetX = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, hero.x + hero.facing * b.pullDist));
      dummy.x += (pullTargetX - dummy.x) * 0.14;
      if (!hero.grounded || !dummy.grounded) {
        const pullTargetY = Math.min(STAGE.floorY, hero.y - 4);
        dummy.y += (pullTargetY - dummy.y) * 0.18;
        dummy.vy = 0;
      }
      if (state.tick % 2 === 0) {
        const ang = Math.random() * Math.PI * 2;
        spawnParticle('star4', beamState.x + Math.cos(ang) * 76, beamState.y + Math.sin(ang) * 56, -Math.cos(ang) * 7, -Math.sin(ang) * 5, 9, ang, '#f7c33c', 10);
      }
    } else if (hero.moveFrame < m.startup + m.active) {
      beamState.phase = 'fire';
      beamState.progress = (hero.moveFrame - m.startup) / m.active;
      state.shakeFrames = Math.max(state.shakeFrames, 4);
      state.shakeStrength = Math.max(state.shakeStrength, 5.5);
      triggerTableShake(0.95, 10);

      // Sucção contínua durante o feixe (antes do 48º hit final): puxa o Biro pro coração do raio!
      const idealPullX = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, hero.x + hero.facing * b.pullDist));
      if (hero.beamHitsDealt < b.totalHits) {
        dummy.x += (idealPullX - dummy.x) * 0.08;
      }

      // Estrelas luminosas correndo pelo feixe
      if (state.tick % 2 === 0) {
        const sparkX = beamState.x + beamState.facing * (36 + Math.random() * 540);
        const sparkY = beamState.y + (Math.random() - 0.5) * b.halfHeight * 1.4;
        spawnParticle(state.tick % 4 === 0 ? 'star4' : 'petal', sparkX, sparkY, beamState.facing * 14, (Math.random() - 0.5) * 3, 12, 0, state.tick % 4 === 0 ? '#fff2b0' : '#f7c33c', 9);
      }

      if (hero.beamHitCooldown > 0) hero.beamHitCooldown--;
      if (hero.beamHitsDealt < b.totalHits && hero.beamHitCooldown <= 0) {
        // Verifica se o Biro está à frente (ou colado!) dentro da faixa vertical do feixe
        const dBox = dummy.hurtbox;
        const beamLeft = beamState.facing === 1 ? hero.x - 24 : -180;
        const beamRight = beamState.facing === 1 ? STAGE.width + 180 : hero.x + 24;
        projRect.x = beamLeft;
        projRect.y = beamState.y - b.halfHeight;
        projRect.w = beamRight - beamLeft;
        projRect.h = b.halfHeight * 2;

        if (rectsOverlap(projRect, dBox)) {
          hero.moveHitConnected = true;
          hero.beamHitsDealt++;
          hero.beamHitCooldown = b.hitInterval;
          const isFinalHit = hero.beamHitsDealt >= b.totalHits;

          registerHitOnDummy(
            {
              damage: isFinalHit ? b.finalDamage : b.damage,
              chip: b.chip,
              hitstun: b.hitstun,
              blockstun: b.blockstun,
              hitstop: isFinalHit ? 14 : 0,
              pushback: isFinalHit ? b.finalPushback : 0,
              pullToX: isFinalHit ? undefined : idealPullX,
              pullToY: isFinalHit ? undefined : Math.min(STAGE.floorY, hero.y - 4),
              launchY: isFinalHit ? b.launchY : 0,
              knockdown: isFinalHit,
              meterGain: 0,
              hitHeight: 'mid',
              isSuper: true,
              isBeamTick: !isFinalHit,
              isHyperFinish: isFinalHit,
              quietAudio: !isFinalHit && (hero.beamHitsDealt % 3 !== 1)
            },
            dummy.x - beamState.facing * 10,
            Math.max(dBox.y + 18, Math.min(dBox.y + dBox.h - 18, beamState.y + (Math.random() - 0.5) * 44)),
            isFinalHit ? hero.profile.rageFinish : hero.profile.rageBanner
          );

          if (isFinalHit) {
            state.hyperFinishTimer = 54;
            state.hyperBgTimer = Math.max(state.hyperBgTimer, 56);
          }
        }
      }
    } else {
      beamState.phase = 'retract';
      beamState.progress = Math.min(1, (hero.moveFrame - m.startup - m.active) / m.recovery);
    }
  } else {
    beamState.active = false;
    beamState.phase = 'off';
  }

  // Projéteis (Pool fixo)
  for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
    const p = projectiles[i];
    if (!p.active) continue;

    p.x += p.vx;
    p.y += p.vy;
    if (p.hitCooldown > 0) p.hitCooldown--;

    if (state.tick % 2 === 0) {
      spawnParticle('dot', p.x - p.facing * p.radius * 0.55, p.y + (Math.random() - 0.5) * p.radius, -p.facing * 1.6, 0, p.isSuper ? 10 : 6, 0, p.colorInner, 9);
    }

    projRect.x = p.x - p.radius;
    projRect.y = p.y - p.radius;
    projRect.w = p.radius * 2;
    projRect.h = p.radius * 2;

    if (p.hitCooldown <= 0 && rectsOverlap(projRect, dummy.hurtbox)) {
      hero.moveHitConnected = true;
      const isLastHyperHit = p.isSuper && p.hitsLeft === 1;
      registerHitOnDummy(
        {
          damage: p.damage,
          chip: p.chip,
          hitstun: p.hitstun,
          blockstun: p.blockstun,
          hitstop: isLastHyperHit ? 10 : p.hitstop,
          pushback: isLastHyperHit ? 14 : p.pushback,
          launchY: isLastHyperHit ? p.launchY : 0,
          knockdown: isLastHyperHit,
          meterGain: p.isSuper ? 0 : 8,
          hitHeight: 'mid',
          isProjectile: true,
          isSuper: p.isSuper,
          isHyperFinish: isLastHyperHit
        },
        p.x,
        p.y,
        isLastHyperHit ? hero.profile.rageFinish : p.isSuper ? 'MEGA RAGE!' : hero.profile.specialTag
      );

      if (isLastHyperHit) {
        state.hyperFinishTimer = 38;
        state.hyperBgTimer = Math.max(state.hyperBgTimer, 42);
      }

      p.hitsLeft--;
      p.hitCooldown = 4;
      if (p.hitsLeft <= 0) {
        p.active = false;
        continue;
      }
    }

    if (p.x < -90 || p.x > STAGE.width + 90 || p.y > STAGE.floorY + 30) {
      p.active = false;
    }
  }
}

// =========================================================
// LOOP PRINCIPAL COM VISIBILITY PAUSE (ZERO CONSUMO EM BACKGROUND)
// =========================================================
let rafId = null;
let lastTime = performance.now();
let accumulator = 0;
let fpsFrames = 0;
let fpsTimer = performance.now();

function loop(now) {
  rafId = requestAnimationFrame(loop);

  if (document.hidden) return;

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepSimulation();
      accumulator -= STEP;
    }
  } else {
    accumulator = 0;
  }

  renderer.render(state);

  fpsFrames++;
  if (now - fpsTimer >= 500) {
    state.fps = Math.round((fpsFrames * 1000) / (now - fpsTimer));
    fpsFrames = 0;
    fpsTimer = now;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.pauseBgm();
  } else {
    lastTime = performance.now();
    accumulator = 0;
    if (sound.ctx && sound.enabled) {
      sound.resumeBgm();
    }
  }
});

// Garante destravar AudioContext + BGM aleatória no primeiro toque/tecla em qualquer ponto da tela
const unlockOnFirstGesture = () => {
  if (sound.enabled) sound.unlock();
};
window.addEventListener('pointerdown', unlockOnFirstGesture, { passive: true });
window.addEventListener('keydown', unlockOnFirstGesture, { passive: true });

// =========================================================
// BARRA SUPERIOR, EDITOR DE HUD, ORIENTAÇÃO E PWA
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

let autoChainOn = false;
btnAutoChain.addEventListener('click', () => {
  sound.unlock();
  autoChainOn = !autoChainOn;
  input.setAutoChain(autoChainOn);
  btnAutoChain.classList.toggle('active', autoChainOn);
  btnAutoChain.setAttribute('aria-pressed', String(autoChainOn));
  sound.playToggle(autoChainOn);
});

if (btnRoundReset) {
  btnRoundReset.addEventListener('click', () => {
    sound.unlock();
    resetRound();
    sound.playUiConfirm();
  });
}

btnEditHud.addEventListener('click', () => {
  sound.unlock();
  if (hudEditor.editing) hudEditor.close();
  else hudEditor.open();
  sound.playToggle(hudEditor.editing);
});

btnHitbox.addEventListener('click', () => {
  sound.unlock();
  state.showHitboxes = !state.showHitboxes;
  btnHitbox.classList.toggle('active', state.showHitboxes);
  btnHitbox.setAttribute('aria-pressed', String(state.showHitboxes));
  sound.playToggle(state.showHitboxes);
});

// Controles independentes de Vibração: Tudo ON/OFF, só Direcional e só Botões (salvo em localStorage!)
function syncHapticsUI(pulsePreview = false) {
  const h = input.getHaptics();
  const anyOn = h.dpad || h.buttons;
  const allOn = h.dpad && h.buttons;

  if (vibrateModeLabel) {
    vibrateModeLabel.textContent = allOn ? 'TUDO' : h.buttons ? 'BOT' : h.dpad ? 'DIR' : 'OFF';
  }
  if (btnVibrate) {
    btnVibrate.classList.toggle('active', anyOn);
    btnVibrate.setAttribute('aria-pressed', String(anyOn));
  }
  if (btnVibAll) {
    btnVibAll.classList.toggle('active', allOn);
    btnVibAll.setAttribute('aria-pressed', String(allOn));
  }
  if (btnVibDpad) {
    btnVibDpad.classList.toggle('active', h.dpad);
    btnVibDpad.setAttribute('aria-pressed', String(h.dpad));
  }
  if (btnVibButtons) {
    btnVibButtons.classList.toggle('active', h.buttons);
    btnVibButtons.setAttribute('aria-pressed', String(h.buttons));
  }

  if (pulsePreview && anyOn && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(14); } catch (_) {}
  }
}

if (btnVibrate) {
  btnVibrate.addEventListener('click', () => {
    sound.unlock();
    const h = input.getHaptics();
    // Cicla: TUDO -> SÓ BOTÕES -> SÓ DIRECIONAL -> OFF -> TUDO
    if (h.dpad && h.buttons) input.setHaptics({ dpad: false, buttons: true });
    else if (!h.dpad && h.buttons) input.setHaptics({ dpad: true, buttons: false });
    else if (h.dpad && !h.buttons) input.setHaptics({ dpad: false, buttons: false });
    else input.setHaptics({ dpad: true, buttons: true });
    const next = input.getHaptics();
    sound.playToggle(next.dpad || next.buttons);
    syncHapticsUI(true);
  });
}

if (btnVibAll) {
  btnVibAll.addEventListener('click', () => {
    sound.unlock();
    const h = input.getHaptics();
    const nextAll = !(h.dpad && h.buttons);
    input.setHaptics({ dpad: nextAll, buttons: nextAll });
    sound.playToggle(nextAll);
    syncHapticsUI(nextAll);
  });
}

if (btnVibDpad) {
  btnVibDpad.addEventListener('click', () => {
    sound.unlock();
    const h = input.getHaptics();
    input.setHaptics({ dpad: !h.dpad });
    sound.playToggle(!h.dpad);
    syncHapticsUI(!h.dpad);
  });
}

if (btnVibButtons) {
  btnVibButtons.addEventListener('click', () => {
    sound.unlock();
    const h = input.getHaptics();
    input.setHaptics({ buttons: !h.buttons });
    sound.playToggle(!h.buttons);
    syncHapticsUI(!h.buttons);
  });
}

syncHapticsUI(false);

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
  } catch (_) {}
});

let portraitDismissed = false;
let resizeTimer = null;
function applyOrientationAndResize() {
  const isPortrait = window.innerHeight > window.innerWidth * 1.05;
  portraitGuard.hidden = !isPortrait || portraitDismissed;
  renderer.resize();
}

function scheduleResize() {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(applyOrientationAndResize, 120);
}

btnDismissPortrait.addEventListener('click', () => {
  portraitDismissed = true;
  portraitGuard.hidden = true;
  renderer.resize();
});

window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

applyOrientationAndResize();
rafId = requestAnimationFrame(loop);
