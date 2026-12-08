/**
 * HaizhuAI · Floral Express Journal — Global Dynamic Interactive Engine
 * Systems:
 *  1. Ambient seasonal bokeh canvas (scroll-velocity + pointer-breeze reactive)
 *  2. Desktop spring-damped optical cursor lens & magnetic buttons
 *  3. Global live seasonal atmosphere switcher (Auto / Spring / Summer / Autumn / Winter)
 *  4. 4-act scroll-linked typography + 3D stereoscopic parallax + optical dolly zoom
 *  5. Draggable Before/After season comparison curtain (mouse, touch, keyboard)
 *  6. Sliding tab underline ink indicators
 *  7. Progressive scroll reveals & image parallax
 *  8. Interactive sealed MCP pipeline trace simulator
 *  9. Global Ctrl+K / Cmd+K command palette + Cinema 1080p modal + Image zoom lightbox
 * 10. Notion/D1 journal filter, View Transitions reader (/journal/:slug), sticky TOC, D1 notes
 */

const PLATES = {
  spring: {
    label: 'Spring',
    videoSec: 0.08,
    src: '/media/poster-spring.jpg',
    alt: 'Vintage subway carriage filled with spring blush-pink and ivory hydrangeas facing a centered ochre-yellow door',
    title: 'Spring hydrangeas and trailing eucalyptus',
    desc: 'Soft morning daylight glides over blush-pink and ivory hydrangeas spilling off slatted timber benches around brass straps and the centered ochre-yellow door.',
  },
  summer: {
    label: 'Summer',
    videoSec: 1.4,
    src: '/media/plate-summer.jpg',
    alt: 'Vintage glass-roof subway carriage filled with lush midsummer ferns, white delphiniums, and peonies',
    title: 'Summer glass-roof conservatory',
    desc: 'Vaulted windows brighten emerald ferns, white delphiniums, cream peonies, and climbing ivy framing the same centered ochre-yellow door.',
  },
  autumn: {
    label: 'Autumn',
    videoSec: 3.6,
    src: '/media/plate-autumn.jpg',
    alt: 'Vintage subway carriage in autumn filled with golden chrysanthemums, amber marigolds, and dried wheat stalks',
    title: 'Autumn wheat and amber chrysanthemums',
    desc: 'Late afternoon honeyed light settles across golden bouquets, dried wheat, and ginkgo foliage along the full symmetry of the vintage aisle.',
  },
  winter: {
    label: 'Winter',
    videoSec: 7.25,
    src: '/media/plate-winter.jpg',
    alt: 'Vintage green-velvet subway carriage draped with frosted white willow branches, hellebores, and pinecones',
    title: 'Winter frost and pale hellebores',
    desc: 'Silver dusty miller, snow-dusted pinecones, and frosted branches quiet the carriage while cool diffused winter light glows behind the yellow door.',
  },
};

const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];

const SEASON_GRADES = {
  spring: 'rgba(246, 214, 222, 0.04)',
  summer: 'rgba(195, 228, 206, 0.05)',
  autumn: 'rgba(218, 158, 62, 0.09)',
  winter: 'rgba(182, 208, 228, 0.09)',
};

const MOTES_PALETTE = {
  spring: [[242, 202, 212], [252, 246, 242], [220, 178, 188]],
  summer: [[182, 224, 196], [244, 246, 232], [228, 208, 140]],
  autumn: [[232, 176, 72], [214, 134, 48], [248, 220, 156]],
  winter: [[226, 238, 248], [250, 252, 255], [176, 202, 224]],
};

const ALIAS_TRACES = {
  'studio-image-a': {
    tool: 'workbench_generate_image',
    model: 'seedream5.0_pro',
    kind: '16:9 keyframe plate',
    saved: 'poster-spring.jpg',
    bytes: 228134,
    latencyMs: 69054,
    fingerprint: 'sha256:e6ae71ee',
  },
  'studio-image-b': {
    tool: 'workbench_generate_image',
    model: 'gpt-image261k',
    kind: '16:9 backup studio',
    saved: 'editorial-plate.png',
    bytes: 412890,
    latencyMs: 28410,
    fingerprint: 'sha256:0a73af28',
  },
  'studio-video-a': {
    tool: 'workbench_generate_video',
    model: 'veo-3.1',
    kind: '1080p 24fps seasonal dolly',
    saved: 'floral-train-veo31.mp4',
    bytes: 15601237,
    latencyMs: 184200,
    fingerprint: 'sha256:813a591b',
    jobToken: 'vjob_48d6e6f7e9a722f9',
  },
};

const params = new URLSearchParams(window.location.search);
const IS_REEL = params.get('reel') === '1';

const state = {
  posts: [],
  meta: null,
  season: 'All',
  category: 'All',
  query: '',
  currentSlug: null,
  moodLock: 'auto', // 'auto' | 'spring' | 'summer' | 'autumn' | 'winter'
  activeMood: 'spring',
  motesEnabled: !IS_REEL,
  filmProgress: 0,
  lastScrollY: window.scrollY,
  scrollVelocity: 0,
  pointerX: window.innerWidth * 0.5,
  pointerY: window.innerHeight * 0.5,
  pointerActive: false,
  lensX: window.innerWidth * 0.5,
  lensY: window.innerHeight * 0.5,
  parallaxX: 0,
  parallaxY: 0,
  selectedAlias: 'studio-image-a',
  simRunning: false,
  cmdIndex: 0,
  cmdItems: [],
  toastTimer: null,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  finePointer: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
};

