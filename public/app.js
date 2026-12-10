/**
 * HaizhuAI — Apple iOS 26 Liquid Glass Interactive Engine
 * Exact numerical second-order spring physics from DESIGN.md & @VaneAILab specification:
 *  - Press spring:              omega = 16, zeta = 0.60
 *  - Dual-freq hover X-axis:    omega = 17, zeta = 0.42
 *  - Dual-freq hover Y-axis:    omega = 12, zeta = 0.34
 *  - Segmented tab glide:       omega = 18, zeta = 0.72 (velocity-coupled stretch)
 *  - Switch orb flip:           omega = 20, zeta = 0.62
 */

class Spring1D {
  constructor(initial = 0, omega = 16, zeta = 0.6) {
    this.x = initial;
    this.v = 0;
    this.target = initial;
    this.omega = omega;
    this.zeta = zeta;
  }
  step(dt) {
    const sub = 4;
    const h = Math.min(dt, 0.032) / sub;
    const w2 = this.omega * this.omega;
    const c = 2 * this.zeta * this.omega;
    for (let i = 0; i < sub; i += 1) {
      const a = -w2 * (this.x - this.target) - c * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  impulse(dv) {
    this.v += dv;
  }
  isSettled() {
    return Math.abs(this.x - this.target) < 0.0005 && Math.abs(this.v) < 0.0005;
  }
}

const ALIAS_SPECS = {
  'studio-image-a': {
    tool: 'workbench_generate_image',
    model: 'seedream5.0_pro',
    saved: 'haizhuai-cover-liquid.jpg',
    bytes: 89315,
    latencyMs: 47559,
    fingerprint: 'sha256:e6ae71ee',
  },
  'studio-image-b': {
    tool: 'workbench_generate_image',
    model: 'gpt-image261k',
    saved: 'editorial-plate.png',
    bytes: 342180,
    latencyMs: 26300,
    fingerprint: 'sha256:0a73af28',
  },
  'studio-video-a': {
    tool: 'workbench_generate_video',
    model: 'veo-3.1-fast',
    saved: 'haizhuai-optics-fast.mp4',
    bytes: 2849032,
    latencyMs: 176400,
    fingerprint: 'sha256:813a591b',
    jobToken: 'vjob_b7fc32dae1dbe996',
  },
};

const state = {
  posts: [],
  meta: null,
  category: 'All',
  query: '',
  currentSlug: null,
  soundOn: true,
  audioCtx: null,
  speaking: false,
  briefTimer: null,
  briefPct: 24,
  selectedAlias: 'studio-image-a',
  simRunning: false,
  spotItems: [],
  spotIdx: 0,
  toastTimer: null,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  activeSprings: new Set(),
};

const springUpdaters = [];
let lastTs = performance.now();

function startSpringLoop() {
  const tick = (now) => {
    const dt = Math.min(0.032, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    for (let i = 0; i < springUpdaters.length; i += 1) {
      springUpdaters[i](dt);
    }
    window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}

/* ============================================================
   SUBTLE WEB AUDIO iOS TACTILE TICK (Toggleable via Switch)
   ============================================================ */
function playTick(freq = 640, gainPeak = 0.026) {
  if (!state.soundOn || state.reducedMotion) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume().catch(() => {});
    const ctx = state.audioCtx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.014);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.02);
  } catch {
    // Audio blocked before gesture or unsupported
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => { el.hidden = true; }, 2000);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '#';
  if (s.startsWith('/') || s.startsWith('#') || /^https?:\/\//i.test(s)) return s;
  return '#';
}

function formatDateTime(iso) {
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return String(iso || '');
  }
}

function withViewTransition(fn) {
  if (!state.reducedMotion && typeof document.startViewTransition === 'function') {
    document.startViewTransition(() => fn());
  } else {
    fn();
  }
}

/* ============================================================
   1. ANISOTROPIC DUAL-FREQUENCY LIQUID SPRING BUTTONS
      X: omega=17, zeta=0.42 | Y: omega=12, zeta=0.34 | Press: omega=16, zeta=0.6
   ============================================================ */
function attachLiquidSpring(el, mode = 'anisotropic') {
  if (!el || el.__springAttached || state.reducedMotion) return;
  el.__springAttached = true;

  const isDual = mode === 'anisotropic';
  const sx = new Spring1D(1, isDual ? 17 : 16, isDual ? 0.42 : 0.55);
  const sy = new Spring1D(1, isDual ? 12 : 16, isDual ? 0.34 : 0.55);
  const tx = new Spring1D(0, isDual ? 17 : 16, isDual ? 0.42 : 0.55);
  const ty = new Spring1D(0, isDual ? 12 : 16, isDual ? 0.34 : 0.55);
  const press = new Spring1D(1, 16, 0.6);

  let active = false;

  el.addEventListener('pointerenter', () => {
    active = true;
    if (isDual) {
      sx.target = 1.035;
      sy.target = 1.015;
      sx.impulse(0.42);
      sy.impulse(-0.28);
    } else {
      sx.target = 1.04;
      sy.target = 1.04;
      sx.impulse(0.25);
      sy.impulse(0.25);
    }
  });

  el.addEventListener('pointermove', (ev) => {
    const r = el.getBoundingClientRect();
    const nx = (ev.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const ny = (ev.clientY - r.top) / Math.max(1, r.height) - 0.5;
    tx.target = nx * 6;
    ty.target = ny * 4;
  });

  el.addEventListener('pointerleave', () => {
    sx.target = 1;
    sy.target = 1;
    tx.target = 0;
    ty.target = 0;
    press.target = 1;
  });

  el.addEventListener('pointerdown', () => {
    active = true;
    press.target = 0.92;
    if (isDual) {
      sx.impulse(0.55);
      sy.impulse(-0.5);
    }
    playTick(560, 0.022);
  });

  const release = () => {
    press.target = 1;
    if (isDual) {
      sx.impulse(-0.32);
      sy.impulse(0.46);
    }
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);

  el.__triggerLiquidImpulse = () => {
    active = true;
    if (isDual) {
      sx.impulse(1.35);
      sy.impulse(-1.05);
    } else {
      sx.impulse(1.1);
      sy.impulse(1.1);
    }
  };

  springUpdaters.push((dt) => {
    if (!active) return;
    const p = press.step(dt);
    const xScale = sx.step(dt) * p;
    const yScale = sy.step(dt) * p;
    const xOff = tx.step(dt);
    const yOff = ty.step(dt);
    el.style.transform = `translate3d(${xOff.toFixed(2)}px, ${yOff.toFixed(2)}px, 0) scale(${xScale.toFixed(4)}, ${yScale.toFixed(4)})`;
    if (sx.isSettled() && sy.isSettled() && tx.isSettled() && ty.isSettled() && press.isSettled()) {
      active = false;
      if (sx.target === 1 && sy.target === 1 && tx.target === 0 && ty.target === 0 && press.target === 1) {
        el.style.transform = '';
      }
    }
  });
}

/* ============================================================
   2. iOS SWITCHES (翻过去 — spring orb synced globally for sound)
   ============================================================ */
const switchControllers = [];

function initSwitches() {
  document.querySelectorAll('.ios-switch').forEach((btn) => {
    const orb = btn.querySelector('.switch-orb');
    if (!orb) return;
    const isLg = btn.classList.contains('ios-switch-lg');
    const travel = isLg ? 40 : 32;
    const isOnInit = btn.classList.contains('is-on');
    const pos = new Spring1D(isOnInit ? travel : 0, 20, 0.62);
    const scale = new Spring1D(1, 16, 0.6);
    let active = true;

    const syncVisual = (on, instant = false) => {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-checked', String(on));
      pos.target = on ? travel : 0;
      if (instant || state.reducedMotion) {
        pos.x = pos.target;
        pos.v = 0;
      }
      active = true;
    };

    switchControllers.push({ btn, syncVisual });

    btn.addEventListener('pointerdown', () => {
      scale.target = 1.14;
      active = true;
    });
    const up = () => { scale.target = 1; active = true; };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);

    btn.addEventListener('click', () => {
      const next = !btn.classList.contains('is-on');
      if (btn.hasAttribute('data-sound-switch')) {
        state.soundOn = next;
        switchControllers.forEach((c) => {
          if (c.btn.hasAttribute('data-sound-switch')) c.syncVisual(next);
        });
        if (next) playTick(740, 0.032);
        showToast(next ? 'Haptic ticks: On' : 'Haptic ticks: Off');
      } else {
        syncVisual(next);
        playTick(next ? 740 : 480, 0.025);
      }
    });

    springUpdaters.push((dt) => {
      if (!active) return;
      const x = pos.step(dt);
      const s = scale.step(dt);
      const stretch = 1 + Math.min(0.18, Math.abs(pos.v) * 0.00055);
      orb.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${(s * stretch).toFixed(4)}, ${(s / Math.sqrt(stretch)).toFixed(4)})`;
      if (pos.isSettled() && scale.isSettled()) active = false;
    });
  });
}

/* ============================================================
   3. iOS SEGMENTED CONTROLS (滑过去 — velocity-stretching white glass thumb)
   ============================================================ */
const segUpdaters = [];

function initSegmentedControls() {
  document.querySelectorAll('[data-ios-seg]').forEach((wrap) => {
    const thumb = wrap.querySelector('.ios-seg-thumb');
    const btns = [...wrap.querySelectorAll('.ios-seg-btn')];
    if (!thumb || !btns.length) return;

    const xSp = new Spring1D(0, 18, 0.72);
    const wSp = new Spring1D(0, 18, 0.72);
    let initialized = false;
    let active = false;

    const measure = (instant = false) => {
      const cur = wrap.querySelector('.ios-seg-btn[aria-selected="true"]') || btns[0];
      if (!cur) return;
      const left = cur.offsetLeft;
      const width = cur.offsetWidth;
      if (width === 0) return;
      xSp.target = left;
      wSp.target = width;
      if (!initialized || instant || state.reducedMotion) {
        xSp.x = left; xSp.v = 0;
        wSp.x = width; wSp.v = 0;
        thumb.style.width = `${width.toFixed(1)}px`;
        thumb.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
        initialized = true;
      } else {
        active = true;
      }
    };

    segUpdaters.push(() => measure(true));

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        measure(false);
        playTick(680, 0.02);

        const segName = wrap.getAttribute('data-ios-seg');
        if (segName === 'motion-view') {
          const isVideo = btn.dataset.motionMode === 'video';
          document.getElementById('motion-live-grid').hidden = isVideo;
          document.getElementById('motion-video-wrap').hidden = !isVideo;
          const mv = document.getElementById('motion-loop-video');
          if (isVideo && mv) mv.play().catch(() => {});
          else if (mv) mv.pause();
        } else if (segName === 'category') {
          state.category = btn.dataset.cat || 'All';
          fetchPosts();
        } else if (segName === 'hero' && btn.dataset.jumpCat) {
          state.category = btn.dataset.jumpCat;
          const libSeg = document.querySelector('[data-ios-seg="category"]');
          if (libSeg) {
            libSeg.querySelectorAll('.ios-seg-btn').forEach((lb) => {
              lb.setAttribute('aria-selected', String(lb.dataset.cat === state.category));
            });
            segUpdaters.forEach((fn) => fn());
          }
          fetchPosts();
        }
      });
    });

    springUpdaters.push((dt) => {
      if (!active) return;
      const x = xSp.step(dt);
      const w = wSp.step(dt);
      const stretch = 1 + Math.min(0.14, Math.abs(xSp.v) * 0.00024);
      thumb.style.width = `${w.toFixed(1)}px`;
      thumb.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${stretch.toFixed(4)})`;
      if (xSp.isSettled() && wSp.isSettled()) {
        active = false;
        thumb.style.transform = `translate3d(${xSp.target.toFixed(1)}px, 0, 0)`;
      }
    });

    window.requestAnimationFrame(() => measure(true));
  });

