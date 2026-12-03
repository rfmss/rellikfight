// Rellik Fight v0.2 — Máquina de Estados Zero-GC, Combos MvC2 (LP->MP, LK->MK), Launcher + Air Rave e Rolamento KOF

import { MOVES, STAGE } from './constants.js';

export class Fighter {
  constructor({ id, name, x, facing, isDummy = false }) {
    this.id = id;
    this.name = name;
    this.isDummy = isDummy;

    this.x = x;
    this.y = STAGE.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;

    this.maxHp = 1000;
    this.hp = 1000;
    this.displayHp = 1000;
    this.superMeter = isDummy ? 0 : 100;

    this.state = 'IDLE'; // IDLE | WALK | CROUCH | JUMP | DASH | ROLL | ATTACK | HITSTUN | BLOCKSTUN | KNOCKDOWN
    this.stateFrame = 0;
    this.stunFrames = 0;
    this.crouching = false;

    // Ataque atual
    this.currentMove = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHitConnected = false;
    this.projectileSpawned = false;
    this.beamHitsDealt = 0;
    this.beamHitCooldown = 0;
    this.canSuperJumpCancel = false;
    this.isSuperJumping = false;
    this.pendingGroundBounce = false;
    this.airAttacksUsed = 0;
    this.airFloatCount = 0;

    // Dash pra frente / Backdash (com inércia e afterimage)
    this.dashFrames = 0;
    this.dashDir = 1;
    this.dashForward = true;

    // Rolamento KOF (rastro fantasma pré-alocado, zero-GC)
    this.rollFrames = 0;
    this.rollDir = 1;
    this.afterimages = [
      { active: false, x: 0, y: 0, facing: 1, alpha: 0 },
      { active: false, x: 0, y: 0, facing: 1, alpha: 0 },
      { active: false, x: 0, y: 0, facing: 1, alpha: 0 },
      { active: false, x: 0, y: 0, facing: 1, alpha: 0 }
    ];
    this.afterimageCursor = 0;

    // Squash & Stretch
    this.scaleX = 1;
    this.scaleY = 1;
    this.hitFlash = 0;
    this.guardActive = false;
    this.guardCrouching = false;
    this.twoFingerGuard = false;

    // Dummy training state
    this.dummyMode = 'MISTO';
    this.dummyBlockTimer = 0;
    this.dummyCrouchBlock = false;
    this.regenDelay = 0;

    // Retângulos pré-alocados (ZERO alocação de memória por frame!)
    this._hurtbox = { x: 0, y: 0, w: 62, h: 146 };
    this._pushbox = { x: 0, y: 0, w: 56, h: 120 };
    this._activeHitbox = { x: 0, y: 0, w: 0, h: 0 };
  }

  get grounded() {
    return this.y >= STAGE.floorY - 0.5;
  }

  get hurtbox() {
    const h = this.crouching ? 96 : this.state === 'KNOCKDOWN' ? 52 : 146;
    const w = this.state === 'KNOCKDOWN' ? 92 : 62;
    this._hurtbox.x = this.x - w * 0.5;
    this._hurtbox.y = this.y - h;
    this._hurtbox.w = w;
    this._hurtbox.h = h;
    return this._hurtbox;
  }

  get pushbox() {
    this._pushbox.x = this.x - 28;
    this._pushbox.y = this.y - 120;
    this._pushbox.w = 56;
    this._pushbox.h = 120;
    return this._pushbox;
  }

  getActiveHitbox() {
    if (this.state !== 'ATTACK' || !this.currentMove || !this.currentMove.hitbox) return null;
    const m = this.currentMove;
    const inActive = this.moveFrame >= m.startup && this.moveFrame < m.startup + m.active;
    if (!inActive || this.moveHasHit) return null;

    const hb = m.hitbox;
    this._activeHitbox.x = this.facing === 1 ? this.x + hb.x : this.x - hb.x - hb.w;
    this._activeHitbox.y = this.y + hb.y;
    this._activeHitbox.w = hb.w;
    this._activeHitbox.h = hb.h;
    return this._activeHitbox;
  }

  triggerSquash(sx, sy) {
    this.scaleX = sx;
    this.scaleY = sy;
  }

