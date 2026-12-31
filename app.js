/* ==========================================================================
   Tor jonno ful enechi — Minimal Liquid Glass App Controller (Three.js GLSL)
   ========================================================================== */
(function () {
  'use strict';

  const VALID_SCENES = ['bouquet', 'rose', 'sakura', 'lotus', 'lily', 'tulip', 'sunflower', 'shiuli'];
  const VALID_PALETTES = ['original', 'rose', 'cyan', 'sunset', 'prism'];

  const DEFAULTS = {
    herName: 'you',
    fromName: 'always yours',
    bangla: 'তোর জন্য ফুল এনেছি',
    note: 'Real flowers fade in a few days. So I brought you these out of light, math, and neon. Tor jonno ful enechi — whenever you want something soft that never wilts, come back here.',
    scene: 'bouquet',
    palette: 'original',
    density: 'fine',
    charset: 'classic'
  };

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReducedMotion = reducedQuery.matches;

  const state = {
    herName: DEFAULTS.herName,
    fromName: DEFAULTS.fromName,
    bangla: DEFAULTS.bangla,
    note: DEFAULTS.note,
    scene: DEFAULTS.scene,
    palette: DEFAULTS.palette,
    density: DEFAULTS.density,
    charset: DEFAULTS.charset,
    glow: 0.78,
    butterflies: true,
    scanlines: false,
    rawMode: false,
    soundOn: false,
    song: null
  };

  /* ---- Soft optional music-box chimes ---- */
  let audioCtx = null;
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function playChime(idx, vol) {
    if (!state.soundOn) return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(NOTES[(idx != null ? idx : Math.floor(Math.random() * NOTES.length)) % NOTES.length], now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol || 0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  function playChord() {
    if (!state.soundOn) return;
    [0, 2, 4, 5].forEach((n, i) => setTimeout(() => playChime(n, 0.045), i * 70));
  }

  // Code-point safe truncation so emojis (surrogate pairs) and Hindi/Bengali letters never split
  function clean(str, max, fallback) {
    if (typeof str !== 'string') return fallback;
    const t = Array.from(str.trim()).slice(0, max).join('');
    return t || fallback;
  }

  /* ---- Opaque UTF-8 gift link encoding (no plain-text names or message in URL) ---- */
  const GIFT_STORE_KEY = 'tjfe_gift_v1';
  const MASK_BASE = 0xA5;

  function randomSeedByte() {
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        const b = new Uint8Array(1);
        window.crypto.getRandomValues(b);
        return b[0];
      }
    } catch (_) {}
    return Math.floor(Math.random() * 256);
  }

  function xorMask(bytes, seed) {
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ ((seed * 31 + i * 17 + MASK_BASE) & 0xFF);
    }
    return out;
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const padLen = (4 - (str.length % 4)) % 4;
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function encodeGiftToken(src, fixedSeed) {
    const payload = {};
    if (src.herName !== DEFAULTS.herName) payload.f = src.herName;
    if (src.fromName !== DEFAULTS.fromName) payload.s = src.fromName;
    if (src.bangla !== DEFAULTS.bangla) payload.b = src.bangla;
    if (src.note !== DEFAULTS.note) payload.n = src.note;
    if (src.scene !== DEFAULTS.scene) payload.sc = src.scene;
    if (src.palette !== DEFAULTS.palette) payload.pl = src.palette;
    if (src.song && src.song.src && src.song.src !== 'ambient' && src.song.id) {
      payload.m = src.song;
    }
    if (Object.keys(payload).length === 0) return '';

    const rawBytes = new TextEncoder().encode(JSON.stringify(payload));
    const seed = fixedSeed != null ? (fixedSeed & 0xFF) : randomSeedByte();
    const masked = xorMask(rawBytes, seed);
    const packed = new Uint8Array(masked.length + 1);
    packed[0] = seed;
    packed.set(masked, 1);
    return bytesToBase64Url(packed);
  }

  function decodeGiftToken(token) {
    if (!token || typeof token !== 'string') return null;
    try {
      const packed = base64UrlToBytes(token);
      if (packed.length < 2) return null;
      const seed = packed[0];
      const unmasked = xorMask(packed.subarray(1), seed);
      const json = new TextDecoder('utf-8', { fatal: false }).decode(unmasked);
      const obj = JSON.parse(json);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function isReloadNavigation() {
    try {
      const entries = window.performance && window.performance.getEntriesByType
        ? window.performance.getEntriesByType('navigation')
        : null;
      if (entries && entries[0] && entries[0].type) {
        return entries[0].type === 'reload';
      }
      if (window.performance && window.performance.navigation) {
        return window.performance.navigation.type === 1;
      }
    } catch (_) {}
    return false;
  }

  function clearGiftSession() {
    try { window.sessionStorage.removeItem(GIFT_STORE_KEY); } catch (_) {}
  }

  function saveGiftSession() {
    try {
      const token = encodeGiftToken(state);
      if (token) window.sessionStorage.setItem(GIFT_STORE_KEY, token);
      else window.sessionStorage.removeItem(GIFT_STORE_KEY);
    } catch (_) {}
  }

  function stripUrlHash() {
    try {
      if (window.location.hash) {
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState(null, '', cleanUrl);
      }
    } catch (_) {}
  }

  function hasCustomGift() {
    return (
      state.herName !== DEFAULTS.herName ||
      state.fromName !== DEFAULTS.fromName ||
      state.note !== DEFAULTS.note
    );
  }

  let hasSharedNote = false;
  let messageCardDismissed = false;

  function applyGiftObject(obj) {
    if (!obj) return;
    if (typeof obj.f === 'string') state.herName = clean(obj.f, 40, DEFAULTS.herName);
    if (typeof obj.s === 'string') state.fromName = clean(obj.s, 40, DEFAULTS.fromName);
    if (typeof obj.b === 'string') state.bangla = clean(obj.b, 80, DEFAULTS.bangla);
    if (typeof obj.n === 'string') {
      state.note = clean(obj.n, 500, DEFAULTS.note);
      hasSharedNote = state.note !== DEFAULTS.note;
    }
    if (obj.sc && VALID_SCENES.includes(obj.sc)) state.scene = obj.sc;
    if (obj.pl && VALID_PALETTES.includes(obj.pl)) state.palette = obj.pl;
    if (obj.m && typeof obj.m === 'object' && obj.m.id && ['yt', 'au', 'it'].includes(obj.m.src)) {
      state.song = {
        src: obj.m.src,
        id: String(obj.m.id),
        t: typeof obj.m.t === 'string' ? clean(obj.m.t, 64, '') : '',
        a: typeof obj.m.a === 'string' ? clean(obj.m.a, 48, '') : '',
        st: Number.isFinite(obj.m.st) && obj.m.st >= 0 ? obj.m.st : null,
        en: Number.isFinite(obj.m.en) && obj.m.en > 0 ? obj.m.en : null
      };
    } else {
      state.song = null;
    }
  }

  function loadHash(preferSession) {
    const raw = window.location.hash.replace(/^#/, '');
    if (raw && raw.includes('=')) {
      try {
        const p = new URLSearchParams(raw);
        if (p.has('g')) {
          const decoded = decodeGiftToken(p.get('g'));
          if (decoded) {
            applyGiftObject(decoded);
            messageCardDismissed = false;
            saveGiftSession();
          }
          stripUrlHash();
          return true;
        }
        // Backwards compatibility for legacy plain-text share links (then immediately stripped!)
        const legacy = {};
        if (p.has('for')) legacy.f = p.get('for');
        if (p.has('from')) legacy.s = p.get('from');
        if (p.has('bangla')) legacy.b = p.get('bangla');
        if (p.has('note')) legacy.n = p.get('note');
        if (p.has('scene')) legacy.sc = p.get('scene');
        if (p.has('palette')) legacy.pl = p.get('palette');
        if (Object.keys(legacy).length > 0) {
          applyGiftObject(legacy);
          messageCardDismissed = false;
          saveGiftSession();
          stripUrlHash();
          return true;
        }
      } catch (_) {}
    }
    if (preferSession && isReloadNavigation()) {
      try {
        const saved = window.sessionStorage.getItem(GIFT_STORE_KEY);
        if (saved) {
          const decoded = decodeGiftToken(saved);
          if (decoded) {
            applyGiftObject(decoded);
            return true;
          }
        }
      } catch (_) {}
    } else {
      clearGiftSession();
    }
    return false;
  }

  function buildShareUrl(overrides, fixedSeed) {
    const src = Object.assign({}, state, overrides || {});
    const token = encodeGiftToken(src, fixedSeed);
    const base = window.location.href.split('#')[0];
    return token ? `${base}#g=${token}` : base;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  loadHash(true);

  const app = new window.WebGLAsciiFlowers(document.getElementById('glCanvas'), {
    scene: state.scene,
    palette: state.palette,
    density: state.density,
    charset: state.charset,
    glow: state.glow,
    scanlines: state.scanlines,
    rawMode: state.rawMode,
    reducedMotion: isReducedMotion
  });
  app.onInteract = () => playChime();

  const heroFor = document.getElementById('heroFor');
  const heroBangla = document.getElementById('heroBangla');
  const messageCard = document.getElementById('messageCard');
  const cardFor = document.getElementById('cardFor');
  const cardBody = document.getElementById('cardBody');
  const cardSign = document.getElementById('cardSign');
  const noteGreeting = document.getElementById('noteGreeting');
  const noteBody = document.getElementById('noteBody');
  const noteSign = document.getElementById('noteSign');
  const replayBtn = document.getElementById('replayBtn');
  const tuneSheet = document.getElementById('tuneSheet');
  const tuneToggle = document.getElementById('tuneToggle');
  const tuneStatus = document.getElementById('tuneStatus');
  const noteStatus = document.getElementById('noteStatus');
  const noteDialog = document.getElementById('noteDialog');
  const noteReadView = document.getElementById('noteReadView');
  const editNoteForm = document.getElementById('editNoteForm');

  function syncText() {
    if (state.herName && state.herName !== DEFAULTS.herName) {
      heroFor.textContent = `for ${state.herName}`;
      heroFor.hidden = false;
    } else {
      heroFor.hidden = true;
    }
    heroBangla.textContent = state.bangla;
    noteGreeting.textContent = `for ${state.herName}`;
    noteBody.textContent = state.note;
    noteSign.textContent = `— ${state.fromName}`;

    // Show the floating on-screen custom message card when personalized (unless dismissed)
    cardFor.textContent = `for ${state.herName}`;
    cardBody.textContent = state.note;
    cardSign.textContent = `— ${state.fromName}`;
    messageCard.hidden = !hasCustomGift() || messageCardDismissed;

    replayBtn.textContent = state.scene === 'bouquet' ? 'assemble' : 'bloom';
  }

  document.getElementById('closeMessageCard').addEventListener('click', () => {
    messageCardDismissed = true;
    messageCard.hidden = true;
  });

  function setScene(sc) {
    if (!VALID_SCENES.includes(sc)) return;
    state.scene = sc;
    app.loadScene(sc);
    document.querySelectorAll('[data-scene]').forEach((b) => {
      const on = b.getAttribute('data-scene') === sc;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    syncText();
    playChime(2, 0.045);
  }

  function setPalette(pal) {
    state.palette = pal;
    document.body.setAttribute('data-palette', pal);
    app.setPalette(pal);
    document.querySelectorAll('[data-palette-btn]').forEach((b) => {
      const on = b.getAttribute('data-palette-btn') === pal;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    playChime(4, 0.045);
  }

  function saveSnapshot(statusEl) {
    try {
      const url = app.exportPng();
      const a = document.createElement('a');
      a.download = `tor-jonno-ful-${state.scene}.png`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (statusEl) statusEl.textContent = 'saved png';
    } catch (_) {
      if (statusEl) statusEl.textContent = 'export failed';
    }
  }

  document.querySelectorAll('[data-scene]').forEach((b) => {
    b.addEventListener('click', () => setScene(b.getAttribute('data-scene')));
  });
  document.querySelectorAll('[data-palette-btn]').forEach((b) => {
    b.addEventListener('click', () => setPalette(b.getAttribute('data-palette-btn')));
  });
  document.querySelectorAll('[data-density]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = b.getAttribute('data-density');
      state.density = d;
      app.setDensity(d);
      document.querySelectorAll('[data-density]').forEach((btn) => {
        const on = btn.getAttribute('data-density') === d;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  });
  document.querySelectorAll('[data-charset]').forEach((b) => {
    b.addEventListener('click', () => {
      const cs = b.getAttribute('data-charset');
      state.charset = cs;
      app.setCharset(cs);
      document.querySelectorAll('[data-charset]').forEach((btn) => {
        const on = btn.getAttribute('data-charset') === cs;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  });

  replayBtn.addEventListener('click', () => {
    app.replayAnimation();
    playChord();
  });

  document.getElementById('burstBtn').addEventListener('click', () => {
    app.spawnPetalBurst(56);
    playChord();
  });

  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = document.getElementById('soundLabel');

  /* ---- Multi-Platform Music Engine (PixelBeats-inspired) ---- */
  const MU = window.MusicUtils;
  const audioPoster = document.getElementById('audioPoster');
  const audioPosterFallback = document.getElementById('audioPosterFallback');
  const audioTitle = document.getElementById('audioTitle');
  const audioSub = document.getElementById('audioSub');
  const audioPlayBtn = document.getElementById('audioPlayBtn');
  const audioExpandBtn = document.getElementById('audioExpandBtn');
  const audioSheet = document.getElementById('audioSheet');
  const audioSearchForm = document.getElementById('audioSearchForm');
  const audioSearchInput = document.getElementById('audioSearchInput');
  const audioResults = document.getElementById('audioResults');
  const audioSeekBar = document.getElementById('audioSeekBar');
  const audioTrimBar = document.getElementById('audioTrimBar');
  const audioProgressFill = document.getElementById('audioProgressFill');
  const audioProgressThumb = document.getElementById('audioProgressThumb');
  const audioSheetSeek = document.getElementById('audioSheetSeek');
  const audioSheetTrimBar = document.getElementById('audioSheetTrimBar');
  const audioSheetProgressFill = document.getElementById('audioSheetProgressFill');
  const audioSheetThumb = document.getElementById('audioSheetThumb');
  const audioCurTime = document.getElementById('audioCurTime');
  const audioDurTime = document.getElementById('audioDurTime');
  const audioTrimOut = document.getElementById('audioTrimOut');
  const audioTrimClear = document.getElementById('audioTrimClear');
  const audioIgTrimEl = document.getElementById('audioIgTrim');
  const audioIgTrimRange = document.getElementById('audioIgTrimRange');
  const audioIgTrimLen = document.getElementById('audioIgTrimLen');
  const audioVolSlider = document.getElementById('audioVolSlider');
  const audioVolOut = document.getElementById('audioVolOut');
  const audioBackendInput = document.getElementById('audioBackendInput');
  const audioSheetStatus = document.getElementById('audioSheetStatus');
  let musicSearchPlatform = 'all';
  let activeSeekDrag = false;
  let lastMusicSnap = null;
  let audioTrimmer = null;
  let shareReady = false;

  /* ---- Reusable Instagram-style dual-bracket waveform trimmer ---- */
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'track');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeWaveHeights(seedStr, count) {
    let x = hashSeed(seedStr) || 1337;
    const arr = [];
    for (let i = 0; i < count; i++) {
      x ^= x << 13; x >>>= 0;
      x ^= x >> 17; x >>>= 0;
      x ^= x << 5;  x >>>= 0;
      const base = (x % 1000) / 1000;
      const env = 0.58 + 0.42 * Math.sin((i / Math.max(1, count - 1)) * Math.PI);
      arr.push(Math.round((0.2 + base * 0.78 * env) * 100));
    }
    return arr;
  }

  function createIgTrimmer(root, opts) {
    const cfg = opts || {};
    const onChange = typeof cfg.onChange === 'function' ? cfg.onChange : () => {};
    const onCommit = typeof cfg.onCommit === 'function' ? cfg.onCommit : () => {};
    const BAR_COUNT = 38;

    const baseBars = document.createElement('div');
    baseBars.className = 'ig-trim-bars';
    const activeBars = document.createElement('div');
    activeBars.className = 'ig-trim-bars ig-trim-bars--active';
    const barElsBase = [];
    const barElsActive = [];
    for (let i = 0; i < BAR_COUNT; i++) {
      const b1 = document.createElement('span');
      b1.className = 'ig-trim-bar';
      const b2 = document.createElement('span');
      b2.className = 'ig-trim-bar';
      baseBars.appendChild(b1);
      activeBars.appendChild(b2);
      barElsBase.push(b1);
      barElsActive.push(b2);
    }

    const maskLeft = document.createElement('div');
    maskLeft.className = 'ig-trim-mask ig-trim-mask--left';
    const maskRight = document.createElement('div');
    maskRight.className = 'ig-trim-mask ig-trim-mask--right';

    const playhead = document.createElement('div');
    playhead.className = 'ig-trim-playhead';
    playhead.hidden = true;

    const win = document.createElement('div');
    win.className = 'ig-trim-window';
    win.setAttribute('aria-label', 'Drag to slide clip window');

    const leftH = document.createElement('button');
    leftH.type = 'button';
    leftH.className = 'ig-trim-handle is-left';
    leftH.setAttribute('role', 'slider');
    leftH.setAttribute('aria-label', 'Clip start time');

    const rightH = document.createElement('button');
    rightH.type = 'button';
    rightH.className = 'ig-trim-handle is-right';
    rightH.setAttribute('role', 'slider');
    rightH.setAttribute('aria-label', 'Clip end time');

    win.append(leftH, rightH);
    root.innerHTML = '';
    root.append(baseBars, activeBars, maskLeft, maskRight, playhead, win);

    const model = {
      trackKey: '',
      duration: 180,
      hasRealDuration: false,
      start: 0,
      end: 180,
      currentTime: 0,
      showPlayhead: false,
      minLen: 2,
      disabled: true,
      drag: null
    };

    function paintBars(key) {
      const heights = makeWaveHeights(key || 'default', BAR_COUNT);
      for (let i = 0; i < BAR_COUNT; i++) {
        const h = `${heights[i]}%`;
        barElsBase[i].style.height = h;
        barElsActive[i].style.height = h;
      }
    }

    function paint() {
      root.classList.toggle('is-disabled', model.disabled);
      const dur = model.duration > 0 ? model.duration : 180;
      const stPct = Math.max(0, Math.min(100, (model.start / dur) * 100));
      const enPct = Math.max(stPct, Math.min(100, (model.end / dur) * 100));
      root.style.setProperty('--trim-start', `${stPct}%`);
      root.style.setProperty('--trim-end', `${enPct}%`);

      leftH.setAttribute('aria-valuemin', '0');
      leftH.setAttribute('aria-valuemax', String(Math.round(Math.max(0, model.end - model.minLen))));
      leftH.setAttribute('aria-valuenow', String(Math.round(model.start)));
      leftH.setAttribute('aria-valuetext', MU.formatTime(model.start));

      rightH.setAttribute('aria-valuemin', String(Math.round(Math.min(dur, model.start + model.minLen))));
      rightH.setAttribute('aria-valuemax', String(Math.round(dur)));
      rightH.setAttribute('aria-valuenow', String(Math.round(model.end)));
      rightH.setAttribute('aria-valuetext', MU.formatTime(model.end));

      if (model.showPlayhead && !model.disabled) {
        const phPct = Math.max(0, Math.min(100, (model.currentTime / dur) * 100));
        root.style.setProperty('--playhead', `${phPct}%`);
        playhead.hidden = false;
      } else {
        playhead.hidden = true;
      }

      if (cfg.rangeEl) {
        const tilde = model.hasRealDuration ? '' : '~';
        cfg.rangeEl.textContent = `${MU.formatTime(model.start)} — ${tilde}${MU.formatTime(model.end)}`;
      }
      if (cfg.lenEl) {
        const isFull = model.start <= 0.25 && (!model.hasRealDuration ? model.end >= dur - 0.5 : model.end >= dur - 0.25);
        if (model.disabled) {
          cfg.lenEl.textContent = 'search a song to trim';
        } else if (isFull) {
          cfg.lenEl.textContent = 'full song · drag brackets';
        } else {
          cfg.lenEl.textContent = `${Math.max(1, Math.round(model.end - model.start))}s clip`;
        }
      }
    }

    function isTrimmed() {
      const dur = model.duration > 0 ? model.duration : 180;
      return !model.disabled && (model.start > 0.25 || model.end < dur - 0.25);
    }

    function emitValues(which, commit) {
      const dur = model.duration > 0 ? model.duration : 180;
      const st = model.start > 0.25 ? Math.round(model.start * 10) / 10 : null;
      const en = model.end < dur - 0.25 ? Math.round(model.end * 10) / 10 : null;
      const info = { start: st, end: en, rawStart: model.start, rawEnd: model.end, trimmed: isTrimmed(), which, duration: dur };
      if (commit) onCommit(info);
      else onChange(info);
    }

    function startDrag(which, ev) {
      if (model.disabled) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = root.getBoundingClientRect();
      if (!rect.width) return;
      const targetEl = which === 'left' ? leftH : (which === 'right' ? rightH : win);
      model.drag = {
        which,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        width: rect.width,
        origStart: model.start,
        origEnd: model.end,
        targetEl
      };
      targetEl.classList.add('is-dragging');
      try { targetEl.setPointerCapture(ev.pointerId); } catch (_) {}
    }

    function moveDrag(ev) {
      const d = model.drag;
      if (!d || ev.pointerId !== d.pointerId) return;
      ev.preventDefault();
      const dur = model.duration > 0 ? model.duration : 180;
      const minLen = Math.min(model.minLen, dur);
      const deltaSec = ((ev.clientX - d.startX) / d.width) * dur;
      if (d.which === 'left') {
        model.start = Math.max(0, Math.min(d.origEnd - minLen, d.origStart + deltaSec));
      } else if (d.which === 'right') {
        model.end = Math.max(d.origStart + minLen, Math.min(dur, d.origEnd + deltaSec));
      } else {
        const span = d.origEnd - d.origStart;
        const ns = Math.max(0, Math.min(dur - span, d.origStart + deltaSec));
        model.start = ns;
        model.end = ns + span;
      }
      paint();
      emitValues(d.which, false);
    }

    function endDrag(ev) {
      const d = model.drag;
      if (!d || ev.pointerId !== d.pointerId) return;
      d.targetEl.classList.remove('is-dragging');
      try { d.targetEl.releasePointerCapture(ev.pointerId); } catch (_) {}
      model.drag = null;
      emitValues(d.which, true);
    }

    leftH.addEventListener('pointerdown', (e) => startDrag('left', e));
    rightH.addEventListener('pointerdown', (e) => startDrag('right', e));
    win.addEventListener('pointerdown', (e) => {
      if (e.target === leftH || e.target === rightH) return;
      startDrag('window', e);
    });

    [leftH, rightH, win].forEach((el) => {
      el.addEventListener('pointermove', moveDrag);
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
      el.addEventListener('lostpointercapture', endDrag);
    });

    function onKeyNudge(which, ev) {
      if (model.disabled) return;
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      const dur = model.duration > 0 ? model.duration : 180;
      const step = ev.shiftKey ? 5 : 1;
      const dir = ev.key === 'ArrowRight' ? 1 : -1;
      const minLen = Math.min(model.minLen, dur);
      if (which === 'left') {
        model.start = Math.max(0, Math.min(model.end - minLen, model.start + dir * step));
      } else {
        model.end = Math.max(model.start + minLen, Math.min(dur, model.end + dir * step));
      }
      paint();
      emitValues(which, true);
    }

    leftH.addEventListener('keydown', (e) => onKeyNudge('left', e));
    rightH.addEventListener('keydown', (e) => onKeyNudge('right', e));

    paintBars('default');
    paint();

    return {
      setState(next) {
        if (next.trackKey !== undefined && next.trackKey !== model.trackKey) {
          model.trackKey = next.trackKey;
          paintBars(model.trackKey);
        }
        if (next.disabled !== undefined) model.disabled = Boolean(next.disabled);
        if (next.showPlayhead !== undefined) model.showPlayhead = Boolean(next.showPlayhead);
        if (next.currentTime !== undefined) model.currentTime = Math.max(0, Number(next.currentTime) || 0);

        if (!model.drag) {
          const rawDur = Number(next.duration) || 0;
          model.hasRealDuration = rawDur > 0;
          model.duration = rawDur > 0 ? rawDur : 180;
          const dur = model.duration;
          const minLen = Math.min(model.minLen, dur);
          const hasStart = next.start != null && Number.isFinite(next.start);
          const hasEnd = next.end != null && Number.isFinite(next.end);
          const st = hasStart ? Math.max(0, Math.min(dur - minLen, next.start)) : 0;
          const en = hasEnd ? Math.max(st + minLen, Math.min(dur, next.end)) : dur;
          model.start = st;
          model.end = en;
        }
        paint();
      },
      reset() {
        const dur = model.duration > 0 ? model.duration : 180;
        model.start = 0;
        model.end = dur;
        paint();
      }
    };
  }

  function updateProgressUi(pct, curSec, durSec) {
    const p = Math.max(0, Math.min(100, pct));
    audioProgressFill.style.width = `${p}%`;
    audioProgressThumb.style.left = `${p}%`;
    audioSheetProgressFill.style.width = `${p}%`;
    audioSheetThumb.style.left = `${p}%`;
    audioSeekBar.setAttribute('aria-valuenow', String(Math.round(p)));
    audioSheetSeek.setAttribute('aria-valuenow', String(Math.round(p)));
    audioCurTime.textContent = MU.formatTime(curSec);
    audioDurTime.textContent = durSec > 0 ? MU.formatTime(durSec) : '0:00';
  }

  function bindSeekBar(barEl) {
    let dragging = false;
    function pctFromEvent(ev) {
      const rect = barEl.getBoundingClientRect();
      if (!rect.width) return 0;
      return Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    }
    function applyAt(ev, commit) {
      if (!lastMusicSnap || !lastMusicSnap.track || lastMusicSnap.track.src === 'ambient') return;
      const dur = lastMusicSnap.duration > 0 ? lastMusicSnap.duration : 0;
      if (dur <= 0) return;
      let target = pctFromEvent(ev) * dur;
      if (lastMusicSnap.trimStart != null || lastMusicSnap.trimEnd != null) {
        const lo = lastMusicSnap.trimStart != null ? lastMusicSnap.trimStart : 0;
        const hi = lastMusicSnap.trimEnd != null ? Math.min(dur - 0.05, lastMusicSnap.trimEnd - 0.1) : dur - 0.05;
        if (hi > lo) target = Math.max(lo, Math.min(hi, target));
      }
      updateProgressUi((target / dur) * 100, target, dur);
      if (commit) music.seek(target);
    }

    barEl.addEventListener('pointerdown', (ev) => {
      if (!lastMusicSnap || !lastMusicSnap.track || lastMusicSnap.track.src === 'ambient' || !(lastMusicSnap.duration > 0)) return;
      ev.preventDefault();
      ev.stopPropagation();
      dragging = true;
      activeSeekDrag = true;
      barEl.classList.add('is-seeking');
      try { barEl.setPointerCapture(ev.pointerId); } catch (_) {}
      applyAt(ev, false);
    });
    barEl.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      ev.preventDefault();
      applyAt(ev, false);
    });
    function finishSeek(ev) {
      if (!dragging) return;
      applyAt(ev, true);
      dragging = false;
      activeSeekDrag = false;
      barEl.classList.remove('is-seeking');
      try { barEl.releasePointerCapture(ev.pointerId); } catch (_) {}
    }
    barEl.addEventListener('pointerup', finishSeek);
    barEl.addEventListener('pointercancel', finishSeek);
    barEl.addEventListener('lostpointercapture', () => {
      if (!dragging) return;
      dragging = false;
      activeSeekDrag = false;
      barEl.classList.remove('is-seeking');
    });
    barEl.addEventListener('keydown', (ev) => {
      if (!lastMusicSnap || !lastMusicSnap.track || lastMusicSnap.track.src === 'ambient' || !(lastMusicSnap.duration > 0)) return;
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      const delta = ev.key === 'ArrowRight' ? 5 : -5;
      music.seek((lastMusicSnap.currentTime || 0) + delta);
    });
  }

  bindSeekBar(audioSeekBar);
  bindSeekBar(audioSheetSeek);

  function setPosterImg(imgEl, fallbackEl, url) {
    if (url) {
      if (imgEl.getAttribute('src') !== url) imgEl.setAttribute('src', url);
      imgEl.hidden = false;
      fallbackEl.hidden = true;
    } else {
      imgEl.removeAttribute('src');
      imgEl.hidden = true;
      fallbackEl.hidden = false;
    }
  }

  audioPoster.addEventListener('error', () => setPosterImg(audioPoster, audioPosterFallback, ''));

  const music = new window.MusicEngine({
    onChange(snap) {
      lastMusicSnap = snap;
      const tr = snap.track;
      setPosterImg(audioPoster, audioPosterFallback, snap.poster);
      audioTitle.textContent = tr ? tr.title : 'Soothing Ambient';

      let sub = snap.statusText || '';
      if (!sub) {
        const artist = tr && tr.artist ? tr.artist : '';
        const trimTxt = (snap.trimStart != null || snap.trimEnd != null)
          ? `${MU.formatTime(snap.trimStart || 0)}–${snap.trimEnd != null ? MU.formatTime(snap.trimEnd) : 'end'}`
          : '';
        sub = [artist, trimTxt].filter(Boolean).join(' · ') || (snap.playing ? 'playing' : 'paused');
      }
      audioSub.textContent = sub;

      audioPlayBtn.textContent = snap.loading ? '…' : (snap.playing ? '❚❚' : '▶');
      audioPlayBtn.classList.toggle('is-active', snap.playing);
      audioPlayBtn.classList.toggle('needs-tap', snap.needsTap);

      // Keep top-right sound pill in sync with MusicEngine mute state
      const audible = !snap.muted && snap.playing;
      state.soundOn = audible;
      soundToggle.setAttribute('aria-pressed', String(!snap.muted));
      soundLabel.textContent = snap.muted ? 'muted' : (snap.playing ? 'sound on' : 'sound');

      // Progress & trimmed window highlight
      const canSeek = Boolean(tr && tr.src !== 'ambient' && snap.duration > 0);
      audioSeekBar.setAttribute('aria-disabled', String(!canSeek));
      audioSheetSeek.setAttribute('aria-disabled', String(!canSeek));
      audioProgressThumb.hidden = !canSeek;

      const dur = snap.duration > 0 ? snap.duration : 0;
      if (dur > 0) {
        if (!activeSeekDrag) {
          const pct = Math.max(0, Math.min(100, (snap.currentTime / dur) * 100));
          updateProgressUi(pct, snap.currentTime, dur);
        }
        if (snap.trimStart != null || snap.trimEnd != null) {
          const sPct = Math.max(0, ((snap.trimStart || 0) / dur) * 100);
          const ePct = Math.min(100, ((snap.trimEnd != null ? snap.trimEnd : dur) / dur) * 100);
          const wPct = Math.max(0, ePct - sPct);
          audioTrimBar.style.left = `${sPct}%`;
          audioTrimBar.style.width = `${wPct}%`;
          audioTrimBar.hidden = false;
          audioSheetTrimBar.style.left = `${sPct}%`;
          audioSheetTrimBar.style.width = `${wPct}%`;
          audioSheetTrimBar.hidden = false;
        } else {
          audioTrimBar.hidden = true;
          audioSheetTrimBar.hidden = true;
        }
      } else {
        if (!activeSeekDrag) updateProgressUi(snap.playing ? 100 : 0, 0, 0);
        audioTrimBar.hidden = true;
        audioSheetTrimBar.hidden = true;
      }

      const isTrimmed = snap.trimStart != null || snap.trimEnd != null;
      audioTrimOut.textContent = isTrimmed
        ? `${MU.formatTime(snap.trimStart || 0)}–${snap.trimEnd != null ? MU.formatTime(snap.trimEnd) : 'end'}`
        : 'full';
      audioTrimClear.hidden = !isTrimmed;

      if (audioTrimmer) {
        audioTrimmer.setState({
          trackKey: tr ? `${tr.src}:${tr.id}` : 'ambient',
          duration: tr && tr.src !== 'ambient' ? dur : 0,
          start: snap.trimStart,
          end: snap.trimEnd,
          currentTime: snap.currentTime,
          showPlayhead: Boolean(tr && tr.src !== 'ambient' && dur > 0),
          disabled: !tr || tr.src === 'ambient'
        });
      }
      if (shareReady && shareDialog.open && shareDraft.song && tr &&
          tr.src === shareDraft.song.src && String(tr.id) === String(shareDraft.song.id) && dur > 0) {
        shareDraft.song.duration = dur;
        shareTrimmer.setState({
          trackKey: `${tr.src}:${tr.id}`,
          duration: dur,
          start: shareDraft.trimStart,
          end: shareDraft.trimEnd,
          currentTime: snap.currentTime,
          showPlayhead: true,
          disabled: false
        });
      }
    }
  });

  audioTrimmer = createIgTrimmer(audioIgTrimEl, {
    rangeEl: audioIgTrimRange,
    lenEl: audioIgTrimLen,
    onChange(info) {
      audioTrimOut.textContent = info.trimmed
        ? `${MU.formatTime(info.start || 0)}–${info.end != null ? MU.formatTime(info.end) : 'end'}`
        : 'full';
      audioTrimClear.hidden = !info.trimmed;
    },
    onCommit(info) {
      music.setTrim(info.start, info.end, {
        seekToStart: info.which === 'left' || info.which === 'window'
      });
      audioSheetStatus.textContent = info.trimmed ? `trimmed ${Math.round(info.rawEnd - info.rawStart)}s clip` : 'playing full song';
    }
  });

  audioBackendInput.value = music.getBackendUrl();

  function renderResultRows(container, list, onPick) {
    container.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'glass-status';
      empty.textContent = 'no tracks found';
      container.appendChild(empty);
      return;
    }
    list.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'audio-result-item';
      btn.setAttribute('role', 'listitem');

      const pWrap = document.createElement('div');
      pWrap.className = 'audio-poster audio-poster--sm';
      const fb = document.createElement('span');
      fb.className = 'audio-poster-fallback';
      fb.textContent = '♫';
      const img = document.createElement('img');
      img.alt = '';
      img.setAttribute('referrerpolicy', 'no-referrer');
      if (item.art) {
        img.src = item.art;
        fb.hidden = true;
        img.onerror = () => { img.hidden = true; fb.hidden = false; };
      } else {
        img.hidden = true;
      }
      pWrap.append(img, fb);

      const meta = document.createElement('div');
      meta.className = 'audio-meta';
      const tt = document.createElement('div');
      tt.className = 'audio-title';
      tt.textContent = item.title;
      const ss = document.createElement('div');
      ss.className = 'audio-sub';
      const durTxt = item.duration > 0 ? MU.formatTime(item.duration) : '';
      ss.textContent = [item.artist, durTxt].filter(Boolean).join(' · ');
      meta.append(tt, ss);

      const badge = document.createElement('span');
      badge.className = 'source-pill';
      badge.textContent = MU.sourceLabel(item.src);

      btn.append(pWrap, meta, badge);
      btn.addEventListener('click', () => onPick(item));
      container.appendChild(btn);
    });
  }

  audioPlayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    music.togglePlay();
  });

  audioExpandBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = audioSheet.hidden;
    audioSheet.hidden = !open;
    audioExpandBtn.classList.toggle('is-active', open);
    audioExpandBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      tuneSheet.hidden = true;
      tuneToggle.classList.remove('is-active');
      tuneToggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (audioSheet.hidden) return;
    if (audioSheet.contains(e.target) || audioExpandBtn.contains(e.target)) return;
    audioSheet.hidden = true;
    audioExpandBtn.classList.remove('is-active');
    audioExpandBtn.setAttribute('aria-expanded', 'false');
  });

  // Unlock blocked autoplay smoothly on the visitor's very first interaction (except play btn itself)
  function onFirstUserUnlock(e) {
    if (audioPlayBtn.contains(e.target) || soundToggle.contains(e.target)) return;
    music.unlockAutoplay();
  }
  document.addEventListener('pointerdown', onFirstUserUnlock, { capture: true });
  document.addEventListener('keydown', onFirstUserUnlock, { capture: true });

  document.querySelectorAll('[data-music-src]').forEach((b) => {
    b.addEventListener('click', () => {
      musicSearchPlatform = b.getAttribute('data-music-src');
      document.querySelectorAll('[data-music-src]').forEach((btn) => {
        const on = btn.getAttribute('data-music-src') === musicSearchPlatform;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  });

  audioSearchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = audioSearchInput.value.trim();
    if (!q) return;
    audioSheetStatus.textContent = 'searching...';
    const list = await music.search(q, musicSearchPlatform);
    audioSheetStatus.textContent = list.length ? `found ${list.length} tracks` : 'no matches — try a YouTube link';
    renderResultRows(audioResults, list, (item) => {
      music.playTrack(item, { auto: false });
      audioSheetStatus.textContent = `playing ${item.title}`;
    });
  });

  document.getElementById('audioShuffleBtn').addEventListener('click', () => {
    const picked = music.startRandomSoothing({ auto: false });
    audioSheetStatus.textContent = `soothing: ${picked.title}`;
  });

  audioTrimClear.addEventListener('click', () => {
    if (audioTrimmer) audioTrimmer.reset();
    music.setTrim(null, null);
    audioSheetStatus.textContent = 'trim cleared';
  });

  audioVolSlider.addEventListener('input', () => {
    const v = Number(audioVolSlider.value);
    audioVolOut.textContent = `${v}%`;
    music.setVolume(v / 100);
  });

  document.getElementById('audioBackendSave').addEventListener('click', () => {
    const saved = music.setBackendUrl(audioBackendInput.value);
    audioBackendInput.value = saved;
    audioSheetStatus.textContent = saved ? 'pixelbeats backend saved' : 'backend cleared';
  });

  soundToggle.addEventListener('click', () => {
    music.toggleMute();
  });

  tuneToggle.addEventListener('click', () => {
    const open = tuneSheet.hidden;
    tuneSheet.hidden = !open;
    tuneToggle.classList.toggle('is-active', open);
    tuneToggle.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('pointerdown', (e) => {
    if (tuneSheet.hidden) return;
    if (tuneSheet.contains(e.target) || tuneToggle.contains(e.target)) return;
    tuneSheet.hidden = true;
    tuneToggle.classList.remove('is-active');
    tuneToggle.setAttribute('aria-expanded', 'false');
  });

  const glowSlider = document.getElementById('glowSlider');
  const glowOut = document.getElementById('glowOut');
  glowSlider.addEventListener('input', () => {
    const v = Number(glowSlider.value);
    glowOut.textContent = `${v}%`;
    state.glow = v / 100;
    app.setGlow(state.glow);
  });

  const butterfliesToggle = document.getElementById('butterfliesToggle');
  butterfliesToggle.addEventListener('click', () => {
    state.butterflies = !state.butterflies;
    app.setButterflies(state.butterflies);
    butterfliesToggle.classList.toggle('is-active', state.butterflies);
    butterfliesToggle.setAttribute('aria-pressed', String(state.butterflies));
  });

  const rawToggle = document.getElementById('rawToggle');
  rawToggle.addEventListener('click', () => {
    state.rawMode = !state.rawMode;
    app.setRawMode(state.rawMode);
    rawToggle.classList.toggle('is-active', state.rawMode);
    rawToggle.setAttribute('aria-pressed', String(state.rawMode));
  });

  const scanToggle = document.getElementById('scanToggle');
  scanToggle.addEventListener('click', () => {
    state.scanlines = !state.scanlines;
    app.setScanlines(state.scanlines);
    scanToggle.classList.toggle('is-active', state.scanlines);
    scanToggle.setAttribute('aria-pressed', String(state.scanlines));
  });

  document.getElementById('resetViewBtn').addEventListener('click', () => app.resetView());
  document.getElementById('savePngBtn').addEventListener('click', () => saveSnapshot(tuneStatus));
  document.getElementById('dialogSaveBtn').addEventListener('click', () => saveSnapshot(noteStatus));

  function showReadView() {
    noteReadView.hidden = false;
    editNoteForm.hidden = true;
    noteStatus.textContent = '';
  }

  const openNoteBtn = document.getElementById('openNoteBtn');
  if (hasSharedNote) openNoteBtn.classList.add('has-unread');

  openNoteBtn.addEventListener('click', () => {
    openNoteBtn.classList.remove('has-unread');
    showReadView();
    if (typeof noteDialog.showModal === 'function') noteDialog.showModal();
    else noteDialog.setAttribute('open', '');
  });

  document.getElementById('closeNoteBtn').addEventListener('click', () => {
    if (typeof noteDialog.close === 'function') noteDialog.close();
    else noteDialog.removeAttribute('open');
  });

  noteDialog.addEventListener('click', (e) => {
    if (e.target === noteDialog && typeof noteDialog.close === 'function') noteDialog.close();
  });

  document.getElementById('editNoteBtn').addEventListener('click', () => {
    document.getElementById('inputHerName').value = state.herName === DEFAULTS.herName ? '' : state.herName;
    document.getElementById('inputFromName').value = state.fromName === DEFAULTS.fromName ? '' : state.fromName;
    document.getElementById('inputBangla').value = state.bangla;
    document.getElementById('inputNote').value = state.note;
    noteReadView.hidden = true;
    editNoteForm.hidden = false;
  });

  document.getElementById('cancelEditBtn').addEventListener('click', showReadView);

  editNoteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.herName = clean(document.getElementById('inputHerName').value, 40, DEFAULTS.herName);
    state.fromName = clean(document.getElementById('inputFromName').value, 40, DEFAULTS.fromName);
    state.bangla = clean(document.getElementById('inputBangla').value, 80, DEFAULTS.bangla);
    state.note = clean(document.getElementById('inputNote').value, 500, DEFAULTS.note);
    messageCardDismissed = false;
    stripUrlHash();
    syncText();
    showReadView();
    noteStatus.textContent = 'updated — click copy link to share';
    app.spawnPetalBurst(42);
  });

  document.getElementById('copyLinkBtn').addEventListener('click', async () => {
    const ok = await copyText(buildShareUrl());
    noteStatus.textContent = ok ? 'copied share link' : 'could not copy link';
  });

  /* ---- Share Flower & Custom Message Dialog ---- */
  const shareDialog = document.getElementById('shareDialog');
  const shareSelectedRow = document.getElementById('shareSelectedRow');
  const shareSelectedLabel = document.getElementById('shareSelectedLabel');
  const changeShareFlowerBtn = document.getElementById('changeShareFlowerBtn');
  const shareFlowerPicker = document.getElementById('shareFlowerPicker');
  const sharePickerPrompt = document.getElementById('sharePickerPrompt');
  const shareHerName = document.getElementById('shareHerName');
  const shareFromName = document.getElementById('shareFromName');
  const shareBangla = document.getElementById('shareBangla');
  const shareNote = document.getElementById('shareNote');
  const shareUrlOutput = document.getElementById('shareUrlOutput');
  const shareCopyBtn = document.getElementById('shareCopyBtn');
  const shareNativeBtn = document.getElementById('shareNativeBtn');
  const sharePreviewBtn = document.getElementById('sharePreviewBtn');
  const shareStatus = document.getElementById('shareStatus');

  const shareSongSelected = document.getElementById('shareSongSelected');
  const shareSongPoster = document.getElementById('shareSongPoster');
  const shareSongPosterFallback = document.getElementById('shareSongPosterFallback');
  const shareSongTitle = document.getElementById('shareSongTitle');
  const shareSongArtist = document.getElementById('shareSongArtist');
  const shareSongBadge = document.getElementById('shareSongBadge');
  const shareSongTrimRow = document.getElementById('shareSongTrimRow');
  const shareTrimOut = document.getElementById('shareTrimOut');
  const shareTrimClearBtn = document.getElementById('shareTrimClearBtn');
  const shareIgTrimEl = document.getElementById('shareIgTrim');
  const shareIgTrimRange = document.getElementById('shareIgTrimRange');
  const shareIgTrimLen = document.getElementById('shareIgTrimLen');
  const shareSongSearchWrap = document.getElementById('shareSongSearchWrap');
  const shareSongQuery = document.getElementById('shareSongQuery');
  const shareSongResults = document.getElementById('shareSongResults');
  const shareClearSongBtn = document.getElementById('shareClearSongBtn');

  shareSongPoster.addEventListener('error', () => setPosterImg(shareSongPoster, shareSongPosterFallback, ''));

  const shareDraft = {
    scene: state.scene,
    palette: state.palette,
    seed: randomSeedByte(),
    song: null,
    trimStart: null,
    trimEnd: null
  };

  if (typeof navigator.share === 'function') {
    shareNativeBtn.hidden = false;
  }

  function updateShareTrimLabel() {
    const isTrimmed = shareDraft.trimStart != null || shareDraft.trimEnd != null;
    shareTrimOut.textContent = isTrimmed
      ? `${MU.formatTime(shareDraft.trimStart || 0)}–${shareDraft.trimEnd != null ? MU.formatTime(shareDraft.trimEnd) : 'end'}`
      : 'full';
    shareTrimClearBtn.hidden = !isTrimmed;
  }

  const shareTrimmer = createIgTrimmer(shareIgTrimEl, {
    rangeEl: shareIgTrimRange,
    lenEl: shareIgTrimLen,
    onChange(info) {
      shareDraft.trimStart = info.start;
      shareDraft.trimEnd = info.end;
      updateShareTrimLabel();
      shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
    },
    onCommit(info) {
      shareDraft.trimStart = info.start;
      shareDraft.trimEnd = info.end;
      updateShareTrimLabel();
      shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
    }
  });
  shareReady = true;

  function buildDraftSongPayload() {
    if (!shareDraft.song || !shareDraft.song.id || shareDraft.song.src === 'ambient') return null;
    const st = shareDraft.trimStart;
    const en = shareDraft.trimEnd;
    const out = {
      src: shareDraft.song.src,
      id: String(shareDraft.song.id),
      t: clean(shareDraft.song.title || shareDraft.song.t || '', 64, ''),
      a: clean(shareDraft.song.artist || shareDraft.song.a || '', 48, '')
    };
    if (st != null && st > 0) out.st = Math.round(st * 10) / 10;
    if (en != null && en > (out.st || 0)) out.en = Math.round(en * 10) / 10;
    return out;
  }

  function syncShareSongUi() {
    const s = shareDraft.song;
    if (s && s.id && s.src !== 'ambient') {
      shareSongSelected.hidden = false;
      shareSongTrimRow.hidden = false;
      shareClearSongBtn.hidden = false;
      shareSongTitle.textContent = s.title || s.t || 'Selected song';
      shareSongArtist.textContent = s.artist || s.a || '';
      shareSongBadge.textContent = MU.sourceLabel(s.src);
      setPosterImg(shareSongPoster, shareSongPosterFallback, MU.normalizePoster({ src: s.src, id: s.id, art: s.art || '' }));
      const liveMatch = lastMusicSnap && lastMusicSnap.track &&
        lastMusicSnap.track.src === s.src && String(lastMusicSnap.track.id) === String(s.id);
      const knownDur = liveMatch && lastMusicSnap.duration > 0
        ? lastMusicSnap.duration
        : (Number(s.duration) > 0 ? Number(s.duration) : 0);
      shareTrimmer.setState({
        trackKey: `${s.src}:${s.id}`,
        duration: knownDur,
        start: shareDraft.trimStart,
        end: shareDraft.trimEnd,
        showPlayhead: false,
        disabled: false
      });
      updateShareTrimLabel();
    } else {
      shareSongSelected.hidden = true;
      shareSongTrimRow.hidden = true;
      shareClearSongBtn.hidden = true;
      shareTrimmer.setState({ trackKey: 'none', duration: 0, start: null, end: null, disabled: true });
      updateShareTrimLabel();
    }
  }

  function readShareDraftOverrides() {
    return {
      scene: shareDraft.scene,
      palette: shareDraft.palette,
      herName: clean(shareHerName.value, 40, DEFAULTS.herName),
      fromName: clean(shareFromName.value, 40, DEFAULTS.fromName),
      bangla: clean(shareBangla.value, 80, DEFAULTS.bangla),
      note: clean(shareNote.value, 500, DEFAULTS.note),
      song: buildDraftSongPayload()
    };
  }

  function syncShareUi() {
    document.querySelectorAll('[data-share-scene]').forEach((b) => {
      const on = b.getAttribute('data-share-scene') === shareDraft.scene;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-share-palette]').forEach((b) => {
      const on = b.getAttribute('data-share-palette') === shareDraft.palette;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    shareSelectedLabel.textContent = shareDraft.scene;
    syncShareSongUi();
    shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
  }

  document.getElementById('openShareBtn').addEventListener('click', () => {
    shareDraft.scene = state.scene;
    shareDraft.palette = state.palette;
    shareDraft.seed = randomSeedByte();
    const cur = music.toShareObject();
    if (cur) {
      shareDraft.song = Object.assign({}, music.track, {
        duration: (lastMusicSnap && lastMusicSnap.duration > 0) ? lastMusicSnap.duration : (music.track && music.track.duration) || 0
      });
      shareDraft.trimStart = cur.st != null ? cur.st : null;
      shareDraft.trimEnd = cur.en != null ? cur.en : null;
    } else if (state.song) {
      shareDraft.song = { src: state.song.src, id: state.song.id, title: state.song.t, artist: state.song.a, duration: 0 };
      shareDraft.trimStart = state.song.st != null ? state.song.st : null;
      shareDraft.trimEnd = state.song.en != null ? state.song.en : null;
    } else {
      shareDraft.song = null;
      shareDraft.trimStart = null;
      shareDraft.trimEnd = null;
    }
    shareSongSearchWrap.hidden = true;
    shareSongResults.innerHTML = '';
    shareHerName.value = state.herName === DEFAULTS.herName ? '' : state.herName;
    shareFromName.value = state.fromName === DEFAULTS.fromName ? '' : state.fromName;
    shareBangla.value = state.bangla;
    shareNote.value = state.note === DEFAULTS.note ? '' : state.note;
    shareStatus.textContent = '';

    // From bouquet: ask which flower or bouquet to send; from any other flower: pre-select the showing flower
    const fromBouquet = state.scene === 'bouquet';
    shareSelectedRow.hidden = fromBouquet;
    shareFlowerPicker.hidden = !fromBouquet;
    sharePickerPrompt.textContent = fromBouquet
      ? 'choose a flower or bouquet to send'
      : 'switch flower';
    changeShareFlowerBtn.setAttribute('aria-expanded', String(fromBouquet));
    changeShareFlowerBtn.textContent = 'change';

    syncShareUi();
    if (typeof shareDialog.showModal === 'function') shareDialog.showModal();
    else shareDialog.setAttribute('open', '');
  });

  document.getElementById('closeShareBtn').addEventListener('click', () => {
    if (typeof shareDialog.close === 'function') shareDialog.close();
    else shareDialog.removeAttribute('open');
  });

  shareDialog.addEventListener('click', (e) => {
    if (e.target === shareDialog && typeof shareDialog.close === 'function') shareDialog.close();
  });

  changeShareFlowerBtn.addEventListener('click', () => {
    const open = shareFlowerPicker.hidden;
    shareFlowerPicker.hidden = !open;
    changeShareFlowerBtn.setAttribute('aria-expanded', String(open));
    changeShareFlowerBtn.textContent = open ? 'done' : 'change';
  });

  document.querySelectorAll('[data-share-scene]').forEach((b) => {
    b.addEventListener('click', () => {
      const sc = b.getAttribute('data-share-scene');
      if (!VALID_SCENES.includes(sc)) return;
      shareDraft.scene = sc;
      shareStatus.textContent = '';
      syncShareUi();
      playChime(2, 0.04);
    });
  });

  document.querySelectorAll('[data-share-palette]').forEach((b) => {
    b.addEventListener('click', () => {
      const pl = b.getAttribute('data-share-palette');
      if (!VALID_PALETTES.includes(pl)) return;
      shareDraft.palette = pl;
      shareStatus.textContent = '';
      syncShareUi();
      playChime(4, 0.04);
    });
  });

  document.getElementById('shareUsePlayingBtn').addEventListener('click', () => {
    const cur = music.toShareObject();
    if (!cur) {
      shareStatus.textContent = 'search & play a song first';
      return;
    }
    shareDraft.song = Object.assign({}, music.track, {
      duration: (lastMusicSnap && lastMusicSnap.duration > 0) ? lastMusicSnap.duration : (music.track && music.track.duration) || 0
    });
    shareDraft.trimStart = cur.st != null ? cur.st : null;
    shareDraft.trimEnd = cur.en != null ? cur.en : null;
    shareStatus.textContent = `attached ${cur.t}`;
    syncShareUi();
  });

  document.getElementById('shareToggleSongSearch').addEventListener('click', () => {
    shareSongSearchWrap.hidden = !shareSongSearchWrap.hidden;
    if (!shareSongSearchWrap.hidden) shareSongQuery.focus();
  });

  shareTrimClearBtn.addEventListener('click', () => {
    shareDraft.trimStart = null;
    shareDraft.trimEnd = null;
    shareTrimmer.reset();
    updateShareTrimLabel();
    shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
    shareStatus.textContent = 'trim cleared';
  });

  shareClearSongBtn.addEventListener('click', () => {
    shareDraft.song = null;
    shareDraft.trimStart = null;
    shareDraft.trimEnd = null;
    shareStatus.textContent = 'song removed (random soothing will play)';
    syncShareUi();
  });

  async function runShareSongSearch() {
    const q = shareSongQuery.value.trim();
    if (!q) return;
    shareStatus.textContent = 'searching songs...';
    const list = await music.search(q, 'all');
    shareStatus.textContent = list.length ? 'tap a song to attach' : 'no matches found';
    renderResultRows(shareSongResults, list, (item) => {
      shareDraft.song = item;
      shareDraft.trimStart = null;
      shareDraft.trimEnd = null;
      shareSongSearchWrap.hidden = true;
      shareStatus.textContent = `attached ${item.title}`;
      syncShareUi();
    });
  }

  document.getElementById('shareSongGoBtn').addEventListener('click', runShareSongSearch);
  shareSongQuery.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runShareSongSearch();
    }
  });

  document.getElementById('shareTestClipBtn').addEventListener('click', () => {
    const payload = buildDraftSongPayload();
    if (!payload) return;
    music.playTrack(
      Object.assign({}, shareDraft.song, { src: payload.src, id: payload.id, title: payload.t, artist: payload.a }),
      { start: payload.st != null ? payload.st : null, end: payload.en != null ? payload.en : null, auto: false }
    );
    shareStatus.textContent = 'previewing clip';
  });

  [shareHerName, shareFromName, shareBangla, shareNote].forEach((el) => {
    el.addEventListener('input', () => {
      shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
    });
  });

  shareUrlOutput.addEventListener('click', () => shareUrlOutput.select());

  shareCopyBtn.addEventListener('click', async () => {
    const url = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
    shareUrlOutput.value = url;
    const ok = await copyText(url);
    shareStatus.textContent = ok ? `copied ${shareDraft.scene} link — ready to send` : 'select and copy the link above';
    if (ok) playChord();
  });

  shareNativeBtn.addEventListener('click', async () => {
    const draft = readShareDraftOverrides();
    const url = buildShareUrl(draft, shareDraft.seed);
    const label = draft.scene === 'bouquet' ? 'a flower bouquet' : `a ${draft.scene}`;
    try {
      await navigator.share({
        title: 'Tor jonno ful enechi',
        text: `For ${draft.herName} — I brought you ${label}.`,
        url
      });
      shareStatus.textContent = 'shared';
    } catch (_) {
      shareStatus.textContent = 'share canceled';
    }
  });

  sharePreviewBtn.addEventListener('click', () => {
    const draft = readShareDraftOverrides();
    state.herName = draft.herName;
    state.fromName = draft.fromName;
    state.bangla = draft.bangla;
    state.note = draft.note;
    state.song = draft.song;
    messageCardDismissed = false;
    if (draft.palette !== state.palette) setPalette(draft.palette);
    if (draft.scene !== state.scene) setScene(draft.scene);
    else syncText();
    if (state.song) {
      music.playTrack(
        { src: state.song.src, id: state.song.id, title: state.song.t, artist: state.song.a, art: shareDraft.song && shareDraft.song.art },
        { start: state.song.st, end: state.song.en, auto: false }
      );
    }
    stripUrlHash();
    if (typeof shareDialog.close === 'function') shareDialog.close();
    else shareDialog.removeAttribute('open');
    app.spawnPetalBurst(42);
    playChord();
  });

  reducedQuery.addEventListener('change', (ev) => {
    isReducedMotion = ev.matches;
    app.setReducedMotion(isReducedMotion);
  });

  function startInitialMusic() {
    if (state.song && state.song.id) {
      music.playTrack(
        { src: state.song.src, id: state.song.id, title: state.song.t, artist: state.song.a },
        { start: state.song.st, end: state.song.en, auto: true }
      );
    } else {
      music.startRandomSoothing({ auto: true });
    }
  }

  window.addEventListener('hashchange', () => {
    hasSharedNote = false;
    messageCardDismissed = false;
    state.herName = DEFAULTS.herName;
    state.fromName = DEFAULTS.fromName;
    state.bangla = DEFAULTS.bangla;
    state.note = DEFAULTS.note;
    state.scene = DEFAULTS.scene;
    state.palette = DEFAULTS.palette;
    state.song = null;
    if (window.location.hash) {
      loadHash(false);
    } else {
      clearGiftSession();
    }
    openNoteBtn.classList.toggle('has-unread', hasSharedNote);
    document.body.setAttribute('data-palette', state.palette);
    app.setPalette(state.palette);
    document.querySelectorAll('[data-palette-btn]').forEach((b) => {
      const on = b.getAttribute('data-palette-btn') === state.palette;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (VALID_SCENES.includes(state.scene)) {
      app.loadScene(state.scene);
      document.querySelectorAll('[data-scene]').forEach((b) => {
        const on = b.getAttribute('data-scene') === state.scene;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    syncText();
    startInitialMusic();
  });

  document.body.setAttribute('data-palette', state.palette);
  document.querySelectorAll('[data-scene]').forEach((b) => {
    const on = b.getAttribute('data-scene') === state.scene;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-palette-btn]').forEach((b) => {
    const on = b.getAttribute('data-palette-btn') === state.palette;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  syncText();
  startInitialMusic();
})();