  window.addEventListener('resize', () => segUpdaters.forEach((fn) => fn()), { passive: true });
  document.fonts?.ready?.then(() => segUpdaters.forEach((fn) => fn()));
}

/* ============================================================
   4. iOS MAGNIFYING-LENS SLIDERS (放大成透镜)
   ============================================================ */
const sliderSetters = {};

function initSliders() {
  document.querySelectorAll('[data-ios-slider]').forEach((wrap) => {
    const key = wrap.getAttribute('data-ios-slider');
    const track = wrap.querySelector('.ios-slider-track');
    const fill = wrap.querySelector('.ios-slider-fill');
    const thumb = wrap.querySelector('.ios-slider-thumb');
    if (!track || !fill || !thumb) return;

    const min = Number(track.getAttribute('aria-valuemin') || 0);
    const max = Number(track.getAttribute('aria-valuemax') || 100);
    let val = Number(wrap.getAttribute('data-value') || 50);

    const applyVal = (next, fromUser = false) => {
      val = Math.max(min, Math.min(max, next));
      const pct = ((val - min) / Math.max(1, max - min)) * 100;
      fill.style.width = `${pct.toFixed(2)}%`;
      thumb.style.left = `${pct.toFixed(2)}%`;
      track.setAttribute('aria-valuenow', String(Math.round(val)));

      if (key === 'gap') {
        const px = Math.round((val / 100) * 24);
        const stage = document.getElementById('goo-stage');
        const lbl = document.getElementById('gap-status-label');
        const cBtn = document.getElementById('lab-copy-btn');
        const sBtn = document.getElementById('lab-share-btn');
        if (stage) {
          stage.style.setProperty('--pill-gap', `${px}px`);
          const bridged = px < 6;
          stage.classList.toggle('is-bridged', bridged);
          cBtn?.classList.toggle('glass-blue', bridged);
          cBtn?.classList.toggle('glass-white', !bridged);
          sBtn?.classList.toggle('glass-blue', bridged);
          sBtn?.classList.toggle('glass-white', !bridged);
          if (lbl) {
            if (bridged) {
              lbl.textContent = `间距 ${px}px · 液态粘连 (< 6px)`;
              lbl.className = 'lab-caption is-blue';
            } else if (px < 8) {
              lbl.textContent = `间距 ${px}px · 临界区 (6–7px)`;
              lbl.className = 'lab-caption is-muted';
            } else {
              lbl.textContent = `间距 ${px}px · 独立 (≥ 8px)`;
              lbl.className = 'lab-caption is-green';
            }
          }
        }
      } else if (key === 'fontsize') {
        const px = (15 + (val / 100) * 5).toFixed(1);
        document.documentElement.style.setProperty('--reader-font-size', `${px}px`);
      } else if (key === 'brief' && fromUser) {
        state.briefPct = val;
        updateBriefTimeLabel(val);
      }
    };

    sliderSetters[key] = applyVal;
    applyVal(val, false);

    let dragging = false;
    const setFromX = (clientX) => {
      const r = track.getBoundingClientRect();
      const ratio = (clientX - r.left) / Math.max(1, r.width);
      applyVal(min + ratio * (max - min), true);
    };

    track.addEventListener('pointerdown', (ev) => {
      dragging = true;
      track.setPointerCapture(ev.pointerId);
      thumb.classList.add('is-pressing');
      setFromX(ev.clientX);
      playTick(620, 0.016);
    });
    track.addEventListener('pointermove', (ev) => {
      if (dragging) setFromX(ev.clientX);
    });
    const end = () => {
      dragging = false;
      thumb.classList.remove('is-pressing');
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);

    track.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); applyVal(val - 5, true); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); applyVal(val + 5, true); }
    });
  });
}