  pushAfterimage() {
    const slot = this.afterimages[this.afterimageCursor];
    slot.active = true;
    slot.x = this.x;
    slot.y = this.y;
    slot.facing = this.facing;
    slot.alpha = 0.52;
    this.afterimageCursor = (this.afterimageCursor + 1) % this.afterimages.length;
  }

  updateAfterimages() {
    for (let i = 0; i < this.afterimages.length; i++) {
      const a = this.afterimages[i];
      if (!a.active) continue;
      a.alpha -= 0.055;
      if (a.alpha <= 0.02) a.active = false;
    }
  }

  faceOpponent(opponent) {
    if (
      this.state === 'ATTACK' ||
      this.state === 'DASH' ||
      this.state === 'ROLL' ||
      this.state === 'HITSTUN' ||
      this.state === 'BLOCKSTUN' ||
      this.state === 'KNOCKDOWN'
    ) {
      return;
    }
    if (Math.abs(opponent.x - this.x) > 8) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }

  /**
   * Resolução de golpes estilo Marvel vs. Capcom 2 + KOF Allstar:
   * - LP 1º toque -> Soco Fraco | 2º toque em combo -> Soco Médio (MP)
   * - LK 1º toque -> Chute Fraco | 2º toque em combo -> Chute Médio (MK)
   * - ↓ + HP (ou HK) -> LAUNCHER que sobe o dummy lá pro céu!
   * - No ar: AIR_LP -> AIR_MP -> AIR_LK -> AIR_MK -> AIR_HP/HK (Air Slam com quique!)
   * - No modo KOF ALLSTAR (ou AUTO ligado): botão ATK encadeia automaticamente toda a Magic Series até o Launcher!
   */
  resolveMove(action, inputState) {
    if (action === 'SUPER') {
      return this.superMeter >= 100 ? MOVES.SUPER : null;
    }

    if (action === 'ROLL' || action === 'DASH_L' || action === 'DASH_R') {
      return null; // Tratados separadamente como movimentos de esquiva/dash
    }

    if (action === 'SP') {
      return this.grounded ? MOVES.SP : MOVES.AIR_SP;
    }

    const inCombo = this.state === 'ATTACK' && this.currentMove && this.moveHitConnected;
    const prevId = inCombo ? this.currentMove.id : '';

    // === COMBATE NO AR (AIR RAVE!) ===
    if (!this.grounded) {
      if (inputState.autoChain && action === 'LP') {
        if (prevId === 'AIR_LP') return MOVES.AIR_MP;
        if (prevId === 'AIR_MP') return MOVES.AIR_LK;
        if (prevId === 'AIR_LK') return MOVES.AIR_MK;
        if (prevId === 'AIR_MK') return MOVES.AIR_HK;
        return MOVES.AIR_LP;
      }

      if (action === 'LP') {
        return prevId === 'AIR_LP' ? MOVES.AIR_MP : MOVES.AIR_LP;
      }
      if (action === 'LK') {
        return prevId === 'AIR_LK' ? MOVES.AIR_MK : MOVES.AIR_LK;
      }
      if (action === 'HP') return MOVES.AIR_HP;
      if (action === 'HK') return MOVES.AIR_HK;
      return MOVES.AIR_LP;
    }

    // === CADEIA RÍTMICA KOF ALLSTAR / AUTO (botão grande ATK) ===
    if (inputState.autoChain && action === 'LP') {
      if (prevId === 'LP' || prevId === 'CROUCH_LP') return MOVES.MP;
      if (prevId === 'MP') return MOVES.LK;
      if (prevId === 'LK' || prevId === 'CROUCH_LK') return MOVES.MK;
      if (prevId === 'MK') return MOVES.HP;
      if (prevId === 'HP') return MOVES.LAUNCHER;
      return MOVES.LP;
    }

    // === MvC2 PURO: 2º TOQUE DE LP VIRA SOCO MÉDIO (MP), 2º TOQUE DE LK VIRA CHUTE MÉDIO (MK)! ===
    if (action === 'LP') {
      if (prevId === 'LP' || prevId === 'CROUCH_LP') return MOVES.MP;
      return inputState.down ? MOVES.CROUCH_LP : MOVES.LP;
    }

    if (action === 'LK') {
      if (prevId === 'LK' || prevId === 'CROUCH_LK') return MOVES.MK;
      return inputState.down ? MOVES.CROUCH_LK : MOVES.LK;
    }

    if (action === 'HP') {
      return inputState.down ? MOVES.LAUNCHER : MOVES.HP;
    }

    if (action === 'HK') {
      return inputState.down ? MOVES.CROUCH_HK : MOVES.HK;
    }

    return MOVES[action] || null;
  }