const els = {
  ambientCanvas: document.getElementById('ambient-canvas'),
  cursorLens: document.getElementById('cursor-lens'),
  cursorLabel: document.getElementById('cursor-label'),
  cursorDot: document.getElementById('cursor-dot'),
  scrollProgress: document.getElementById('scroll-progress'),
  header: document.getElementById('site-header'),
  navLinks: [...document.querySelectorAll('.site-nav a[data-scroll]')],
  homeView: document.getElementById('home-view'),
  articleView: document.getElementById('article-view'),
  filmTrack: document.getElementById('film'),
  filmMediaRig: document.getElementById('film-media-rig'),
  actsLayer: document.getElementById('acts-layer'),
  heroVideo: document.getElementById('hero-video'),
  filmGrade: document.getElementById('film-grade'),
  filmToggle: document.getElementById('film-toggle'),
  iconPause: document.getElementById('icon-pause'),
  iconPlay: document.getElementById('icon-play'),
  acts: [...document.querySelectorAll('.film-act')],
  railSteps: [...document.querySelectorAll('.rail-step')],
  mobileBtn: document.getElementById('mobile-menu-btn'),
  mobileDrawer: document.getElementById('mobile-drawer'),
  featuredSlot: document.getElementById('featured-slot'),
  journalList: document.getElementById('journal-list'),
  journalCount: document.getElementById('journal-count'),
  journalSyncMeta: document.getElementById('journal-sync-meta'),
  seasonTabsWrap: document.getElementById('season-tabs'),
  seasonTabs: [...document.querySelectorAll('#season-tabs .underline-tab')],
  categorySelect: document.getElementById('category-select'),
  searchInput: document.getElementById('search-input'),
  plateTabsWrap: document.getElementById('plate-tabs'),
  plateTabs: [...document.querySelectorAll('#plate-tabs .underline-tab')],
  plateModeBtns: [...document.querySelectorAll('[data-plate-mode]')],
  plateSingleWrap: document.getElementById('plate-single-wrap'),
  plateCompareWrap: document.getElementById('plate-compare-wrap'),
  plateFigureZoom: document.getElementById('plate-figure-zoom'),
  plateMainImg: document.getElementById('plate-main-img'),
  plateTitle: document.getElementById('plate-title'),
  plateDesc: document.getElementById('plate-desc'),
  stripThumbs: [...document.querySelectorAll('.strip-thumb')],
  compareLeftSel: document.getElementById('compare-left-select'),
  compareRightSel: document.getElementById('compare-right-select'),
  compareImgLeft: document.getElementById('compare-img-left'),
  compareImgRight: document.getElementById('compare-img-right'),
  compareClipLeft: document.getElementById('compare-clip-left'),
  compareDivider: document.getElementById('compare-divider'),
  compareViewport: document.getElementById('compare-viewport'),
  comparePct: document.getElementById('compare-pct'),
  copyPromptBtn: document.getElementById('copy-prompt-btn'),
  promptText: document.getElementById('director-prompt-text'),
  simRunBtn: document.getElementById('sim-run-btn'),
  aliasRows: [...document.querySelectorAll('.alias-row')],
  flowNodes: [...document.querySelectorAll('.flow-node')],
  flowEdges: [...document.querySelectorAll('.flow-edge')],
  flowPulse: document.getElementById('flow-pulse'),
  traceStepLabel: document.getElementById('trace-step-label'),
  traceOutput: document.getElementById('trace-output'),
  homeNoteForm: document.getElementById('home-note-form'),
  homeNoteMsg: document.getElementById('note-message'),
  homeNoteEmail: document.getElementById('note-email'),
  homeNoteStatus: document.getElementById('home-note-status'),
  homeNotesList: document.getElementById('home-notes-list'),
  artTitle: document.getElementById('art-title'),
  artMeta: document.getElementById('art-meta'),
  artExcerpt: document.getElementById('art-excerpt'),
  artCover: document.getElementById('art-cover'),
  artCoverWrap: document.getElementById('art-cover-wrap'),
  artBodyLayout: document.querySelector('.article-body-layout'),
  artTocAside: document.getElementById('art-toc-aside'),
  artTocList: document.getElementById('art-toc-list'),
  artBody: document.getElementById('art-body'),
  artSourceBar: document.getElementById('art-source-bar'),
  artPager: document.getElementById('art-pager'),
  artNoteForm: document.getElementById('art-note-form'),
  artNoteMsg: document.getElementById('art-note-message'),
  artNoteStatus: document.getElementById('art-note-status'),
  artNotesList: document.getElementById('art-notes-list'),
  moodDock: document.getElementById('mood-dock'),
  moodTrigger: document.getElementById('mood-trigger'),
  moodMenu: document.getElementById('mood-menu'),
  moodCurrentLabel: document.getElementById('mood-current-label'),
  moodOptions: [...document.querySelectorAll('[data-set-mood]')],
  backTopBtn: document.getElementById('back-top-btn'),
  cmdTrigger: document.getElementById('cmd-trigger'),
  cmdTriggerMobile: document.getElementById('cmd-trigger-mobile'),
  cmdDialog: document.getElementById('cmd-dialog'),
  cmdInput: document.getElementById('cmd-input'),
  cmdClose: document.getElementById('cmd-close'),
  cmdResults: document.getElementById('cmd-results'),
  openCinemaBtn: document.getElementById('open-cinema-btn'),
  cinemaDialog: document.getElementById('cinema-dialog'),
  cinemaVideo: document.getElementById('cinema-video'),
  cinemaDownload: document.getElementById('cinema-download'),
  cinemaClose: document.getElementById('cinema-close'),
  cinemaCutBtns: [...document.querySelectorAll('[data-reel-src]')],
  imgDialog: document.getElementById('img-dialog'),
  imgDialogPic: document.getElementById('img-dialog-pic'),
  imgDialogCap: document.getElementById('img-dialog-cap'),
  imgClose: document.getElementById('img-close'),
  toast: document.getElementById('toast'),
};

function esc(str) {
  return String(str ?? '')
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

function showToast(msg) {
  if (!els.toast || IS_REEL) return;
  els.toast.textContent = msg;
  els.toast.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function withViewTransition(fn) {
  if (!state.reducedMotion && typeof document.startViewTransition === 'function') {
    document.startViewTransition(() => fn());
  } else {
    fn();
  }
}

/* ============================================================
   GLOBAL SEASON MOOD CONTROLLER
   ============================================================ */
function applyMood(seasonKey) {
  if (!SEASON_KEYS.includes(seasonKey)) return;
  if (state.activeMood === seasonKey) return;
  state.activeMood = seasonKey;
  document.documentElement.setAttribute('data-season-mood', seasonKey);
  if (els.filmGrade) {
    els.filmGrade.style.backgroundColor = SEASON_GRADES[seasonKey] || 'transparent';
  }
  if (els.moodCurrentLabel) {
    const title = PLATES[seasonKey]?.label || 'Spring';
    els.moodCurrentLabel.textContent = state.moodLock === 'auto' ? title : `${title} (locked)`;
  }
}

function setMoodLock(mode, notify = true) {
  state.moodLock = mode;
  els.moodOptions.forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.setMood === mode));
  });
  if (mode === 'auto') {
    const idx = Math.min(3, Math.floor(state.filmProgress * 4));
    state.activeMood = '';
    applyMood(SEASON_KEYS[idx]);
    if (notify) showToast('Season atmosphere: Auto by scroll');
  } else {
    state.activeMood = '';
    applyMood(mode);
    selectPlate(mode);
    if (notify) showToast(`Season atmosphere: ${PLATES[mode]?.label || mode}`);
  }
  els.moodMenu.hidden = true;
  els.moodTrigger.setAttribute('aria-expanded', 'false');
}

function initMoodDock() {
  els.moodTrigger?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const opening = els.moodMenu.hidden;
    els.moodMenu.hidden = !opening;
    els.moodTrigger.setAttribute('aria-expanded', String(opening));
  });

  els.moodOptions.forEach((btn) => {
    btn.addEventListener('click', () => setMoodLock(btn.dataset.setMood || 'auto', true));
  });

  document.addEventListener('click', (ev) => {
    if (!els.moodMenu.hidden && !els.moodDock.contains(ev.target)) {
      els.moodMenu.hidden = true;
      els.moodTrigger.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ============================================================
   AMBIENT SEASONAL BOKEH CANVAS (Soft, Sparse, Reactive)
   ============================================================ */
let motes = [];
let ctx2d = null;

function initAmbientCanvas() {
  const canvas = els.ambientCanvas;
  if (!canvas || state.reducedMotion || IS_REEL) return;
  ctx2d = canvas.getContext('2d');
  if (!ctx2d) return;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const count = window.innerWidth < 720 ? 12 : 22;
  motes = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: 1.6 + Math.random() * 3.4,
    vx: (Math.random() - 0.5) * 0.28,
    vy: 0.14 + Math.random() * 0.34,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.015,
    angle: Math.random() * Math.PI,
    alpha: 0.18 + Math.random() * 0.34,
    shade: i % 3,
    depth: 0.4 + Math.random() * 0.9,
  }));
}