/* ============================================================
   5. iOS SEARCH BARS WITH PINCH-OUT × CLEAR (捏出清除, 10px gap)
   ============================================================ */
function initSearchBars() {
  let libTimer = null;
  document.querySelectorAll('[data-ios-search]').forEach((wrap) => {
    const key = wrap.getAttribute('data-ios-search');
    const input = wrap.querySelector('input');
    const clearBtn = wrap.querySelector('.ios-search-clear');
    if (!input || !clearBtn) return;

    const sync = () => {
      wrap.classList.toggle('has-value', input.value.length > 0);
    };
    sync();

    input.addEventListener('input', () => {
      sync();
      if (key === 'library') {
        window.clearTimeout(libTimer);
        libTimer = window.setTimeout(() => {
          state.query = input.value;
          fetchPosts();
        }, 160);
      } else if (key === 'spotlight') {
        renderSpotlight(input.value);
      }
    });

    input.addEventListener('keydown', (ev) => {
      if (key === 'hero' && ev.key === 'Enter' && input.value.trim()) {
        const libInput = document.getElementById('library-search-input');
        if (libInput) {
          libInput.value = input.value.trim();
          libInput.closest('[data-ios-search]')?.classList.add('has-value');
        }
        state.query = input.value.trim();
        fetchPosts();
        document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      sync();
      input.focus();
      playTick(500, 0.02);
      if (key === 'library') {
        state.query = '';
        fetchPosts();
      } else if (key === 'spotlight') {
        renderSpotlight('');
      }
    });
  });
}

/* ============================================================
   6. ACTION MORPH BUTTONS (融回去) & SPRING PHYSICS LAB
   ============================================================ */
function initMorphAndLab() {
  document.querySelectorAll('[data-morph-done]').forEach((btn) => {
    const [doneLabel, idleLabel] = btn.getAttribute('data-morph-done').split('|');
    const txt = btn.querySelector('.morph-text');
    btn.addEventListener('click', () => {
      const nextDone = !btn.classList.contains('is-done');
      btn.classList.toggle('is-done', nextDone);
      if (txt) txt.textContent = nextDone ? doneLabel : idleLabel;
      playTick(nextDone ? 820 : 540, 0.024);
    });
  });

  document.querySelectorAll('[data-liquid-spring]').forEach((el) => {
    attachLiquidSpring(el, 'anisotropic');
  });

  const bounceBtn = document.getElementById('lab-bounce-btn');
  const liquidBtn = document.getElementById('lab-liquid-btn');
  if (bounceBtn) {
    attachLiquidSpring(bounceBtn, 'uniform');
    bounceBtn.addEventListener('click', () => bounceBtn.__triggerLiquidImpulse?.());
  }
  if (liquidBtn) {
    liquidBtn.addEventListener('click', () => liquidBtn.__triggerLiquidImpulse?.());
  }

  document.getElementById('lab-copy-btn')?.addEventListener('click', () => {
    playTick(720, 0.02);
    showToast('Copy action triggered');
  });
  document.getElementById('lab-share-btn')?.addEventListener('click', () => {
    playTick(720, 0.02);
    showToast('Share action triggered');
  });
  document.getElementById('demo-blue-btn')?.addEventListener('click', () => {
    document.getElementById('demo-blue-btn')?.__triggerLiquidImpulse?.();
    showToast('X/Y dual-frequency spring impulse');
  });

  // Hero subtle parallax across the 6 refracting floating glass tiles
  const collage = document.getElementById('hero-collage');
  const tiles = [...document.querySelectorAll('.float-glass')];
  const baseRot = {
    'fg-switch': -7,
    'fg-tabs': 5.5,
    'fg-slider': -4.5,
    'fg-done': 5,
    'fg-cta': 6.5,
    'fg-search': -2.5,
  };
  if (collage && tiles.length && !state.reducedMotion && window.matchMedia('(hover: hover)').matches) {
    const pxSp = new Spring1D(0, 8, 0.78);
    const pySp = new Spring1D(0, 8, 0.78);
    let tracking = false;
    document.getElementById('hero')?.addEventListener('pointermove', (ev) => {
      if (window.innerWidth <= 680) return;
      tracking = true;
      pxSp.target = (ev.clientX / window.innerWidth - 0.5) * 18;
      pySp.target = (ev.clientY / window.innerHeight - 0.5) * 12;
    }, { passive: true });
    document.getElementById('hero')?.addEventListener('pointerleave', () => {
      pxSp.target = 0;
      pySp.target = 0;
    });
    springUpdaters.push((dt) => {
      if (!tracking || window.innerWidth <= 680) return;
      const x = pxSp.step(dt);
      const y = pySp.step(dt);
      tiles.forEach((tile) => {
        const d = Number(tile.dataset.depth || 1);
        const cls = Object.keys(baseRot).find((c) => tile.classList.contains(c));
        const rot = cls ? baseRot[cls] : 0;
        tile.style.transform = `translate3d(${(x * d).toFixed(2)}px, ${(y * d).toFixed(2)}px, 0) rotate(${rot}deg)`;
      });
      if (pxSp.isSettled() && pySp.isSettled() && pxSp.target === 0 && pySp.target === 0) {
        tracking = false;
      }
    });
  }
}

/* ============================================================
   7. LIVE AUDIO BRIEFING (Web Speech API + Safe Progress Timer)
   ============================================================ */
function updateBriefTimeLabel(pct) {
  const totalSec = 150;
  const cur = Math.round((pct / 100) * totalSec);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const el = document.getElementById('brief-time');
  if (el) el.textContent = `${fmt(cur)} / ${fmt(totalSec)}`;
}

function stopSpeaking() {
  state.speaking = false;
  window.clearInterval(state.briefTimer);
  try { window.speechSynthesis?.cancel(); } catch {}
  const playIc = document.getElementById('brief-ic-play');
  const pauseIc = document.getElementById('brief-ic-pause');
  const btnTxt = document.getElementById('brief-btn-text');
  const dockBtn = document.getElementById('dock-listen-btn');
  if (playIc) playIc.hidden = false;
  if (pauseIc) pauseIc.hidden = true;
  if (btnTxt) btnTxt.textContent = 'Listen Brief';
  if (dockBtn) dockBtn.textContent = 'Listen';
}

function toggleSpeaking(text) {
  if (state.speaking) {
    stopSpeaking();
    return;
  }
  state.speaking = true;
  const playIc = document.getElementById('brief-ic-play');
  const pauseIc = document.getElementById('brief-ic-pause');
  const btnTxt = document.getElementById('brief-btn-text');
  const dockBtn = document.getElementById('dock-listen-btn');
  if (playIc) playIc.hidden = true;
  if (pauseIc) pauseIc.hidden = false;
  if (btnTxt) btnTxt.textContent = 'Pause';
  if (dockBtn) dockBtn.textContent = 'Pause';

  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.04;
      utter.onend = stopSpeaking;
      utter.onerror = stopSpeaking;
      window.speechSynthesis.speak(utter);
    }
  } catch {}

  state.briefTimer = window.setInterval(() => {
    state.briefPct = state.briefPct >= 100 ? 0 : state.briefPct + 0.8;
    sliderSetters.brief?.(state.briefPct, false);
    updateBriefTimeLabel(state.briefPct);
  }, 500);
}