  canStartMove(move) {
    if (!move) return false;
    if (
      this.state === 'IDLE' ||
      this.state === 'WALK' ||
      this.state === 'CROUCH' ||
      (this.state === 'DASH' && this.dashForward && this.stateFrame >= 3)
    ) {
      return true;
    }
    // No ar: permite 1 entrada (jump-in) limpa sem "fap-fap" infinito no vazio!
    // (Continuação de Air Rave segue via cancelamento ao acertar abaixo!)
    if (this.state === 'JUMP') {
      return this.airAttacksUsed === 0 || move.id === 'SUPER';
    }
    if (this.state === 'ATTACK' && this.currentMove && this.moveHitConnected) {
      if (move.id === this.currentMove.id && this.moveFrame < this.currentMove.startup + this.currentMove.active) {
        return false;
      }
      const cancels = this.currentMove.cancelInto;
      return cancels ? cancels.includes(move.id) : false;
    }
    return false;
  }

  startDash(dirX, callbacks) {
    this.state = 'DASH';
    this.stateFrame = 0;
    this.currentMove = null;
    this.crouching = false;
    this.dashDir = dirX;
    this.dashForward = dirX === this.facing;
    this.dashFrames = this.dashForward ? 12 : 11;
    this.vx = dirX * (this.dashForward ? STAGE.dashForwardSpeed : STAGE.dashBackSpeed);
    if (!this.dashForward) {
      // Backdash com pequeno salto rasante evasivo estilo arcade!
      this.vy = -4.2;
    }
    this.triggerSquash(1.28, 0.78);
    this.pushAfterimage();
    if (callbacks.onDash) callbacks.onDash(this, this.dashForward);
  }

  startSuperJump(opponent, callbacks, inp) {
    this.state = 'JUMP';
    this.currentMove = null;
    this.canSuperJumpCancel = false;
    this.isSuperJumping = true;
    this.crouching = false;
    this.stateFrame = 0;
    this.airAttacksUsed = 0;
    this.airFloatCount = 0;
    this.vy = STAGE.superJumpVelocity;

    // Se o oponente estiver no alto, acompanha horizontalmente estilo MvC2 Air Rave;
    // caso contrário, segue a direção que o jogador está segurando!
    if (opponent.y < STAGE.floorY - 65) {
      const dx = opponent.x - this.x;
      this.vx = Math.max(-7.5, Math.min(7.5, dx * 0.055));
    } else if (inp && (inp.right || inp.left)) {
      this.vx = (inp.right ? 1 : -1) * (STAGE.jumpHorizontalSpeed * 1.25);
    } else {
      this.vx = 0;
    }
    this.triggerSquash(0.72, 1.34);
    this.pushAfterimage();
    callbacks.onSuperJump(this);
  }

  startRoll(dirX, callbacks) {
    this.state = 'ROLL';
    this.stateFrame = 0;
    this.rollFrames = 16;
    this.rollDir = dirX !== 0 ? dirX : this.facing;
    this.crouching = true;
    this.vx = this.rollDir * STAGE.rollSpeed;
    this.triggerSquash(1.25, 0.78);
    this.pushAfterimage();
    if (callbacks.onDash) callbacks.onDash(this, this.rollDir === this.facing);
  }