function drawAmbientMotes(onFilm) {
  if (!ctx2d || !state.motesEnabled || state.reducedMotion || IS_REEL) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx2d.clearRect(0, 0, w, h);

  const pal = MOTES_PALETTE[state.activeMood] || MOTES_PALETTE.spring;
  const alphaBoost = onFilm ? 1.0 : 0.46; // Very quiet over light reading canvas
  const velKick = Math.max(-6, Math.min(6, state.scrollVelocity * 0.12));

  for (const m of motes) {
    m.phase += 0.014;
    m.angle += m.spin;
    m.x += m.vx + Math.sin(m.phase) * 0.22;
    m.y += m.vy * m.depth - velKick * m.depth;

    // Gentle pointer breeze repulsion
    if (state.pointerActive) {
      const dx = m.x - state.pointerX;
      const dy = m.y - state.pointerY;
      const distSq = dx * dx + dy * dy;
      if (distSq < 19600 && distSq > 4) {
        const dist = Math.sqrt(distSq);
        const force = (1 - dist / 140) * 0.65;
        m.x += (dx / dist) * force;
        m.y += (dy / dist) * force;
      }
    }

    if (m.y > h + 16) { m.y = -14; m.x = Math.random() * w; }
    if (m.y < -16) { m.y = h + 14; m.x = Math.random() * w; }
    if (m.x > w + 16) m.x = -14;
    if (m.x < -16) m.x = w + 14;

    const [r, g, b] = pal[m.shade];
    const a = (m.alpha * alphaBoost * (onFilm ? 1 : 0.9)).toFixed(3);
    ctx2d.save();
    ctx2d.translate(m.x, m.y);
    ctx2d.rotate(m.angle);
    ctx2d.fillStyle = onFilm
      ? `rgba(${r}, ${g}, ${b}, ${a})`
      : `rgba(${Math.max(40, r - 60)}, ${Math.max(40, g - 60)}, ${Math.max(40, b - 60)}, ${a})`;
    ctx2d.beginPath();
    if (state.activeMood === 'spring' || state.activeMood === 'autumn') {
      // Soft elliptical petal / leaf speck
      ctx2d.ellipse(0, 0, m.r * 1.45, m.r * 0.72, 0, 0, Math.PI * 2);
    } else {
      ctx2d.arc(0, 0, m.r, 0, Math.PI * 2);
    }
    ctx2d.fill();
    ctx2d.restore();
  }
}

/* ============================================================
   OPTICAL CURSOR LENS & MAGNETIC BUTTONS
   ============================================================ */
function initPointerEffects() {
  if (!state.finePointer || state.reducedMotion || IS_REEL) return;

  window.addEventListener('pointermove', (ev) => {
    state.pointerX = ev.clientX;
    state.pointerY = ev.clientY;
    if (!state.pointerActive) {
      state.pointerActive = true;
      state.lensX = ev.clientX;
      state.lensY = ev.clientY;
      els.cursorLens?.classList.add('is-visible');
      els.cursorDot?.classList.add('is-visible');
    }

    const target = ev.target instanceof Element ? ev.target.closest('[data-cursor]') : null;
    const label = target ? target.getAttribute('data-cursor') : '';
    if (label) {
      els.cursorLabel.textContent = label;
      els.cursorLens.classList.add('has-label');
    } else {
      els.cursorLens.classList.remove('has-label');
    }

    const onDark = !state.currentSlug && window.scrollY < (els.filmTrack?.offsetHeight || 0) - 88 && !els.cinemaDialog?.open
      ? true
      : Boolean(ev.target instanceof Element && ev.target.closest('.cinema-dialog, .img-dialog, .trace-box, .code-wrap'));
    els.cursorLens.classList.toggle('on-dark', onDark);
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    state.pointerActive = false;
    els.cursorLens?.classList.remove('is-visible');
    els.cursorDot?.classList.remove('is-visible');
  });

  // Bind magnetic pull dynamically (supports lead/article re-rendered buttons too)
  document.addEventListener('pointermove', (ev) => {
    const mag = ev.target instanceof Element ? ev.target.closest('[data-magnetic]') : null;
    if (!mag) return;
    const rect = mag.getBoundingClientRect();
    const rx = ((ev.clientX - rect.left) / rect.width - 0.5) * 10;
    const ry = ((ev.clientY - rect.top) / rect.height - 0.5) * 8;
    mag.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    if (!mag.__magBound) {
      mag.__magBound = true;
      mag.addEventListener('pointerleave', () => {
        mag.style.transform = '';
      });
    }
  }, { passive: true });
}

/* ============================================================
   SLIDING UNDERLINE TAB INK BAR
   ============================================================ */
function updateTabInk(wrap) {
  if (!wrap) return;
  const ink = wrap.querySelector('.tab-ink');
  const active = wrap.querySelector('.underline-tab[aria-selected="true"]');
  if (!ink || !active) return;
  const wrapRect = wrap.getBoundingClientRect();
  const actRect = active.getBoundingClientRect();
  if (actRect.width === 0) return;
  const left = actRect.left - wrapRect.left;
  ink.style.width = `${actRect.width.toFixed(1)}px`;
  ink.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
  wrap.classList.add('ink-ready');
}

/* ============================================================
   CLEAN MARKDOWN RENDERER (No unsafe HTML injection)
   ============================================================ */
function renderInline(raw) {
  let s = esc(raw);
  const codeHolders = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeHolders.length;
    codeHolders.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'));
    const ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${esc(href)}"${ext}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\*])\*([^\*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeHolders[Number(idx)] || '');
  return s;
}

function renderMarkdown(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let headingIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i += 1; continue; }

    const fence = trimmed.match(/^(`{3,})(.*)$/);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2].trim() || 'text';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(
        `<div class="code-wrap"><div class="code-bar"><span>${esc(lang)}</span><button type="button" class="code-copy" data-copy-code>Copy</button></div><pre><code>${esc(codeLines.join('\n'))}</code></pre></div>`
      );
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1];
      const src = safeUrl(imgMatch[2]);
      let caption = '';
      if (i + 1 < lines.length) {
        const nextTrim = lines[i + 1].trim();
        const capMatch = nextTrim.match(/^\*([^*]+)\*$/) || nextTrim.match(/^_([^_]+)_$/);
        if (capMatch) {
          caption = capMatch[1];
          i += 1;
        }
      }
      out.push(
        `<figure class="inline-fig" data-cursor="Zoom" data-zoom-src="${esc(src)}" data-zoom-cap="${esc(caption || alt)}"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" />${caption ? `<figcaption>${renderInline(caption)}</figcaption>` : ''}</figure>`
      );
      i += 1;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const lvl = Math.min(3, Math.max(2, hMatch[1].length));
      const hid = lvl === 2 ? ` id="sec-${headingIdx++}"` : '';
      out.push(`<h${lvl}${hid}>${renderInline(hMatch[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const parseRow = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      out.push(`<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote><p>${qLines.map(renderInline).join('<br />')}</p></blockquote>`);
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(`{3,}|#{1,4}\s|>\s?|[-*+]\s|\d+\.\s|!\[[^\]]*\]\()/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(pLines.join(' '))}</p>`);
  }

  return out.join('\n');
}

/* ============================================================
   4-ACT SCROLL CHOREOGRAPHY + UNIFIED 60FPS ANIMATION LOOP
   ============================================================ */
function computeActOpacity(progress, index, total) {
  const seg = 1 / total;
  const start = index * seg;
  const end = start + seg;
  const fade = seg * 0.24;

  if (index === 0) {
    if (progress <= end - fade) return 1;
    if (progress >= end) return 0;
    return 1 - (progress - (end - fade)) / fade;
  }
  if (index === total - 1) {
    if (progress <= start) return 0;
    if (progress >= start + fade) return 1;
    return (progress - start) / fade;
  }
  if (progress <= start || progress >= end) return 0;
  if (progress < start + fade) return (progress - start) / fade;
  if (progress > end - fade) return 1 - (progress - (end - fade)) / fade;
  return 1;
}