/* ============================================================
   8. GLOBAL IMMERSIVE VIDEO BACKDROP + CAUSTICS + COPY PROMPTS
   ============================================================ */
const BACKDROP_SCENES = {
  waves: {
    label: 'Liquid Waves',
    src: '/media/haizhuai-immersive-bg.mp4',
    poster: '/media/haizhuai-immersive-poster.jpg',
  },
  optics: {
    label: 'Crystal Optics',
    src: '/media/haizhuai-hero-loop.mp4',
    poster: '/media/haizhuai-cover-liquid.jpg',
  },
};

function initAmbientCaustics() {
  const canvas = document.getElementById('ambient-caustics');
  if (!canvas || state.reducedMotion) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, Math.floor(window.innerWidth * 0.5));
    h = Math.max(240, Math.floor(window.innerHeight * 0.5));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let px = 0.5;
  let py = 0.42;
  let tx = 0.5;
  let ty = 0.42;
  window.addEventListener('pointermove', (ev) => {
    tx = ev.clientX / Math.max(1, window.innerWidth);
    ty = ev.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  let t = 0;
  const draw = () => {
    if (!document.hidden) {
      t += 0.006;
      px += (tx - px) * 0.035;
      py += (ty - py) * 0.035;
      ctx.clearRect(0, 0, w, h);

      const orbs = [
        { x: (0.28 + Math.sin(t) * 0.09 + (px - 0.5) * 0.14) * w, y: (0.26 + Math.cos(t * 0.8) * 0.08 + (py - 0.5) * 0.12) * h, r: Math.max(w, h) * 0.44, c0: 'rgba(255,255,255,0.62)', c1: 'rgba(90,200,250,0.22)' },
        { x: (0.76 + Math.cos(t * 0.7) * 0.10 - (px - 0.5) * 0.12) * w, y: (0.68 + Math.sin(t * 0.9) * 0.09 - (py - 0.5) * 0.10) * h, r: Math.max(w, h) * 0.48, c0: 'rgba(255,255,255,0.52)', c1: 'rgba(50,145,255,0.18)' },
      ];
      for (const o of orbs) {
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, o.c0);
        g.addColorStop(0.45, o.c1);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }
    window.requestAnimationFrame(draw);
  };
  window.requestAnimationFrame(draw);
}

function initHeroVideoAndPrompts() {
  initAmbientCaustics();
  const hv = document.getElementById('hero-video');
  const pIc = document.getElementById('hv-pause');
  const rIc = document.getElementById('hv-play');
  if (hv) {
    const ready = () => {
      hv.classList.add('is-ready');
      hv.classList.remove('is-switching');
    };
    hv.addEventListener('loadeddata', ready);
    hv.addEventListener('playing', ready);
    if (hv.readyState >= 2) ready();
    if (!state.reducedMotion) hv.play().catch(() => {});
  }
  const toggle = document.getElementById('hero-video-toggle');
  toggle?.addEventListener('click', () => {
    if (!hv) return;
    if (hv.paused) {
      hv.play().catch(() => {});
      pIc.hidden = false;
      rIc.hidden = true;
    } else {
      hv.pause();
      pIc.hidden = true;
      rIc.hidden = false;
    }
    playTick(600, 0.018);
  });

  const sceneBtn = document.getElementById('bg-scene-btn');
  const sceneLabel = document.getElementById('bg-scene-label');
  sceneBtn?.addEventListener('click', () => {
    if (!hv) return;
    const nextKey = sceneBtn.dataset.scene === 'waves' ? 'optics' : 'waves';
    const spec = BACKDROP_SCENES[nextKey];
    sceneBtn.dataset.scene = nextKey;
    if (sceneLabel) sceneLabel.textContent = spec.label;
    hv.classList.add('is-switching');
    hv.poster = spec.poster;
    const srcEl = hv.querySelector('source');
    if (srcEl) srcEl.src = spec.src;
    else hv.src = spec.src;
    hv.load();
    if (!state.reducedMotion) {
      hv.play().catch(() => {});
      if (pIc && rIc) { pIc.hidden = false; rIc.hidden = true; }
    }
    playTick(760, 0.02);
    showToast(`Backdrop: ${spec.label}`);
  });

  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        btn.textContent = 'Copied';
        playTick(800, 0.02);
        showToast('Prompt copied');
        window.setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
      } catch {
        showToast('Copy failed');
      }
    });
  });

  document.getElementById('brief-play-btn')?.addEventListener('click', () => {
    const lead = state.posts[0];
    const spoken = lead ? `${lead.title}。${lead.excerpt}` : '欢迎收听 HaizhuAI 每日 AI 资讯速览。';
    toggleSpeaking(spoken);
  });
}

