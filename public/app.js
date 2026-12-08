/**
 * Floral Express — AI Office Journal Client
 * - 4-act scroll-linked typography choreography over the looping flower-train video
 * - Seasonal plate study switcher
 * - Notion + Cloudflare D1 blog index, filters, History API reader (/journal/:slug)
 * - Deterministic showcase reel playback (?reel=1) for MP4 recording
 * - D1-backed reader notes
 */

const PLATES = {
  spring: {
    src: '/media/poster-spring.jpg',
    alt: 'Vintage subway carriage filled with spring blush-pink and ivory hydrangeas facing a centered ochre-yellow door',
    title: 'Spring hydrangeas and trailing eucalyptus',
    desc: 'Soft morning daylight glides over blush-pink and ivory hydrangeas spilling off slatted timber benches around brass straps and the centered ochre-yellow door.',
  },
  summer: {
    src: '/media/plate-summer.jpg',
    alt: 'Vintage glass-roof subway carriage filled with lush midsummer ferns, white delphiniums, and peonies',
    title: 'Summer glass-roof conservatory',
    desc: 'Vaulted windows brighten emerald ferns, white delphiniums, cream peonies, and climbing ivy framing the same centered ochre-yellow door.',
  },
  autumn: {
    src: '/media/plate-autumn.jpg',
    alt: 'Vintage subway carriage in autumn filled with golden chrysanthemums, amber marigolds, and dried wheat stalks',
    title: 'Autumn wheat and amber chrysanthemums',
    desc: 'Late afternoon honeyed light settles across golden bouquets, dried wheat, and ginkgo foliage along the full symmetry of the vintage aisle.',
  },
  winter: {
    src: '/media/plate-winter.jpg',
    alt: 'Vintage green-velvet subway carriage draped with frosted white willow branches, hellebores, and pinecones',
    title: 'Winter frost and pale hellebores',
    desc: 'Silver dusty miller, snow-dusted pinecones, and frosted branches quiet the carriage while cool diffused winter light glows behind the yellow door.',
  },
};

const SEASON_GRADES = [
  'rgba(246, 214, 222, 0.04)',
  'rgba(195, 228, 206, 0.05)',
  'rgba(218, 158, 62, 0.09)',
  'rgba(182, 208, 228, 0.09)',
];

const state = {
  posts: [],
  meta: null,
  season: 'All',
  category: 'All',
  query: '',
  currentSlug: null,
  rafPending: false,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};

const els = {
  header: document.getElementById('site-header'),
  progress: document.getElementById('reading-progress'),
  homeView: document.getElementById('home-view'),
  articleView: document.getElementById('article-view'),
  filmTrack: document.getElementById('film'),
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
  journalSyncMeta: document.getElementById('journal-sync-meta'),
  seasonTabs: [...document.querySelectorAll('#season-tabs .underline-tab')],
  categorySelect: document.getElementById('category-select'),
  searchInput: document.getElementById('search-input'),
  plateMainImg: document.getElementById('plate-main-img'),
  plateTitle: document.getElementById('plate-title'),
  plateDesc: document.getElementById('plate-desc'),
  plateTabs: [...document.querySelectorAll('.plate-controls .underline-tab')],
  stripThumbs: [...document.querySelectorAll('.strip-thumb')],
  copyPromptBtn: document.getElementById('copy-prompt-btn'),
  promptText: document.getElementById('director-prompt-text'),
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
  artBody: document.getElementById('art-body'),
  artSourceBar: document.getElementById('art-source-bar'),
  artPager: document.getElementById('art-pager'),
  artNoteForm: document.getElementById('art-note-form'),
  artNoteMsg: document.getElementById('art-note-message'),
  artNoteStatus: document.getElementById('art-note-status'),
  artNotesList: document.getElementById('art-notes-list'),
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

/* ============================================================
   CLEAN MARKDOWN RENDERER (No unsafe HTML injection)
   ============================================================ */
function renderInline(raw) {
  let s = esc(raw);
  // Inline code spans first using placeholders
  const codeHolders = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeHolders.length;
    codeHolders.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });
  // Links [label](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'));
    const ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${esc(href)}"${ext}>${label}</a>`;
  });
  // Bold + italic
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\*])\*([^\*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  // Restore code spans
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeHolders[Number(idx)] || '');
  return s;
}