function updateScrollVisuals() {
  const sy = window.scrollY;
  const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const docPct = Math.min(100, Math.max(0, (sy / maxDoc) * 100));
  if (els.scrollProgress) {
    els.scrollProgress.style.width = `${docPct.toFixed(2)}%`;
  }

  if (els.backTopBtn) {
    els.backTopBtn.hidden = sy < window.innerHeight * 1.4;
  }

  if (state.currentSlug) {
    els.header.classList.remove('on-film');
    els.header.classList.add('is-solid');
    els.moodDock?.classList.remove('on-film');
    els.moodDock?.classList.add('is-solid');
    els.navLinks.forEach((a) => {
      a.classList.toggle('is-current', a.dataset.scroll === 'journal');
    });
    return;
  }

  const track = els.filmTrack;
  if (!track) return;
  const trackTop = track.offsetTop;
  const trackHeight = track.offsetHeight;
  const vh = window.innerHeight || 1;
  const scrollable = Math.max(1, trackHeight - vh);
  const progress = Math.min(1, Math.max(0, (sy - trackTop) / scrollable));
  state.filmProgress = progress;

  const pastFilm = sy >= trackHeight - 88;
  els.header.classList.toggle('is-solid', pastFilm);
  els.header.classList.toggle('on-film', !pastFilm);
  els.moodDock?.classList.toggle('is-solid', pastFilm);
  els.moodDock?.classList.toggle('on-film', !pastFilm);

  // Update active section indicator in top navigation
  const sections = ['film', 'seasons', 'journal', 'workbench'];
  let activeSec = 'film';
  for (const id of sections) {
    const node = document.getElementById(id);
    if (node && sy >= node.offsetTop - 180) activeSec = id;
  }
  els.navLinks.forEach((a) => {
    a.classList.toggle('is-current', a.dataset.scroll === activeSec);
  });

  // Subtle vertical image parallax on Lead Story photo
  if (!state.reducedMotion && !IS_REEL) {
    const leadImg = document.querySelector('.lead-media img');
    if (leadImg) {
      const rect = leadImg.parentElement.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const ratio = (rect.top + rect.height * 0.5) / vh - 0.5;
        leadImg.style.transform = `translate3d(0, ${(ratio * -28).toFixed(1)}px, 0)`;
      }
    }
  }

  if (state.reducedMotion) return;

  const total = els.acts.length;
  let dominantIdx = 0;
  let dominantOpacity = -1;

  els.acts.forEach((act, idx) => {
    const opacity = computeActOpacity(progress, idx, total);
    const segCenter = (idx + 0.5) / total;
    const delta = progress - segCenter;
    const shiftY = idx === 0 && progress < 0.08 ? 0 : Math.max(-28, Math.min(28, -delta * 96));

    act.style.opacity = opacity.toFixed(3);
    act.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
    const active = opacity > 0.35;
    act.classList.toggle('is-active', active);
    act.setAttribute('aria-hidden', active ? 'false' : 'true');

    if (opacity > dominantOpacity) {
      dominantOpacity = opacity;
      dominantIdx = idx;
    }
  });

  els.railSteps.forEach((btn, idx) => {
    const isNow = idx === dominantIdx;
    btn.classList.toggle('is-active', isNow);
    if (isNow) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });

  if (state.moodLock === 'auto') {
    applyMood(SEASON_KEYS[dominantIdx] || 'spring');
  }
}

