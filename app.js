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
  const audioTrimBar = document.getElementById('audioTrimBar');
  const audioProgressFill = document.getElementById('audioProgressFill');
  const audioTrimStart = document.getElementById('audioTrimStart');
  const audioTrimEnd = document.getElementById('audioTrimEnd');
  const audioTrimOut = document.getElementById('audioTrimOut');
  const audioVolSlider = document.getElementById('audioVolSlider');
  const audioVolOut = document.getElementById('audioVolOut');
  const audioBackendInput = document.getElementById('audioBackendInput');
  const audioSheetStatus = document.getElementById('audioSheetStatus');
  let musicSearchPlatform = 'all';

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
      const dur = snap.duration > 0 ? snap.duration : 0;
      if (dur > 0) {
        const pct = Math.max(0, Math.min(100, (snap.currentTime / dur) * 100));
        audioProgressFill.style.width = `${pct}%`;
        if (snap.trimStart != null || snap.trimEnd != null) {
          const sPct = ((snap.trimStart || 0) / dur) * 100;
          const ePct = ((snap.trimEnd != null ? snap.trimEnd : dur) / dur) * 100;
          audioTrimBar.style.left = `${Math.max(0, sPct)}%`;
          audioTrimBar.style.width = `${Math.max(0, Math.min(100, ePct) - Math.max(0, sPct))}%`;
          audioTrimBar.hidden = false;
        } else {
          audioTrimBar.hidden = true;
        }
      } else {
        audioProgressFill.style.width = snap.playing ? '100%' : '0%';
        audioTrimBar.hidden = true;
      }

      audioTrimOut.textContent = (snap.trimStart != null || snap.trimEnd != null)
        ? `${MU.formatTime(snap.trimStart || 0)}–${snap.trimEnd != null ? MU.formatTime(snap.trimEnd) : 'end'}`
        : 'full';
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
      audioTrimStart.value = '';
      audioTrimEnd.value = '';
      music.playTrack(item, { auto: false });
      audioSheetStatus.textContent = `playing ${item.title}`;
    });
  });

  document.getElementById('audioShuffleBtn').addEventListener('click', () => {
    audioTrimStart.value = '';
    audioTrimEnd.value = '';
    const picked = music.startRandomSoothing({ auto: false });
    audioSheetStatus.textContent = `soothing: ${picked.title}`;
  });

  document.getElementById('audioTrimApply').addEventListener('click', () => {
    const st = MU.parseTime(audioTrimStart.value);
    const en = MU.parseTime(audioTrimEnd.value);
    if (en != null && st != null && en <= st) {
      audioSheetStatus.textContent = 'end time must be after start';
      return;
    }
    music.setTrim(st, en);
    audioSheetStatus.textContent = (st != null || en != null) ? 'trim applied' : 'playing full song';
  });

  document.getElementById('audioTrimClear').addEventListener('click', () => {
    audioTrimStart.value = '';
    audioTrimEnd.value = '';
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

  const shareSongSelected = document.getElementById('shareSongSelected');
  const shareSongPoster = document.getElementById('shareSongPoster');
  const shareSongPosterFallback = document.getElementById('shareSongPosterFallback');
  const shareSongTitle = document.getElementById('shareSongTitle');
  const shareSongArtist = document.getElementById('shareSongArtist');
  const shareSongBadge = document.getElementById('shareSongBadge');
  const shareSongTrimRow = document.getElementById('shareSongTrimRow');
  const shareTrimStart = document.getElementById('shareTrimStart');
  const shareTrimEnd = document.getElementById('shareTrimEnd');
  const shareSongSearchWrap = document.getElementById('shareSongSearchWrap');
  const shareSongQuery = document.getElementById('shareSongQuery');
  const shareSongResults = document.getElementById('shareSongResults');
  const shareClearSongBtn = document.getElementById('shareClearSongBtn');

  shareSongPoster.addEventListener('error', () => setPosterImg(shareSongPoster, shareSongPosterFallback, ''));

  const shareDraft = {
    scene: state.scene,
    palette: state.palette,
    seed: randomSeedByte(),
    song: null
  };

  if (typeof navigator.share === 'function') {
    shareNativeBtn.hidden = false;
  }

  function buildDraftSongPayload() {
    if (!shareDraft.song || !shareDraft.song.id || shareDraft.song.src === 'ambient') return null;
    const st = MU.parseTime(shareTrimStart.value);
    const en = MU.parseTime(shareTrimEnd.value);
    const out = {
      src: shareDraft.song.src,
      id: String(shareDraft.song.id),
      t: clean(shareDraft.song.title || shareDraft.song.t || '', 64, ''),
      a: clean(shareDraft.song.artist || shareDraft.song.a || '', 48, '')
    };
    if (st != null && st > 0) out.st = st;
    if (en != null && en > (out.st || 0)) out.en = en;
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
    } else {
      shareSongSelected.hidden = true;
      shareSongTrimRow.hidden = true;
      shareClearSongBtn.hidden = true;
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
      shareDraft.song = Object.assign({}, music.track, { st: cur.st || null, en: cur.en || null });
      shareTrimStart.value = cur.st != null ? MU.formatTime(cur.st) : '';
      shareTrimEnd.value = cur.en != null ? MU.formatTime(cur.en) : '';
    } else if (state.song) {
      shareDraft.song = { src: state.song.src, id: state.song.id, title: state.song.t, artist: state.song.a, st: state.song.st, en: state.song.en };
      shareTrimStart.value = state.song.st != null ? MU.formatTime(state.song.st) : '';
      shareTrimEnd.value = state.song.en != null ? MU.formatTime(state.song.en) : '';
    } else {
      shareDraft.song = null;
      shareTrimStart.value = '';
      shareTrimEnd.value = '';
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
    shareDraft.song = Object.assign({}, music.track, { st: cur.st || null, en: cur.en || null });
    shareTrimStart.value = cur.st != null ? MU.formatTime(cur.st) : '';
    shareTrimEnd.value = cur.en != null ? MU.formatTime(cur.en) : '';
    shareStatus.textContent = `attached ${cur.t}`;
    syncShareUi();
  });

  document.getElementById('shareToggleSongSearch').addEventListener('click', () => {
    shareSongSearchWrap.hidden = !shareSongSearchWrap.hidden;
    if (!shareSongSearchWrap.hidden) shareSongQuery.focus();
  });

  shareClearSongBtn.addEventListener('click', () => {
    shareDraft.song = null;
    shareTrimStart.value = '';
    shareTrimEnd.value = '';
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
      shareTrimStart.value = '';
      shareTrimEnd.value = '';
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

  [shareHerName, shareFromName, shareBangla, shareNote, shareTrimStart, shareTrimEnd].forEach((el) => {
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
    if (!window.location.hash) return;
    hasSharedNote = false;
    state.herName = DEFAULTS.herName;
    state.fromName = DEFAULTS.fromName;
    state.bangla = DEFAULTS.bangla;
    state.note = DEFAULTS.note;
    state.song = null;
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