  startMove(move, callbacks) {
    this.state = 'ATTACK';
    this.stateFrame = 0;
    this.currentMove = move;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHitConnected = false;
    this.projectileSpawned = false;
    this.beamHitsDealt = 0;
    this.beamHitCooldown = 0;
    this.canSuperJumpCancel = false;
    this.crouching = move.id.startsWith('CROUCH_');

    if (move.meterCost) {
      this.superMeter = Math.max(0, this.superMeter - move.meterCost);
    }

    if (move.lunge) {
      this.vx = this.facing * move.lunge;
    } else if (this.grounded) {
      this.vx *= 0.35;
    }

    // No ar, NÃO sobe automaticamente no whiff (evita "fap-fap" infinito flutuando!):
    // o herói cai normalmente pela gravidade para fazer jump-in combo, e só flutua
    // ao CONECTAR golpes em um oponente que também está no ar (Air Rave)!
    if (!this.grounded) {
      this.airAttacksUsed++;
      if (move.id === 'AIR_SP' && this.airFloatCount === 0) {
        this.vy = Math.min(this.vy, -3.2);
        this.airFloatCount++;
      }
    }

    this.triggerSquash(1.16, 0.88);

    if (move.id === 'SUPER') {
      // No ar, pausa a queda para o Mega Optic Blast varrer a tela estiloso!
      if (!this.grounded) {
        this.vy = 0;
        this.vx = 0;
      }
      callbacks.onSuperStart(this, move);
    } else if (move.id === 'SP' || move.id === 'AIR_SP') {
      callbacks.onWhiff('special', this);
    } else if (move.isLauncher || move.damage >= 80 || move.id === 'CROUCH_HK') {
      callbacks.onWhiff('heavy', this);
    } else if (move.damage >= 48) {
      callbacks.onWhiff('medium', this);
    } else {
      callbacks.onWhiff('light', this);
    }
  }

  updateHero(input, opponent, currentFrame, callbacks) {
    this.stateFrame++;
    this.hitFlash = Math.max(0, this.hitFlash - 1);
    this.scaleX += (1 - this.scaleX) * 0.22;
    this.scaleY += (1 - this.scaleY) * 0.22;
    this.displayHp += (this.hp - this.displayHp) * 0.14;
    this.updateAfterimages();

    const inp = input.getState();
    this.faceOpponent(opponent);

    // Defesa híbrida: segurar para trás OU 2 dedos livres OU segurar botão ROLAR no preset KOFAS
    const holdingBack = (this.facing === 1 && inp.left) || (this.facing === -1 && inp.right);
    this.twoFingerGuard = inp.twoFingerGuard;
    this.guardActive =
      (this.state === 'IDLE' || this.state === 'WALK' || this.state === 'CROUCH' || this.state === 'BLOCKSTUN') &&
      (holdingBack || inp.twoFingerGuard || inp.holdGuard);
    this.guardCrouching = this.guardActive && (inp.down || inp.twoFingerCrouch);

    // Recarga passiva suave da barra Super no modo treino após pausa
    if (this.superMeter < 100 && this.state === 'IDLE' && this.stateFrame > 75) {
      this.superMeter = Math.min(100, this.superMeter + 0.45);
    }

    // Estado de Dash (pra frente pode cancelar em pulo ou golpe após 3 frames!)
    if (this.state === 'DASH') {
      this.dashFrames--;
      const speed = this.dashForward ? STAGE.dashForwardSpeed : STAGE.dashBackSpeed;
      const ease = 0.55 + 0.45 * (this.dashFrames / (this.dashForward ? 12 : 11));
      this.vx = this.dashDir * speed * ease;
      if (this.dashFrames % 3 === 0) this.pushAfterimage();

      if (this.dashForward && this.stateFrame >= 3) {
        // Dash cancelável em pulo / Super Jump ou ataque!
        if (inp.up && this.grounded) {
          if (input.consumeSuperJump() || opponent.y < STAGE.floorY - 95) {
            this.startSuperJump(opponent, callbacks, inp);
          } else {
            this.vy = STAGE.jumpVelocity;
            this.vx = this.dashDir * (STAGE.jumpHorizontalSpeed * 1.18);
            this.state = 'JUMP';
            this.stateFrame = 0;
            this.airAttacksUsed = 0;
            this.airFloatCount = 0;
            this.triggerSquash(0.76, 1.28);
            if (callbacks.onJump) callbacks.onJump(this);
          }
          return;
        }
        const dashAct = input.consumeBufferedAction(currentFrame, (act) => {
          const candidate = this.resolveMove(act, inp);
          return this.canStartMove(candidate);
        });
        if (dashAct) {
          const move = this.resolveMove(dashAct, inp);
          if (move) {
            this.startMove(move, callbacks);
            return;
          }
        }
      }

      this.applyPhysics(false, callbacks);
      if (this.dashFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.vx *= 0.32;
      }
      return;
    }

    // Estado de Rolamento/Esquiva KOF
    if (this.state === 'ROLL') {
      this.rollFrames--;
      this.vx = this.rollDir * STAGE.rollSpeed * (0.45 + 0.55 * (this.rollFrames / 16));
      if (this.rollFrames % 3 === 0) this.pushAfterimage();
      this.applyPhysics(false);
      if (this.rollFrames <= 0) {
        this.state = 'IDLE';
        this.crouching = false;
        this.stateFrame = 0;
        this.vx *= 0.3;
      }
      return;
    }

    if (this.state === 'HITSTUN' || this.state === 'BLOCKSTUN' || this.state === 'KNOCKDOWN') {
      const wasKnockdown = this.state === 'KNOCKDOWN';
      this.stunFrames--;
      this.applyPhysics(false, callbacks);
      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        if (wasKnockdown && callbacks.onGetup) callbacks.onGetup(this);
      }
      return;
    }

