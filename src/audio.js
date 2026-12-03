// Rellik Fight v0.2 — Áudio Procedural Zero-Leak (1 único NoiseBuffer reutilizado + cap de vozes + Drama Hyper)

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.activeVoices = 0;
    this.maxVoices = 6;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._buildSharedNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildSharedNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    // Pré-aloca 1 único buffer de 120ms e reutiliza para sempre (ZERO vazamento no Chrome Android)
    const len = Math.floor(this.ctx.sampleRate * 0.12);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this.noiseBuffer = buf;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  _trackVoice(node, extraNodes) {
    this.activeVoices++;
    node.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        node.disconnect();
        if (extraNodes) {
          for (let i = 0; i < extraNodes.length; i++) extraNodes[i].disconnect();
        }
      } catch (_) {}
    };
  }

  _canPlay() {
    return this.enabled && this.ctx && this.activeVoices < this.maxVoices;
  }

  playWhiff(heavy = false) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 250 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 78 : 130, now + (heavy ? 0.1 : 0.065));
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.11 : 0.07));
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playHit(heavy = false) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 210 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + (heavy ? 0.15 : 0.085));
    gain.gain.setValueAtTime(heavy ? 0.2 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.16 : 0.095));
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.17);

    // Reutiliza o único NoiseBuffer pré-gerado
    if (this.noiseBuffer && this.activeVoices < this.maxVoices) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = heavy ? 950 : 1650;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.22 : 0.13, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.085 : 0.045));
      noise.connect(filter).connect(nGain).connect(this.ctx.destination);
      this._trackVoice(noise, [filter, nGain]);
      noise.start(now, 0, heavy ? 0.09 : 0.05);
    }
  }

  playLauncher() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playSuperJump() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.15);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playBlock() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.06);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playHadouken() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Drama estilo Marvel vs. Capcom 2: sirene + fanfarra + impacto de entrada do Hyper!
  playHyperDrama() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Subida dramática (Hyper Flash Sting)
    const sweep = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(180, now);
    sweep.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
    sweep.frequency.exponentialRampToValueAtTime(520, now + 0.44);
    sGain.gain.setValueAtTime(0.16, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sweep.connect(sGain).connect(this.ctx.destination);
    this._trackVoice(sweep, [sGain]);
    sweep.start(now);
    sweep.stop(now + 0.47);

    // 2. Acorde metálico arcade ("HYPER COMBO!")
    const chord = [440, 659.25, 880];
    for (let i = 0; i < chord.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const t = now + 0.05 + i * 0.045;
      osc.frequency.setValueAtTime(chord[i], t);
      osc.frequency.exponentialRampToValueAtTime(chord[i] * 1.25, t + 0.34);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain).connect(this.ctx.destination);
      this._trackVoice(osc, [gain]);
      osc.start(t);
      osc.stop(t + 0.37);
    }
  }

  playToggle(on) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 520 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 780 : 280, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(this.ctx.destination);
    this._trackVoice(osc, [gain]);
    osc.start(now);
    osc.stop(now + 0.085);
  }
}