/* ============================================================
   9. SEALED MCP STUDIO SIMULATOR (iOS Settings Sheet)
   ============================================================ */
async function simulateMcp(alias) {
  const spec = ALIAS_SPECS[alias] || ALIAS_SPECS['studio-image-a'];
  state.selectedAlias = alias;
  document.querySelectorAll('.ios-row[data-alias]').forEach((r) => {
    r.classList.toggle('is-selected', r.dataset.alias === alias);
  });
  if (state.simRunning) return;
  state.simRunning = true;
  const runBtn = document.getElementById('sim-trace-btn');
  if (runBtn) runBtn.disabled = true;

  const steps = [...document.querySelectorAll('#trace-stepper .step-item')];
  const stLbl = document.getElementById('trace-status');
  const pre = document.getElementById('trace-json');
  const wait = (ms) => new Promise((r) => setTimeout(r, state.reducedMotion ? 50 : ms));

  const stages = [
    {
      idx: 0,
      text: `1/4 Agent requests opaque alias '${alias}'`,
      obj: { method: 'tools/call', tool: spec.tool, arguments: { profile: alias, model: spec.model, aspect_ratio: '16:9' } },
    },
    {
      idx: 1,
      text: `2/4 In-memory DPAPI unlock (${spec.fingerprint})`,
      obj: { vault: 'Windows-DPAPI-CurrentUser', endpoint: '[SEALED_IN_MEMORY]', authorization: 'Bearer [REDACTED]' },
    },
    {
      idx: 2,
      text: '3/4 Scrubbing keys, IPs, headers & signed URLs',
      obj: { redactor: 'active', stripped: ['apiKey', 'baseUrl', 'ipv4', 'signedUrl'], ...(spec.jobToken ? { jobToken: spec.jobToken } : {}), leakedSecrets: 0 },
    },
    {
      idx: 3,
      text: `4/4 Complete · Saved ${spec.saved}`,
      obj: { ok: true, profile: alias, model: spec.model, endpointMask: '[SEALED]', bytes: spec.bytes, durationMs: spec.latencyMs, saved: spec.saved },
    },
  ];

  for (const s of stages) {
    steps.forEach((n) => n.classList.toggle('is-active', Number(n.dataset.step) <= s.idx));
    if (stLbl) stLbl.textContent = s.text;
    if (pre) pre.textContent = JSON.stringify(s.obj, null, 2);
    playTick(580 + s.idx * 80, 0.014);
    await wait(440);
  }
  state.simRunning = false;
  if (runBtn) runBtn.disabled = false;
}

function initStudio() {
  document.querySelectorAll('.ios-row[data-alias]').forEach((row) => {
    row.addEventListener('click', () => simulateMcp(row.dataset.alias));
  });
  document.getElementById('sim-trace-btn')?.addEventListener('click', () => simulateMcp(state.selectedAlias));
}

/* ============================================================
   10. MARKDOWN RENDERER (No unsafe HTML)
   ============================================================ */
function renderInline(raw) {
  let s = esc(raw);
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(`<code>${c}</code>`);
    return `\u0000C${codes.length - 1}\u0000`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'));
    const ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${esc(href)}"${ext}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\*])\*([^\*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000C(\d+)\u0000/g, (_, i) => codes[Number(i)] || '');
}