    // Cancelamento imediato de LAUNCHER -> SUPER JUMP apertando CIMA!
    if (this.state === 'ATTACK' && this.canSuperJumpCancel && inp.up && this.grounded) {
      input.consumeSuperJump();
      this.startSuperJump(opponent, callbacks, inp);
      return;
    }

    // Tenta consumir ação do Input Buffer (10 frames)
    const bufferedAction = input.consumeBufferedAction(currentFrame, (act) => {
      if (act === 'ROLL' || act === 'DASH_L' || act === 'DASH_R') {
        return this.grounded && (this.state === 'IDLE' || this.state === 'WALK' || this.state === 'CROUCH');
      }
      const candidate = this.resolveMove(act, inp);
      return this.canStartMove(candidate);
    });

    if (bufferedAction === 'DASH_R' || bufferedAction === 'DASH_L') {
      this.startDash(bufferedAction === 'DASH_R' ? 1 : -1, callbacks);
      return;
    } else if (bufferedAction === 'ROLL') {
      const dirX = inp.right ? 1 : inp.left ? -1 : this.facing;
      this.startRoll(dirX, callbacks);
      return;
    } else if (bufferedAction) {
      const move = this.resolveMove(bufferedAction, inp);
      if (move) {
        this.startMove(move, callbacks);
      }
    }

    // Execução de ataque em andamento
    if (this.state === 'ATTACK' && this.currentMove) {
      this.moveFrame++;
      const m = this.currentMove;

      // Durante o Mega Optic Blast no ar, flutua firme segurando o recuo do feixe!
      if (m.beam && !this.grounded && this.moveFrame < m.startup + m.active) {
        this.vy = 0;
        this.vx *= 0.6;
      }

      if (m.beam && this.moveFrame === m.startup && callbacks.onBeamFire) {
        callbacks.onBeamFire(this, m);
      }

      if (m.projectile && !this.projectileSpawned && this.moveFrame === m.startup) {
        this.projectileSpawned = true;
        callbacks.onSpawnProjectile(this, m);
      }

      this.applyPhysics(false, callbacks);

      // Pousar encerra golpes aéreos limpo
      if (m.id.startsWith('AIR_') && this.grounded) {
        this.state = 'IDLE';
        this.currentMove = null;
        this.isSuperJumping = false;
        this.triggerSquash(1.22, 0.82);
        return;
      }

      const totalFrames = m.startup + m.active + m.recovery;
      if (this.moveFrame >= totalFrames) {
        this.state = this.grounded ? (inp.down ? 'CROUCH' : 'IDLE') : 'JUMP';
        this.currentMove = null;
        this.canSuperJumpCancel = false;
        this.stateFrame = 0;
      }
      return;
    }