function renderMarkdown(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code blocks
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
      const codeText = codeLines.join('\n');
      out.push(
        `<div class="code-wrap"><div class="code-bar"><span>${esc(lang)}</span><button type="button" class="code-copy" data-copy-code>Copy</button></div><pre><code>${esc(codeText)}</code></pre></div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    // Standalone image block ![alt](url) with optional next-line italic caption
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
        `<figure class="inline-fig"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" />${caption ? `<figcaption>${renderInline(caption)}</figcaption>` : ''}</figure>`
      );
      i += 1;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const lvl = Math.min(3, Math.max(2, hMatch[1].length));
      out.push(`<h${lvl}>${renderInline(hMatch[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    // GFM Tables
    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const parseRow = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote><p>${qLines.map(renderInline).join('<br />')}</p></blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (join soft-wrapped lines)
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
   4-ACT SCROLL CHOREOGRAPHY OVER LOOPING VIDEO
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
  state.rafPending = false;

  // Article view reading progress + solid header
  if (state.currentSlug) {
    els.header.classList.remove('on-film');
    els.header.classList.add('is-solid');
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    els.progress.style.width = `${pct.toFixed(2)}%`;
    els.progress.classList.add('is-visible');
    return;
  }

  els.progress.classList.remove('is-visible');
  const track = els.filmTrack;
  if (!track) return;

  const trackTop = track.offsetTop;
  const trackHeight = track.offsetHeight;
  const vh = window.innerHeight || 1;
  const scrollable = Math.max(1, trackHeight - vh);
  const rawProgress = (window.scrollY - trackTop) / scrollable;
  const progress = Math.min(1, Math.max(0, rawProgress));

  // Header surface transition once leaving the dark pinned video stage
  const pastFilm = window.scrollY >= trackHeight - 88;
  els.header.classList.toggle('is-solid', pastFilm);
  els.header.classList.toggle('on-film', !pastFilm);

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

  if (els.filmGrade) {
    els.filmGrade.style.backgroundColor = SEASON_GRADES[dominantIdx] || 'transparent';
  }
}

function scheduleScrollUpdate() {
  if (!state.rafPending) {
    state.rafPending = true;
    window.requestAnimationFrame(updateScrollVisuals);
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
    } else {
      video.pause();
      els.iconPause.hidden = true;
      els.iconPlay.hidden = false;
      els.filmToggle.setAttribute('aria-label', 'Play background video');
    }
  });

  els.railSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpAct || 0);
      const scrollable = Math.max(1, els.filmTrack.offsetHeight - window.innerHeight);
      const targetProgress = idx === 0 ? 0 : (idx + 0.45) / els.acts.length;
      window.scrollTo({ top: Math.round(scrollable * targetProgress), behavior: 'smooth' });
    });
  });

  // Expose helper for deterministic reel recording (?reel=1 or external frame stepping)
  window.__setFilmProgress = (p) => {
    const scrollable = Math.max(1, els.filmTrack.offsetHeight - window.innerHeight);
    window.scrollTo(0, Math.round(Math.min(1, Math.max(0, p)) * scrollable));
    updateScrollVisuals();
  };

  const params = new URLSearchParams(window.location.search);
  if (params.get('reel') === '1') {
    document.body.classList.add('reel-mode');
    if (params.get('autoscroll') === '1') {
      startReelAutoScroll();
    }
  }
}

function startReelAutoScroll() {
  const duration = 16000;
  const start = performance.now();
  const maxY = Math.max(1, els.filmTrack.offsetHeight - window.innerHeight);
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    // Gentle smooth ease with natural pauses across all 4 acts
    window.scrollTo(0, Math.round(t * maxY));
    updateScrollVisuals();
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ============================================================
   SEASONAL PLATE STUDY SWITCHER
   ============================================================ */
function selectPlate(key) {
  const plate = PLATES[key] || PLATES.spring;
  els.plateTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.plate === key)));
  els.stripThumbs.forEach((b) => b.classList.toggle('is-active', b.dataset.plate === key));
  if (els.plateMainImg.getAttribute('src') !== plate.src) {
    els.plateMainImg.classList.add('is-swapping');
    window.setTimeout(() => {
      els.plateMainImg.src = plate.src;
      els.plateMainImg.alt = plate.alt;
      els.plateMainImg.onload = () => els.plateMainImg.classList.remove('is-swapping');
      window.setTimeout(() => els.plateMainImg.classList.remove('is-swapping'), 180);
    }, 110);
  }
  els.plateTitle.textContent = plate.title;
  els.plateDesc.textContent = plate.desc;
}

function initPlateStudy() {
  els.plateTabs.forEach((tab) => tab.addEventListener('click', () => selectPlate(tab.dataset.plate)));
  els.stripThumbs.forEach((btn) => btn.addEventListener('click', () => selectPlate(btn.dataset.plate)));

  els.copyPromptBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(els.promptText.textContent.trim());
      els.copyPromptBtn.textContent = 'Copied';
      window.setTimeout(() => {
        els.copyPromptBtn.textContent = 'Copy prompt';
      }, 1800);
    } catch {
      els.copyPromptBtn.textContent = 'Select text to copy';
    }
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
  renderJournalRows(list);
}

function renderFeatured(list) {
  const lead = list.find((p) => p.featured) || list[0];
  if (!lead) {
    els.featuredSlot.innerHTML = '<div class="lead-skeleton">No published issues found.</div>';
    return;
  }
  els.featuredSlot.innerHTML = `
    <div class="lead-media" data-open-slug="${esc(lead.slug)}">
      <img src="${esc(safeUrl(lead.coverImage || '/media/poster-spring.jpg'))}" alt="${esc(lead.title)}" loading="lazy" />
    </div>
    <div class="lead-body">
      <h2 data-open-slug="${esc(lead.slug)}">${esc(lead.title)}</h2>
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
      <a href="/journal/${encodeURIComponent(lead.slug)}" class="cta-primary" data-open-slug="${esc(lead.slug)}">Read essay</a>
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
      (p) => `
    <article class="journal-row" data-open-slug="${esc(p.slug)}" tabindex="0" role="link" aria-label="${esc(p.title)}">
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
   ARTICLE READER ROUTE (/journal/:slug)
   ============================================================ */
async function openArticle(slug, pushHistory = false) {
  state.currentSlug = slug;
  if (pushHistory) {
    window.history.pushState({ slug }, '', `/journal/${encodeURIComponent(slug)}`);
  }
  els.homeView.hidden = true;
  els.articleView.hidden = false;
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
      els.artBody.innerHTML = '<p>This article could not be located in the Notion archive.</p>';
      return;
    }
    const { post, prev, next, notes } = await r.json();
    document.title = `${post.title} · AI Office Journal`;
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
          window.setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
        } catch {
          btn.textContent = 'Failed';
        }
      });
    });

    const sourceUrl = post.notionUrl || state.meta?.notionDatabaseUrl || 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3';
    const tagLine = (post.tags || []).join(' · ');
    els.artSourceBar.innerHTML = `
      <span>${tagLine ? esc(tagLine) : 'Synced from Notion Database'}</span>
      <a class="text-link" href="${esc(safeUrl(sourceUrl))}" target="_blank" rel="noopener noreferrer">Open source in Notion</a>
    `;

    els.artPager.innerHTML = `
      ${prev ? `<a href="/journal/${encodeURIComponent(prev.slug)}" class="pager-link" data-pager-slug="${esc(prev.slug)}"><span class="pager-dir">&larr; Newer issue · ${esc(prev.issue)}</span><span class="pager-title">${esc(prev.title)}</span></a>` : '<div></div>'}
      ${next ? `<a href="/journal/${encodeURIComponent(next.slug)}" class="pager-link is-right" data-pager-slug="${esc(next.slug)}"><span class="pager-dir">Older issue · ${esc(next.issue)} &rarr;</span><span class="pager-title">${esc(next.title)}</span></a>` : '<div></div>'}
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
  document.title = 'AI Office Is Now Live · Floral Express Journal';
  if (pushHistory) {
    const nextUrl = scrollTargetId && scrollTargetId !== 'film' ? `/#${scrollTargetId}` : '/';
    window.history.pushState({}, '', nextUrl);
  }
  els.articleView.hidden = true;
  els.homeView.hidden = false;

  if (scrollTargetId) {
    const target = document.getElementById(scrollTargetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  updateScrollVisuals();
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

  els.seasonTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.season = tab.dataset.season || 'All';
      els.seasonTabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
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

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
}

async function boot() {
  initNavigation();
  initVideoStage();
  initPlateStudy();
  bindNoteForms();
  updateScrollVisuals();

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
