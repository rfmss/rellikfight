// Rellik Fight — Controle Mobile (D-pad SNES Háptico + 6 Botões + Deslize SP->Coringa + Defesa 2 Dedos) + Teclado

import { INPUT_BUFFER_FRAMES } from './constants.js';

const CARDINALS = new Set(['U', 'D', 'L', 'R']);
const DIAGONALS = new Set(['UL', 'UR', 'DL', 'DR']);

function safeVibrate(pattern) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch (_) {
      // Alguns navegadores ignoram sem permissão
    }
  }
}

export class InputController {
  constructor({ dpadZone, actionCluster, arenaViewport, twoFingerBadge, sound, getSuperReady, onAutoComboChange }) {
    this.dpadZone = dpadZone;
    this.actionCluster = actionCluster;
    this.arenaViewport = arenaViewport;
    this.twoFingerBadge = twoFingerBadge;
    this.sound = sound;
    this.getSuperReady = getSuperReady;
    this.onAutoComboChange = onAutoComboChange;

    // Estado direcional combinado (Touch + Teclado)
    this.touchDir = 'N';
    this.dpadPointerId = null;
    this.keys = new Set();

    // Defesa com 2 dedos fora dos controles
    this.freePointers = new Map();
    this.twoFingerGuard = false;
    this.twoFingerCrouch = false;

    // Estado do botão Coringa (Auto-Combo)
    this.autoCombo = false;

    // Controle do gesto SP (Hadouken) -> deslize para baixo -> Coringa (SUPER)
    this.spSlide = null;

    // Fila de eventos de ação com Input Buffer (expira após INPUT_BUFFER_FRAMES)
    this.buffer = [];

    // Referências visuais do D-pad e botões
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
    this.btnSp = document.getElementById('btn-sp');
    this.btnWild = document.getElementById('btn-wild');
    this.wildSub = document.getElementById('wild-sub');

    this._bindDpad();
    this._bindActionButtons();
    this._bindTwoFingerGuard();
    this._bindKeyboard();
  }

  enqueueAction(action, frame) {
    this.buffer.push({ action, frame });
    if (this.buffer.length > 8) this.buffer.shift();
  }