    // Movimentação livre no chão / pulo / super pulo no ar
    if (this.grounded) {
      this.isSuperJumping = false;
      if (inp.up && !inp.twoFingerGuard) {
        // Super Jump por comando MvC (↓ -> ↑ / giro no direcional) OU automático se o dummy já está no alto!
        if (input.consumeSuperJump() || opponent.y < STAGE.floorY - 95) {
          this.startSuperJump(opponent, callbacks, inp);
        } else {
          this.vy = STAGE.jumpVelocity;
          this.vx = inp.right ? STAGE.jumpHorizontalSpeed : inp.left ? -STAGE.jumpHorizontalSpeed : 0;
          this.state = 'JUMP';
          this.crouching = false;
          this.stateFrame = 0;
          this.airAttacksUsed = 0;
          this.airFloatCount = 0;
          this.triggerSquash(0.78, 1.26);
          if (callbacks.onJump) callbacks.onJump(this);
        }
      } else if (inp.down || (inp.twoFingerGuard && inp.twoFingerCrouch)) {
        this.state = 'CROUCH';
        this.crouching = true;
        this.vx *= 0.6;
      } else if (inp.twoFingerGuard || inp.holdGuard) {
        this.state = 'IDLE';
        this.crouching = false;
        this.vx *= 0.65;
      } else if (inp.left || inp.right) {
        const dirX = inp.right ? 1 : -1;
        const movingForward = dirX === this.facing;
        this.vx = dirX * (movingForward ? STAGE.walkForwardSpeed : STAGE.walkBackSpeed);
        if (this.state !== 'WALK') this.stateFrame = 0;
        this.state = 'WALK';
        this.crouching = false;
        if (this.stateFrame % 14 === 1 && callbacks.onStep) {
          callbacks.onStep(this);
        }
      } else {
        this.state = 'IDLE';
        this.crouching = false;
        this.vx *= STAGE.friction;
      }
    } else {
      // Micro-controle aéreo no Super Jump para nunca perder o dummy no alto!
      if (this.isSuperJumping) {
        if (this.stateFrame % 4 === 0 && this.vy < 0) this.pushAfterimage();
        if (inp.right) this.vx = Math.min(7.4, this.vx + 0.35);
        if (inp.left) this.vx = Math.max(-7.4, this.vx - 0.35);
      }
    }

