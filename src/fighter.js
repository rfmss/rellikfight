// Rellik Fight — Máquina de Estados dos Lutadores, Cancelamentos KI, Hitboxes e IA do Dummy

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
    this.facing = facing; // 1 = direita, -1 = esquerda

    this.maxHp = 1000;
    this.hp = 1000;
    this.displayHp = 1000;
    this.superMeter = isDummy ? 0 : 100; // Começa cheio no treino para testar o deslize SP -> Coringa logo de cara!

    this.state = 'IDLE'; // IDLE | WALK | CROUCH | JUMP | ATTACK | HITSTUN | BLOCKSTUN | KNOCKDOWN
    this.stateFrame = 0;
    this.stunFrames = 0;
    this.crouching = false;

    // Ataque atual
    this.currentMove = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHitConnected = false;
    this.projectileSpawned = false;

    // Estágio do Auto-Combo (estilo Killer Instinct: 1->2->3->4)
    this.autoStage = 0;

    // Squash & Stretch (fluidez Fall Guys)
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
  }

  get grounded() {
    return this.y >= STAGE.floorY - 0.5;
  }

  get hurtbox() {
    const h = this.crouching ? 96 : this.state === 'KNOCKDOWN' ? 52 : 146;
    const w = this.state === 'KNOCKDOWN' ? 92 : 62;
    return {
      x: this.x - w / 2,
      y: this.y - h,
      w,
      h
    };
  }

  get pushbox() {
    return {
      x: this.x - 28,
      y: this.y - 120,
      w: 56,
      h: 120
    };
  }

  getActiveHitbox() {
    if (this.state !== 'ATTACK' || !this.currentMove || !this.currentMove.hitbox) return null;
    const m = this.currentMove;
    const inActive = this.moveFrame >= m.startup && this.moveFrame < m.startup + m.active;
    if (!inActive || this.moveHasHit) return null;

    const hb = m.hitbox;
    const x = this.facing === 1 ? this.x + hb.x : this.x - hb.x - hb.w;
    return {
      x,
      y: this.y + hb.y,
      w: hb.w,
      h: hb.h
    };
  }

  triggerSquash(sx, sy) {
    this.scaleX = sx;
    this.scaleY = sy;
  }

  faceOpponent(opponent) {
    if (this.state === 'ATTACK' || this.state === 'HITSTUN' || this.state === 'BLOCKSTUN' || this.state === 'KNOCKDOWN') {
      return;
    }
    if (Math.abs(opponent.x - this.x) > 8) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }

  // Decide qual golpe iniciar considerando Auto-Combo, postura agachada, ar e Super
  resolveMove(action, inputState) {
    if (action === 'SUPER') {
      if (this.superMeter >= 100 && this.grounded) return MOVES.SUPER;
      return null;
    }

    if (action === 'SP') {
      return this.grounded ? MOVES.SP : MOVES.AIR_ATTACK;
    }

    if (!this.grounded) {
      return MOVES.AIR_ATTACK;
    }

    // Modo AUTO-COMBO (Botão Coringa ligado): cadeia rítmica KI Opener -> Auto-Double -> Linker -> Ender
    if (inputState.autoCombo && (action === 'LP' || action === 'HP' || action === 'LK' || action === 'HK')) {
      if (this.state === 'ATTACK' && this.currentMove && this.moveHitConnected) {
        if (this.currentMove.id === 'AUTO_1') return MOVES.AUTO_2;
        if (this.currentMove.id === 'AUTO_2') return MOVES.AUTO_3;
        if (this.currentMove.id === 'AUTO_3') return MOVES.AUTO_4;
      }
      return MOVES.AUTO_1;
    }

    // Normais agachados vs em pé
    if (inputState.down) {
      if (action === 'LP') return MOVES.CROUCH_LP;
      if (action === 'HP') return MOVES.CROUCH_HP;
      if (action === 'LK') return MOVES.CROUCH_LK;
      if (action === 'HK') return MOVES.CROUCH_HK;
    }

    return MOVES[action] || null;
  }

  canStartMove(move) {
    if (!move) return false;
    if (this.state === 'IDLE' || this.state === 'WALK' || this.state === 'CROUCH' || this.state === 'JUMP') {
      return true;
    }
    // Janela de cancelamento estilo Killer Instinct / Skullgirls
    if (this.state === 'ATTACK' && this.currentMove && this.moveHitConnected) {
      if (move.id === this.currentMove.id && this.moveFrame < this.currentMove.startup + this.currentMove.active) {
        return false;
      }
      const cancels = this.currentMove.cancelInto || [];
      return cancels.includes(move.id);
    }
    return false;
  }

  startMove(move, callbacks) {
    this.state = 'ATTACK';
    this.stateFrame = 0;
    this.currentMove = move;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHitConnected = false;
    this.projectileSpawned = false;
    this.crouching = move.id.startsWith('CROUCH_');

    if (move.meterCost) {
      this.superMeter = Math.max(0, this.superMeter - move.meterCost);
    }

    if (move.lunge) {
      this.vx = this.facing * move.lunge;
    } else if (this.grounded) {
      this.vx *= 0.35;
    }

    this.triggerSquash(1.16, 0.88);

    if (move.id === 'SUPER') {
      callbacks.onSuperStart(this, move);
    } else if (move.id === 'SP') {
      callbacks.onWhiff(true);
    } else {
      callbacks.onWhiff(move.damage >= 80);
    }
  }

  updateHero(input, opponent, currentFrame, callbacks) {
    this.stateFrame++;
    this.hitFlash = Math.max(0, this.hitFlash - 1);
    this.scaleX += (1 - this.scaleX) * 0.22;
    this.scaleY += (1 - this.scaleY) * 0.22;
    this.displayHp += (this.hp - this.displayHp) * 0.14;

    const inp = input.getState();
    this.faceOpponent(opponent);

    // Verifica defesa híbrida: segurar para trás OU 2 dedos livres na tela
    const holdingBack = (this.facing === 1 && inp.left) || (this.facing === -1 && inp.right);
    this.twoFingerGuard = inp.twoFingerGuard;
    this.guardActive =
      (this.state === 'IDLE' || this.state === 'WALK' || this.state === 'CROUCH' || this.state === 'BLOCKSTUN') &&
      (holdingBack || inp.twoFingerGuard);
    this.guardCrouching = this.guardActive && (inp.down || inp.twoFingerCrouch);

    // Recarga passiva suave da barra Super no modo treino após pausa
    if (this.superMeter < 100 && this.state === 'IDLE' && this.stateFrame > 90) {
      this.superMeter = Math.min(100, this.superMeter + 0.38);
    }

    // Estados de stun / knockdown
    if (this.state === 'HITSTUN' || this.state === 'BLOCKSTUN') {
      this.stunFrames--;
      this.applyPhysics();
      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
      }
      return;
    }

    if (this.state === 'KNOCKDOWN') {
      this.stunFrames--;
      this.applyPhysics();
      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.triggerSquash(0.84, 1.18);
      }
      return;
    }

    // Tenta consumir ação do Input Buffer (10 frames)
    const bufferedAction = input.consumeBufferedAction(currentFrame, (act) => {
      const candidate = this.resolveMove(act, inp);
      return this.canStartMove(candidate);
    });

    if (bufferedAction) {
      const move = this.resolveMove(bufferedAction, inp);
      if (move) {
        this.startMove(move, callbacks);
      }
    }

    // Execução de ataque em andamento
    if (this.state === 'ATTACK' && this.currentMove) {
      this.moveFrame++;
      const m = this.currentMove;

      // Dispara projétil no frame exato de startup (Hadouken / Super)
      if (m.projectile && !this.projectileSpawned && this.moveFrame === m.startup) {
        this.projectileSpawned = true;
        callbacks.onSpawnProjectile(this, m);
      }

      this.applyPhysics();

      // Pouso cancela ataque aéreo suavemente
      if (!m.projectile && m.id === 'AIR_ATTACK' && this.grounded) {
        this.state = 'IDLE';
        this.currentMove = null;
        this.triggerSquash(1.22, 0.82);
        return;
      }

      const totalFrames = m.startup + m.active + m.recovery;
      if (this.moveFrame >= totalFrames) {
        this.state = this.grounded ? (inp.down ? 'CROUCH' : 'IDLE') : 'JUMP';
        this.currentMove = null;
        this.stateFrame = 0;
      }
      return;
    }

    // Movimentação livre no chão / pulo
    if (this.grounded) {
      if (inp.up && !inp.twoFingerGuard) {
        this.vy = STAGE.jumpVelocity;
        this.vx = inp.right ? STAGE.jumpHorizontalSpeed : inp.left ? -STAGE.jumpHorizontalSpeed : 0;
        this.state = 'JUMP';
        this.crouching = false;
        this.stateFrame = 0;
        this.triggerSquash(0.78, 1.26);
      } else if (inp.down || (inp.twoFingerGuard && inp.twoFingerCrouch)) {
        this.state = 'CROUCH';
        this.crouching = true;
        this.vx *= 0.6;
      } else if (inp.twoFingerGuard) {
        this.state = 'IDLE';
        this.crouching = false;
        this.vx *= 0.65;
      } else if (inp.left || inp.right) {
        const dirX = inp.right ? 1 : -1;
        const movingForward = dirX === this.facing;
        this.vx = dirX * (movingForward ? STAGE.walkForwardSpeed : STAGE.walkBackSpeed);
        this.state = 'WALK';
        this.crouching = false;
      } else {
        this.state = 'IDLE';
        this.crouching = false;
        this.vx *= STAGE.friction;
      }
    }

    this.applyPhysics();
  }

  updateDummy(opponent, callbacks) {
    this.stateFrame++;
    this.hitFlash = Math.max(0, this.hitFlash - 1);
    this.scaleX += (1 - this.scaleX) * 0.22;
    this.scaleY += (1 - this.scaleY) * 0.22;
    this.displayHp += (this.hp - this.displayHp) * 0.12;

    this.faceOpponent(opponent);

    // Regeneração de vida estilo Modo Treino após fim do combo
    if (this.state === 'IDLE' || this.state === 'CROUCH') {
      if (this.regenDelay > 0) {
        this.regenDelay--;
      } else if (this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 18);
      }
    }

    if (this.state === 'HITSTUN' || this.state === 'BLOCKSTUN') {
      this.stunFrames--;
      this.applyPhysics();
      if (this.stunFrames <= 0 && this.grounded) {
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.crouching = false;
        this.triggerSquash(0.88, 1.14);
        callbacks.onDummyRecover();

        // No modo MISTO, após recuperar de um combo, alterna brevemente para guarda!
        if (this.dummyMode === 'MISTO') {
          this.dummyBlockTimer = 95;
          this.dummyCrouchBlock = Math.random() < 0.45;
        }
      }
      return;
    }

    if (this.state === 'KNOCKDOWN') {
      this.stunFrames--;
      this.applyPhysics();
      if (this.stunFrames <= 0 && this.grounded) {
        // Recuperação rápida estilo 3b
        this.state = 'IDLE';
        this.stateFrame = 0;
        this.triggerSquash(0.8, 1.24);
        callbacks.onDummyRecover();
        if (this.dummyMode === 'MISTO') {
          this.dummyBlockTimer = 85;
          this.dummyCrouchBlock = Math.random() < 0.5;
        }
      }
      return;
    }

    // Comportamento de guarda conforme modo escolhido (MISTO / PARADO / BLOQUEIA / AGACHADO)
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
      // MISTO: alterna entre parado e bloqueio (em pé / abaixado)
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

    // Reposicionamento gentil se ficar esmagado muito tempo no canto fora de combo
    if (this.state === 'IDLE' && this.regenDelay === 0) {
      if (this.x > STAGE.rightWall - 20) this.vx -= 0.4;
      if (this.x < STAGE.leftWall + 20) this.vx += 0.4;
    }

    this.applyPhysics();
  }

  canBlockMove(hitHeight) {
    if (!this.guardActive || !this.grounded) return false;
    if (hitHeight === 'low') return this.guardCrouching;
    if (hitHeight === 'overhead') return !this.guardCrouching;
    return true; // high e mid podem ser defendidos em pé ou agachado
  }

  receiveHit(hitSpec, attackerFacing) {
    const blocked = this.canBlockMove(hitSpec.hitHeight || 'mid');
    this.regenDelay = 115;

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
    this.vx = attackerFacing * (hitSpec.pushback || 6);

    if (hitSpec.launchY) {
      this.vy = hitSpec.launchY;
    }

    if (hitSpec.knockdown) {
      this.state = 'KNOCKDOWN';
      this.stunFrames = 32; // recuperação rápida!
      if (!hitSpec.launchY) this.vy = -7.2;
    } else {
      this.state = 'HITSTUN';
      this.stunFrames = hitSpec.hitstun || 16;
    }

    this.triggerSquash(1.26, 0.78);
    return { blocked: false, damage: hitSpec.damage || 40 };
  }

  applyPhysics() {
    const wasAirborne = !this.grounded;

    this.x += this.vx;
    this.y += this.vy;

    if (!this.grounded) {
      this.vy += STAGE.gravity;
    }

    if (this.y >= STAGE.floorY) {
      this.y = STAGE.floorY;
      if (wasAirborne && this.vy > 4) {
        this.triggerSquash(1.22, 0.82);
      }
      this.vy = 0;
      if (this.state === 'JUMP') {
        this.state = 'IDLE';
        this.stateFrame = 0;
      }
      if (this.state !== 'WALK') {
        this.vx *= STAGE.friction;
        if (Math.abs(this.vx) < 0.15) this.vx = 0;
      }
    }

    if (this.x < STAGE.leftWall) {
      this.x = STAGE.leftWall;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > STAGE.rightWall) {
      this.x = STAGE.rightWall;
      if (this.vx > 0) this.vx = 0;
    }
  }
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