  consumeBufferedAction(currentFrame, predicate) {
    // Limpa entradas expiradas
    this.buffer = this.buffer.filter((item) => currentFrame - item.frame <= INPUT_BUFFER_FRAMES);
    for (let i = 0; i < this.buffer.length; i++) {
      if (predicate(this.buffer[i].action)) {
        const [item] = this.buffer.splice(i, 1);
        return item.action;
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
    return {
      dir,
      up: dir.includes('U'),
      down: dir.includes('D'),
      left: dir.includes('L'),
      right: dir.includes('R'),
      twoFingerGuard: this.twoFingerGuard || keyGuard,
      twoFingerCrouch: this.twoFingerCrouch || (keyGuard && dir.includes('D')),
      autoCombo: this.autoCombo
    };
  }

  setAutoCombo(next) {
    this.autoCombo = Boolean(next);
    this.btnWild.classList.toggle('auto-on', this.autoCombo);
    this.btnWild.setAttribute('aria-pressed', String(this.autoCombo));
    this.wildSub.textContent = this.autoCombo ? 'AUTO ON' : 'AUTO';
    this.sound.playToggle(this.autoCombo);
    if (this.onAutoComboChange) this.onAutoComboChange(this.autoCombo);
  }

  updateSuperReadyUI(isReady) {
    this.actionCluster.classList.toggle('super-ready', Boolean(isReady));
  }

  // =========================================================
  // 1. D-PAD SNES COM VIBRAÇÃO DIFERENCIADA (20ms vs 7ms)
  // =========================================================
  _bindDpad() {
    const updateFromPointer = (e) => {
      const rect = this.dpadZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const maxR = rect.width * 0.44;
      const dist = Math.hypot(dx, dy);

      // Move o indicador central acompanhando suavemente o polegar
      const clampedR = Math.min(dist, maxR * 0.36);
      const angle = Math.atan2(dy, dx);
      if (this.thumbDot) {
        const tx = dist > 4 ? Math.cos(angle) * clampedR : 0;
        const ty = dist > 4 ? Math.sin(angle) * clampedR : 0;
        this.thumbDot.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
        this.thumbDot.classList.toggle('active', dist > rect.width * 0.11);
      }

      // Zona morta central para neutro firme
      if (dist < rect.width * 0.11) {
        this._setTouchDir('N');
        return;
      }

      // Quantização em 8 direções com viés leve nos 4 cardeais (segurança estilo SNES)
      const deg = ((angle * 180) / Math.PI + 360) % 360;
      let dir = 'N';
      if (deg >= 334 || deg < 26) dir = 'R';
      else if (deg >= 26 && deg < 64) dir = 'DR';
      else if (deg >= 64 && deg < 116) dir = 'D';
      else if (deg >= 116 && deg < 154) dir = 'DL';
      else if (deg >= 154 && deg < 206) dir = 'L';
      else if (deg >= 206 && deg < 244) dir = 'UL';
      else if (deg >= 244 && deg < 296) dir = 'U';
      else dir = 'UR';

      this._setTouchDir(dir);
    };

    this.dpadZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.sound.unlock();
      if (this.dpadPointerId !== null) return;
      this.dpadPointerId = e.pointerId;
      this.dpadZone.setPointerCapture(e.pointerId);
      updateFromPointer(e);
    });

    this.dpadZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      e.preventDefault();
      updateFromPointer(e);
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

    // Vibração háptica diferenciada: forte nos cardeais, bem suave nas diagonais
    if (CARDINALS.has(nextDir)) {
      safeVibrate(20);
    } else if (DIAGONALS.has(nextDir)) {
      safeVibrate(7);
    }

    // Atualiza visual do D-pad SNES
    this.dpadArms.U.classList.toggle('active', nextDir.includes('U'));
    this.dpadArms.D.classList.toggle('active', nextDir.includes('D'));
    this.dpadArms.L.classList.toggle('active', nextDir.includes('L'));
    this.dpadArms.R.classList.toggle('active', nextDir.includes('R'));

    Object.keys(this.diagDots).forEach((key) => {
      this.diagDots[key].classList.toggle('active', nextDir === key);
    });
  }

