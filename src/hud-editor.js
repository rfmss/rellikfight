// Rellik Fight v0.2 — Editor Livre de HUD (Posição X/Y, Tamanho Individual, Opacidade e 2 Presets: Arcade MvC2 & KOF Allstar)

const STORAGE_KEY = 'rellik_hud_layout_v2';

export const HUD_PRESETS = {
  arcade: {
    name: 'ARCADE MvC2',
    opacity: 95,
    labels: {
      LP: { code: 'LP', sub: 'SOCO ×2' },
      HP: { code: 'HP', sub: 'FORTE' },
      SP: { code: 'SP', sub: 'HADOU' },
      LK: { code: 'LK', sub: 'CHUTE ×2' },
      HK: { code: 'HK', sub: 'SUBIR' },
      SUPER: { code: '★', sub: 'HYPER' }
    },
    controls: {
      dpad:  { x: 11.5, y: 74, scale: 1.0 },
      LP:    { x: 75.5, y: 63, scale: 1.0 },
      HP:    { x: 84.5, y: 59, scale: 1.0 },
      SP:    { x: 93.5, y: 61, scale: 1.0 },
      LK:    { x: 76.5, y: 82, scale: 1.0 },
      HK:    { x: 85.5, y: 79, scale: 1.0 },
      SUPER: { x: 94.0, y: 81, scale: 1.05 }
    }
  },
  kofas: {
    name: 'KOF ALLSTAR',
    opacity: 95,
    labels: {
      LP: { code: 'ATK', sub: 'COMBO' },
      HP: { code: 'S2', sub: 'FORTE' },
      SP: { code: 'S1', sub: 'HADOU' },
      LK: { code: 'DEF', sub: 'ROLAR' },
      HK: { code: 'S3', sub: 'SUBIR' },
      SUPER: { code: '★', sub: 'HYPER' }
    },
    controls: {
      dpad:  { x: 11.5, y: 74, scale: 1.0 },
      LP:    { x: 90.0, y: 78, scale: 1.38 }, // Botão grande âncora estilo KOF Allstar!
      LK:    { x: 76.5, y: 83, scale: 0.96 }, // Defesa / Rolamento ao lado esquerdo do ATK
      SP:    { x: 76.5, y: 62, scale: 0.92 }, // Skill 1 em arco
      HP:    { x: 84.5, y: 51, scale: 0.92 }, // Skill 2 no topo do arco
      HK:    { x: 94.0, y: 54, scale: 0.92 }, // Skill 3 Launcher
      SUPER: { x: 88.5, y: 31, scale: 0.95 }  // Hyper Finisher no alto
    }
  }
};

function cloneLayout(presetId) {
  const src = HUD_PRESETS[presetId] || HUD_PRESETS.arcade;
  const controls = {};
  Object.keys(src.controls).forEach((k) => {
    controls[k] = { ...src.controls[k] };
  });
  return {
    preset: presetId,
    opacity: src.opacity,
    controls
  };
}

export class HudEditor {
  constructor({ appShell, panel, controlsLayer, onEditingChange, onPresetChange, onUiSound }) {
    this.appShell = appShell;
    this.panel = panel;
    this.controlsLayer = controlsLayer;
    this.onEditingChange = onEditingChange;
    this.onPresetChange = onPresetChange;
    this.onUiSound = onUiSound;

    this.editing = false;
    this.selectedId = 'dpad';
    this.dragState = null;

    this.elements = new Map();
    controlsLayer.querySelectorAll('.hud-control').forEach((el) => {
      this.elements.set(el.dataset.controlId, el);
    });

    this.elSelectedName = document.getElementById('editor-selected-name');
    this.sliderScale = document.getElementById('slider-scale');
    this.valScale = document.getElementById('val-scale');
    this.sliderOpacity = document.getElementById('slider-opacity');
    this.valOpacity = document.getElementById('val-opacity');
    this.btnReset = document.getElementById('btn-editor-reset');
    this.btnDone = document.getElementById('btn-editor-done');
    this.presetBtns = panel.querySelectorAll('.preset-btn');

    this.layout = this._load();
    this.applyAll();
    this._bindEvents();
  }

