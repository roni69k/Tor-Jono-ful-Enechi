/* ==========================================================================
   Tor jonno ful enechi — Multi-Platform Music Engine (PixelBeats-inspired)
   - Random soothing ambient music-box/pad synthesis (instant, offline)
   - Multi-platform search: PixelBeats FastAPI backend, YouTube (Piped search
     + official YouTube IFrame fallback), Audius (full MP3), iTunes (M4A + art)
   - Song poster artwork + start/end clip trimming + seamless share payload
   ========================================================================== */
(function (global) {
  'use strict';

  const AUDIUS_APP = 'torjonnofulenechi';
  const AUDIUS_API = 'https://api.audius.co/v1';
  const SAAVN_API = 'https://saavn.sumit.co/api';
  const PIPED_SEARCH_APIS = [
    { url: 'https://pipedapi.ducks.party', filter: 'music_songs' },
    { url: 'https://api.piped.private.coffee', filter: 'videos' },
    { url: 'https://pipedapi.ducks.party', filter: 'videos' }
  ];
  const ITUNES_API = 'https://itunes.apple.com';
  const BACKEND_STORE_KEY = 'tjfe_pb_api';

  function decodeEntities(str) {
    if (typeof str !== 'string' || !str.includes('&')) return str || '';
    return str
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;|&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }

  function pickSaavnArt(images) {
    if (!Array.isArray(images) || !images.length) return '';
    const best = images.find((i) => i && i.quality === '500x500') || images[images.length - 1];
    return safeHttpsUrl((best && best.url) || '');
  }

  function pickSaavnStream(urls) {
    if (!Array.isArray(urls) || !urls.length) return '';
    const best = urls.find((u) => u && u.quality === '320kbps')
      || urls.find((u) => u && u.quality === '160kbps')
      || urls[urls.length - 1];
    return safeHttpsUrl((best && best.url) || '');
  }

  function formatSaavnArtists(s) {
    const prim = s && s.artists && Array.isArray(s.artists.primary)
      ? s.artists.primary.map((a) => decodeEntities(a && a.name)).filter(Boolean)
      : [];
    if (prim.length) return prim.join(', ');
    return decodeEntities((s && s.primaryArtists) || '') || 'JioSaavn';
  }

  const SOOTHING_TRACKS = [
    {
      id: 'moonlit-rose',
      src: 'ambient',
      title: 'Moonlit Rose',
      artist: 'soft ambient',
      duration: 0,
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 293.66, 392.0]
      ],
      arp: [0, 2, 1, 3, 2, 1, 3, 2],
      stepMs: 920
    },
    {
      id: 'sakura-breeze',
      src: 'ambient',
      title: 'Sakura Breeze',
      artist: 'music box',
      duration: 0,
      chords: [
        [293.66, 349.23, 440.0, 523.25],
        [233.08, 293.66, 349.23, 440.0],
        [261.63, 329.63, 392.0, 523.25],
        [220.0, 261.63, 329.63, 440.0]
      ],
      arp: [0, 1, 2, 3, 2, 1, 0, 2],
      stepMs: 860
    },
    {
      id: 'midnight-lotus',
      src: 'ambient',
      title: 'Midnight Lotus',
      artist: 'warm pad',
      duration: 0,
      chords: [
        [246.94, 293.66, 369.99, 440.0],
        [196.0, 246.94, 293.66, 392.0],
        [220.0, 277.18, 329.63, 440.0],
        [185.0, 220.0, 277.18, 369.99]
      ],
      arp: [0, 2, 3, 1, 2, 0, 3, 1],
      stepMs: 1020
    },
    {
      id: 'starlight-waltz',
      src: 'ambient',
      title: 'Starlight Waltz',
      artist: 'soft piano',
      duration: 0,
      chords: [
        [261.63, 329.63, 392.0, 523.25],
        [196.0, 246.94, 293.66, 440.0],
        [220.0, 261.63, 329.63, 493.88],
        [174.61, 220.0, 261.63, 392.0]
      ],
      arp: [0, 2, 3, 2, 1, 3],
      stepMs: 780
    },
    {
      id: 'soft-rain',
      src: 'ambient',
      title: 'Soft Rain',
      artist: 'lullaby pad',
      duration: 0,
      chords: [
        [207.65, 261.63, 311.13, 392.0],
        [174.61, 207.65, 261.63, 349.23],
        [155.56, 196.0, 233.08, 311.13],
        [196.0, 233.08, 293.66, 349.23]
      ],
      arp: [0, 1, 3, 2, 0, 2, 3, 1],
      stepMs: 980
    }
  ];

  function safeHttpsUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return '';
    try {
      const u = new URL(url.trim());
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function parseTime(input) {
    if (input == null) return null;
    const raw = String(input).trim();
    if (!raw) return null;
    if (raw.includes(':')) {
      const parts = raw.split(':').map((p) => Number(p.trim()));
      if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
      if (parts.length === 2) return Math.round((parts[0] * 60 + parts[1]) * 10) / 10;
      if (parts.length === 3) return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 10) / 10;
      return null;
    }
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 0) return null;
    return Math.round(val * 10) / 10;
  }

  function extractYouTubeId(input) {
    if (typeof input !== 'string') return '';
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtube\.com\/(?:watch\?.*?v=|shorts\/|embed\/)|youtu\.be\/|music\.youtube\.com\/watch\?.*?v=|\/watch\?.*?v=)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : '';
  }

  function fetchJson(url, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 6500) : null;
    return fetch(url, {
      signal: ctrl ? ctrl.signal : undefined,
      headers: { Accept: 'application/json' }
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
      });
  }

  function sourceLabel(src) {
    if (src === 'sv') return 'JS';
    if (src === 'yt') return 'YT';
    if (src === 'au') return 'AU';
    if (src === 'it') return 'iT';
    if (src === 'pb') return 'PB';
    return '♫';
  }

  function normalizePoster(track) {
    if (!track) return '';
    if (track.art) return safeHttpsUrl(track.art);
    if (track.src === 'yt' && track.id) {
      return `https://i.ytimg.com/vi/${encodeURIComponent(track.id)}/hqdefault.jpg`;
    }
    return '';
  }

  class MusicEngine {
    constructor(options) {
      this.opts = options || {};
      this.onChange = typeof this.opts.onChange === 'function' ? this.opts.onChange : null;

      this.backendUrl = '';
      try {
        const saved = global.localStorage.getItem(BACKEND_STORE_KEY);
        if (saved) this.backendUrl = this._cleanBackend(saved);
      } catch (_) {}

      // Hidden HTML5 audio element for JioSaavn, Audius, and PixelBeats proxy streams
      this.audio = document.createElement('audio');
      this.audio.preload = 'none';
      this.audio.loop = false;
      this.audio.playsInline = true;
      this.audio.style.display = 'none';
      document.body.appendChild(this.audio);

      // Ambient Web Audio synth state
      this.ctx = null;
      this.masterGain = null;
      this.ambientTimer = 0;
      this.ambientStep = 0;
      this.ambientChordIdx = 0;
      this.ambientPlaying = false;

      // YouTube IFrame Player fallback state
      this.ytPlayer = null;
      this.ytReadyPromise = null;
      this.ytHost = null;
      this.ytActive = false;
      this.ytTimer = 0;

      // Shared engine state
      this.track = null;
      this.streamCache = new Map();
      this.playing = false;
      this.loading = false;
      this.muted = false;
      this.volume = 0.72;
      this.needsTap = false;
      this.trimStart = null;
      this.trimEnd = null;
      this.currentTime = 0;
      this.duration = 0;
      this.statusText = '';
      this.pendingAutoPlay = false;
      this._fallbackTried = false;
      this._ytAltTried = false;
      this._ytErrorCode = null;
      this.upNext = [];
      this.lastSearchResults = [];
      this.playedKeys = new Set();
      this.playedTitles = new Set();
      this._queueSeedKey = '';
      this._advancing = false;

      this.audio.volume = this.volume;
      this._bindAudioEvents();
    }

    _cleanBackend(url) {
      if (typeof url !== 'string') return '';
      const trimmed = url.trim().replace(/\/+$/, '');
      if (!trimmed) return '';
      try {
        const u = new URL(trimmed);
        return (u.protocol === 'https:' || u.protocol === 'http:') ? u.origin + u.pathname.replace(/\/+$/, '') : '';
      } catch (_) {
        return '';
      }
    }

    setBackendUrl(url) {
      this.backendUrl = this._cleanBackend(url);
      this.streamCache.clear();
      try {
        if (this.backendUrl) global.localStorage.setItem(BACKEND_STORE_KEY, this.backendUrl);
        else global.localStorage.removeItem(BACKEND_STORE_KEY);
      } catch (_) {}
      this._emit();
      return this.backendUrl;
    }

    getBackendUrl() {
      return this.backendUrl;
    }

    _bindAudioEvents() {
      this.audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
          this.duration = this.audio.duration;
        }
        this._enforceTrimOnAudio(true);
        this._emit();
      });

      this.audio.addEventListener('timeupdate', () => {
        if (this.ytActive || this.ambientPlaying) return;
        this.currentTime = this.audio.currentTime || 0;
        if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
          this.duration = this.audio.duration;
        }
        this._enforceTrimOnAudio(false);
        this._emit();
      });

      this.audio.addEventListener('playing', () => {
        this.loading = false;
        this.playing = true;
        this.needsTap = false;
        this.statusText = '';
        this._emit();
      });

      this.audio.addEventListener('pause', () => {
        if (!this.ytActive && !this.ambientPlaying && !this.loading) {
          this.playing = false;
          this._emit();
        }
      });

      this.audio.addEventListener('ended', () => {
        if (this.trimStart != null || this.trimEnd != null) {
          this.audio.currentTime = this.trimStart || 0;
          this.audio.play().catch(() => {});
          return;
        }
        this.playNext({ auto: true });
      });

      this.audio.addEventListener('error', () => {
        if (this.ytActive || !this.track || this.track.src === 'ambient') return;
        this.loading = false;
        this.playing = false;
        this.statusText = 'unavailable';
        this._emit();
      });
    }

    _enforceTrimOnAudio(forceStart) {
      const st = this.trimStart;
      const en = this.trimEnd;
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
      const safeStart = (st != null && st >= 0 && (dur === 0 || st < dur - 0.5)) ? st : null;
      const safeEnd = (en != null && en > (safeStart || 0) + 0.5 && (dur === 0 || en <= dur)) ? en : null;

      if (safeStart != null && (forceStart || this.audio.currentTime < safeStart - 0.25)) {
        try { this.audio.currentTime = safeStart; } catch (_) {}
      }
      if (safeEnd != null && this.audio.currentTime >= safeEnd) {
        try { this.audio.currentTime = safeStart != null ? safeStart : 0; } catch (_) {}
      }
    }

    /* ---- Ambient Web Audio Synthesizer ---- */
    _ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.42;
        this.masterGain.connect(this.ctx.destination);
      }
      return this.ctx;
    }

    _playAmbientNote(freq, durSec, gainScale) {
      const ctx = this.ctx;
      if (!ctx || !this.masterGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = gainScale > 0.2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainScale, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + durSec + 0.05);
    }

    _startAmbient(track, tryAuto) {
      this._stopExternalPlayback();
      this.track = Object.assign({}, track);
      this.trimStart = null;
      this.trimEnd = null;
      this.currentTime = 0;
      this.duration = 0;
      this.loading = false;

      const ctx = this._ensureCtx();
      if (!ctx) {
        this.statusText = 'audio unsupported';
        this._emit();
        return;
      }

      const begin = () => {
        if (this.ambientTimer) clearInterval(this.ambientTimer);
        this.ambientPlaying = true;
        this.playing = true;
        this.needsTap = false;
        this.pendingAutoPlay = false;
        this.statusText = '';
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.42, ctx.currentTime, 0.12);

        const tick = () => {
          if (!this.ambientPlaying || !this.track || this.track.src !== 'ambient') return;
          const chord = this.track.chords[this.ambientChordIdx % this.track.chords.length];
          const pos = this.ambientStep % this.track.arp.length;
          if (pos === 0) {
            // Soft warm pad chord underneath
            chord.slice(0, 3).forEach((f) => this._playAmbientNote(f * 0.5, 3.8, 0.12));
          }
          const noteFreq = chord[this.track.arp[pos] % chord.length];
          this._playAmbientNote(noteFreq, 2.1, 0.24);
          if (pos % 4 === 2) {
            this._playAmbientNote(noteFreq * 2, 1.4, 0.07);
          }
          this.ambientStep++;
          if (this.ambientStep % this.track.arp.length === 0) this.ambientChordIdx++;
        };
        tick();
        this.ambientTimer = setInterval(tick, this.track.stepMs || 920);
        this._emit();
      };

      if (ctx.state === 'suspended') {
        if (tryAuto) {
          ctx.resume().then(() => {
            if (ctx.state === 'running') begin();
            else {
              this.ambientPlaying = false;
              this.playing = false;
              this.needsTap = true;
              this.pendingAutoPlay = true;
              this.statusText = 'tap to play';
              this._emit();
            }
          }).catch(() => {
            this.ambientPlaying = false;
            this.playing = false;
            this.needsTap = true;
            this.pendingAutoPlay = true;
            this.statusText = 'tap to play';
            this._emit();
          });
        } else {
          ctx.resume().then(begin).catch(() => {
            this.needsTap = true;
            this.pendingAutoPlay = true;
            this.statusText = 'tap to play';
            this._emit();
          });
        }
      } else {
        begin();
      }
    }

    _stopAmbient() {
      if (this.ambientTimer) {
        clearInterval(this.ambientTimer);
        this.ambientTimer = 0;
      }
      this.ambientPlaying = false;
    }

    /* ---- YouTube IFrame Player Fallback (full official playback without backend) ---- */
    _ensureYtPlayer() {
      if (this.ytReadyPromise) return this.ytReadyPromise;
      this.ytReadyPromise = new Promise((resolve, reject) => {
        if (!this.ytHost) {
          this.ytHost = document.createElement('div');
          this.ytHost.id = 'ytHiddenHost';
          this.ytHost.setAttribute('aria-hidden', 'true');
          this.ytHost.style.cssText = 'position:fixed;width:200px;height:112px;left:-9999px;bottom:0;opacity:0.01;pointer-events:none;z-index:-1;';
          const inner = document.createElement('div');
          inner.id = 'ytHiddenFrame';
          this.ytHost.appendChild(inner);
          document.body.appendChild(this.ytHost);
        }

        const create = () => {
          if (!global.YT || !global.YT.Player) {
            reject(new Error('YouTube player unavailable'));
            return;
          }
          const originOk = global.location && /^https?:/.test(global.location.protocol);
          this.ytPlayer = new global.YT.Player('ytHiddenFrame', {
            height: '112',
            width: '200',
            playerVars: Object.assign({
              autoplay: 1,
              controls: 0,
              disablekb: 1,
              playsinline: 1,
              rel: 0
            }, originOk ? { origin: global.location.origin } : {}),
            events: {
              onReady: () => resolve(this.ytPlayer),
              onStateChange: (ev) => {
                if (!this.ytActive) return;
                const YT = global.YT;
                if (ev.data === YT.PlayerState.PLAYING) {
                  this.loading = false;
                  this.playing = true;
                  this.needsTap = false;
                  this.statusText = '';
                  try {
                    const d = this.ytPlayer.getDuration();
                    if (d > 0) this.duration = d;
                    this.ytPlayer.setVolume(this.muted ? 0 : Math.round(this.volume * 100));
                  } catch (_) {}
                  this._startYtPolling();
                  this._emit();
                } else if (ev.data === YT.PlayerState.PAUSED) {
                  this.playing = false;
                  this._emit();
                } else if (ev.data === YT.PlayerState.ENDED) {
                  if (this.trimStart != null || this.trimEnd != null) {
                    const st = this.trimStart || 0;
                    try {
                      this.ytPlayer.seekTo(st, true);
                      this.ytPlayer.playVideo();
                    } catch (_) {}
                    return;
                  }
                  this.playNext({ auto: true });
                }
              },
              onError: (ev) => {
                if (!this.ytActive) return;
                this._ytErrorCode = ev ? ev.data : 'err';
                if (!this._fallbackTried && this.track && this.track.src === 'yt') {
                  this._fallbackTried = true;
                  this._fallbackForBlockedYt(this.track);
                  return;
                }
                if (!this._ytAltTried && this.track && this.track.src === 'yt') {
                  this._fallbackForBlockedYt(this.track);
                  return;
                }
                this.loading = false;
                this.playing = false;
                this.statusText = 'unavailable';
                this._emit();
              }
            }
          });
        };

        if (global.YT && global.YT.Player) {
          create();
          return;
        }
        const prevReady = global.onYouTubeIframeAPIReady;
        global.onYouTubeIframeAPIReady = () => {
          if (typeof prevReady === 'function') prevReady();
          create();
        };
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const s = document.createElement('script');
          s.src = 'https://www.youtube.com/iframe_api';
          s.onerror = () => reject(new Error('Could not load YouTube IFrame API'));
          document.head.appendChild(s);
        }
        setTimeout(() => {
          if (!this.ytPlayer) reject(new Error('YouTube player timeout'));
        }, 12000);
      });
      return this.ytReadyPromise;
    }

    _startYtPolling() {
      if (this.ytTimer) clearInterval(this.ytTimer);
      this.ytTimer = setInterval(() => {
        if (!this.ytActive || !this.ytPlayer) return;
        try {
          const cur = this.ytPlayer.getCurrentTime() || 0;
          this.currentTime = cur;
          const dur = this.ytPlayer.getDuration() || 0;
          if (dur > 0) this.duration = dur;
          if (this.trimEnd != null && cur >= this.trimEnd) {
            this.ytPlayer.seekTo(this.trimStart || 0, true);
          }
          this._emit();
        } catch (_) {}
      }, 300);
    }

    async _fallbackForBlockedYt(ytTrack) {
      this.loading = true;
      this.playing = false;
      this.statusText = 'loading...';
      this._emit();

      const rawTitle = (ytTrack.title || '').replace(/\s*[\(\[|].*$/, '').trim() || ytTrack.title || '';
      const rawArtist = (ytTrack.artist || '').replace(/\s*-\s*Topic$/i, '').trim();
      const q = [rawTitle, rawArtist && rawArtist.toLowerCase() !== 'youtube' ? rawArtist : ''].filter(Boolean).join(' ').trim();
      const wantSpecial = /lofi|remix|slowed|reverb|karaoke|instrumental|cover|live/i.test(ytTrack.title || '');
      const titleKey = rawTitle.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      const artistKey = (rawArtist && rawArtist.toLowerCase() !== 'youtube')
        ? rawArtist.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()
        : '';
      const artistTokens = artistKey.split(/\s+/).filter((w) => w.length >= 2);
      const ytDur = Number(ytTrack.duration) || 0;

      const pickBest = (list) => {
        if (!Array.isArray(list) || !list.length) return null;
        const cleanList = wantSpecial
          ? list
          : list.filter((t) => !/karaoke|instrumental|lofi|remix|slowed|reverb|cover|performed by/i.test(t.title || ''));
        const pool = cleanList.length ? cleanList : [];
        let best = null;
        let bestScore = -1;
        for (const item of pool) {
          const cand = (item.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          const candArtist = (item.artist || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          const titleOk = titleKey && (cand === titleKey || cand.includes(titleKey) || titleKey.includes(cand));
          if (!titleOk) continue;

          // Require artist match when known so we never substitute a different artist's song with the same title
          const artistOk = !artistTokens.length || artistTokens.some((tok) => candArtist.includes(tok) || cand.includes(tok));
          if (!artistOk) continue;

          let score = cand === titleKey ? 10 : 6;
          if (artistTokens.length) score += 6;
          if (ytDur > 0 && item.duration > 0) {
            const diff = Math.abs(item.duration - ytDur);
            if (diff <= 5) score += 8;
            else if (diff <= 20) score += 4;
          }
          if (item.src === 'sv') score += 2;
          if (score > bestScore) { bestScore = score; best = item; }
        }
        return bestScore >= 10 ? best : null;
      };

      try {
        const svRes = await fetchJson(`${SAAVN_API}/search/songs?query=${encodeURIComponent(q || rawTitle)}&limit=6`, 4000)
          .then((data) => {
            const raw = (data && data.data && Array.isArray(data.data.results)) ? data.data.results : [];
            return raw.map((s) => ({
              src: 'sv',
              id: String(s.id || ''),
              title: decodeEntities(s.name || 'Untitled'),
              artist: formatSaavnArtists(s),
              duration: Number(s.duration) > 0 ? Number(s.duration) : 0,
              art: pickSaavnArt(s.image),
              streamUrl: pickSaavnStream(s.downloadUrl)
            })).filter((t) => t.id && t.streamUrl);
          })
          .catch(() => []);

        const svMatch = pickBest(svRes);
        if (svMatch && this.ytActive) {
          this._stopYt();
          this.track = svMatch;
          this.duration = svMatch.duration || this.duration;
          this._playHtmlAudio(svMatch.streamUrl, this.pendingAutoPlay);
          this._emit();
          return;
        }

        const auRes = await fetchJson(`${AUDIUS_API}/tracks/search?query=${encodeURIComponent(q || rawTitle)}&app_name=${AUDIUS_APP}`, 4000)
          .then((data) => (data.data || []).slice(0, 6).map((t) => ({
            src: 'au',
            id: String(t.id),
            title: t.title || 'Untitled',
            artist: (t.user && t.user.name) || 'Audius',
            duration: Number(t.duration) || 0,
            art: safeHttpsUrl((t.artwork && (t.artwork['480x480'] || t.artwork['150x150'])) || '')
          })))
          .catch(() => []);

        const auMatch = pickBest(auRes);
        if (auMatch && this.ytActive) {
          this._stopYt();
          this.track = auMatch;
          this.duration = auMatch.duration || this.duration;
          this._playHtmlAudio(`${AUDIUS_API}/tracks/${encodeURIComponent(auMatch.id)}/stream?app_name=${AUDIUS_APP}`, this.pendingAutoPlay);
          this._emit();
          return;
        }

        // Last resort for English/label-blocked Topic uploads: try one alternate embeddable YouTube lyrics upload
        if (this.ytActive && !this._ytAltTried && this.ytPlayer && typeof this.ytPlayer.loadVideoById === 'function') {
          this._ytAltTried = true;
          const altQ = `${rawTitle} ${rawArtist && rawArtist.toLowerCase() !== 'youtube' ? rawArtist : ''} lyrics`.trim();
          const altItems = await fetchJson(`https://api.piped.private.coffee/search?q=${encodeURIComponent(altQ)}&filter=videos`, 4000)
            .then((data) => (data && Array.isArray(data.items) ? data.items : [])
              .filter((it) => (!it.type || it.type === 'stream') && !(it.duration > 0 && it.duration < 30))
              .map((it) => ({
                id: extractYouTubeId(it.url || ''),
                title: decodeEntities(it.title || ''),
                artist: decodeEntities(it.uploaderName || 'YouTube'),
                duration: Number(it.duration) > 0 ? Number(it.duration) : 0
              }))
              .filter((it) => it.id && it.id !== ytTrack.id && (!ytDur || !it.duration || Math.abs(it.duration - ytDur) <= 25)))
            .catch(() => []);
          const alt = altItems.find((it) => /lyric|audio|7clouds/i.test(it.title + ' ' + it.artist)) || altItems[0];
          if (alt && this.ytActive) {
            this.track = {
              src: 'yt',
              id: alt.id,
              title: ytTrack.title,
              artist: ytTrack.artist,
              duration: alt.duration || ytTrack.duration,
              art: `https://i.ytimg.com/vi/${alt.id}/hqdefault.jpg`
            };
            this.ytPlayer.loadVideoById({ videoId: alt.id, startSeconds: this.trimStart || 0 });
            this._emit();
            return;
          }
        }
      } catch (_) {}

      if (this.ytActive) {
        this.loading = false;
        this.playing = false;
        this.statusText = 'embed blocked';
        this._emit();
      }
    }

    _stopYt() {
      this.ytActive = false;
      if (this.ytTimer) {
        clearInterval(this.ytTimer);
        this.ytTimer = 0;
      }
      if (this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
        try { this.ytPlayer.pauseVideo(); } catch (_) {}
      }
    }

    _stopExternalPlayback() {
      this._stopAmbient();
      this._stopYt();
      try { this.audio.pause(); } catch (_) {}
    }

    /* ---- Multi-Platform Search ---- */
    async search(query, platform) {
      const q = (query || '').trim();
      if (!q) return [];
      const mode = platform || 'all';

      // Direct YouTube link or 11-char ID
      const ytId = extractYouTubeId(q);
      if (ytId && (mode === 'all' || mode === 'yt')) {
        return [{
          src: 'yt',
          id: ytId,
          title: `YouTube Track (${ytId})`,
          artist: 'YouTube',
          duration: 0,
          art: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
        }];
      }

      const tasks = [];
      const wantKaraoke = /karaoke|instrumental/i.test(q);

      // 1) YouTube search (prioritized): configured backend OR parallel Piped mirrors
      if (this.backendUrl) {
        tasks.push(
          fetchJson(`${this.backendUrl}/api/search?q=${encodeURIComponent(q)}`, 4500)
            .then((list) => (Array.isArray(list) ? list : []).slice(0, 8).map((item) => ({
              src: 'yt',
              id: item.videoId,
              title: item.title || 'Untitled',
              artist: item.artist || 'YouTube',
              duration: parseTime(item.duration) || 0,
              art: safeHttpsUrl(item.thumbnail) || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`
            })).filter((t) => !!t.id))
            .catch(() => [])
        );
      } else {
        const ytCalls = PIPED_SEARCH_APIS.map((ep) =>
          fetchJson(`${ep.url}/search?q=${encodeURIComponent(q)}&filter=${ep.filter}`, 4500)
            .then((data) => {
              const items = (data && Array.isArray(data.items) ? data.items : [])
                .filter((item) => (!item.type || item.type === 'stream') && !(item.duration > 0 && item.duration < 30))
                .slice(0, 8)
                .map((item) => {
                  const id = extractYouTubeId(item.url || '');
                  if (!id) return null;
                  return {
                    src: 'yt',
                    id,
                    title: decodeEntities(item.title || 'Untitled'),
                    artist: decodeEntities(item.uploaderName || 'YouTube'),
                    duration: Number(item.duration) > 0 ? Number(item.duration) : 0,
                    art: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
                  };
                })
                .filter(Boolean);
              if (!items.length) throw new Error('empty');
              return items;
            })
        );
        tasks.push(Promise.any(ytCalls).catch(() => []));
      }

      // 2) JioSaavn (full 320kbps/160kbps MP4 backup — instant playback if YT embed is restricted)
      tasks.push(
        fetchJson(`${SAAVN_API}/search/songs?query=${encodeURIComponent(q)}&limit=6`, 4000)
          .then((data) => {
            const raw = (data && data.data && Array.isArray(data.data.results)) ? data.data.results : [];
            const mapped = raw.map((s) => ({
              src: 'sv',
              id: String(s.id || ''),
              title: decodeEntities(s.name || 'Untitled'),
              artist: formatSaavnArtists(s),
              duration: Number(s.duration) > 0 ? Number(s.duration) : 0,
              art: pickSaavnArt(s.image),
              streamUrl: pickSaavnStream(s.downloadUrl)
            })).filter((t) => t.id && t.streamUrl);
            const primary = wantKaraoke
              ? mapped
              : mapped.filter((t) => !/karaoke/i.test(t.title));
            return (primary.length ? primary : []).slice(0, 4);
          })
          .catch(() => [])
      );

      // 3) Audius (full-length MP3)
      tasks.push(
        fetchJson(`${AUDIUS_API}/tracks/search?query=${encodeURIComponent(q)}&app_name=${AUDIUS_APP}`, 4000)
          .then((data) => (data.data || []).slice(0, 4).map((t) => ({
            src: 'au',
            id: String(t.id),
            title: t.title || 'Untitled',
            artist: (t.user && t.user.name) || 'Audius',
            duration: Number(t.duration) || 0,
            art: safeHttpsUrl((t.artwork && (t.artwork['480x480'] || t.artwork['150x150'])) || '')
          })))
          .catch(() => [])
      );

      const groups = await Promise.all(tasks);
      const merged = [];
      const seen = new Set();
      // Prioritize YouTube results first, then combine JioSaavn and Audius beneath
      for (let g = 0; g < groups.length; g++) {
        const group = groups[g] || [];
        for (let i = 0; i < group.length; i++) {
          const item = group[i];
          if (!item) continue;
          const key = `${item.src}:${item.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          merged.push(item);
        }
      }
      const finalList = merged.slice(0, 14);
      if (platform !== '__radio__') this.lastSearchResults = finalList;
      return finalList;
    }

    /* ---- Lookup & Play Track ---- */
    async _hydrateTrackMetadata(track) {
      if (track.src === 'sv' && (!track.streamUrl || !track.art || !track.duration)) {
        try {
          const data = await fetchJson(`${SAAVN_API}/songs/${encodeURIComponent(track.id)}`, 6000);
          const s = data && Array.isArray(data.data) && data.data[0];
          if (s) {
            if (!track.title && s.name) track.title = decodeEntities(s.name);
            if (!track.artist) track.artist = formatSaavnArtists(s);
            track.streamUrl = pickSaavnStream(s.downloadUrl) || track.streamUrl || '';
            track.art = pickSaavnArt(s.image) || track.art || '';
            track.duration = Number(s.duration) || track.duration || 0;
          }
        } catch (_) {}
      } else if (track.src === 'it' && (!track.previewUrl || !track.art)) {
        try {
          const data = await fetchJson(`${ITUNES_API}/lookup?id=${encodeURIComponent(track.id)}`, 5500);
          const s = data.results && data.results[0];
          if (s) {
            if (!track.title && s.trackName) track.title = s.trackName;
            if (!track.artist && s.artistName) track.artist = s.artistName;
            track.previewUrl = safeHttpsUrl(s.previewUrl || '');
            track.art = safeHttpsUrl((s.artworkUrl100 || '').replace('100x100bb', '400x400bb'));
            track.duration = 30;
          }
        } catch (_) {}
      } else if (track.src === 'au' && (!track.art || !track.title)) {
        try {
          const data = await fetchJson(`${AUDIUS_API}/tracks/${encodeURIComponent(track.id)}?app_name=${AUDIUS_APP}`, 5500);
          const t = data.data;
          if (t) {
            if (!track.title && t.title) track.title = t.title;
            if (!track.artist && t.user && t.user.name) track.artist = t.user.name;
            track.art = safeHttpsUrl((t.artwork && (t.artwork['480x480'] || t.artwork['150x150'])) || '');
            track.duration = Number(t.duration) || track.duration || 0;
          }
        } catch (_) {}
      } else if (track.src === 'yt') {
        track.art = normalizePoster(track);
      }
      return track;
    }

    async playTrack(inputTrack, opts) {
      if (!inputTrack) return;
      const options = opts || {};
      const tryAuto = Boolean(options.auto);

      if (inputTrack.src === 'ambient') {
        this._startAmbient(inputTrack, tryAuto);
        return;
      }

      this._stopExternalPlayback();
      const track = Object.assign({}, inputTrack);
      track.art = normalizePoster(track);
      this.track = track;
      this._markPlayed(track);
      this.trimStart = Number.isFinite(options.start) && options.start >= 0 ? options.start : null;
      this.trimEnd = Number.isFinite(options.end) && options.end > (this.trimStart || 0) ? options.end : null;
      this.currentTime = this.trimStart || 0;
      this.duration = track.duration || 0;
      this.loading = true;
      this.playing = false;
      this.needsTap = false;
      this.pendingAutoPlay = false;
      this._fallbackTried = Boolean(options.isFallback);
      this._ytAltTried = false;
      this._ytErrorCode = null;
      this.statusText = 'loading...';
      this._emit();

      await this._hydrateTrackMetadata(track);
      this._emit();

      // Quietly pre-build YouTube-style Up Next queue in background for seamless autoplay
      if (!options.isFallback && this.trimStart == null && this.trimEnd == null) {
        this._prefetchUpNext(track);
      }

      const cacheKey = `${track.src}:${track.id}`;

      // 0) JioSaavn full-length 320kbps/160kbps MP4 stream
      if (track.src === 'sv') {
        if (!track.streamUrl) {
          this.loading = false;
          this.statusText = 'unavailable';
          this._emit();
          return;
        }
        this._playHtmlAudio(track.streamUrl, tryAuto);
        return;
      }

      // A) Audius full-length MP3 stream
      if (track.src === 'au') {
        const streamUrl = `${AUDIUS_API}/tracks/${encodeURIComponent(track.id)}/stream?app_name=${AUDIUS_APP}`;
        this._playHtmlAudio(streamUrl, tryAuto);
        return;
      }

      // B) iTunes M4A preview stream
      if (track.src === 'it') {
        if (!track.previewUrl) {
          this.loading = false;
          this.statusText = 'preview unavailable';
          this._emit();
          return;
        }
        this._playHtmlAudio(track.previewUrl, tryAuto);
        return;
      }

      // C) YouTube — first try PixelBeats FastAPI backend if configured!
      if (track.src === 'yt' && this.backendUrl) {
        try {
          let proxyStream = this.streamCache.get(cacheKey);
          if (!proxyStream) {
            const info = await fetchJson(`${this.backendUrl}/api/stream?id=${encodeURIComponent(track.id)}`, 8500);
            if (info && info.proxy_url) {
              proxyStream = `${this.backendUrl}${info.proxy_url}`;
            } else if (info && info.stream_url) {
              proxyStream = info.stream_url;
            }
            if (proxyStream) this.streamCache.set(cacheKey, proxyStream);
          }
          if (proxyStream) {
            this._playHtmlAudio(proxyStream, tryAuto);
            return;
          }
        } catch (_) {}
      }

      // D) YouTube fallback — official YouTube IFrame Player API (supports trim start/end & full song!)
      if (track.src === 'yt') {
        try {
          this.ytActive = true;
          const player = await this._ensureYtPlayer();
          if (!this.ytActive) return;
          player.setVolume(this.muted ? 0 : Math.round(this.volume * 100));
          player.loadVideoById({
            videoId: track.id,
            startSeconds: this.trimStart || 0
          });
          if (tryAuto) {
            // If autoplay is blocked, YouTube stays unstarted -> mark tap-to-play after a brief check
            setTimeout(() => {
              if (this.ytActive && !this.playing) {
                this.loading = false;
                this.needsTap = true;
                this.pendingAutoPlay = true;
                this.statusText = 'tap to play';
                this._emit();
              }
            }, 1400);
          }
        } catch (_) {
          this.ytActive = false;
          this.loading = false;
          this.statusText = 'player error';
          this._emit();
        }
      }
    }

    _playHtmlAudio(url, tryAuto) {
      this.audio.src = url;
      this.audio.volume = this.muted ? 0 : this.volume;
      this.audio.load();
      const p = this.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.loading = false;
          this.playing = true;
          this.needsTap = false;
          this.pendingAutoPlay = false;
          this.statusText = '';
          this._enforceTrimOnAudio(true);
          this._emit();
        }).catch(() => {
          this.loading = false;
          this.playing = false;
          this.needsTap = true;
          this.pendingAutoPlay = true;
          this.statusText = 'tap to play';
          this._emit();
        });
      }
    }

    _normTitle(title) {
      return String(title || '')
        .toLowerCase()
        .replace(/\s*[\(\[|].*$/, '')
        .replace(/[^a-z0-9\s]/g, '')
        .trim();
    }

    _markPlayed(track) {
      if (!track || track.src === 'ambient') return;
      this.playedKeys.add(`${track.src}:${track.id}`);
      const nt = this._normTitle(track.title);
      if (nt) this.playedTitles.add(nt);
    }

    _canQueue(item) {
      if (!item || !item.id || item.src === 'ambient') return false;
      if (this.playedKeys.has(`${item.src}:${item.id}`)) return false;
      const nt = this._normTitle(item.title);
      if (nt && this.playedTitles.has(nt)) return false;
      return true;
    }

    _pushQueueCandidates(list) {
      if (!Array.isArray(list)) return;
      const seenQ = new Set(this.upNext.map((t) => `${t.src}:${t.id}`));
      const seenT = new Set(this.upNext.map((t) => this._normTitle(t.title)).filter(Boolean));
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (!this._canQueue(it)) continue;
        const k = `${it.src}:${it.id}`;
        const nt = this._normTitle(it.title);
        if (seenQ.has(k) || (nt && seenT.has(nt))) continue;
        seenQ.add(k);
        if (nt) seenT.add(nt);
        this.upNext.push(it);
        if (this.upNext.length >= 16) break;
      }
    }

    async _prefetchUpNext(track) {
      if (!track || track.src === 'ambient') return;
      const seedKey = `${track.src}:${track.id}`;
      this._queueSeedKey = seedKey;

      // Seed immediately with unplayed tracks from the user's search
      this._pushQueueCandidates(this.lastSearchResults);

      // Fetch artist-based radio suggestions quietly in background (like YouTube autoplay)
      const primaryArtist = String(track.artist || '')
        .split(/[,&]|feat\.?|ft\.?/i)[0]
        .replace(/\s*-\s*Topic$/i, '')
        .trim();
      const radioQuery = (primaryArtist && primaryArtist.toLowerCase() !== 'youtube' && primaryArtist.toLowerCase() !== 'audius')
        ? `${primaryArtist} songs`
        : `${this._normTitle(track.title)} songs`;
      if (!radioQuery.trim()) return;

      try {
        const fresh = await this.search(radioQuery, '__radio__');
        if (this._queueSeedKey !== seedKey) return;
        this._pushQueueCandidates(fresh);
      } catch (_) {}
    }

    async playNext(opts) {
      if (this._advancing) return null;
      this._advancing = true;
      const auto = Boolean(opts && opts.auto);
      try {
        // Drop anything already played
        while (this.upNext.length && !this._canQueue(this.upNext[0])) {
          this.upNext.shift();
        }
        if (!this.upNext.length && this.track && this.track.src !== 'ambient') {
          this.statusText = 'next...';
          this._emit();
          await this._prefetchUpNext(this.track);
          while (this.upNext.length && !this._canQueue(this.upNext[0])) {
            this.upNext.shift();
          }
        }
        const next = this.upNext.shift();
        if (next) {
          this.playTrack(next, { auto });
          return next;
        }
        // Fallback if offline / empty queue: shuffle to a soothing track
        return this.startRandomSoothing({ auto });
      } finally {
        this._advancing = false;
      }
    }

    startRandomSoothing(opts) {
      const pool = SOOTHING_TRACKS.filter((t) => !this.track || t.id !== this.track.id);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || SOOTHING_TRACKS[0];
      this.playTrack(chosen, opts);
      return chosen;
    }

    setTrim(startSec, endSec, opts) {
      const options = opts || {};
      const dur = this.duration > 0 ? this.duration : 0;
      let st = Number.isFinite(startSec) && startSec >= 0 ? startSec : null;
      let en = Number.isFinite(endSec) && endSec > (st || 0) ? endSec : null;
      if (dur > 0) {
        if (st != null) st = Math.max(0, Math.min(dur - 0.5, st));
        if (en != null) en = Math.min(dur, en);
        if (st != null && en != null && en <= st + 0.5) en = Math.min(dur, st + 0.5);
      }
      this.trimStart = st;
      this.trimEnd = en;
      const shouldSeekStart = Boolean(options.seekToStart);
      if (this.track && this.track.src !== 'ambient') {
        const minPos = this.trimStart || 0;
        const maxPos = this.trimEnd != null ? this.trimEnd : (dur || Infinity);
        if (this.ytActive && this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
          try {
            const cur = this.ytPlayer.getCurrentTime ? (this.ytPlayer.getCurrentTime() || 0) : this.currentTime;
            if (shouldSeekStart || cur < minPos - 0.25 || cur >= maxPos) {
              this.ytPlayer.seekTo(minPos, true);
              this.currentTime = minPos;
            }
            if (options.autoPlay) this.ytPlayer.playVideo();
          } catch (_) {}
        } else if (this.audio.src) {
          this._enforceTrimOnAudio(shouldSeekStart);
          this.currentTime = this.audio.currentTime || minPos;
        } else if (shouldSeekStart) {
          this.currentTime = minPos;
        }
      }
      this._emit();
    }

    togglePlay() {
      if (!this.track) {
        this.startRandomSoothing({ auto: false });
        return;
      }
      if (this.track.src === 'ambient') {
        if (this.ambientPlaying) {
          this._stopAmbient();
          this.playing = false;
          this.pendingAutoPlay = false;
          this.statusText = 'paused';
          this._emit();
        } else {
          this._startAmbient(this.track, false);
        }
        return;
      }
      if (this.ytActive && this.ytPlayer) {
        try {
          if (this.playing) {
            this.ytPlayer.pauseVideo();
            this.playing = false;
            this.statusText = 'paused';
          } else {
            this.ytPlayer.setVolume(this.muted ? 0 : Math.round(this.volume * 100));
            this.ytPlayer.playVideo();
            this.playing = true;
            this.needsTap = false;
            this.pendingAutoPlay = false;
            this.statusText = '';
          }
          this._emit();
        } catch (_) {}
        return;
      }
      if (!this.audio.src) {
        this.playTrack(this.track, { start: this.trimStart, end: this.trimEnd, auto: false });
        return;
      }
      if (this.playing) {
        this.audio.pause();
        this.playing = false;
        this.pendingAutoPlay = false;
        this.statusText = 'paused';
        this._emit();
      } else {
        this.audio.volume = this.muted ? 0 : this.volume;
        this.audio.play().then(() => {
          this.playing = true;
          this.needsTap = false;
          this.pendingAutoPlay = false;
          this.statusText = '';
          this._enforceTrimOnAudio(false);
          this._emit();
        }).catch(() => {
          this.statusText = 'tap to play';
          this._emit();
        });
      }
    }

    unlockAutoplay() {
      if (!this.pendingAutoPlay || !this.track) return;
      this.pendingAutoPlay = false;
      if (this.track.src === 'ambient') {
        this._startAmbient(this.track, false);
      } else if (this.ytActive && this.ytPlayer) {
        try {
          this.ytPlayer.playVideo();
          this.needsTap = false;
          this.statusText = '';
          this._emit();
        } catch (_) {}
      } else if (this.audio.src) {
        this.audio.volume = this.muted ? 0 : this.volume;
        this.audio.play().then(() => {
          this.playing = true;
          this.needsTap = false;
          this.statusText = '';
          this._enforceTrimOnAudio(true);
          this._emit();
        }).catch(() => {});
      }
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      this.muted = this.volume === 0;
      this.audio.volume = this.muted ? 0 : this.volume;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.42, this.ctx.currentTime, 0.08);
      }
      if (this.ytActive && this.ytPlayer && typeof this.ytPlayer.setVolume === 'function') {
        try { this.ytPlayer.setVolume(this.muted ? 0 : Math.round(this.volume * 100)); } catch (_) {}
      }
      this._emit();
    }

    toggleMute() {
      this.muted = !this.muted;
      this.audio.volume = this.muted ? 0 : this.volume;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.42, this.ctx.currentTime, 0.08);
      }
      if (this.ytActive && this.ytPlayer && typeof this.ytPlayer.setVolume === 'function') {
        try { this.ytPlayer.setVolume(this.muted ? 0 : Math.round(this.volume * 100)); } catch (_) {}
      }
      this._emit();
    }

    seek(sec) {
      if (!Number.isFinite(sec) || sec < 0) return;
      if (!this.track || this.track.src === 'ambient') return;
      const dur = this.duration > 0 ? this.duration : (Number.isFinite(this.audio.duration) ? this.audio.duration : 0);
      let target = dur > 0 ? Math.max(0, Math.min(dur - 0.05, sec)) : Math.max(0, sec);
      if (this.trimStart != null || this.trimEnd != null) {
        const minPos = this.trimStart != null ? this.trimStart : 0;
        const maxPos = this.trimEnd != null
          ? (dur > 0 ? Math.min(dur - 0.05, this.trimEnd - 0.1) : this.trimEnd - 0.1)
          : (dur > 0 ? dur - 0.05 : target);
        if (maxPos > minPos) target = Math.max(minPos, Math.min(maxPos, target));
      }
      if (this.ytActive && this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
        try { this.ytPlayer.seekTo(target, true); } catch (_) {}
      } else if (this.audio.src && !this.ambientPlaying) {
        try { this.audio.currentTime = target; } catch (_) {}
      }
      this.currentTime = target;
      this._emit();
    }

    toShareObject() {
      if (!this.track || this.track.src === 'ambient') return null;
      const obj = {
        src: this.track.src,
        id: String(this.track.id),
        t: Array.from(this.track.title || '').slice(0, 64).join(''),
        a: Array.from(this.track.artist || '').slice(0, 48).join('')
      };
      if (this.trimStart != null && this.trimStart > 0) obj.st = Math.round(this.trimStart * 10) / 10;
      if (this.trimEnd != null && this.trimEnd > (obj.st || 0)) obj.en = Math.round(this.trimEnd * 10) / 10;
      return obj;
    }

    getSnapshot() {
      return {
        track: this.track,
        poster: normalizePoster(this.track),
        sourceBadge: this.track ? sourceLabel(this.track.src) : '♫',
        playing: this.playing,
        loading: this.loading,
        muted: this.muted,
        needsTap: this.needsTap,
        volume: this.volume,
        trimStart: this.trimStart,
        trimEnd: this.trimEnd,
        currentTime: this.currentTime,
        duration: this.duration,
        statusText: this.statusText,
        backendUrl: this.backendUrl
      };
    }

    _emit() {
      if (this.onChange) this.onChange(this.getSnapshot());
    }
  }

  global.MusicEngine = MusicEngine;
  global.MusicUtils = { formatTime, parseTime, extractYouTubeId, sourceLabel, normalizePoster };
})(window);
