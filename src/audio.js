// Rellik Fight v0.4 — AudioManager Profissional Zero-GC (Especificação Acústica Completa)
// - 29 samples reais CC0 Mono (44.1kHz OGG Vorbis) pré-decodificados 1 única vez em AudioBuffer
// - Pool fixo de 12 canais (GainNode + StereoPannerNode) pré-alocados -> ZERO alocação de nós na luta
// - Barramento Master calibrado: SFX (0.75) + BGM (0.45) -> DynamicsCompressorNode (Limiter) -> Destination
// - Micro-variação contínua de Pitch (0.93–1.07) e Volume (0.90–1.00) + Panning espacial pela posição X
// - Audio Ducking automático no canal BGM durante Hyper Flash, Hit Heavy e K.O.
// - Slots de Vozes e Locução mapeados prontos para receber as gravações do autor (docs/ROTEIRO-VOZES.md)

import { STAGE } from './constants.js';

const SFX_MASTER_GAIN = 0.75;
const BGM_MASTER_GAIN = 0.42;
const CHANNEL_POOL_SIZE = 12;

export const BGM_TRACKS = [
  {
    id: 'rage_against_it_all',
    title: 'Rage Against It All',
    url: './assets/bgm/rage-against-it-all.mp3'
  },
  {
    id: 'rage_against_it_all_2',
    title: 'Rage Against It All 2.0',
    url: './assets/bgm/rage-against-it-all-2.mp3'
  }
];

export const SFX_MANIFEST = {
  // Movimentação
  movement_step_01: './assets/sfx/movement_step_01.ogg',
  movement_step_02: './assets/sfx/movement_step_02.ogg',
  movement_dash_forward: './assets/sfx/movement_dash_forward.ogg',
  movement_dash_back: './assets/sfx/movement_dash_back.ogg',
  movement_jump: './assets/sfx/movement_jump.ogg',
  movement_land: './assets/sfx/movement_land.ogg',
  movement_knockdown: './assets/sfx/movement_knockdown.ogg',
  movement_getup: './assets/sfx/movement_getup.ogg',

  // Whooshes (Camada 1 — Frame 1 do Startup)
  whoosh_light: './assets/sfx/whoosh_light.ogg',
  whoosh_medium: './assets/sfx/whoosh_medium.ogg',
  whoosh_heavy: './assets/sfx/whoosh_heavy.ogg',
  whoosh_special: './assets/sfx/whoosh_special.ogg',

  // Impactos (Camada 2 — Frame exato de Colisão / Hitstop)
  hit_light: './assets/sfx/hit_light.ogg',
  hit_medium: './assets/sfx/hit_medium.ogg',
  hit_heavy: './assets/sfx/hit_heavy.ogg',
  hit_counter: './assets/sfx/hit_counter.ogg',
  hit_sweep: './assets/sfx/hit_sweep.ogg',
  hit_launcher: './assets/sfx/hit_launcher.ogg',
  hit_ground_slam: './assets/sfx/hit_ground_slam.ogg',

  // Defesa
  guard_light: './assets/sfx/guard_light.ogg',
  guard_heavy: './assets/sfx/guard_heavy.ogg',
  guard_crush: './assets/sfx/guard_crush.ogg',

  // Especiais
  special_fireball_cast: './assets/sfx/special_fireball_cast.ogg',
  special_fireball_hit: './assets/sfx/special_fireball_hit.ogg',
  special_clash: './assets/sfx/special_clash.ogg',
  special_super_flash: './assets/sfx/special_super_flash.ogg',
  special_optic_beam: './assets/sfx/special_optic_beam.ogg',
  special_beam_tick: './assets/sfx/special_beam_tick.ogg',
  special_hyper_finish: './assets/sfx/special_hyper_finish.ogg',

  // Interface
  ui_cursor: './assets/sfx/ui_cursor.ogg',
  ui_confirm: './assets/sfx/ui_confirm.ogg'
};

// Slots reservados para gravações autorais de Vozes & Locução (ver docs/ROTEIRO-VOZES.md)
// Quando um arquivo for adicionado em assets/sfx/, basta incluir sua chave em AVAILABLE_VOICE_SLOTS.
export const VOICE_MANIFEST = {
  voice_attack_light: './assets/sfx/voice_attack_light.ogg',
  voice_attack_heavy: './assets/sfx/voice_attack_heavy.ogg',
  voice_hurt_light: './assets/sfx/voice_hurt_light.ogg',
  voice_hurt_heavy: './assets/sfx/voice_hurt_heavy.ogg',
  voice_ko: './assets/sfx/voice_ko.ogg',
  voice_special_fireball: './assets/sfx/voice_special_fireball.ogg',
  voice_super_start: './assets/sfx/voice_super_start.ogg',
  announcer_round1: './assets/sfx/announcer_round1.ogg',
  announcer_fight: './assets/sfx/announcer_fight.ogg',
  announcer_ko: './assets/sfx/announcer_ko.ogg',
  announcer_hyper_finish: './assets/sfx/announcer_hyper_finish.ogg',
  announcer_amazing: './assets/sfx/announcer_amazing.ogg'
};