    this.applyPhysics(false, callbacks);
  }

  updateDummy(opponent, callbacks) {
    this.stateFrame++;
    this.hitFlash = Math.max(0, this.hitFlash - 1);
    this.scaleX += (1 - this.scaleX) * 0.22;
    this.scaleY += (1 - this.scaleY) * 0.22;
    this.displayHp += (this.hp - this.displayHp) * 0.12;
    this.updateAfterimages();

    this.faceOpponent(opponent);

    if (this.state === 'IDLE' || this.state === 'CROUCH') {
      if (this.regenDelay > 0) {
        this.regenDelay--;
      } else if (this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 18);
      }
    }

    const inJuggle = !this.grounded && (this.state === 'HITSTUN' || this.state === 'KNOCKDOWN');

    if (this.state === 'HITSTUN' || this.state === 'BLOCKSTUN') {
      this.stunFrames--;
      const bounced = this.applyPhysics(inJuggle, callbacks);
      if (bounced) callbacks.onGroundBounce(this);

      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.crouching = false;
        this.triggerSquash(0.88, 1.14);
        callbacks.onDummyRecover();

        if (this.dummyMode === 'MISTO') {
          this.dummyBlockTimer = 88;
          this.dummyCrouchBlock = Math.random() < 0.45;
        }
      }
      return;
    }

    if (this.state === 'KNOCKDOWN') {
      this.stunFrames--;
      const bounced = this.applyPhysics(inJuggle, callbacks);
      if (bounced) callbacks.onGroundBounce(this);

      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.triggerSquash(0.8, 1.24);
        if (callbacks.onGetup) callbacks.onGetup(this);
        callbacks.onDummyRecover();
        if (this.dummyMode === 'MISTO') {
          this.dummyBlockTimer = 82;
          this.dummyCrouchBlock = Math.random() < 0.5;
        }
      }
      return;
    }

    if (this.dummyMode === 'PARADO') {
      this.guardActive = false;
      this.guardCrouching = false;
      this.crouching = false;
      this.state = 'IDLE';
    } else if (this.dummyMode === 'BLOQUEIA') {
      this.guardActive = true;
      this.guardCrouching = false;
      this.crouching = false;
      this.state = 'IDLE';
    } else if (this.dummyMode === 'AGACHADO') {
      this.guardActive = true;
      this.guardCrouching = true;
      this.crouching = true;
      this.state = 'CROUCH';
    } else {
      if (this.dummyBlockTimer > 0) {
        this.dummyBlockTimer--;
        this.guardActive = true;
        this.guardCrouching = this.dummyCrouchBlock;
        this.crouching = this.dummyCrouchBlock;
        this.state = this.dummyCrouchBlock ? 'CROUCH' : 'IDLE';
      } else {
        this.guardActive = false;
        this.guardCrouching = false;
        this.crouching = false;
        this.state = 'IDLE';
      }
    }

    if (this.state === 'IDLE' && this.regenDelay === 0) {
      if (this.x > STAGE.rightWall - 24) this.vx -= 0.4;
      if (this.x < STAGE.leftWall + 24) this.vx += 0.4;
    }

    this.applyPhysics(false);
  }

  canBlockMove(hitHeight) {
    if (!this.guardActive || !this.grounded) return false;
    if (hitHeight === 'low') return this.guardCrouching;
    if (hitHeight === 'overhead') return !this.guardCrouching;
    return true;
  }

  receiveHit(hitSpec, attackerFacing) {
    const blocked = this.canBlockMove(hitSpec.hitHeight || 'mid');
    this.regenDelay = 120;

    if (blocked) {
      this.hp = Math.max(1, this.hp - (hitSpec.chip || 0));
      this.state = 'BLOCKSTUN';
      this.stunFrames = hitSpec.blockstun || 10;
      this.vx = attackerFacing * (hitSpec.pushback || 5) * 0.85;
      this.triggerSquash(0.88, 1.1);
      return { blocked: true, damage: hitSpec.chip || 0 };
    }

    this.hp = Math.max(1, this.hp - (hitSpec.damage || 40));
    this.hitFlash = 6;
    this.vx = attackerFacing * (hitSpec.pushback || 5);

    if (hitSpec.slamY) {
      this.vy = hitSpec.slamY;
      this.pendingGroundBounce = Boolean(hitSpec.groundBounce);
    } else if (hitSpec.launchY) {
      this.vy = hitSpec.launchY;
      this.pendingGroundBounce = false;
    } else if (hitSpec.airFloat && !this.grounded) {
      this.vy = hitSpec.airFloat;
    } else if (!this.grounded) {
      // Qualquer acerto no ar segura um pouquinho o dummy para estender o juggle!
      this.vy = Math.min(this.vy, -6.5);
    }

    if (hitSpec.knockdown) {
      this.state = 'KNOCKDOWN';
      this.stunFrames = 36;
      if (!hitSpec.launchY && !hitSpec.slamY) this.vy = -7.2;
    } else {
      this.state = 'HITSTUN';
      this.stunFrames = hitSpec.hitstun || 16;
    }

    this.triggerSquash(1.26, 0.78);
    return { blocked: false, damage: hitSpec.damage || 40 };
  }

  applyPhysics(useJuggleGravity, callbacks) {
    const wasAirborne = !this.grounded;
    let bounced = false;

    this.x += this.vx;
    this.y += this.vy;

    if (!this.grounded) {
      this.vy += useJuggleGravity ? STAGE.juggleGravity : STAGE.gravity;
    }

    // Teto do céu alto
    if (this.y < STAGE.skyTop + 120) {
      this.y = STAGE.skyTop + 120;
      if (this.vy < 0) this.vy = 0;
    }

    if (this.y >= STAGE.floorY) {
      this.y = STAGE.floorY;

      // Ground Bounce estilo MvC2 após Air Slam!
      if (this.pendingGroundBounce && this.vy > 8) {
        this.pendingGroundBounce = false;
        this.vy = -10.8;
        this.stunFrames = Math.max(this.stunFrames, 28);
        this.triggerSquash(1.36, 0.68);
        bounced = true;
      } else {
        const impactVy = this.vy;
        if (wasAirborne && impactVy > 4) {
          this.triggerSquash(1.22, 0.82);
          if (callbacks) {
            if (this.state === 'KNOCKDOWN' && callbacks.onKnockdown) {
              callbacks.onKnockdown(this);
            } else if (callbacks.onLand) {
              callbacks.onLand(this, impactVy > 15);
            }
          }
        }
        this.vy = 0;
        this.airAttacksUsed = 0;
        this.airFloatCount = 0;
        if (this.state === 'JUMP') {
          this.state = 'IDLE';
          this.isSuperJumping = false;
          this.stateFrame = 0;
        }
        if (this.state !== 'WALK' && this.state !== 'ROLL' && this.state !== 'DASH') {
          this.vx *= STAGE.friction;
          if (Math.abs(this.vx) < 0.15) this.vx = 0;
        }
      }
    }

    if (this.x < STAGE.leftWall) {
      this.x = STAGE.leftWall;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > STAGE.rightWall) {
      this.x = STAGE.rightWall;
      if (this.vx > 0) this.vx = 0;
    }

    return bounced;
  }
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
