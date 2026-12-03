// Rellik Fight v0.3 — Motor de Áudio Profissional com Samples Reais CC0 (Kenney Impact / RPG / Sci-Fi)
// Carrega e decodifica cada sample UMA ÚNICA VEZ em AudioBuffer na memória e reutiliza sempre (Zero-GC!)

const SFX_MANIFEST = {
  hitLight1: './assets/sfx/hit_light_1.ogg',
  hitLight2: './assets/sfx/hit_light_2.ogg',
  hitMedium: './assets/sfx/hit_medium.ogg',
  hitHeavy1: './assets/sfx/hit_heavy_1.ogg',
  hitHeavy2: './assets/sfx/hit_heavy_2.ogg',
  groundSlam: './assets/sfx/ground_slam.ogg',
  block: './assets/sfx/block.ogg',
  whiffLight: './assets/sfx/whiff_light.ogg',
  whiffHeavy: './assets/sfx/whiff_heavy.ogg',
  launcher: './assets/sfx/launcher.ogg',
  hadouken: './assets/sfx/hadouken.ogg',
  hyperBeam: './assets/sfx/hyper_beam.ogg',
  hyperFinish: './assets/sfx/hyper_finish.ogg'
};

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.buffers = Object.create(null);
    this.loadingStarted = false;
    this.enabled = true;
    this.activeVoices = 0;
    this.maxVoices = 10;
    this.hitToggle = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingStarted) {
      this.loadingStarted = true;
      this._preloadAll();
    }
  }

  _preloadAll() {
    if (!this.ctx) return;
    const keys = Object.keys(SFX_MANIFEST);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const url = SFX_MANIFEST[key];
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr && this.ctx ? this.ctx.decodeAudioData(arr) : null))
        .then((decoded) => {
          if (decoded) this.buffers[key] = decoded;
        })
        .catch(() => {
          // Navegador sem suporte a OGG ou offline antes do cache: degrada silenciosamente sem erro
        });
    }
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.enabled ? 0.9 : 0, this.ctx.currentTime);
    }
  }

  _playSample(key, { volume = 0.8, rate = 1.0, jitter = 0.05, delay = 0 } = {}) {
    if (!this.enabled || !this.ctx || !this.masterGain) return false;
    const buf = this.buffers[key];
    if (!buf || this.activeVoices >= this.maxVoices) return false;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pitchJitter = jitter > 0 ? 1 + (Math.random() * 2 - 1) * jitter : 1;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, rate * pitchJitter));

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    src.connect(gain);
    gain.connect(this.masterGain);

    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        src.disconnect();
        gain.disconnect();
      } catch (_) {}
    };

    const startAt = delay > 0 ? this.ctx.currentTime + delay : this.ctx.currentTime;
    src.start(startAt);
    return true;
  }

  playWhiff(heavy = false) {
    this._playSample(heavy ? 'whiffHeavy' : 'whiffLight', {
      volume: heavy ? 0.48 : 0.36,
      rate: heavy ? 0.96 : 1.12,
      jitter: 0.07
    });
  }

  playHit(strength = 'light') {
    // Suporta chamada antiga playHit(boolean) e nova playHit('light'|'medium'|'heavy')
    const tier = strength === true ? 'heavy' : strength === false ? 'light' : strength;
    this.hitToggle = (this.hitToggle + 1) % 2;

    if (tier === 'heavy') {
      const key = this.hitToggle === 0 ? 'hitHeavy1' : 'hitHeavy2';
      this._playSample(key, { volume: 0.96, rate: 0.95, jitter: 0.06 });
      // Micro-camada seca para estalo de impacto arcade
      this._playSample('hitLight1', { volume: 0.35, rate: 1.24, jitter: 0.05 });
    } else if (tier === 'medium') {
      this._playSample('hitMedium', { volume: 0.85, rate: 1.0, jitter: 0.06 });
    } else {
      const key = this.hitToggle === 0 ? 'hitLight1' : 'hitLight2';
      this._playSample(key, { volume: 0.72, rate: 1.12, jitter: 0.07 });
    }
  }

  playBlock() {
    this._playSample('block', { volume: 0.76, rate: 1.14, jitter: 0.06 });
  }

  playLauncher() {
    this._playSample('hitHeavy1', { volume: 0.88, rate: 1.04, jitter: 0.04 });
    this._playSample('launcher', { volume: 0.72, rate: 1.18, jitter: 0.04 });
  }

  playSuperJump() {
    this._playSample('launcher', { volume: 0.52, rate: 1.48, jitter: 0.05 });
    this._playSample('whiffHeavy', { volume: 0.44, rate: 1.22, jitter: 0.05 });
  }

  playGroundSlam() {
    this._playSample('groundSlam', { volume: 0.96, rate: 0.92, jitter: 0.05 });
    this._playSample('hitHeavy2', { volume: 0.55, rate: 0.82, jitter: 0.04 });
  }

  playHadouken() {
    this._playSample('hadouken', { volume: 0.78, rate: 1.08, jitter: 0.04 });
    this._playSample('whiffHeavy', { volume: 0.4, rate: 0.9, jitter: 0.04 });
  }

  playHyperDrama() {
    // Entrada dramática de Hyper: descarga pesada + corte seco
    this._playSample('hyperBeam', { volume: 0.88, rate: 0.96, jitter: 0.02 });
    this._playSample('launcher', { volume: 0.65, rate: 0.82, jitter: 0.02, delay: 0.04 });
  }

  playHyperFinish() {
    this._playSample('hyperFinish', { volume: 0.98, rate: 0.95, jitter: 0.02 });
    this._playSample('hitHeavy1', { volume: 0.85, rate: 0.78, jitter: 0.02 });
  }

  playToggle(on) {
    this._playSample('block', { volume: 0.28, rate: on ? 1.55 : 1.22, jitter: 0.02 });
  }
}