function renderMarkdown(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let hIdx = 0;

  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t) { i += 1; continue; }

    const fence = t.match(/^(`{3,})(.*)$/);
    if (fence) {
      const m = fence[1];
      const lang = fence[2].trim() || 'text';
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(m)) { buf.push(lines[i]); i += 1; }
      i += 1;
      out.push(`<div class="code-wrap"><div class="code-bar"><span>${esc(lang)}</span><button type="button" class="code-copy" data-copy-code>Copy</button></div><pre><code>${esc(buf.join('\n'))}</code></pre></div>`);
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { out.push('<hr />'); i += 1; continue; }

    const imgM = t.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgM) {
      let cap = '';
      if (i + 1 < lines.length) {
        const nt = lines[i + 1].trim();
        const cm = nt.match(/^\*([^*]+)\*$/) || nt.match(/^_([^_]+)_$/);
        if (cm) { cap = cm[1]; i += 1; }
      }
      out.push(`<figure class="inline-fig" data-zoom-src="${esc(safeUrl(imgM[2]))}" data-zoom-cap="${esc(cap || imgM[1])}"><img src="${esc(safeUrl(imgM[2]))}" alt="${esc(imgM[1])}" loading="lazy" />${cap ? `<figcaption>${renderInline(cap)}</figcaption>` : ''}</figure>`);
      i += 1;
      continue;
    }

    const hm = t.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const lvl = Math.min(3, Math.max(2, hm[1].length));
      out.push(`<h${lvl}${lvl === 2 ? ` id="h-${hIdx++}"` : ''}>${renderInline(hm[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    if (t.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const pr = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const heads = pr(t);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) { rows.push(pr(lines[i])); i += 1; }
      out.push(`<div class="table-wrap"><table><thead><tr>${heads.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    if (t.startsWith('>')) {
      const ql = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) { ql.push(lines[i].trim().replace(/^>\s?/, '')); i += 1; }
      out.push(`<blockquote><p>${ql.map(renderInline).join('<br />')}</p></blockquote>`);
      continue;
    }

    if (/^[-*+]\s+/.test(t)) {
      const li = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) { li.push(`<li>${renderInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`); i += 1; }
      out.push(`<ul>${li.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(t)) {
      const li = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) { li.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`); i += 1; }
      out.push(`<ol>${li.join('')}</ol>`);
      continue;
    }

    const pl = [];
    while (i < lines.length && lines[i].trim() && !/^(`{3,}|#{1,4}\s|>\s?|[-*+]\s|\d+\.\s|!\[[^\]]*\]\()/.test(lines[i].trim()) && !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())) {
      pl.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(pl.join(' '))}</p>`);
  }
  return out.join('\n');
}

/* ============================================================
   11. DATA FETCHING, TODAY SPOTLIGHT & LIBRARY
   ============================================================ */
async function fetchMeta() {
  try {
    const r = await fetch('/api/meta');
    if (!r.ok) return;
    state.meta = await r.json();
    const total = state.meta.totalPosts || 0;
    const dt = state.meta.lastSync?.synced_at ? state.meta.lastSync.synced_at.slice(0, 10) : '2026-12-09';
    const html = `${total} published dispatches synced from <a class="text-link" href="${esc(safeUrl(state.meta.notionDatabaseUrl))}" target="_blank" rel="noopener noreferrer">Notion Database</a> · <span class="nowrap">Updated ${esc(dt)}</span>`;
    document.getElementById('today-sync-note').innerHTML = html;
    document.getElementById('library-meta').innerHTML = html;
  } catch {}
}

async function fetchPosts() {
  const qs = new URLSearchParams();
  if (state.category !== 'All') qs.set('category', state.category);
  if (state.query.trim()) qs.set('q', state.query.trim());
  const r = await fetch(`/api/posts${qs.toString() ? '?' + qs.toString() : ''}`);
  if (!r.ok) return;
  const data = await r.json();
  const list = data.posts || [];
  if (state.category === 'All' && !state.query.trim()) {
    state.posts = list;
    renderToday(list);
  }
  const cnt = document.getElementById('library-count');
  if (cnt) cnt.textContent = `${list.length} ${list.length === 1 ? 'issue' : 'issues'}`;
  renderLibrary(list);
}

function renderToday(list) {
  const slot = document.getElementById('today-grid');
  if (!slot || !list.length) return;
  const lead = list.find((p) => p.featured) || list[0];
  const picks = list.filter((p) => p.slug !== lead.slug).slice(0, 2);
  const bTitle = document.getElementById('brief-title');
  if (bTitle) bTitle.textContent = `HaizhuAI 语音速览 · ${lead.title}`;

  slot.innerHTML = `
    <article class="today-hero-card" data-open-slug="${esc(lead.slug)}" tabindex="0" role="link">
      <div class="today-hero-media">
        <img src="${esc(safeUrl(lead.coverImage || '/media/haizhuai-cover-liquid.jpg'))}" alt="${esc(lead.title)}" />
      </div>
      <div class="today-hero-body">
        <h3>${esc(lead.title)}</h3>
        <div class="meta-row">${esc(lead.issue)} · ${esc(lead.category)} · ${esc(lead.publishedDate)} · ${lead.readMinutes} min read</div>
        <p>${esc(lead.excerpt)}</p>
        <span class="glass-pill glass-pill-md glass-white" data-liquid-spring>Read Brief</span>
      </div>
    </article>
    <div class="today-side-stack">
      ${picks.map((p) => `
        <article class="today-side-card" data-open-slug="${esc(p.slug)}" tabindex="0" role="link">
          <div class="today-side-media">
            <img src="${esc(safeUrl(p.coverImage || '/media/haizhuai-cover-liquid.jpg'))}" alt="${esc(p.title)}" loading="lazy" />
          </div>
          <div class="today-side-body">
            <h3>${esc(p.title)}</h3>
            <div class="meta-row">${esc(p.issue)} · ${esc(p.category)} · ${p.readMinutes} min read</div>
          </div>
        </article>
      `).join('')}
    </div>
  `;

  slot.querySelectorAll('[data-liquid-spring]').forEach((el) => attachLiquidSpring(el, 'anisotropic'));
  bindOpenSlug(slot);
}

function renderLibrary(list) {
  const grid = document.getElementById('article-grid');
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = '<div class="empty-msg">No matching articles found.</div>';
    return;
  }
  grid.innerHTML = list.map((p) => `
    <article class="article-card" data-open-slug="${esc(p.slug)}" tabindex="0" role="link">
      <div class="article-thumb">
        <img src="${esc(safeUrl(p.coverImage || '/media/haizhuai-cover-liquid.jpg'))}" alt="${esc(p.title)}" loading="lazy" />
      </div>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.excerpt)}</p>
      <div class="meta-row">${esc(p.issue)} · ${esc(p.category)} · ${esc(p.publishedDate)} · ${p.readMinutes} min read</div>
    </article>
  `).join('');
  bindOpenSlug(grid);
}

function bindOpenSlug(root) {
  root.querySelectorAll('[data-open-slug]').forEach((node) => {
    const go = () => openArticle(node.dataset.openSlug, true);
    node.addEventListener('click', go);
    node.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); }
    });
  });
}

/* ============================================================
   12. ARTICLE READER (/journal/:slug) + FLOATING READING DOCK
   ============================================================ */
let tocObs = null;

async function openArticle(slug, push = false) {
  stopSpeaking();
  state.currentSlug = slug;
  if (push) window.history.pushState({ slug }, '', `/journal/${encodeURIComponent(slug)}`);

  withViewTransition(() => {
    document.getElementById('home-view').hidden = true;
    document.getElementById('article-view').hidden = false;
  });

  document.getElementById('art-title').textContent = 'Loading issue...';
  document.getElementById('art-meta').textContent = '';
  document.getElementById('art-excerpt').textContent = '';
  document.getElementById('art-body').innerHTML = '<div class="empty-msg">Fetching synchronized Notion record...</div>';
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateScrollState();

  const r = await fetch(`/api/posts/${encodeURIComponent(slug)}`);
  if (!r.ok) {
    document.getElementById('art-title').textContent = 'Issue not found';
    document.getElementById('art-body').innerHTML = '<p>Return to the library to browse published HaizhuAI issues.</p>';
    return;
  }
  const { post, prev, next, notes } = await r.json();
  document.title = `${post.title} · HaizhuAI`;
  document.getElementById('art-title').textContent = post.title;
  document.getElementById('art-meta').textContent = `${post.issue} · ${post.category} · ${post.publishedDate} · ${post.readMinutes} min read · ${post.author}`;
  document.getElementById('art-excerpt').textContent = post.excerpt || '';

  const cover = document.getElementById('art-cover');
  cover.src = safeUrl(post.coverImage || '/media/haizhuai-cover-liquid.jpg');
  cover.alt = post.title;

  const body = document.getElementById('art-body');
  body.innerHTML = renderMarkdown(post.contentMd || '');
  body.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.closest('.code-wrap')?.querySelector('pre')?.textContent || '';
      await navigator.clipboard.writeText(code).catch(() => {});
      btn.textContent = 'Copied';
      playTick(800, 0.02);
      showToast('Code copied');
      window.setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
    });
  });
  body.querySelectorAll('[data-zoom-src]').forEach((fig) => {
    fig.addEventListener('click', () => openImgDialog(fig.dataset.zoomSrc, fig.dataset.zoomCap || ''));
  });

  // Sticky TOC
  if (tocObs) { tocObs.disconnect(); tocObs = null; }
  const h2s = [...body.querySelectorAll('h2[id]')];
  const aside = document.getElementById('art-toc-aside');
  const layout = document.getElementById('art-layout');
  const tocList = document.getElementById('art-toc-list');
  if (h2s.length >= 2) {
    aside.hidden = false;
    layout.classList.remove('no-toc');
    tocList.innerHTML = h2s.map((h, i) => `<a href="#${esc(h.id)}" data-tid="${esc(h.id)}" class="${i === 0 ? 'is-active' : ''}">${esc(h.textContent)}</a>`).join('');
    tocObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocList.querySelectorAll('a').forEach((a) => a.classList.toggle('is-active', a.dataset.tid === e.target.id));
        }
      });
    }, { rootMargin: '-90px 0px -68% 0px' });
    h2s.forEach((h) => tocObs.observe(h));
  } else {
    aside.hidden = true;
    layout.classList.add('no-toc');
  }

  const notionUrl = post.notionUrl || state.meta?.notionDatabaseUrl || 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3';
  document.getElementById('art-source-bar').innerHTML = `
    <span>${esc((post.tags || []).join(' · ') || 'Synced from Notion')}</span>
    <a class="text-link" href="${esc(safeUrl(notionUrl))}" target="_blank" rel="noopener noreferrer">Open Notion Database</a>
  `;

  const pager = document.getElementById('art-pager');
  pager.innerHTML = `
    ${prev ? `<a href="/journal/${encodeURIComponent(prev.slug)}" class="pager-card" data-open-slug="${esc(prev.slug)}"><span class="pager-dir">&larr; Newer · ${esc(prev.issue)}</span><span class="pager-name">${esc(prev.title)}</span></a>` : '<div></div>'}
    ${next ? `<a href="/journal/${encodeURIComponent(next.slug)}" class="pager-card is-right" data-open-slug="${esc(next.slug)}"><span class="pager-dir">Older · ${esc(next.issue)} &rarr;</span><span class="pager-name">${esc(next.title)}</span></a>` : '<div></div>'}
  `;
  pager.querySelectorAll('[data-open-slug]').forEach((a) => {
    a.addEventListener('click', (ev) => { ev.preventDefault(); openArticle(a.dataset.openSlug, true); });
  });

  renderNotes(document.getElementById('art-notes-list'), notes || []);
  updateScrollState();
}

function showHome(scrollId = null, push = false) {
  stopSpeaking();
  state.currentSlug = null;
  document.title = 'HaizhuAI · AI 深度资讯与 iOS 液态玻璃动效站';
  if (push) window.history.pushState({}, '', scrollId ? `/#${scrollId}` : '/');
  withViewTransition(() => {
    document.getElementById('article-view').hidden = true;
    document.getElementById('home-view').hidden = false;
  });
  window.requestAnimationFrame(() => {
    segUpdaters.forEach((fn) => fn());
    if (scrollId) document.getElementById(scrollId)?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    updateScrollState();
  });
}

/* ============================================================
   13. SPOTLIGHT (Ctrl+K), LIGHTBOX, NOTES & NAVIGATION
   ============================================================ */
function openImgDialog(src, cap) {
  const dlg = document.getElementById('img-dialog');
  document.getElementById('img-pic').src = safeUrl(src);
  document.getElementById('img-pic').alt = cap;
  document.getElementById('img-cap').textContent = cap;
  document.getElementById('img-cap').hidden = !cap;
  dlg.showModal();
}

function renderSpotlight(q = '') {
  const query = q.trim().toLowerCase();
  const quick = [
    { group: 'Actions', label: 'Today spotlight briefing', sub: 'Section', run: () => showHome('today', true) },
    { group: 'Actions', label: '3×2 Liquid Glass motion gallery', sub: 'Interactive', run: () => showHome('motion', true) },
    { group: 'Actions', label: 'Play 60fps Liquid Glass MP4 loop', sub: '1080p video', run: () => {
      showHome('motion', true);
      document.querySelector('[data-motion-mode="video"]')?.click();
    }},
    { group: 'Actions', label: 'Private MCP studio simulator', sub: 'iOS sheet', run: () => { showHome('studio', true); simulateMcp('studio-video-a'); } },
    { group: 'Actions', label: state.soundOn ? 'Mute iOS haptic ticks' : 'Enable iOS haptic ticks', sub: 'Audio', run: () => {
      document.querySelector('[data-sound-switch]')?.click();
    }},
  ];
  const items = [
    ...state.posts.map((p) => ({
      group: 'Articles',
      label: p.title,
      sub: `${p.issue} · ${p.category}`,
      hay: `${p.title} ${p.excerpt} ${p.category} ${(p.tags || []).join(' ')}`.toLowerCase(),
      run: () => openArticle(p.slug, true),
    })),
    ...quick,
  ].filter((it) => !query || (it.hay || `${it.label} ${it.sub}`).includes(query));

  state.spotItems = items.slice(0, 12);
  state.spotIdx = 0;
  const box = document.getElementById('spotlight-results');
  if (!state.spotItems.length) {
    box.innerHTML = '<div class="spot-group">No matching results.</div>';
    return;
  }
  let html = '';
  let grp = '';
  state.spotItems.forEach((it, idx) => {
    if (it.group !== grp) { grp = it.group; html += `<div class="spot-group">${esc(grp)}</div>`; }
    html += `<button type="button" class="spot-item${idx === 0 ? ' is-selected' : ''}" data-sidx="${idx}"><span>${esc(it.label)}</span><span class="spot-sub">${esc(it.sub)}</span></button>`;
  });
  box.innerHTML = html;
  box.querySelectorAll('[data-sidx]').forEach((b) => {
    b.addEventListener('click', () => {
      const chosen = state.spotItems[Number(b.dataset.sidx)];
      document.getElementById('spotlight-dialog').close();
      chosen?.run();
    });
  });
}

function openSpotlight() {
  const dlg = document.getElementById('spotlight-dialog');
  const inp = document.getElementById('spotlight-input');
  inp.value = '';
  inp.closest('[data-ios-search]')?.classList.remove('has-value');
  renderSpotlight('');
  dlg.showModal();
  inp.focus();
}

function renderNotes(container, list) {
  if (!container) return;
  if (!list.length) {
    container.innerHTML = '<div class="note-row"><p class="empty-msg" style="padding:4px 0;">No notes yet.</p></div>';
    return;
  }
  container.innerHTML = list.map((n) => `
    <div class="note-row">
      <p>${esc(n.message)}</p>
      <div class="note-time">${esc(formatDateTime(n.created_at))}</div>
    </div>
  `).join('');
}

async function loadNotes() {
  try {
    const r = await fetch('/api/notes');
    if (r.ok) {
      const d = await r.json();
      renderNotes(document.getElementById('home-notes-list'), d.notes || []);
    }
  } catch {}
}

function updateScrollState() {
  const sy = window.scrollY;
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const pct = Math.min(100, Math.max(0, (sy / max) * 100));
  document.getElementById('scroll-progress').style.width = `${pct.toFixed(2)}%`;
  const dp = document.getElementById('dock-pct');
  if (dp) dp.textContent = `${Math.round(pct)}%`;

  // Drive global immersive backdrop depth: crystal clear at Hero (y=0), gentle optical depth on scroll
  const backdrop = document.getElementById('immersive-backdrop');
  if (backdrop) {
    const depth = state.currentSlug ? 0.85 : Math.min(0.85, Math.max(0, (sy - 140) / 560) * 0.85);
    const scale = 1.01 + (pct / 100) * 0.065;
    backdrop.style.setProperty('--bg-veil', depth.toFixed(3));
    backdrop.style.setProperty('--bg-scale', scale.toFixed(4));
  }
  document.body.classList.toggle('in-reader', Boolean(state.currentSlug));

  const links = document.querySelectorAll('.nav-links a[data-scroll]');
  if (state.currentSlug) {
    links.forEach((a) => a.classList.toggle('is-current', a.dataset.scroll === 'library'));
    return;
  }
  let cur = '';
  for (const id of ['today', 'motion', 'library', 'studio']) {
    const el = document.getElementById(id);
    if (el && sy >= el.offsetTop - 160) cur = id;
  }
  links.forEach((a) => a.classList.toggle('is-current', a.dataset.scroll === cur));
}

function initChrome() {
  const mBtn = document.getElementById('mobile-menu-btn');
  const mSheet = document.getElementById('mobile-sheet');
  mBtn?.addEventListener('click', () => {
    const open = mSheet.hidden;
    mSheet.hidden = !open;
    mBtn.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('[data-scroll]').forEach((a) => {
    a.addEventListener('click', (ev) => {
      ev.preventDefault();
      mSheet.hidden = true;
      mBtn?.setAttribute('aria-expanded', 'false');
      const id = a.dataset.scroll;
      if (state.currentSlug) showHome(id, true);
      else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-nav="home"]').forEach((a) => {
    a.addEventListener('click', (ev) => { ev.preventDefault(); showHome(null, true); });
  });
  document.querySelectorAll('[data-nav="library"]').forEach((a) => {
    a.addEventListener('click', (ev) => { ev.preventDefault(); showHome('library', true); });
  });

  document.getElementById('spotlight-btn')?.addEventListener('click', openSpotlight);
  const sDlg = document.getElementById('spotlight-dialog');
  sDlg?.addEventListener('click', (ev) => { if (ev.target === sDlg) sDlg.close(); });
  document.getElementById('spotlight-input')?.addEventListener('keydown', (ev) => {
    if (!state.spotItems.length) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); state.spotIdx = (state.spotIdx + 1) % state.spotItems.length; }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); state.spotIdx = (state.spotIdx - 1 + state.spotItems.length) % state.spotItems.length; }
    else if (ev.key === 'Enter') {
      ev.preventDefault();
      const c = state.spotItems[state.spotIdx];
      sDlg.close();
      c?.run();
      return;
    } else return;
    document.querySelectorAll('.spot-item').forEach((n, i) => {
      n.classList.toggle('is-selected', i === state.spotIdx);
      if (i === state.spotIdx) n.scrollIntoView({ block: 'nearest' });
    });
  });

  window.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if (sDlg.open) sDlg.close();
      else openSpotlight();
    }
  });

  const iDlg = document.getElementById('img-dialog');
  document.getElementById('img-close')?.addEventListener('click', () => iDlg.close());
  iDlg?.addEventListener('click', (ev) => { if (ev.target === iDlg) iDlg.close(); });
  document.getElementById('art-cover-wrap')?.addEventListener('click', () => {
    const img = document.getElementById('art-cover');
    if (img?.src) openImgDialog(img.src, document.getElementById('art-title').textContent);
  });

  // Reading dock actions
  document.getElementById('dock-listen-btn')?.addEventListener('click', () => {
    const title = document.getElementById('art-title').textContent;
    const excerpt = document.getElementById('art-excerpt').textContent;
    toggleSpeaking(`${title}。${excerpt}`);
  });
  document.getElementById('dock-share-btn')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    const b = document.getElementById('dock-share-btn');
    b.textContent = '✓ Copied';
    playTick(840, 0.024);
    showToast('Article link copied');
    window.setTimeout(() => { b.textContent = 'Share'; }, 1600);
  });

  // D1 Notes forms
  document.getElementById('home-note-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msgEl = document.getElementById('note-message');
    const mailEl = document.getElementById('note-email');
    const st = document.getElementById('home-note-status');
    const btn = document.getElementById('home-note-btn');
    btn.disabled = true;
    try {
      const r = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msgEl.value.trim(), email: mailEl.value.trim() || undefined }),
      });
      const d = await r.json();
      if (!r.ok) { st.textContent = d.error || 'Failed'; return; }
      msgEl.value = '';
      mailEl.value = '';
      btn.textContent = '✓ Done';
      st.textContent = 'Saved to Cloudflare D1.';
      playTick(840, 0.025);
      showToast('Note saved');
      window.setTimeout(() => { btn.textContent = 'Send Note'; }, 1800);
      await loadNotes();
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('art-note-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!state.currentSlug) return;
    const msgEl = document.getElementById('art-note-message');
    const st = document.getElementById('art-note-status');
    const r = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msgEl.value.trim(), postSlug: state.currentSlug }),
    });
    if (r.ok) {
      msgEl.value = '';
      st.textContent = 'Posted.';
      playTick(820, 0.024);
      const lr = await fetch(`/api/notes?slug=${encodeURIComponent(state.currentSlug)}`);
      if (lr.ok) renderNotes(document.getElementById('art-notes-list'), (await lr.json()).notes || []);
    }
  });

  window.addEventListener('popstate', () => {
    const m = window.location.pathname.match(/^\/journal\/([^/]+)\/?$/);
    if (m) openArticle(decodeURIComponent(m[1]), false);
    else showHome(window.location.hash ? window.location.hash.slice(1) : null, false);
  });

  window.addEventListener('scroll', () => window.requestAnimationFrame(updateScrollState), { passive: true });
}

async function boot() {
  initChrome();
  initSwitches();
  initSegmentedControls();
  initSliders();
  initSearchBars();
  initMorphAndLab();
  initHeroVideoAndPrompts();
  initStudio();
  startSpringLoop();
  updateScrollState();

  await Promise.all([fetchMeta(), fetchPosts(), loadNotes()]);

  const m = window.location.pathname.match(/^\/journal\/([^/]+)\/?$/);
  if (m) await openArticle(decodeURIComponent(m[1]), false);
  else if (window.location.hash) {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    updateScrollState();
  }
}

boot();
