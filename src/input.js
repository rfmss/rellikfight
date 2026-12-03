// Rellik Fight v0.2 — Entrada Tátil Zero-Latência (D-pad SNES Háptico Throttled + 6 Botões / KOFAS + Defesa 2 Dedos + Teclado)

import { INPUT_BUFFER_FRAMES } from './constants.js';

const CARDINALS = new Set(['U', 'D', 'L', 'R']);
const DIAGONALS = new Set(['UL', 'UR', 'DL', 'DR']);

/**
 * Mapeamento angular calibrado para jogo de luta no polegar esquerdo (360°):
 * - Diagonais superiores UL e UR generosas (50° cada) para pular pra trás / pra frente sem falhar!
 * - Neutro Cima (U) focado (36°), Agachar (D) e Defesa (L/DL) firmes.
 */
export function resolveDpadDirection(dx, dy, width) {
  const dist = Math.hypot(dx, dy);
  if (dist < width * 0.11) return 'N';

  const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  if (deg >= 338 || deg < 22) return 'R';
  if (deg >= 22 && deg < 66) return 'DR';
  if (deg >= 66 && deg < 114) return 'D';
  if (deg >= 114 && deg < 158) return 'DL';
  if (deg >= 158 && deg < 202) return 'L';
  if (deg >= 202 && deg < 252) return 'UL';
  if (deg >= 252 && deg < 288) return 'U';
  return 'UR';
}

const HAPTICS_STORAGE_KEY = 'rellik_haptics_v1';

let lastVibrateTs = 0;
function safeVibrate(pattern) {
  const now = performance.now();
  if (now - lastVibrateTs < 24) return; // Evita enfileirar IPC do vibrador no Android
  lastVibrateTs = now;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch (_) {}
  }
}

export class InputController {
  constructor({ dpadZone, controlsLayer, arenaViewport, twoFingerBadge, sound, isEditing }) {
    this.dpadZone = dpadZone;
    this.controlsLayer = controlsLayer;
    this.arenaViewport = arenaViewport;
    this.twoFingerBadge = twoFingerBadge;
    this.sound = sound;
    this.isEditing = isEditing;

    this.preset = 'arcade'; // 'arcade' | 'kofas'
    this.autoChainToggle = false;
    this.haptics = this._loadHaptics();

    this.touchDir = 'N';
    this.dpadPointerId = null;
    this.dpadStartX = 0;
    this.dpadStartY = 0;
    this.dpadStartAt = 0;
    this.dpadSwipeFired = false;
    this.keys = new Set();

    // Detecção de Dash (duplo toque ou swipe) e Super Jump MvC (↓ -> ↑ ou giro no direcional)
    this.prevHorizDir = '';
    this.lastHorizTapDir = '';
    this.lastHorizTapAt = -1000;
    this.lastDashAt = -1000;
    this.prevWasUp = false;
    this.lastDownAt = -1000;
    this.superJumpQueuedUntil = 0;

    // Defesa com 2 dedos na área livre + botão DEF/ROLAR do preset KOFAS
    this.freePointers = new Map();
    this.twoFingerGuard = false;
    this.twoFingerCrouch = false;
    this.holdGuard = false;
    this.lkHoldTimer = null;

    // Input Buffer pré-alocado/enxuto
    this.buffer = [];

    this.dpadArms = {
      U: dpadZone.querySelector('[data-dir="U"]'),
      D: dpadZone.querySelector('[data-dir="D"]'),
      L: dpadZone.querySelector('[data-dir="L"]'),
      R: dpadZone.querySelector('[data-dir="R"]')
    };
    this.diagDots = {
      UL: dpadZone.querySelector('[data-diag="UL"]'),
      UR: dpadZone.querySelector('[data-diag="UR"]'),
      DL: dpadZone.querySelector('[data-diag="DL"]'),
      DR: dpadZone.querySelector('[data-diag="DR"]')
    };
    this.thumbDot = document.getElementById('dpad-thumb-dot');
    this.btnSuper = document.getElementById('btn-super');

    // Estado reutilizável (Zero-GC por frame!)
    this._stateObj = {
      dir: 'N',
      up: false,
      down: false,
      left: false,
      right: false,
      twoFingerGuard: false,
      twoFingerCrouch: false,
      holdGuard: false,
      autoChain: false
    };

    this._bindDpad();
    this._bindActionButtons();
    this._bindTwoFingerGuard();
    this._bindKeyboard();
  }