function startMotionLoop() {
  if (state.reducedMotion || IS_REEL) return;

  const frame = () => {
    // Scroll velocity decay for ambient motes
    const dy = window.scrollY - state.lastScrollY;
    state.lastScrollY = window.scrollY;
    state.scrollVelocity = state.scrollVelocity * 0.86 + dy * 0.14;

    // Spring-interpolated desktop cursor lens
    if (state.finePointer && state.pointerActive && els.cursorLens && els.cursorDot) {
      state.lensX += (state.pointerX - state.lensX) * 0.18;
      state.lensY += (state.pointerY - state.lensY) * 0.18;
      els.cursorLens.style.transform = `translate3d(${state.lensX.toFixed(1)}px, ${state.lensY.toFixed(1)}px, 0)`;
      els.cursorDot.style.transform = `translate3d(${state.pointerX.toFixed(1)}px, ${state.pointerY.toFixed(1)}px, 0)`;
    }

    // Stereoscopic film stage parallax + scroll-linked optical dolly zoom
    const onFilm = !state.currentSlug && window.scrollY < (els.filmTrack?.offsetHeight || 0);
    if (onFilm && els.filmMediaRig && els.actsLayer) {
      const nx = state.pointerActive ? (state.pointerX / Math.max(1, window.innerWidth) - 0.5) : 0;
      const ny = state.pointerActive ? (state.pointerY / Math.max(1, window.innerHeight) - 0.5) : 0;
      state.parallaxX += (nx - state.parallaxX) * 0.06;
      state.parallaxY += (ny - state.parallaxY) * 0.06;

      const dollyScale = 1.03 + state.filmProgress * 0.085;
      const bx = (-state.parallaxX * 22).toFixed(2);
      const by = (-state.parallaxY * 14).toFixed(2);
      els.filmMediaRig.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(${dollyScale.toFixed(4)})`;

      const tx = (state.parallaxX * 10).toFixed(2);
      const ty = (state.parallaxY * 6).toFixed(2);
      els.actsLayer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }

    drawAmbientMotes(onFilm);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

function initScrollReveals() {
  if (state.reducedMotion || IS_REEL || typeof IntersectionObserver === 'undefined') return;
  const targets = [...document.querySelectorAll('.reveal-block')];
  const vh = window.innerHeight || 900;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting || e.boundingClientRect.top < vh) {
          e.target.classList.add('is-revealed');
          e.target.classList.remove('will-reveal');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '80px 0px -4% 0px', threshold: 0.01 }
  );
  for (const el of targets) {
    if (el.getBoundingClientRect().top > vh * 1.05) {
      el.classList.add('will-reveal');
      io.observe(el);
    }
  }
}

function initVideoStage() {
  const video = els.heroVideo;
  if (!video) return;

  const markReady = () => video.classList.add('is-ready');
  video.addEventListener('loadeddata', markReady, { once: true });
  video.addEventListener('playing', markReady, { once: true });
  if (video.readyState >= 2) markReady();

  if (!state.reducedMotion) {
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } else {
    video.pause();
  }

  els.filmToggle?.addEventListener('click', () => {
    if (video.paused) {
      video.play().catch(() => {});
      els.iconPause.hidden = false;
      els.iconPlay.hidden = true;
      els.filmToggle.setAttribute('aria-label', 'Pause background video');
      showToast('Background film playing');
    } else {
      video.pause();
      els.iconPause.hidden = true;
      els.iconPlay.hidden = false;
      els.filmToggle.setAttribute('aria-label', 'Play background video');
      showToast('Background film paused');
    }
  });

  els.railSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpAct || 0);
      const seasonKey = SEASON_KEYS[idx] || 'spring';
      const scrollable = Math.max(1, els.filmTrack.offsetHeight - window.innerHeight);
      const targetProgress = idx === 0 ? 0 : (idx + 0.45) / els.acts.length;
      window.scrollTo({ top: Math.round(scrollable * targetProgress), behavior: 'smooth' });
      // Gently cue the background train video right into the clicked season!
      if (video.readyState >= 1 && Number.isFinite(video.duration)) {
        const targetSec = Math.min(video.duration - 0.1, PLATES[seasonKey]?.videoSec ?? 0);
        try { video.currentTime = targetSec; } catch {}
      }
    });
  });

  window.__setFilmProgress = (p) => {
    const scrollable = Math.max(1, els.filmTrack.offsetHeight - window.innerHeight);
    window.scrollTo(0, Math.round(Math.min(1, Math.max(0, p)) * scrollable));
    updateScrollVisuals();
  };

  if (IS_REEL) {
    document.body.classList.add('reel-mode');
  }
}

/* ============================================================
   SEASONAL PLATE STUDY & DRAGGABLE BEFORE/AFTER COMPARATOR
   ============================================================ */
function selectPlate(key) {
  const plate = PLATES[key] || PLATES.spring;
  els.plateTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.plate === key)));
  els.stripThumbs.forEach((b) => b.classList.toggle('is-active', b.dataset.plate === key));
  updateTabInk(els.plateTabsWrap);

  if (els.plateMainImg.getAttribute('src') !== plate.src) {
    els.plateMainImg.classList.add('is-swapping');
    window.setTimeout(() => {
      els.plateMainImg.src = plate.src;
      els.plateMainImg.alt = plate.alt;
      els.plateMainImg.onload = () => els.plateMainImg.classList.remove('is-swapping');
      window.setTimeout(() => els.plateMainImg.classList.remove('is-swapping'), 180);
    }, 100);
  }
  els.plateTitle.textContent = plate.title;
  els.plateDesc.textContent = plate.desc;
}

function setComparePosition(pct) {
  const clamped = Math.max(5, Math.min(95, pct));
  els.compareClipLeft.style.clipPath = `inset(0 ${(100 - clamped).toFixed(2)}% 0 0)`;
  els.compareDivider.style.left = `${clamped.toFixed(2)}%`;
  els.compareViewport.setAttribute('aria-valuenow', String(Math.round(clamped)));
  if (els.comparePct) {
    els.comparePct.textContent = `${Math.round(clamped)}% / ${Math.round(100 - clamped)}%`;
  }
}

function setPlateMode(mode) {
  const isCompare = mode === 'compare';
  els.plateModeBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.plateMode === mode)));
  els.plateSingleWrap.hidden = isCompare;
  els.plateCompareWrap.hidden = !isCompare;
  if (!isCompare) {
    window.requestAnimationFrame(() => updateTabInk(els.plateTabsWrap));
  }
}

function initPlateStudy() {
  els.plateTabs.forEach((tab) => tab.addEventListener('click', () => {
    setPlateMode('single');
    selectPlate(tab.dataset.plate);
  }));
  els.stripThumbs.forEach((btn) => btn.addEventListener('click', () => {
    const key = btn.dataset.plate;
    if (!els.plateCompareWrap.hidden) {
      els.compareRightSel.value = key;
      els.compareImgRight.src = PLATES[key].src;
      showToast(`Right curtain: ${PLATES[key].label}`);
    } else {
      selectPlate(key);
    }
  }));

  els.plateModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setPlateMode(btn.dataset.plateMode));
  });

  // Draggable split curtain comparator
  const vp = els.compareViewport;
  if (vp) {
    let dragging = false;
    const moveFromClientX = (clientX) => {
      const rect = vp.getBoundingClientRect();
      if (rect.width <= 0) return;
      setComparePosition(((clientX - rect.left) / rect.width) * 100);
    };
    vp.addEventListener('pointerdown', (ev) => {
      dragging = true;
      vp.setPointerCapture(ev.pointerId);
      moveFromClientX(ev.clientX);
    });
    vp.addEventListener('pointermove', (ev) => {
      if (dragging) moveFromClientX(ev.clientX);
    });
    const endDrag = () => { dragging = false; };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
    vp.addEventListener('keydown', (ev) => {
      const cur = Number(vp.getAttribute('aria-valuenow') || 50);
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); setComparePosition(cur - 5); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); setComparePosition(cur + 5); }
    });
  }

  els.compareLeftSel?.addEventListener('change', () => {
    const p = PLATES[els.compareLeftSel.value] || PLATES.spring;
    els.compareImgLeft.src = p.src;
    els.compareImgLeft.alt = p.alt;
  });
  els.compareRightSel?.addEventListener('change', () => {
    const p = PLATES[els.compareRightSel.value] || PLATES.winter;
    els.compareImgRight.src = p.src;
    els.compareImgRight.alt = p.alt;
  });

  els.plateFigureZoom?.addEventListener('click', () => {
    openImageLightbox(els.plateMainImg.src, els.plateTitle.textContent);
  });

  els.copyPromptBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(els.promptText.textContent.trim());
      els.copyPromptBtn.textContent = 'Copied';
      showToast('Director prompt copied');
      window.setTimeout(() => { els.copyPromptBtn.textContent = 'Copy prompt'; }, 1800);
    } catch {
      els.copyPromptBtn.textContent = 'Select text to copy';
    }
  });

  window.requestAnimationFrame(() => updateTabInk(els.plateTabsWrap));
}

/* ============================================================
   INTERACTIVE SEALED MCP PIPELINE SIMULATOR
   ============================================================ */
async function runWorkbenchSimulation(alias) {
  const spec = ALIAS_TRACES[alias] || ALIAS_TRACES['studio-image-a'];
  state.selectedAlias = alias;
  els.aliasRows.forEach((r) => r.classList.toggle('is-selected', r.dataset.alias === alias));

  if (state.simRunning) return;
  state.simRunning = true;
  if (els.simRunBtn) els.simRunBtn.disabled = true;

  const setActive = (stepIdx, edgeIdx, pulseX) => {
    els.flowNodes.forEach((n) => n.classList.toggle('is-lit', Number(n.dataset.step) === stepIdx));
    els.flowEdges.forEach((e) => e.classList.toggle('is-lit', Number(e.dataset.edge) === edgeIdx));
    if (els.flowPulse) {
      els.flowPulse.setAttribute('opacity', pulseX === null ? '0' : '1');
      if (pulseX !== null) els.flowPulse.setAttribute('cx', String(pulseX));
    }
  };

  const pause = (ms) => new Promise((r) => setTimeout(r, state.reducedMotion ? 60 : ms));

  const stages = [
    {
      step: 0, edge: 0, x: 138,
      label: `1/4 Agent sends opaque alias '${alias}' (no key in context)`,
      json: {
        jsonrpc: '2.0',
        method: 'tools/call',
        params: { name: spec.tool, arguments: { profile: alias, model: spec.model, aspect_ratio: '16:9' } },
      },
    },
    {
      step: 1, edge: 1, x: 316,
      label: `2/4 MCP server unlocks DPAPI vault in memory (${spec.fingerprint})`,
      json: {
        vault: 'Windows-DPAPI-CurrentUser + 256-bit salt',
        profile: alias,
        endpoint: '[SEALED_IN_MEMORY]',
        authHeader: 'Bearer [REDACTED]',
        outbound: `Signing request for ${spec.model} (${spec.kind})`,
      },
    },
    {
      step: 2, edge: 2, x: 450,
      label: '3/4 Literal + regex redactor scrubs headers, IPs & signed URLs',
      json: {
        redactor: 'active',
        patternsStripped: ['apiKey', 'baseUrl', 'bearerToken', 'ipv4', 'signedDownloadUrl'],
        ...(spec.jobToken ? { opaqueJobToken: spec.jobToken } : {}),
        leakedSecrets: 0,
      },
    },
    {
      step: 3, edge: -1, x: 510,
      label: `4/4 Complete · Saved locally as ${spec.saved}`,
      json: {
        ok: true,
        profile: alias,
        model: spec.model,
        endpointMask: '[SEALED]',
        bytes: spec.bytes,
        durationMs: spec.latencyMs,
        savedPath: `media-raw/${spec.saved}`,
      },
    },
  ];

  for (const st of stages) {
    setActive(st.step, st.edge, st.x);
    if (els.traceStepLabel) els.traceStepLabel.textContent = st.label;
    if (els.traceOutput) els.traceOutput.textContent = JSON.stringify(st.json, null, 2);
    await pause(520);
  }

  await pause(300);
  if (els.flowPulse) els.flowPulse.setAttribute('opacity', '0');
  state.simRunning = false;
  if (els.simRunBtn) els.simRunBtn.disabled = false;
}

function initWorkbenchSimulator() {
  els.aliasRows.forEach((row) => {
    const go = () => runWorkbenchSimulation(row.dataset.alias);
    row.addEventListener('click', go);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        go();
      }
    });
  });
  els.simRunBtn?.addEventListener('click', () => runWorkbenchSimulation(state.selectedAlias));
}

/* ============================================================
   DIALOGS: COMMAND PALETTE (Ctrl+K), CINEMA REEL, IMAGE ZOOM
   ============================================================ */
function openCinemaModal(src = '/media/floral-express-showcase.mp4') {
  if (!els.cinemaDialog || !els.cinemaVideo) return;
  els.cinemaCutBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.reelSrc === src)));
  if (els.cinemaVideo.currentSrc !== new URL(src, window.location.origin).href) {
    els.cinemaVideo.src = src;
  }
  els.cinemaDownload.href = src;
  els.cinemaDialog.showModal();
  els.cinemaVideo.play().catch(() => {});
}

function openImageLightbox(src, caption = '') {
  if (!els.imgDialog || !src) return;
  els.imgDialogPic.src = safeUrl(src);
  els.imgDialogPic.alt = caption;
  els.imgDialogCap.textContent = caption;
  els.imgDialog.showModal();
}

function renderCmdResults(q = '') {
  const query = q.trim().toLowerCase();
  const actions = [
    { group: 'Navigate', label: 'Seasonal film stage', sub: 'Section', run: () => showHome('film', true) },
    { group: 'Navigate', label: 'Four seasons comparator', sub: 'Interactive', run: () => { showHome('seasons', true); setPlateMode('compare'); } },
    { group: 'Navigate', label: 'Journal archive', sub: 'Section', run: () => showHome('journal', true) },
    { group: 'Navigate', label: 'MCP workbench simulator', sub: 'Interactive', run: () => { showHome('workbench', true); runWorkbenchSimulation('studio-video-a'); } },
    { group: 'Navigate', label: 'Watch 1080p showcase MP4', sub: '14.0s film', run: () => openCinemaModal('/media/floral-express-showcase.mp4') },
    { group: 'Atmosphere', label: 'Mood: Auto by scroll', sub: state.moodLock === 'auto' ? 'Active' : 'Season', run: () => setMoodLock('auto', true) },
    { group: 'Atmosphere', label: 'Mood: Spring hydrangeas', sub: state.moodLock === 'spring' ? 'Active' : 'Season', run: () => setMoodLock('spring', true) },
    { group: 'Atmosphere', label: 'Mood: Summer conservatory', sub: state.moodLock === 'summer' ? 'Active' : 'Season', run: () => setMoodLock('summer', true) },
    { group: 'Atmosphere', label: 'Mood: Autumn harvest', sub: state.moodLock === 'autumn' ? 'Active' : 'Season', run: () => setMoodLock('autumn', true) },
    { group: 'Atmosphere', label: 'Mood: Winter frost', sub: state.moodLock === 'winter' ? 'Active' : 'Season', run: () => setMoodLock('winter', true) },
    {
      group: 'Atmosphere',
      label: state.motesEnabled ? 'Pause floating seasonal motes' : 'Enable floating seasonal motes',
      sub: 'Canvas',
      run: () => {
        state.motesEnabled = !state.motesEnabled;
        els.ambientCanvas?.classList.toggle('is-off', !state.motesEnabled);
        if (!state.motesEnabled && ctx2d) ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
        showToast(state.motesEnabled ? 'Ambient motes enabled' : 'Ambient motes paused');
      },
    },
  ];

  const postItems = state.posts.map((p) => ({
    group: 'Issues',
    label: p.title,
    sub: `${p.issue} · ${p.season}`,
    haystack: `${p.title} ${p.excerpt} ${p.season} ${p.category} ${(p.tags || []).join(' ')}`.toLowerCase(),
    run: () => navigateToPost(p.slug),
  }));

  const combined = [...postItems, ...actions].filter((it) => {
    if (!query) return true;
    const text = it.haystack || `${it.label} ${it.sub} ${it.group}`.toLowerCase();
    return text.includes(query);
  });

  state.cmdItems = combined.slice(0, 14);
  state.cmdIndex = 0;

  if (!state.cmdItems.length) {
    els.cmdResults.innerHTML = '<div class="cmd-group-title">No matching issues or actions.</div>';
    return;
  }

  let html = '';
  let lastGroup = '';
  state.cmdItems.forEach((it, idx) => {
    if (it.group !== lastGroup) {
      lastGroup = it.group;
      html += `<div class="cmd-group-title">${esc(it.group)}</div>`;
    }
    html += `<button type="button" class="cmd-item${idx === 0 ? ' is-selected' : ''}" role="option" data-cmd-idx="${idx}"><span>${esc(it.label)}</span><span class="cmd-item-sub">${esc(it.sub)}</span></button>`;
  });
  els.cmdResults.innerHTML = html;
  els.cmdResults.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.cmdIdx);
      const chosen = state.cmdItems[idx];
      els.cmdDialog.close();
      chosen?.run();
    });
  });
}

function openCmdPalette() {
  if (!els.cmdDialog) return;
  els.cmdInput.value = '';
  renderCmdResults('');
  els.cmdDialog.showModal();
  els.cmdInput.focus();
}

function initDialogs() {
  els.cmdTrigger?.addEventListener('click', openCmdPalette);
  els.cmdTriggerMobile?.addEventListener('click', openCmdPalette);
  els.cmdClose?.addEventListener('click', () => els.cmdDialog.close());
  els.cmdDialog?.addEventListener('click', (ev) => {
    if (ev.target === els.cmdDialog) els.cmdDialog.close();
  });
  els.cmdInput?.addEventListener('input', () => renderCmdResults(els.cmdInput.value));
  els.cmdInput?.addEventListener('keydown', (ev) => {
    if (!state.cmdItems.length) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      state.cmdIndex = (state.cmdIndex + 1) % state.cmdItems.length;
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      state.cmdIndex = (state.cmdIndex - 1 + state.cmdItems.length) % state.cmdItems.length;
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      const chosen = state.cmdItems[state.cmdIndex];
      els.cmdDialog.close();
      chosen?.run();
      return;
    } else {
      return;
    }
    els.cmdResults.querySelectorAll('.cmd-item').forEach((n, i) => {
      n.classList.toggle('is-selected', i === state.cmdIndex);
      if (i === state.cmdIndex) n.scrollIntoView({ block: 'nearest' });
    });
  });

  window.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if (els.cmdDialog.open) els.cmdDialog.close();
      else openCmdPalette();
    }
  });

  els.openCinemaBtn?.addEventListener('click', () => openCinemaModal('/media/floral-express-showcase.mp4'));
  els.cinemaCutBtns.forEach((btn) => {
    btn.addEventListener('click', () => openCinemaModal(btn.dataset.reelSrc));
  });
  const closeCinema = () => {
    els.cinemaVideo?.pause();
    els.cinemaDialog?.close();
  };
  els.cinemaClose?.addEventListener('click', closeCinema);
  els.cinemaDialog?.addEventListener('click', (ev) => {
    if (ev.target === els.cinemaDialog) closeCinema();
  });
  els.cinemaDialog?.addEventListener('close', () => els.cinemaVideo?.pause());

  els.imgClose?.addEventListener('click', () => els.imgDialog.close());
  els.imgDialog?.addEventListener('click', (ev) => {
    if (ev.target === els.imgDialog) els.imgDialog.close();
  });
  els.artCoverWrap?.addEventListener('click', () => {
    if (els.artCover?.src) openImageLightbox(els.artCover.src, els.artTitle.textContent);
  });
}

/* ============================================================
   NOTION + D1 JOURNAL DATA & RENDERING
   ============================================================ */
async function fetchMeta() {
  try {
    const r = await fetch('/api/meta');
    if (!r.ok) return;
    state.meta = await r.json();
    const total = state.meta.totalPosts || 0;
    const syncTime = state.meta.lastSync?.synced_at ? state.meta.lastSync.synced_at.slice(0, 10) : '2026-12-08';
    els.journalSyncMeta.innerHTML = `${total} published issues synced from <a class="text-link" href="${esc(safeUrl(state.meta.notionDatabaseUrl))}" target="_blank" rel="noopener noreferrer">Notion Database</a> on ${esc(syncTime)}.`;
    if (state.meta.notionDatabaseUrl) {
      document.getElementById('nav-notion-link')?.setAttribute('href', state.meta.notionDatabaseUrl);
    }
    if (state.meta.githubRepoUrl) {
      document.getElementById('nav-github-link')?.setAttribute('href', state.meta.githubRepoUrl);
    }
  } catch {
    // keep static note
  }
}

async function fetchPosts() {
  const qs = new URLSearchParams();
  if (state.season !== 'All') qs.set('season', state.season);
  if (state.category !== 'All') qs.set('category', state.category);
  if (state.query.trim()) qs.set('q', state.query.trim());

  const r = await fetch(`/api/posts${qs.toString() ? '?' + qs.toString() : ''}`);
  if (!r.ok) {
    els.journalList.innerHTML = '<div class="lead-skeleton">Could not load journal issues.</div>';
    return;
  }
  const data = await r.json();
  const list = data.posts || [];
  if (state.season === 'All' && state.category === 'All' && !state.query.trim()) {
    state.posts = list;
    renderFeatured(list);
  }
  if (els.journalCount) {
    els.journalCount.textContent = `${list.length} ${list.length === 1 ? 'issue' : 'issues'}`;
  }
  renderJournalRows(list);
}

function renderFeatured(list) {
  const lead = list.find((p) => p.featured) || list[0];
  if (!lead) {
    els.featuredSlot.innerHTML = '<div class="lead-skeleton">No published issues found.</div>';
    return;
  }
  els.featuredSlot.innerHTML = `
    <div class="lead-media" data-open-slug="${esc(lead.slug)}" data-cursor="Read">
      <img src="${esc(safeUrl(lead.coverImage || '/media/poster-spring.jpg'))}" alt="${esc(lead.title)}" loading="lazy" />
    </div>
    <div class="lead-body">
      <h2 data-open-slug="${esc(lead.slug)}" data-cursor="Read">${esc(lead.title)}</h2>
      <div class="meta-line">
        <span class="season-word season-${esc(lead.season)}">${esc(lead.season)}</span>
        <span>·</span>
        <span>${esc(lead.issue)}</span>
        <span>·</span>
        <span>${esc(lead.publishedDate)}</span>
        <span>·</span>
        <span>${lead.readMinutes} min read</span>
      </div>
      <p class="lead-excerpt">${esc(lead.excerpt)}</p>
      <a href="/journal/${encodeURIComponent(lead.slug)}" class="cta-primary" data-open-slug="${esc(lead.slug)}" data-magnetic data-cursor="Read">Read essay</a>
    </div>
  `;
  els.featuredSlot.querySelectorAll('[data-open-slug]').forEach((node) => {
    node.addEventListener('click', (ev) => {
      ev.preventDefault();
      navigateToPost(node.dataset.openSlug);
    });
  });
}

function renderJournalRows(list) {
  if (!list.length) {
    els.journalList.innerHTML = '<div class="lead-skeleton">No issues match the current filter.</div>';
    return;
  }
  els.journalList.innerHTML = list
    .map(
      (p, idx) => `
    <article class="journal-row" style="animation-delay:${Math.min(idx * 35, 240)}ms" data-open-slug="${esc(p.slug)}" data-cursor="Read" tabindex="0" role="link" aria-label="${esc(p.title)}">
      <div class="row-index">
        <span class="row-issue">${esc(p.issue)}</span>
        <span>${esc(p.publishedDate)}</span>
        <span class="season-word season-${esc(p.season)}" style="align-self:flex-start;">${esc(p.season)}</span>
      </div>
      <div class="row-content">
        <h3 class="row-title">${esc(p.title)}</h3>
        <p class="row-excerpt">${esc(p.excerpt)}</p>
        <div class="row-meta">${esc(p.category)} · ${p.readMinutes} min read · ${esc(p.author)}</div>
      </div>
      <div class="row-thumb">
        <img src="${esc(safeUrl(p.coverImage || '/media/poster-spring.jpg'))}" alt="${esc(p.title)}" loading="lazy" />
      </div>
    </article>`
    )
    .join('');

  els.journalList.querySelectorAll('.journal-row').forEach((row) => {
    const open = () => navigateToPost(row.dataset.openSlug);
    row.addEventListener('click', open);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });
}

/* ============================================================
   ARTICLE READER ROUTE (/journal/:slug) + AUTO TOC
   ============================================================ */
let tocObserver = null;

function buildArticleToc() {
  if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
  const h2s = [...els.artBody.querySelectorAll('h2[id]')];
  if (h2s.length < 2) {
    els.artTocAside.hidden = true;
    els.artBodyLayout?.classList.add('no-toc');
    return;
  }
  els.artTocAside.hidden = false;
  els.artBodyLayout?.classList.remove('no-toc');
  els.artTocList.innerHTML = h2s
    .map((h, i) => `<a href="#${esc(h.id)}" data-toc-id="${esc(h.id)}" class="${i === 0 ? 'is-active' : ''}">${esc(h.textContent)}</a>`)
    .join('');

  tocObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          const id = e.target.id;
          els.artTocList.querySelectorAll('a').forEach((a) => {
            a.classList.toggle('is-active', a.dataset.tocId === id);
          });
        }
      }
    },
    { rootMargin: '-90px 0px -70% 0px', threshold: 0.01 }
  );
  h2s.forEach((h) => tocObserver.observe(h));
}

async function openArticle(slug, pushHistory = false) {
  state.currentSlug = slug;
  if (pushHistory) {
    window.history.pushState({ slug }, '', `/journal/${encodeURIComponent(slug)}`);
  }
  withViewTransition(() => {
    els.homeView.hidden = true;
    els.articleView.hidden = false;
  });
  els.artTitle.textContent = 'Loading issue...';
  els.artMeta.textContent = '';
  els.artExcerpt.textContent = '';
  els.artBody.innerHTML = '<div class="lead-skeleton">Fetching synchronized Notion record...</div>';
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateScrollVisuals();

  try {
    const r = await fetch(`/api/posts/${encodeURIComponent(slug)}`);
    if (!r.ok) {
      els.artTitle.textContent = 'Issue not found';
      els.artBody.innerHTML = '<p>This article could not be located in the HaizhuAI Notion archive.</p>';
      return;
    }
    const { post, prev, next, notes } = await r.json();
    document.title = `${post.title} · HaizhuAI Journal`;
    if (state.moodLock === 'auto' && post.season) {
      applyMood(post.season.toLowerCase());
    }
    els.artTitle.textContent = post.title;
    els.artMeta.innerHTML = `
      <span class="season-word season-${esc(post.season)}">${esc(post.season)}</span>
      <span>·</span>
      <span>${esc(post.issue)}</span>
      <span>·</span>
      <span>${esc(post.category)}</span>
      <span>·</span>
      <span>${esc(post.publishedDate)}</span>
      <span>·</span>
      <span>${post.readMinutes} min read</span>
      <span>·</span>
      <span>${esc(post.author)}</span>
    `;
    els.artExcerpt.textContent = post.excerpt || '';
    if (post.coverImage) {
      els.artCoverWrap.hidden = false;
      els.artCover.src = safeUrl(post.coverImage);
      els.artCover.alt = post.title;
    } else {
      els.artCoverWrap.hidden = true;
    }

    els.artBody.innerHTML = renderMarkdown(post.contentMd || '');
    els.artBody.querySelectorAll('[data-copy-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pre = btn.closest('.code-wrap')?.querySelector('pre');
        if (!pre) return;
        try {
          await navigator.clipboard.writeText(pre.textContent || '');
          btn.textContent = 'Copied';
          showToast('Code block copied');
          window.setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
        } catch {
          btn.textContent = 'Failed';
        }
      });
    });
    els.artBody.querySelectorAll('[data-zoom-src]').forEach((fig) => {
      fig.addEventListener('click', () => {
        openImageLightbox(fig.dataset.zoomSrc, fig.dataset.zoomCap || '');
      });
    });

    buildArticleToc();

    const sourceUrl = post.notionUrl || state.meta?.notionDatabaseUrl || 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3';
    const tagLine = (post.tags || []).join(' · ');
    els.artSourceBar.innerHTML = `
      <span>${tagLine ? esc(tagLine) : 'Synced from Notion Database'}</span>
      <a class="text-link" href="${esc(safeUrl(sourceUrl))}" target="_blank" rel="noopener noreferrer">Open source in Notion</a>
    `;

    els.artPager.innerHTML = `
      ${prev ? `<a href="/journal/${encodeURIComponent(prev.slug)}" class="pager-link" data-pager-slug="${esc(prev.slug)}" data-cursor="Read"><span class="pager-dir">&larr; Newer issue · ${esc(prev.issue)}</span><span class="pager-title">${esc(prev.title)}</span></a>` : '<div></div>'}
      ${next ? `<a href="/journal/${encodeURIComponent(next.slug)}" class="pager-link is-right" data-pager-slug="${esc(next.slug)}" data-cursor="Read"><span class="pager-dir">Older issue · ${esc(next.issue)} &rarr;</span><span class="pager-title">${esc(next.title)}</span></a>` : '<div></div>'}
    `;
    els.artPager.querySelectorAll('[data-pager-slug]').forEach((a) => {
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        navigateToPost(a.dataset.pagerSlug);
      });
    });

    renderNotesInto(els.artNotesList, notes || []);
    updateScrollVisuals();
  } catch {
    els.artTitle.textContent = 'Unable to load issue';
    els.artBody.innerHTML = '<p>Please refresh or return to the journal index.</p>';
  }
}

function showHome(scrollTargetId = null, pushHistory = false) {
  state.currentSlug = null;
  document.title = 'HaizhuAI Is Now Live · Floral Express Journal';
  if (pushHistory) {
    const nextUrl = scrollTargetId && scrollTargetId !== 'film' ? `/#${scrollTargetId}` : '/';
    window.history.pushState({}, '', nextUrl);
  }
  withViewTransition(() => {
    els.articleView.hidden = true;
    els.homeView.hidden = false;
  });

  window.requestAnimationFrame(() => {
    updateTabInk(els.plateTabsWrap);
    updateTabInk(els.seasonTabsWrap);
    if (scrollTargetId) {
      document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    updateScrollVisuals();
  });
}

function navigateToPost(slug) {
  if (!slug) return;
  openArticle(slug, true);
}

/* ============================================================
   READER NOTES (D1)
   ============================================================ */
function renderNotesInto(container, notes) {
  if (!notes.length) {
    container.innerHTML = '<div class="note-item"><p class="muted-cell">No notes yet. Leave the first quiet line.</p></div>';
    return;
  }
  container.innerHTML = notes
    .map(
      (n) => `
    <div class="note-item">
      <p>${esc(n.message)}</p>
      <div class="note-time">${esc(formatDateTime(n.created_at))}${n.post_slug && container === els.homeNotesList ? ` · ${esc(n.post_slug)}` : ''}</div>
    </div>`
    )
    .join('');
}

async function loadHomeNotes() {
  try {
    const r = await fetch('/api/notes');
    if (!r.ok) return;
    const data = await r.json();
    renderNotesInto(els.homeNotesList, data.notes || []);
  } catch {
    // silent fallback
  }
}

function bindNoteForms() {
  els.homeNoteForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const message = els.homeNoteMsg.value.trim();
    const email = els.homeNoteEmail.value.trim();
    const btn = els.homeNoteForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    els.homeNoteStatus.textContent = 'Saving to Cloudflare D1...';
    try {
      const r = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, email: email || undefined }),
      });
      const data = await r.json();
      if (!r.ok) {
        els.homeNoteStatus.textContent = data.error || 'Unable to save note.';
        return;
      }
      els.homeNoteMsg.value = '';
      els.homeNoteEmail.value = '';
      els.homeNoteStatus.textContent = 'Saved.';
      showToast('Note saved to Cloudflare D1');
      await loadHomeNotes();
    } finally {
      btn.disabled = false;
    }
  });

  els.artNoteForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!state.currentSlug) return;
    const message = els.artNoteMsg.value.trim();
    const btn = els.artNoteForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    els.artNoteStatus.textContent = 'Posting...';
    try {
      const r = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, postSlug: state.currentSlug }),
      });
      const data = await r.json();
      if (!r.ok) {
        els.artNoteStatus.textContent = data.error || 'Unable to post note.';
        return;
      }
      els.artNoteMsg.value = '';
      els.artNoteStatus.textContent = 'Posted.';
      showToast('Note published');
      const listResp = await fetch(`/api/notes?slug=${encodeURIComponent(state.currentSlug)}`);
      if (listResp.ok) {
        const listData = await listResp.json();
        renderNotesInto(els.artNotesList, listData.notes || []);
      }
    } finally {
      btn.disabled = false;
    }
  });
}