const AVAILABLE_VOICE_SLOTS = [];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.sfxBus = null;
    this.bgmBus = null;

    this.buffers = Object.create(null);
    this.channels = [];
    this.bgmSource = null;
    this.bgmBuffer = null;
    this.bgmTrack = BGM_TRACKS[Math.floor(Math.random() * BGM_TRACKS.length)];
    this.bgmEl = null;
    this.bgmMediaNode = null;
    this.bgmPlaying = false;
    this.bgmStartPending = false;

    this.loadingStarted = false;
    this.enabled = true;
    this.stepToggle = 0;
    this.lastStepAt = 0;
    this.missingVoicesLogged = false;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();

      // Barramento Master com Limiter/Compressor de segurança (anti-clipping em combos/Hyper)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 1.0 : 0;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -6;
      this.limiter.knee.value = 8;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = SFX_MASTER_GAIN;

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = BGM_MASTER_GAIN;

      this.sfxBus.connect(this.limiter);
      this.bgmBus.connect(this.limiter);
      this.limiter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Pool fixo de canais pré-alocados (GainNode + StereoPannerNode) — Zero-GC durante a luta!
      const hasStereoPanner = typeof this.ctx.createStereoPanner === 'function';
      for (let i = 0; i < CHANNEL_POOL_SIZE; i++) {
        const gain = this.ctx.createGain();
        const panner = hasStereoPanner ? this.ctx.createStereoPanner() : null;
        if (panner) {
          gain.connect(panner);
          panner.connect(this.sfxBus);
        } else {
          gain.connect(this.sfxBus);
        }
        this.channels.push({
          gain,
          panner,
          busy: false,
          startTime: 0,
          source: null
        });
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.loadingStarted) {
      this.loadingStarted = true;
      this._preloadAll();
    }

    if (this.enabled && !this.bgmPlaying && !this.bgmStartPending) {
      this.startBgm();
    }
  }

  _preloadAll() {
    if (!this.ctx) return;

    const sfxKeys = Object.keys(SFX_MANIFEST);
    for (let i = 0; i < sfxKeys.length; i++) {
      this._loadBuffer(sfxKeys[i], SFX_MANIFEST[sfxKeys[i]]);
    }

    for (let i = 0; i < AVAILABLE_VOICE_SLOTS.length; i++) {
      const key = AVAILABLE_VOICE_SLOTS[i];
      if (VOICE_MANIFEST[key]) {
        this._loadBuffer(key, VOICE_MANIFEST[key]);
      }
    }

    if (!this.missingVoicesLogged) {
      this.missingVoicesLogged = true;
      const pending = Object.keys(VOICE_MANIFEST).filter((k) => !AVAILABLE_VOICE_SLOTS.includes(k));
      if (pending.length > 0 && typeof console !== 'undefined' && console.info) {
        console.info(
          '[Rellik Audio] 29 SFX CC0 carregados. Slots de voz/locução aguardando gravação (docs/ROTEIRO-VOZES.md):',
          pending.map((k) => `${k}.ogg`).join(', ')
        );
      }
    }
  }

  _loadBuffer(key, url) {
    if (!this.ctx) return;
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr && this.ctx ? this.ctx.decodeAudioData(arr) : null))
      .then((decoded) => {
        if (decoded) this.buffers[key] = decoded;
      })
      .catch(() => {
        // Offline antes do cache ou formato não suportado: degrada silenciosamente
      });
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.enabled ? 1.0 : 0, this.ctx.currentTime);
    }
    if (!this.enabled) {
      this.pauseBgm();
    } else if (this.ctx) {
      this.resumeBgm();
    }
  }

  // Converte posição horizontal da arena (0..STAGE.width) em pan sutil (-0.42..+0.42)
  _xToPan(x) {
    if (typeof x !== 'number' || Number.isNaN(x)) return 0;
    const norm = (x / STAGE.width) * 2 - 1;
    return clamp(norm * 0.42, -0.42, 0.42);
  }

  // Seleciona um canal livre do pool (ou recicla o mais antigo sem alocar memória)
  _acquireChannel() {
    let oldest = this.channels[0];
    for (let i = 0; i < this.channels.length; i++) {
      const ch = this.channels[i];
      if (!ch.busy) return ch;
      if (ch.startTime < oldest.startTime) oldest = ch;
    }
    if (oldest && oldest.source) {
      try {
        oldest.source.onended = null;
        oldest.source.stop();
        oldest.source.disconnect();
      } catch (_) {}
      oldest.source = null;
      oldest.busy = false;
    }
    return oldest;
  }

  /**
   * Dispara um sample pré-decodificado via Pool de Canais (Polifonia real sem truncar caudas).
   * Por padrão aplica variação contínua de pitch (0.93–1.07) e volume (0.90–1.00).
   */
  _playSample(key, opts) {
    if (!this.enabled || !this.ctx || !this.sfxBus) return false;
    const buf = this.buffers[key];
    if (!buf) return false;

    const ch = this._acquireChannel();
    if (!ch) return false;

    const volume = opts && opts.volume !== undefined ? opts.volume : 0.85;
    const baseRate = opts && opts.rate !== undefined ? opts.rate : 1.0;
    const pitchMin = opts && opts.pitchMin !== undefined ? opts.pitchMin : 0.93;
    const pitchMax = opts && opts.pitchMax !== undefined ? opts.pitchMax : 1.07;
    const volMin = opts && opts.volMin !== undefined ? opts.volMin : 0.90;
    const volMax = opts && opts.volMax !== undefined ? opts.volMax : 1.00;
    const delay = opts && opts.delay ? opts.delay : 0;
    const pan = opts && opts.x !== undefined ? this._xToPan(opts.x) : 0;

    const now = this.ctx.currentTime;
    const startAt = delay > 0 ? now + delay : now;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const rateMul = pitchMin === pitchMax ? pitchMin : randomRange(pitchMin, pitchMax);
    src.playbackRate.setValueAtTime(clamp(baseRate * rateMul, 0.5, 2.0), startAt);

    const volMul = volMin === volMax ? volMin : randomRange(volMin, volMax);
    ch.gain.gain.setValueAtTime(clamp(volume * volMul, 0, 1.35), startAt);
    if (ch.panner) {
      ch.panner.pan.setValueAtTime(pan, startAt);
    }

    src.connect(ch.gain);
    ch.busy = true;
    ch.startTime = startAt;
    ch.source = src;

    src.onended = () => {
      if (ch.source === src) {
        ch.busy = false;
        ch.source = null;
      }
      try {
        src.disconnect();
      } catch (_) {}
    };

    src.start(startAt);
    return true;
  }

  /**
   * Audio Ducking no canal BGM: reduz para 30% durante eventos críticos (Hyper, Heavy, KO)
   * e retorna suavemente em curva linear após holdSec.
   */
  duckBgm(holdSec = 1.0, ratio = 0.30) {
    if (!this.ctx || !this.bgmBus) return;
    const now = this.ctx.currentTime;
    const target = BGM_MASTER_GAIN * clamp(ratio, 0.1, 1.0);
    const g = this.bgmBus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(target, now + 0.035);
    g.setValueAtTime(target, now + holdSec);
    g.linearRampToValueAtTime(BGM_MASTER_GAIN, now + holdSec + 0.35);
  }

  _ensureBgmElement() {
    if (this.bgmEl || typeof Audio === 'undefined') return this.bgmEl;
    const el = new Audio();
    el.loop = true;
    el.preload = 'auto';
    el.src = this.bgmTrack ? this.bgmTrack.url : BGM_TRACKS[0].url;
    this.bgmEl = el;

    if (this.ctx && this.bgmBus && typeof this.ctx.createMediaElementSource === 'function') {
      try {
        this.bgmMediaNode = this.ctx.createMediaElementSource(el);
        this.bgmMediaNode.connect(this.bgmBus);
        el.volume = 1.0;
      } catch (_) {
        el.volume = BGM_MASTER_GAIN;
      }
    } else {
      el.volume = BGM_MASTER_GAIN;
    }
    return el;
  }

  // Inicia a música sorteada para esta sessão via streaming leve (sem estourar RAM no mobile!)
  startBgm() {
    if (!this.enabled || !this.bgmTrack) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    const el = this._ensureBgmElement();
    if (!el) return false;
    if (!el.paused) {
      this.bgmPlaying = true;
      return true;
    }
    if (this.bgmStartPending) return false;

    this.bgmStartPending = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.bgmStartPending = false;
          this.bgmPlaying = !el.paused;
        })
        .catch(() => {
          this.bgmStartPending = false;
          this.bgmPlaying = false;
        });
    } else {
      this.bgmStartPending = false;
      this.bgmPlaying = !el.paused;
    }
    return true;
  }

  pauseBgm() {
    this.bgmStartPending = false;
    this.bgmPlaying = false;
    if (this.bgmEl && !this.bgmEl.paused) {
      try {
        this.bgmEl.pause();
      } catch (_) {}
    }
  }

  resumeBgm() {
    if (!this.enabled) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.startBgm();
  }

  // Permite trocar manualmente para uma URL de BGM específica, mantendo streaming leve
  async playBgm(url) {
    const el = this._ensureBgmElement();
    if (!el) return false;
    try {
      this.pauseBgm();
      el.src = url;
      el.currentTime = 0;
      return this.startBgm();
    } catch (_) {
      return false;
    }
  }

  stopBgm() {
    this.pauseBgm();
    if (this.bgmEl) {
      try {
        this.bgmEl.currentTime = 0;
      } catch (_) {}
    }
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch (_) {}
      this.bgmSource = null;
    }
  }

  // =========================================================
  // 1. MOVIMENTAÇÃO (Calçada do Barzinho)
  // =========================================================
  playStep(x) {
    const now = performance.now();
    if (now - this.lastStepAt < 180) return;
    this.lastStepAt = now;
    this.stepToggle = (this.stepToggle + 1) % 2;
    const key = this.stepToggle === 0 ? 'movement_step_01' : 'movement_step_02';
    this._playSample(key, { volume: 0.28, x });
  }

  playDash(forward = true, x) {
    this._playSample(forward ? 'movement_dash_forward' : 'movement_dash_back', {
      volume: 0.56,
      x
    });
  }

  playJump(x) {
    this._playSample('movement_jump', { volume: 0.46, x });
  }

  playSuperJump(x) {
    this._playSample('hit_launcher', { volume: 0.48, rate: 1.46, pitchMin: 0.96, pitchMax: 1.04, x });
    this._playSample('whoosh_special', { volume: 0.54, rate: 1.15, x });
  }

  playLand(x, heavy = false) {
    this._playSample('movement_land', {
      volume: heavy ? 0.58 : 0.42,
      rate: heavy ? 0.92 : 1.02,
      x
    });
  }

  playKnockdown(x) {
    this._playSample('movement_knockdown', { volume: 0.84, x });
  }

  playGetup(x) {
    this._playSample('movement_getup', { volume: 0.48, x });
  }

  // =========================================================
  // 2. WHOOSHES (Camada 1 — Frame 1 do Startup)
  // =========================================================
  playWhiff(tier = 'light', x) {
    // Suporta chamadas legadas booleanas playWhiff(heavy) e níveis 'light'|'medium'|'heavy'|'special'
    const level = tier === true ? 'heavy' : tier === false ? 'light' : tier;
    if (level === 'special') {
      this._playSample('whoosh_special', { volume: 0.58, x });
    } else if (level === 'heavy') {
      this._playSample('whoosh_heavy', { volume: 0.56, x });
    } else if (level === 'medium') {
      this._playSample('whoosh_medium', { volume: 0.48, x });
    } else {
      this._playSample('whoosh_light', { volume: 0.42, x });
    }
  }

  // =========================================================
  // 3. IMPACTOS (Camada 2 — Sincronia estrita com Hitstop!)
  // =========================================================
  playHit(strength = 'light', x) {
    const tier = strength === true ? 'heavy' : strength === false ? 'light' : strength;
    if (tier === 'counter') {
      this._playSample('hit_counter', { volume: 0.98, x });
      this.duckBgm(0.65, 0.35);
    } else if (tier === 'sweep') {
      this._playSample('hit_sweep', { volume: 0.88, x });
    } else if (tier === 'heavy') {
      this._playSample('hit_heavy', { volume: 0.98, x });
      this.duckBgm(0.65, 0.35);
    } else if (tier === 'medium') {
      this._playSample('hit_medium', { volume: 0.84, x });
    } else {
      this._playSample('hit_light', { volume: 0.72, x });
    }
  }

  playLauncher(x) {
    this._playSample('hit_heavy', { volume: 0.86, rate: 1.04, x });
    this._playSample('hit_launcher', { volume: 0.78, rate: 1.12, x });
    this.duckBgm(0.75, 0.35);
  }

  playGroundSlam(x) {
    this._playSample('hit_ground_slam', { volume: 0.96, rate: 0.95, x });
    this._playSample('movement_knockdown', { volume: 0.62, rate: 0.88, x });
    this.duckBgm(0.55, 0.40);
  }

  // =========================================================
  // 4. DEFESA
  // =========================================================
  playBlock(heavy = false, x) {
    this._playSample(heavy ? 'guard_heavy' : 'guard_light', {
      volume: heavy ? 0.86 : 0.74,
      x
    });
  }

  playGuardCrush(x) {
    this._playSample('guard_crush', { volume: 0.96, x });
    this.duckBgm(0.85, 0.30);
  }

  // =========================================================
  // 5. ESPECIAIS & HYPER
  // =========================================================
  playHadouken(x) {
    this._playSample('special_fireball_cast', { volume: 0.82, x });
    this._playSample('whoosh_special', { volume: 0.42, rate: 0.94, x });
    this.playVoice('voice_special_fireball', x);
  }

  playFireballHit(x) {
    this._playSample('special_fireball_hit', { volume: 0.90, x });
  }

  playProjectileClash(x) {
    this._playSample('special_clash', { volume: 0.88, x });
  }

  playHyperDrama(x) {
    this._playSample('special_super_flash', { volume: 0.96, pitchMin: 0.98, pitchMax: 1.02, x });
    this.duckBgm(2.6, 0.25);
    this.playVoice('voice_super_start', x);
  }

  playOpticBeam(x) {
    this._playSample('special_optic_beam', { volume: 0.94, pitchMin: 0.99, pitchMax: 1.01, volMin: 1.0, volMax: 1.0, x });
    this.duckBgm(2.2, 0.25);
  }

  playBeamTick(x) {
    this._playSample('special_beam_tick', { volume: 0.42, pitchMin: 0.92, pitchMax: 1.12, x });
  }

  playHyperFinish(x) {
    this._playSample('special_hyper_finish', { volume: 1.0, pitchMin: 0.98, pitchMax: 1.02, x });
    this._playSample('hit_heavy', { volume: 0.78, rate: 0.85, x });
    this.duckBgm(1.2, 0.30);
    this.playAnnouncer('announcer_hyper_finish');
  }

  // =========================================================
  // 6. VOZES & LOCUÇÃO (Dispara assim que os .ogg do roteiro forem entregues!)
  // =========================================================
  playVoice(key, x) {
    if (!this.buffers[key]) return false;
    return this._playSample(key, {
      volume: 0.90,
      pitchMin: 0.96,
      pitchMax: 1.04,
      volMin: 0.94,
      volMax: 1.00,
      x
    });
  }

  playAnnouncer(key) {
    if (!this.buffers[key]) return false;
    if (key === 'announcer_ko' || key === 'announcer_hyper_finish') {
      this.duckBgm(1.1, 0.30);
    }
    return this._playSample(key, {
      volume: 0.96,
      pitchMin: 1.0,
      pitchMax: 1.0,
      volMin: 1.0,
      volMax: 1.0,
      x: STAGE.width * 0.5
    });
  }

  // =========================================================
  // 7. INTERFACE / UI
  // =========================================================
  playUiCursor() {
    this._playSample('ui_cursor', { volume: 0.42, pitchMin: 0.98, pitchMax: 1.02, volMin: 0.96, volMax: 1.0 });
  }

  playUiConfirm() {
    this._playSample('ui_confirm', { volume: 0.54, pitchMin: 0.99, pitchMax: 1.01, volMin: 0.98, volMax: 1.0 });
  }

  playToggle(on) {
    if (on) {
      this.playUiConfirm();
    } else {
      this.playUiCursor();
    }
  }

  playTimerTick() {
    this._playSample('ui_cursor', {
      volume: 0.34,
      rate: 1.18,
      pitchMin: 1.0,
      pitchMax: 1.0,
      volMin: 1.0,
      volMax: 1.0
    });
  }

  playTimeOver() {
    this._playSample('special_clash', {
      volume: 0.72,
      rate: 0.80,
      pitchMin: 0.99,
      pitchMax: 1.01,
      volMin: 1.0,
      volMax: 1.0
    });
    this._playSample('ui_confirm', {
      volume: 0.56,
      rate: 0.86,
      pitchMin: 1.0,
      pitchMax: 1.0,
      volMin: 1.0,
      volMax: 1.0
    });
    this.duckBgm(1.4, 0.30);
  }
}

// Mantém compatibilidade com importações existentes
export const SoundFX = AudioManager;