  _loadHaptics() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(HAPTICS_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          dpad: parsed.dpad !== false,
          buttons: parsed.buttons !== false
        };
      }
    } catch (_) {}
    return { dpad: true, buttons: true };
  }

  _saveHaptics() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(HAPTICS_STORAGE_KEY, JSON.stringify(this.haptics));
      }
    } catch (_) {}
  }

  setHaptics({ dpad, buttons }) {
    if (typeof dpad === 'boolean') this.haptics.dpad = dpad;
    if (typeof buttons === 'boolean') this.haptics.buttons = buttons;
    this._saveHaptics();
  }

  getHaptics() {
    return { dpad: this.haptics.dpad, buttons: this.haptics.buttons };
  }

  _vibrate(channel, pattern) {
    if (channel === 'dpad' && !this.haptics.dpad) return;
    if (channel === 'buttons' && !this.haptics.buttons) return;
    safeVibrate(pattern);
  }

  setPreset(preset) {
    this.preset = preset === 'kofas' ? 'kofas' : 'arcade';
    this.holdGuard = false;
  }

  setAutoChain(enabled) {
    this.autoChainToggle = Boolean(enabled);
  }

  updateSuperReadyUI(isReady) {
    if (this.btnSuper) {
      this.btnSuper.classList.toggle('super-ready', Boolean(isReady));
    }
  }

  enqueueAction(action, frame) {
    this.buffer.push({ action, frame });
    if (this.buffer.length > 8) this.buffer.shift();
  }

  consumeBufferedAction(currentFrame, predicate) {
    for (let i = this.buffer.length - 1; i >= 0; i--) {
      if (currentFrame - this.buffer[i].frame > INPUT_BUFFER_FRAMES) {
        this.buffer.splice(i, 1);
      }
    }
    for (let i = 0; i < this.buffer.length; i++) {
      if (predicate(this.buffer[i].action)) {
        const action = this.buffer[i].action;
        this.buffer.splice(i, 1);
        return action;
      }
    }
    return null;
  }

  peekDirection() {
    if (this.touchDir !== 'N') return this.touchDir;
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const v = up && !down ? 'U' : down && !up ? 'D' : '';
    const h = left && !right ? 'L' : right && !left ? 'R' : '';
    return (v + h) || 'N';
  }

  getState() {
    const dir = this.peekDirection();
    const keyGuard = this.keys.has('Space');
    const s = this._stateObj;
    s.dir = dir;
    s.up = dir.includes('U');
    s.down = dir.includes('D');
    s.left = dir.includes('L');
    s.right = dir.includes('R');
    s.twoFingerGuard = this.twoFingerGuard || keyGuard;
    s.twoFingerCrouch = this.twoFingerCrouch || (keyGuard && s.down);
    s.holdGuard = this.holdGuard;
    s.autoChain = this.autoChainToggle || this.preset === 'kofas';
    return s;
  }

  consumeSuperJump() {
    if (performance.now() <= this.superJumpQueuedUntil) {
      this.superJumpQueuedUntil = 0;
      return true;
    }
    return false;
  }

  _trackDirectionGestures(nextDir) {
    const now = performance.now();
    const hasDown = nextDir.includes('D');
    const hasUp = nextDir.includes('U');
    const horiz = nextDir.includes('R') ? 'R' : nextDir.includes('L') ? 'L' : '';

    // 1. Super Jump MvC: puxar/girar de baixo (D/DL/DR) para cima (U/UL/UR) em até 260ms
    if (hasDown) {
      this.lastDownAt = now;
    }
    if (hasUp && !this.prevWasUp && now - this.lastDownAt <= 260) {
      this.superJumpQueuedUntil = now + 200;
      this.lastDownAt = 0;
      this._vibrate('dpad', 16);
    }
    this.prevWasUp = hasUp;

    // 2. Dash por duplo toque pra frente ou pra trás (→ → ou ← ← em até 270ms)
    if (horiz && horiz !== this.prevHorizDir && !hasUp && !hasDown) {
      if (horiz === this.lastHorizTapDir && now - this.lastHorizTapAt <= 270 && now - this.lastDashAt > 200) {
        this._emit(horiz === 'R' ? 'DASH_R' : 'DASH_L');
        this.lastDashAt = now;
        this.lastHorizTapAt = 0;
        this.lastHorizTapDir = '';
        this._vibrate('dpad', 14);
      } else {
        this.lastHorizTapDir = horiz;
        this.lastHorizTapAt = now;
      }
    }
    this.prevHorizDir = horiz;
  }

  _bindDpad() {
    const updateFromPointer = (e) => {
      const rect = this.dpadZone.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const maxR = rect.width * 0.44;
      const dist = Math.hypot(dx, dy);

      const clampedR = Math.min(dist, maxR * 0.34);
      const angle = Math.atan2(dy, dx);
      if (this.thumbDot) {
        const tx = dist > 4 ? Math.cos(angle) * clampedR : 0;
        const ty = dist > 4 ? Math.sin(angle) * clampedR : 0;
        this.thumbDot.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
        this.thumbDot.classList.toggle('active', dist > rect.width * 0.11);
      }

      if (dist < rect.width * 0.11) {
        this._setTouchDir('N');
        return;
      }

      const dir = resolveDpadDirection(dx, dy, rect.width);
      this._setTouchDir(dir);
    };

    this.dpadZone.addEventListener('pointerdown', (e) => {
      if (this.isEditing()) return;
      e.preventDefault();
      e.stopPropagation();
      this.sound.unlock();
      if (this.dpadPointerId !== null) return;
      this.dpadPointerId = e.pointerId;
      this.dpadStartX = e.clientX;
      this.dpadStartY = e.clientY;
      this.dpadStartAt = performance.now();
      this.dpadSwipeFired = false;
      this.dpadZone.setPointerCapture(e.pointerId);
      updateFromPointer(e);
    });

    this.dpadZone.addEventListener('pointermove', (e) => {
      if (this.isEditing() || e.pointerId !== this.dpadPointerId) return;
      e.preventDefault();
      updateFromPointer(e);

      // Deslizar rápido o dedo (swipe) no D-pad dispara Dash APENAS em movimento puramente horizontal
      // que termina claramente no lado correspondente do D-pad (nunca ao subir de L -> UL para pular pra trás!)
      if (!this.dpadSwipeFired && (this.touchDir === 'R' || this.touchDir === 'L')) {
        const dt = performance.now() - this.dpadStartAt;
        const dx = e.clientX - this.dpadStartX;
        const dy = e.clientY - this.dpadStartY;
        const rect = this.dpadZone.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const threshold = Math.max(38, rect.width * 0.36);
        const horizontalClean = Math.abs(dy) < Math.abs(dx) * 0.42 && dy > -18;
        const matchesSide =
          (dx > 0 && this.touchDir === 'R' && e.clientX > cx + rect.width * 0.16) ||
          (dx < 0 && this.touchDir === 'L' && e.clientX < cx - rect.width * 0.16);

        if (dt <= 165 && Math.abs(dx) >= threshold && horizontalClean && matchesSide) {
          const now = performance.now();
          if (now - this.lastDashAt > 240) {
            this.dpadSwipeFired = true;
            this.lastDashAt = now;
            this._emit(dx > 0 ? 'DASH_R' : 'DASH_L');
            this._vibrate('dpad', 14);
          }
        }
      }
    });

    const releaseDpad = (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      this.dpadPointerId = null;
      if (this.thumbDot) {
        this.thumbDot.style.transform = 'translate(0px, 0px)';
        this.thumbDot.classList.remove('active');
      }
      this._setTouchDir('N');
    };

    this.dpadZone.addEventListener('pointerup', releaseDpad);
    this.dpadZone.addEventListener('pointercancel', releaseDpad);
    this.dpadZone.addEventListener('lostpointercapture', releaseDpad);
  }

  _setTouchDir(nextDir) {
    if (nextDir === this.touchDir) return;
    this.touchDir = nextDir;
    this._trackDirectionGestures(nextDir);

    if (CARDINALS.has(nextDir)) {
      this._vibrate('dpad', 20);
    } else if (DIAGONALS.has(nextDir)) {
      this._vibrate('dpad', 8);
    }

    this.dpadArms.U.classList.toggle('active', nextDir.includes('U'));
    this.dpadArms.D.classList.toggle('active', nextDir.includes('D'));
    this.dpadArms.L.classList.toggle('active', nextDir.includes('L'));
    this.dpadArms.R.classList.toggle('active', nextDir.includes('R'));

    Object.keys(this.diagDots).forEach((key) => {
      this.diagDots[key].classList.toggle('active', nextDir === key);
    });
  }

  _bindActionButtons() {
    const buttons = this.controlsLayer.querySelectorAll('.fight-btn');

    buttons.forEach((btn) => {
      const action = btn.dataset.action;
      const activePointers = new Set();

      btn.addEventListener('pointerdown', (e) => {
        if (this.isEditing()) return;
        e.preventDefault();
        e.stopPropagation();
        this.sound.unlock();
        activePointers.add(e.pointerId);
        btn.classList.add('pressed');

        // No preset KOF ALLSTAR, o botão LK vira DEF/ROLAR (toque = Rolamento KOF, segurar = Guarda!)
        if (action === 'LK' && this.preset === 'kofas') {
          this.holdGuard = true;
          this.lkHoldTimer = window.setTimeout(() => {
            this.lkHoldTimer = null;
          }, 150);
          this._vibrate('buttons', 10);
          return;
        }

        // Todos os botões (inclusive SUPER!) com LATÊNCIA ZERO no pointerdown!
        this._emit(action);
        this._vibrate('buttons', action === 'SUPER' ? 28 : 10);
      });

      const releaseBtn = (e) => {
        if (e && e.pointerId !== undefined) {
          activePointers.delete(e.pointerId);
        } else {
          activePointers.clear();
        }
        if (activePointers.size === 0) {
          btn.classList.remove('pressed');
        }
        if (action === 'LK' && this.preset === 'kofas') {
          this.holdGuard = false;
          if (this.lkHoldTimer !== null) {
            window.clearTimeout(this.lkHoldTimer);
            this.lkHoldTimer = null;
            this._emit('ROLL');
          }
        }
      };

      btn.addEventListener('pointerup', releaseBtn);
      btn.addEventListener('pointercancel', releaseBtn);
      btn.addEventListener('pointerleave', (e) => {
        if (activePointers.has(e.pointerId)) releaseBtn(e);
      });
    });
  }

  _bindTwoFingerGuard() {
    const isInsideUI = (target) => {
      if (!target || !target.closest) return false;
      return Boolean(
        target.closest('.hud-control') ||
        target.closest('.top-utility-bar') ||
        target.closest('.hud-editor-panel') ||
        target.closest('.portrait-guard')
      );
    };

    const recalc = () => {
      const count = this.freePointers.size;
      const wasActive = this.twoFingerGuard;
      this.twoFingerGuard = !this.isEditing() && count >= 2;

      if (this.twoFingerGuard) {
        let sumY = 0;
        let sumDy = 0;
        this.freePointers.forEach((p) => {
          sumY += p.y;
          sumDy += p.y - p.startY;
        });
        const avgY = sumY / count;
        const avgDy = sumDy / count;
        const rect = this.arenaViewport.getBoundingClientRect();
        this.twoFingerCrouch = avgDy > 22 || avgY > rect.top + rect.height * 0.62;
        if (!wasActive) this._vibrate('buttons', 12);
      } else {
        this.twoFingerCrouch = false;
      }

      if (this.twoFingerBadge) {
        this.twoFingerBadge.classList.toggle('active', this.twoFingerGuard);
        this.twoFingerBadge.textContent = this.twoFingerCrouch
          ? 'DEFESA 2 DEDOS (AGACHADA)'
          : 'DEFESA 2 DEDOS';
      }
    };

    window.addEventListener('pointerdown', (e) => {
      if (this.isEditing() || isInsideUI(e.target)) return;
      this.sound.unlock();
      this.freePointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        startAt: performance.now(),
        swiped: false
      });
      recalc();
    });

    window.addEventListener('pointermove', (e) => {
      const entry = this.freePointers.get(e.pointerId);
      if (!entry) return;
      entry.x = e.clientX;
      entry.y = e.clientY;

      // Swipe rápido com 1 dedo livre na arena também dispara Dash!
      if (!entry.swiped && this.freePointers.size === 1) {
        const dt = performance.now() - entry.startAt;
        const dx = entry.x - entry.startX;
        const dy = entry.y - entry.startY;
        if (dt <= 220 && Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          const now = performance.now();
          if (now - this.lastDashAt > 220) {
            entry.swiped = true;
            this.lastDashAt = now;
            this._emit(dx > 0 ? 'DASH_R' : 'DASH_L');
            this._vibrate('dpad', 14);
          }
        }
      }

      recalc();
    });

    const removeFree = (e) => {
      if (!this.freePointers.has(e.pointerId)) return;
      this.freePointers.delete(e.pointerId);
      recalc();
    };

    window.addEventListener('pointerup', removeFree);
    window.addEventListener('pointercancel', removeFree);
  }

  _bindKeyboard() {
    const keyMap = {
      KeyU: 'LP',
      KeyI: 'HP',
      KeyO: 'SP',
      KeyJ: 'LK',
      KeyK: 'HK',
      KeyL: 'SUPER',
      KeyP: 'SUPER',
      ShiftLeft: 'ROLL',
      ShiftRight: 'ROLL'
    };

    window.addEventListener('keydown', (e) => {
      if (e.repeat || this.isEditing()) return;
      this.sound.unlock();
      this.keys.add(e.code);
      this._trackDirectionGestures(this.peekDirection());
      const mapped = keyMap[e.code];
      if (mapped) this._emit(mapped);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this._trackDirectionGestures(this.peekDirection());
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.freePointers.clear();
      this.twoFingerGuard = false;
      this.twoFingerCrouch = false;
      this.holdGuard = false;
      this._setTouchDir('N');
    });
  }

  _emit(action) {
    if (this.onAction) this.onAction(action);
  }
}