  // =========================================================
  // 2. SEIS BOTÕES À DIREITA + DESLIZE SP -> CORINGA (SUPER)
  // =========================================================
  _bindActionButtons() {
    const buttons = this.actionCluster.querySelectorAll('.fight-btn');

    buttons.forEach((btn) => {
      const action = btn.dataset.action;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.sound.unlock();
        btn.classList.add('pressed');

        // Golpes normais: latência ZERO no pointerdown
        if (action === 'LP' || action === 'HP' || action === 'LK' || action === 'HK') {
          this._emit(action);
          safeVibrate(10);
          return;
        }

        // Coringa (toque direto): alterna Auto-Combo
        if (action === 'WILD') {
          this.setAutoCombo(!this.autoCombo);
          safeVibrate(14);
          return;
        }

        // Especial (SP / Hadouken) com detecção de deslize vertical até Coringa para SUPER
        if (action === 'SP') {
          btn.setPointerCapture(e.pointerId);
          const superReady = this.getSuperReady();

          if (!superReady) {
            // Barra ainda não está cheia: Hadouken sai instantâneo (0ms atraso)
            this._emit('SP');
            safeVibrate(14);
            return;
          }

          // Barra cheia: inicia micro-janela de 90ms para distinguir Hadouken vs Deslize SUPER
          this.actionCluster.classList.add('super-dragging');
          const timer = window.setTimeout(() => {
            if (this.spSlide && !this.spSlide.resolved) {
              this.spSlide.resolved = true;
              this.actionCluster.classList.remove('super-dragging');
              this._emit('SP');
              safeVibrate(14);
            }
          }, 92);

          this.spSlide = {
            pointerId: e.pointerId,
            startY: e.clientY,
            timer,
            resolved: false
          };
        }
      });

      if (action === 'SP') {
        btn.addEventListener('pointermove', (e) => {
          if (!this.spSlide || e.pointerId !== this.spSlide.pointerId || this.spSlide.resolved) return;
          const dy = e.clientY - this.spSlide.startY;
          const wildRect = this.btnWild.getBoundingClientRect();
          const insideWild =
            e.clientX >= wildRect.left - 18 &&
            e.clientX <= wildRect.right + 18 &&
            e.clientY >= wildRect.top - 10 &&
            e.clientY <= wildRect.bottom + 24;

          if (dy >= 24 || insideWild) {
            window.clearTimeout(this.spSlide.timer);
            this.spSlide.resolved = true;
            this.actionCluster.classList.remove('super-dragging');
            this.btnWild.classList.add('pressed');
            window.setTimeout(() => this.btnWild.classList.remove('pressed'), 130);
            this._emit('SUPER');
            safeVibrate([16, 22, 34]);
          }
        });
      }

      const clearPressed = (e) => {
        btn.classList.remove('pressed');
        if (action === 'SP' && this.spSlide && e.pointerId === this.spSlide.pointerId) {
          window.clearTimeout(this.spSlide.timer);
          if (!this.spSlide.resolved) {
            this.spSlide.resolved = true;
            this._emit('SP');
            safeVibrate(14);
          }
          this.actionCluster.classList.remove('super-dragging');
          this.spSlide = null;
        }
      };

      btn.addEventListener('pointerup', clearPressed);
      btn.addEventListener('pointercancel', clearPressed);
    });
  }

  // =========================================================
  // 3. DEFESA HÍBRIDA COM 2 DEDOS NA ÁREA LIVRE DA ARENA
  // =========================================================
  _bindTwoFingerGuard() {
    const isInsideControls = (target) => {
      if (!target || !target.closest) return false;
      return Boolean(
        target.closest('#dpad-zone') ||
        target.closest('#action-cluster') ||
        target.closest('.top-utility-bar') ||
        target.closest('.portrait-guard')
      );
    };

    const recalcTwoFinger = () => {
      const count = this.freePointers.size;
      const wasActive = this.twoFingerGuard;
      this.twoFingerGuard = count >= 2;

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
        if (!wasActive) safeVibrate(12);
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
      if (isInsideControls(e.target)) return;
      this.sound.unlock();
      this.freePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startY: e.clientY });
      recalcTwoFinger();
    });

    window.addEventListener('pointermove', (e) => {
      const entry = this.freePointers.get(e.pointerId);
      if (!entry) return;
      entry.x = e.clientX;
      entry.y = e.clientY;
      recalcTwoFinger();
    });

    const removeFree = (e) => {
      if (!this.freePointers.has(e.pointerId)) return;
      this.freePointers.delete(e.pointerId);
      recalcTwoFinger();
    };

    window.addEventListener('pointerup', removeFree);
    window.addEventListener('pointercancel', removeFree);
  }

  // =========================================================
  // 4. SUPORTE A TECLADO (PC / TABLET COM TECLADO FÍSICO)
  // =========================================================
  _bindKeyboard() {
    const keyMap = {
      KeyU: 'LP',
      KeyI: 'HP',
      KeyO: 'SP',
      KeyJ: 'LK',
      KeyK: 'HK',
      KeyP: 'SUPER'
    };

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.sound.unlock();
      this.keys.add(e.code);

      if (e.code === 'KeyL') {
        this.setAutoCombo(!this.autoCombo);
        return;
      }

      const mapped = keyMap[e.code];
      if (mapped) {
        this._emit(mapped);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.freePointers.clear();
      this.twoFingerGuard = false;
      this.twoFingerCrouch = false;
      this._setTouchDir('N');
    });
  }

  _emit(action) {
    if (this.onAction) {
      this.onAction(action);
    }
  }
}