/* ============================================================
   NAVIGATION & FILTER EVENTS
   ============================================================ */
function initNavigation() {
  els.mobileBtn?.addEventListener('click', () => {
    const nextOpen = els.mobileDrawer.hidden;
    els.mobileDrawer.hidden = !nextOpen;
    els.mobileBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  document.querySelectorAll('[data-scroll]').forEach((link) => {
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      els.mobileDrawer.hidden = true;
      els.mobileBtn?.setAttribute('aria-expanded', 'false');
      const targetId = link.dataset.scroll;
      if (state.currentSlug) {
        showHome(targetId, true);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  document.querySelector('[data-nav="home"]')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    showHome(null, true);
  });

  document.querySelector('[data-nav="journal"]')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    showHome('journal', true);
  });

  els.backTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.seasonTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.season = tab.dataset.season || 'All';
      els.seasonTabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      updateTabInk(els.seasonTabsWrap);
      fetchPosts();
    });
  });

  els.categorySelect?.addEventListener('change', () => {
    state.category = els.categorySelect.value || 'All';
    fetchPosts();
  });

  let searchTimer = null;
  els.searchInput?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.query = els.searchInput.value || '';
      fetchPosts();
    }, 180);
  });

  window.addEventListener('popstate', () => {
    const m = window.location.pathname.match(/^\/journal\/([^/]+)\/?$/);
    if (m) openArticle(decodeURIComponent(m[1]), false);
    else showHome(window.location.hash ? window.location.hash.slice(1) : null, false);
  });

  let scrollScheduled = false;
  const onScroll = () => {
    if (!scrollScheduled) {
      scrollScheduled = true;
      window.requestAnimationFrame(() => {
        scrollScheduled = false;
        updateScrollVisuals();
      });
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    updateScrollVisuals();
    updateTabInk(els.plateTabsWrap);
    updateTabInk(els.seasonTabsWrap);
  }, { passive: true });
}

async function boot() {
  initNavigation();
  initMoodDock();
  initVideoStage();
  initPlateStudy();
  initWorkbenchSimulator();
  initDialogs();
  initAmbientCanvas();
  initPointerEffects();
  initScrollReveals();
  updateScrollVisuals();
  startMotionLoop();

  window.requestAnimationFrame(() => {
    updateTabInk(els.plateTabsWrap);
    updateTabInk(els.seasonTabsWrap);
  });
  document.fonts?.ready?.then(() => {
    updateTabInk(els.plateTabsWrap);
    updateTabInk(els.seasonTabsWrap);
  });

  await Promise.all([fetchMeta(), fetchPosts(), loadHomeNotes()]);

  const m = window.location.pathname.match(/^\/journal\/([^/]+)\/?$/);
  if (m) {
    await openArticle(decodeURIComponent(m[1]), false);
  } else if (window.location.hash) {
    const id = window.location.hash.slice(1);
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    updateScrollVisuals();
  }
}

boot();