  get preset() {
    return this.layout.preset;
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.controls && parsed.controls.dpad) {
          const base = cloneLayout(parsed.preset === 'kofas' ? 'kofas' : 'arcade');
          base.opacity = typeof parsed.opacity === 'number' ? parsed.opacity : 95;
          Object.keys(base.controls).forEach((id) => {
            if (parsed.controls[id]) {
              base.controls[id] = {
                x: Number(parsed.controls[id].x) || base.controls[id].x,
                y: Number(parsed.controls[id].y) || base.controls[id].y,
                scale: Number(parsed.controls[id].scale) || base.controls[id].scale
              };
            }
          });
          return base;
        }
      }
    } catch (_) {}
    return cloneLayout('arcade');
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.layout));
    } catch (_) {}
  }

  open() {
    this.editing = true;
    this.appShell.classList.add('editing-hud');
    this.panel.hidden = false;
    this.selectControl(this.selectedId);
    if (this.onEditingChange) this.onEditingChange(true);
  }

  close() {
    this.editing = false;
    this.dragState = null;
    this.appShell.classList.remove('editing-hud');
    this.panel.hidden = true;
    this.elements.forEach((el) => el.classList.remove('selected-control'));
    this._save();
    if (this.onEditingChange) this.onEditingChange(false);
  }

  applyPreset(presetId) {
    this.layout = cloneLayout(presetId);
    this.applyAll();
    this.selectControl(this.selectedId);
    this._save();
  }

  applyAll() {
    document.documentElement.style.setProperty('--hud-opacity', String(this.layout.opacity / 100));
    this.sliderOpacity.value = String(this.layout.opacity);
    this.valOpacity.textContent = `${this.layout.opacity}%`;

    const presetSpec = HUD_PRESETS[this.layout.preset] || HUD_PRESETS.arcade;
    this.elements.forEach((el, id) => {
      const cfg = this.layout.controls[id];
      if (!cfg) return;
      el.style.setProperty('--ctrl-x', `${cfg.x.toFixed(1)}%`);
      el.style.setProperty('--ctrl-y', `${cfg.y.toFixed(1)}%`);
      el.style.setProperty('--ctrl-scale', String(cfg.scale));

      if (presetSpec.labels[id]) {
        const codeEl = el.querySelector('.btn-code');
        const subEl = el.querySelector('.btn-sub');
        if (codeEl) codeEl.textContent = presetSpec.labels[id].code;
        if (subEl) subEl.textContent = presetSpec.labels[id].sub;
      }
    });

    this.presetBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === this.layout.preset);
    });

    if (this.onPresetChange) this.onPresetChange(this.layout.preset);
  }

  selectControl(id) {
    if (!this.layout.controls[id]) return;
    this.selectedId = id;
    this.elements.forEach((el, key) => {
      el.classList.toggle('selected-control', this.editing && key === id);
    });
    const el = this.elements.get(id);
    this.elSelectedName.textContent = el ? el.dataset.label || id : id;
    const pct = Math.round(this.layout.controls[id].scale * 100);
    this.sliderScale.value = String(pct);
    this.valScale.textContent = `${pct}%`;
  }

  _bindEvents() {
    this.elements.forEach((el, id) => {
      el.addEventListener('pointerdown', (e) => {
        if (!this.editing) return;
        e.preventDefault();
        e.stopPropagation();
        this.selectControl(id);
        if (this.onUiSound) this.onUiSound('cursor');
        el.setPointerCapture(e.pointerId);
        this.dragState = {
          id,
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          originX: this.layout.controls[id].x,
          originY: this.layout.controls[id].y
        };
      }, true);

      el.addEventListener('pointermove', (e) => {
        if (!this.editing || !this.dragState || this.dragState.pointerId !== e.pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        const dxPct = ((e.clientX - this.dragState.startClientX) / window.innerWidth) * 100;
        const dyPct = ((e.clientY - this.dragState.startClientY) / window.innerHeight) * 100;
        const nextX = Math.max(5, Math.min(95, this.dragState.originX + dxPct));
        const nextY = Math.max(16, Math.min(93, this.dragState.originY + dyPct));
        this.layout.controls[id].x = nextX;
        this.layout.controls[id].y = nextY;
        el.style.setProperty('--ctrl-x', `${nextX.toFixed(1)}%`);
        el.style.setProperty('--ctrl-y', `${nextY.toFixed(1)}%`);
      }, true);

      const endDrag = (e) => {
        if (!this.dragState || this.dragState.pointerId !== e.pointerId) return;
        e.stopPropagation();
        this.dragState = null;
        this._save();
      };

      el.addEventListener('pointerup', endDrag, true);
      el.addEventListener('pointercancel', endDrag, true);
    });

    this.sliderScale.addEventListener('input', () => {
      const pct = Number(this.sliderScale.value);
      const scale = pct / 100;
      this.layout.controls[this.selectedId].scale = scale;
      this.valScale.textContent = `${pct}%`;
      const el = this.elements.get(this.selectedId);
      if (el) el.style.setProperty('--ctrl-scale', String(scale));
    });

    this.sliderOpacity.addEventListener('input', () => {
      const pct = Number(this.sliderOpacity.value);
      this.layout.opacity = pct;
      this.valOpacity.textContent = `${pct}%`;
      document.documentElement.style.setProperty('--hud-opacity', String(pct / 100));
    });

    this.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.applyPreset(btn.dataset.preset);
        if (this.onUiSound) this.onUiSound('confirm');
      });
    });

    this.btnReset.addEventListener('click', () => {
      this.applyPreset(this.layout.preset);
      if (this.onUiSound) this.onUiSound('cursor');
    });

    this.btnDone.addEventListener('click', () => {
      if (this.onUiSound) this.onUiSound('confirm');
      this.close();
    });
  }
}
