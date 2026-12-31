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
    soundOn: false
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
    if (preferSession) {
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
  soundToggle.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    soundToggle.setAttribute('aria-pressed', String(state.soundOn));
    document.getElementById('soundLabel').textContent = state.soundOn ? 'sound on' : 'sound';
    if (state.soundOn) playChord();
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
    saveGiftSession();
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

  const shareDraft = {
    scene: state.scene,
    palette: state.palette,
    seed: randomSeedByte()
  };

  if (typeof navigator.share === 'function') {
    shareNativeBtn.hidden = false;
  }

  function readShareDraftOverrides() {
    return {
      scene: shareDraft.scene,
      palette: shareDraft.palette,
      herName: clean(shareHerName.value, 40, DEFAULTS.herName),
      fromName: clean(shareFromName.value, 40, DEFAULTS.fromName),
      bangla: clean(shareBangla.value, 80, DEFAULTS.bangla),
      note: clean(shareNote.value, 500, DEFAULTS.note)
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
    shareUrlOutput.value = buildShareUrl(readShareDraftOverrides(), shareDraft.seed);
  }

  document.getElementById('openShareBtn').addEventListener('click', () => {
    shareDraft.scene = state.scene;
    shareDraft.palette = state.palette;
    shareDraft.seed = randomSeedByte();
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
    messageCardDismissed = false;
    if (draft.palette !== state.palette) setPalette(draft.palette);
    if (draft.scene !== state.scene) setScene(draft.scene);
    else syncText();
    saveGiftSession();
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

  window.addEventListener('hashchange', () => {
    if (!window.location.hash) return;
    hasSharedNote = false;
    state.herName = DEFAULTS.herName;
    state.fromName = DEFAULTS.fromName;
    state.bangla = DEFAULTS.bangla;
    state.note = DEFAULTS.note;
    loadHash(false);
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
})();

