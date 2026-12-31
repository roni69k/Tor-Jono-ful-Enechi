/* ==========================================================================
   Tor jonno ful enechi — Three.js + Live GLSL ASCII + Gaussian Neon Bloom
   Real GPU post-processing pipeline · Zero square artifacts · 60 FPS
   ========================================================================== */
(function (global) {
  'use strict';

  const THREE = global.THREE;
  const FF = global.FlowerFactory;

  const GLYPH_SETS = {
    classic: " .:-=+*#%@",
    blocks: ' ░▒▓█',
    binary: ' .01'
  };

  const PALETTE_ID = {
    original: 0,
    rose: 1,
    cyan: 2,
    sunset: 3,
    prism: 4
  };

  const CELL_SIZES = {
    fine: 7.0,
    med: 9.0,
    bold: 12.0
  };

  function buildGlyphAtlas(chars) {
    const cellW = 64;
    const cellH = 84;
    const canvas = document.createElement('canvas');
    canvas.width = cellW * chars.length;
    canvas.height = cellH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px "JetBrains Mono", "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], i * cellW + cellW * 0.5, cellH * 0.52);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return { texture: tex, count: chars.length };
  }

  const FULLSCREEN_VERT = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  /* ---- Pass 2: Real-Time GPU ASCII Shader ---- */
  const ASCII_FRAG = `
    precision highp float;
    uniform sampler2D tScene;
    uniform sampler2D tGlyph;
    uniform vec2 uResolution;
    uniform vec2 uCellSize;
    uniform float uGlyphCount;
    uniform int uPalette;
    uniform float uTime;
    uniform float uScanlines;
    uniform float uRawMode;
    varying vec2 vUv;

    vec3 hsl2rgb(vec3 c) {
      vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
    }

    vec3 remapColor(vec3 col, float lum, vec2 uv) {
      if (uPalette == 0) {
        // Preserve rich shadows & vibrant saturated hue contrast (no white blowout!)
        float mx = max(max(col.r, col.g), col.b);
        if (mx < 0.01) return vec3(0.0);
        float avg = (col.r + col.g + col.b) / 3.0;
        vec3 sat = clamp(mix(vec3(avg), col, 1.35), 0.0, 1.0);
        return clamp(sat * 1.15, 0.0, 1.0);
      }
      if (uPalette == 1) {
        vec3 d = vec3(0.42, 0.03, 0.2);
        vec3 m = vec3(1.0, 0.16, 0.54);
        vec3 b = vec3(1.0, 0.9, 0.96);
        return lum < 0.55 ? mix(d, m, lum / 0.55) : mix(m, b, (lum - 0.55) / 0.45);
      }
      if (uPalette == 2) {
        vec3 d = vec3(0.02, 0.22, 0.4);
        vec3 m = vec3(0.0, 0.9, 1.0);
        vec3 b = vec3(0.9, 1.0, 1.0);
        return lum < 0.55 ? mix(d, m, lum / 0.55) : mix(m, b, (lum - 0.55) / 0.45);
      }
      if (uPalette == 3) {
        vec3 d = vec3(0.4, 0.06, 0.08);
        vec3 m = vec3(1.0, 0.44, 0.26);
        vec3 b = vec3(1.0, 0.95, 0.85);
        return lum < 0.55 ? mix(d, m, lum / 0.55) : mix(m, b, (lum - 0.55) / 0.45);
      }
      // Prism neon spectrum wave
      float hue = fract(uTime * 0.08 + uv.x * 0.35 + uv.y * 0.3 + lum * 0.35);
      vec3 base = hsl2rgb(vec3(hue, 0.92, 0.58));
      return lum < 0.58 ? mix(base * 0.28, base, lum / 0.58) : mix(base, vec3(1.0, 0.96, 1.0), (lum - 0.58) / 0.42);
    }

    void main() {
      vec3 raw = texture2D(tScene, vUv).rgb;
      if (uRawMode > 0.5) {
        float rl = dot(raw, vec3(0.299, 0.587, 0.114));
        vec3 rcol = remapColor(raw, clamp(rl, 0.0, 1.0), vUv);
        gl_FragColor = vec4(rcol, 1.0);
        return;
      }

      vec2 cellGrid = uResolution / uCellSize;
      vec2 cellCoord = floor(vUv * cellGrid);
      vec2 cellCenterUv = (cellCoord + 0.5) / cellGrid;
      vec2 cellLocal = fract(vUv * cellGrid);
      vec2 stepUv = 0.28 / cellGrid;

      // 5-tap cell average for crisp anti-aliased ASCII shading
      vec3 c0 = texture2D(tScene, cellCenterUv).rgb;
      vec3 c1 = texture2D(tScene, cellCenterUv + vec2(stepUv.x, 0.0)).rgb;
      vec3 c2 = texture2D(tScene, cellCenterUv - vec2(stepUv.x, 0.0)).rgb;
      vec3 c3 = texture2D(tScene, cellCenterUv + vec2(0.0, stepUv.y)).rgb;
      vec3 c4 = texture2D(tScene, cellCenterUv - vec2(0.0, stepUv.y)).rgb;
      vec3 avgCol = (c0 * 2.0 + c1 + c2 + c3 + c4) / 6.0;

      float rawLum = dot(avgCol, vec3(0.299, 0.587, 0.114));
      float mx = max(max(avgCol.r, avgCol.g), avgCol.b);
      if (mx < 0.022) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }

      // Live edge detection across neighboring cells to separate overlapping petals cleanly!
      vec3 eR = texture2D(tScene, cellCenterUv + vec2(1.0 / cellGrid.x, 0.0)).rgb;
      vec3 eL = texture2D(tScene, cellCenterUv - vec2(1.0 / cellGrid.x, 0.0)).rgb;
      vec3 eU = texture2D(tScene, cellCenterUv + vec2(0.0, 1.0 / cellGrid.y)).rgb;
      vec3 eD = texture2D(tScene, cellCenterUv - vec2(0.0, 1.0 / cellGrid.y)).rgb;
      float edgeDiff = length(eR - eL) + length(eU - eD);

      // Filmic dynamic range curve so every petal uses the FULL ASCII ramp ( .:-=+*#%@)
      // instead of clipping to a solid wall of white '@'
      float tonemapped = (rawLum * 1.18) / (rawLum * 0.72 + 0.52);
      float lum = clamp(pow(max(tonemapped, 0.0001), 1.18) + edgeDiff * 0.22, 0.04, 1.0);
      float gIdx = clamp(floor(lum * (uGlyphCount - 1.0) + 0.4), 1.0, uGlyphCount - 1.0);
      float safeX = clamp(cellLocal.x, 0.06, 0.94);
      vec2 atlasUv = vec2((gIdx + safeX) / uGlyphCount, cellLocal.y);
      float mask = texture2D(tGlyph, atlasUv).r;

      vec3 ink = remapColor(avgCol, lum, cellCenterUv);
      vec3 outCol = ink * (mask * 1.12 + 0.04 * pow(max(lum, 0.0001), 1.5));

      if (uScanlines > 0.5) {
        float scan = 0.86 + 0.14 * sin(vUv.y * uResolution.y * 1.6);
        outCol *= scan;
      }

      gl_FragColor = vec4(outCol, 1.0);
    }
  `;

  /* ---- Pass 3: Separable 9-tap Gaussian Blur for Silky Neon Bloom ---- */
  const BLUR_FRAG = `
    precision highp float;
    uniform sampler2D tInput;
    uniform vec2 uDir;
    varying vec2 vUv;
    void main() {
      vec3 sum = vec3(0.0);
      sum += texture2D(tInput, vUv - uDir * 4.0).rgb * 0.05;
      sum += texture2D(tInput, vUv - uDir * 3.0).rgb * 0.09;
      sum += texture2D(tInput, vUv - uDir * 2.0).rgb * 0.12;
      sum += texture2D(tInput, vUv - uDir * 1.0).rgb * 0.15;
      sum += texture2D(tInput, vUv).rgb * 0.18;
      sum += texture2D(tInput, vUv + uDir * 1.0).rgb * 0.15;
      sum += texture2D(tInput, vUv + uDir * 2.0).rgb * 0.12;
      sum += texture2D(tInput, vUv + uDir * 3.0).rgb * 0.09;
      sum += texture2D(tInput, vUv + uDir * 4.0).rgb * 0.05;
      gl_FragColor = vec4(sum, 1.0);
    }
  `;

  /* ---- Pass 4: Crisp ASCII + Additive Neon Bloom Composite ---- */
  const COMP_FRAG = `
    precision highp float;
    uniform sampler2D tBase;
    uniform sampler2D tBloom;
    uniform float uGlow;
    varying vec2 vUv;
    void main() {
      vec3 base = texture2D(tBase, vUv).rgb;
      vec3 bloom = texture2D(tBloom, vUv).rgb;
      vec3 bg = vec3(0.02, 0.008, 0.035);
      // Soft atmospheric pink ambient vignette behind pure black flowers
      float d = length(vUv - vec2(0.5, 0.48));
      bg += vec3(0.055, 0.014, 0.04) * smoothstep(0.62, 0.0, d);
      vec3 col = bg + base + bloom * uGlow * 1.12;
      col *= smoothstep(1.02, 0.36, d * 0.92);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  class WebGLAsciiFlowers {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.opts = Object.assign({
        scene: 'bouquet',
        palette: 'original',
        charset: 'classic',
        density: 'fine',
        glow: 0.78,
        scanlines: false,
        rawMode: false,
        reducedMotion: false
      }, options || {});

      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setClearColor(0x000000, 1);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);

      // Balanced full-sphere 360° lighting (including bottom fill so underside never vanishes!)
      this.scene.add(new THREE.HemisphereLight(0xffb8dc, 0x2c826b, 0.52));
      const keyLight = new THREE.DirectionalLight(0xfff0f5, 1.0);
      keyLight.position.set(4.5, 6.2, 6.5);
      this.scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0x5ae6ff, 0.65);
      rimLight.position.set(-5.5, 3.0, -5.5);
      this.scene.add(rimLight);
      const backLight = new THREE.DirectionalLight(0xff6ab5, 0.54);
      backLight.position.set(2.5, 2.0, -6.5);
      this.scene.add(backLight);
      // Upward bottom fill lights so viewing from underneath keeps every petal lush & visible!
      const underLight = new THREE.DirectionalLight(0xff92c6, 0.78);
      underLight.position.set(0.8, -6.5, 2.6);
      this.scene.add(underLight);
      const underBack = new THREE.DirectionalLight(0x5bf0cb, 0.55);
      underBack.position.set(-2.2, -5.2, -4.5);
      this.scene.add(underBack);
      const coreLight = new THREE.PointLight(0xffc970, 0.48, 8);
      coreLight.position.set(0, 0.45, 0.6);
      this.scene.add(coreLight);

      // Orbiting 3D glowing multi-species butterflies
      this.flock = global.ButterflyFactory ? global.ButterflyFactory.createButterflyFlock(this.scene) : null;
      this.showButterflies = true;

      // Reactive 3D hexagonal snowfall (matches macro crystal photo + sheds snow when overloaded)
      this.snow = global.SnowFactory ? global.SnowFactory.createSnowSystem(this.scene) : null;
      this.showSnow = true;
      this.spinPivot = new THREE.Group();
      this.scene.add(this.spinPivot);
      this.spinAngle = 0;
      this.spinSpeed = 0.22;

      this._camRight = new THREE.Vector3();
      this._camUp = new THREE.Vector3();
      this._hoverWorld = new THREE.Vector3();
      this._burstOrigin = new THREE.Vector3(0, 0.25, 0);
      this._raycaster = new THREE.Raycaster();
      this._ndc = new THREE.Vector2();
      this.pointerIdleAt = 0;

      // Click petal bursts
      this.bursts = [];
      this.burstGeo = new THREE.OctahedronGeometry(0.08, 0);

      // Post-processing quad
      this.quadScene = new THREE.Scene();
      this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quadGeo = new THREE.PlaneGeometry(2, 2);

      this.atlas = buildGlyphAtlas(GLYPH_SETS[this.opts.charset]);

      this.asciiMat = new THREE.ShaderMaterial({
        uniforms: {
          tScene: { value: null },
          tGlyph: { value: this.atlas.texture },
          uResolution: { value: new THREE.Vector2(1280, 800) },
          uCellSize: { value: new THREE.Vector2(7.0, 9.2) },
          uGlyphCount: { value: this.atlas.count },
          uPalette: { value: PALETTE_ID[this.opts.palette] || 0 },
          uTime: { value: 0 },
          uScanlines: { value: this.opts.scanlines ? 1 : 0 },
          uRawMode: { value: this.opts.rawMode ? 1 : 0 }
        },
        vertexShader: FULLSCREEN_VERT,
        fragmentShader: ASCII_FRAG
      });

      this.blurMat = new THREE.ShaderMaterial({
        uniforms: {
          tInput: { value: null },
          uDir: { value: new THREE.Vector2(1 / 320, 0) }
        },
        vertexShader: FULLSCREEN_VERT,
        fragmentShader: BLUR_FRAG
      });

      this.compMat = new THREE.ShaderMaterial({
        uniforms: {
          tBase: { value: null },
          tBloom: { value: null },
          uGlow: { value: this.opts.glow }
        },
        vertexShader: FULLSCREEN_VERT,
        fragmentShader: COMP_FRAG
      });

      this.quadMesh = new THREE.Mesh(this.quadGeo, this.asciiMat);
      this.quadScene.add(this.quadMesh);

      // Free 360° spherical orbit state
      this.theta = 0.0;
      this.phi = 1.44;
      this.radius = 6.2;
      this.targetRadius = 6.2;
      this.velTheta = 0;
      this.velPhi = 0;
      this.isDragging = false;
      this._userZoomed = false;
      this.pointers = new Map();
      this.pinchStartDist = 0;
      this.pinchStartRadius = 0;
      this.wasPinching = false;
      this.lastTapTime = 0;
      this.lastTapX = 0;
      this.lastTapY = 0;
      this.lastPx = 0;
      this.lastPy = 0;
      this.dragDist = 0;
      this.minRadius = 3.2;
      this.maxRadius = 16.0;

      // Active flower scene cache + animation timeline
      this.sceneCache = new Map();
      this.activeObj = null;
      this.activeBaseY = 0;
      this.introTime = this.opts.reducedMotion ? 99 : 0;
      this.time = 0;
      this.lastTs = 0;
      this.rafId = 0;
      this.onInteract = null;

      this.resize();
      this.loadScene(this.opts.scene);
      this._bindEvents();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => this.setCharset(this.opts.charset));
      }
      this.start();
    }

    _createRT(w, h) {
      return new THREE.WebGLRenderTarget(Math.max(16, w), Math.max(16, h), {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat
      });
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const isNarrow = rect.width < 600;
      const maxDpr = isNarrow ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);

      this.width = w;
      this.height = h;
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
      const aspect = w / h;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();

      if (this.sceneRT) this.sceneRT.dispose();
      if (this.asciiRT) this.asciiRT.dispose();
      if (this.bloomRT1) this.bloomRT1.dispose();
      if (this.bloomRT2) this.bloomRT2.dispose();

      const rw = Math.floor(w * dpr);
      const rh = Math.floor(h * dpr);
      this.sceneRT = this._createRT(rw, rh);
      this.asciiRT = this._createRT(rw, rh);
      const bloomScale = isNarrow ? 0.22 : 0.28;
      this.bloomRT1 = this._createRT(Math.floor(rw * bloomScale), Math.floor(rh * bloomScale));
      this.bloomRT2 = this._createRT(Math.floor(rw * bloomScale), Math.floor(rh * bloomScale));

      const baseCell = CELL_SIZES[this.opts.density] || 7.0;
      const cellW = (isNarrow ? baseCell * 0.86 : baseCell) * dpr;
      const cellH = cellW * 1.32;
      this.asciiMat.uniforms.uResolution.value.set(rw, rh);
      this.asciiMat.uniforms.uCellSize.value.set(cellW, cellH);

      // Fit full bouquet & orbiting butterflies cleanly on both desktop and tall portrait phones
      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const tanHalfH = tanHalfV * aspect;
      const fitWidthRadius = 2.45 / Math.max(0.14, tanHalfH);
      const fitHeightRadius = 2.65 / Math.max(0.2, tanHalfV);
      this.defaultRadius = Math.max(6.9, fitHeightRadius, isNarrow ? Math.min(13.8, fitWidthRadius) : 0);
      this.minRadius = 3.2;
      this.maxRadius = Math.max(12.5, this.defaultRadius * 1.65);
      if (!this._userZoomed && Math.abs(this.targetRadius - this.radius) < 0.05 && this.dragDist === 0) {
        this.radius = this.defaultRadius;
        this.targetRadius = this.defaultRadius;
      }
      if (this.snow && typeof this.snow.setBounds === 'function') {
        const refDist = Math.max(this.defaultRadius, this.radius);
        this.snow.setBounds(tanHalfH * refDist * 1.45, tanHalfV * refDist * 1.25);
        this.camera.position.set(
          this.radius * Math.sin(this.phi) * Math.sin(this.theta),
          this.radius * Math.cos(this.phi) + 0.12,
          this.radius * Math.sin(this.phi) * Math.cos(this.theta)
        );
        this.camera.lookAt(0, -0.05, 0);
        if (!this._snowSeeded && typeof this.snow.reseed === 'function') {
          this.snow.reseed(this.camera);
          this._snowSeeded = true;
        }
      }
    }

    _pinchDistance() {
      const pts = Array.from(this.pointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (this.pointers.size >= 2) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { c.setPointerCapture(e.pointerId); } catch (_) {}

        if (this.pointers.size === 1) {
          this.isDragging = true;
          this.wasPinching = false;
          this.dragDist = 0;
          this.lastPx = e.clientX;
          this.lastPy = e.clientY;
          this.velTheta = 0;
          this.velPhi = 0;
        } else if (this.pointers.size === 2) {
          this.isDragging = false;
          this.wasPinching = true;
          this.velTheta = 0;
          this.velPhi = 0;
          this.pinchStartDist = Math.max(12, this._pinchDistance());
          this.pinchStartRadius = this.targetRadius;
        }
      });

      c.addEventListener('pointermove', (e) => {
        if (this.flock && this.pointers.size < 2 && this.width > 0 && this.height > 0) {
          const rect = c.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          const halfV = Math.tan(this.camera.fov * 0.5 * Math.PI / 180) * this.radius;
          const halfH = halfV * this.camera.aspect;
          this.camera.updateMatrixWorld();
          this._camRight.setFromMatrixColumn(this.camera.matrixWorld, 0);
          this._camUp.setFromMatrixColumn(this.camera.matrixWorld, 1);
          this._hoverWorld.set(0, 0, 0)
            .addScaledVector(this._camRight, nx * halfH * 0.85)
            .addScaledVector(this._camUp, ny * halfV * 0.85);
          this.flock.setTarget(this._hoverWorld, e.pointerType === 'mouse' ? 0.92 : 0.72);
          this.pointerIdleAt = this.time + 1.6;
        }

        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.pointers.size === 2) {
          if (this.flock) this.flock.clearTarget();
          const dist = this._pinchDistance();
          if (dist > 10 && this.pinchStartDist > 0) {
            this._userZoomed = true;
            const nextRadius = this.pinchStartRadius * (this.pinchStartDist / dist);
            this.targetRadius = Math.max(this.minRadius, Math.min(this.maxRadius, nextRadius));
          }
          return;
        }

        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPx;
        const dy = e.clientY - this.lastPy;
        this.lastPx = e.clientX;
        this.lastPy = e.clientY;
        this.dragDist += Math.hypot(dx, dy);
        // Unrestricted full 360° orbit!
        this.theta -= dx * 0.0085;
        this.phi = Math.max(0.28, Math.min(Math.PI - 0.28, this.phi - dy * 0.0075));
        this.velTheta = -dx * 0.0036;
        this.velPhi = -dy * 0.0028;
      });

      const end = (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.delete(e.pointerId);

        if (this.pointers.size === 1) {
          // Seamlessly hand orbit back to the remaining finger with zero jump
          const remaining = this.pointers.values().next().value;
          this.lastPx = remaining.x;
          this.lastPy = remaining.y;
          this.isDragging = true;
          this.velTheta = 0;
          this.velPhi = 0;
          return;
        }

        const wasPinch = this.wasPinching;
        this.isDragging = false;
        this.wasPinching = false;
        this.pinchStartDist = 0;

        if (!wasPinch && this.dragDist < 10) {
          const now = performance.now();
          const tapGap = now - this.lastTapTime;
          const tapMove = Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY);
          if (e.pointerType !== 'mouse' && tapGap < 300 && tapMove < 28) {
            this.lastTapTime = 0;
            this.resetView();
            return;
          }
          this.lastTapTime = now;
          this.lastTapX = e.clientX;
          this.lastTapY = e.clientY;
          this._handleLocalClick(e.clientX, e.clientY);
        }
      };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      c.addEventListener('lostpointercapture', end);
      c.addEventListener('pointerleave', () => {
        if (this.flock) this.flock.clearTarget();
      });

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        this._userZoomed = true;
        this.targetRadius = Math.max(this.minRadius, Math.min(this.maxRadius, this.targetRadius + Math.sign(e.deltaY) * 0.5));
      }, { passive: false });

      c.addEventListener('dblclick', () => this.resetView());
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize, { passive: true });
    }

    resetView() {
      this.theta = 0;
      this.phi = (this.activeObj && this.activeObj.defaultPhi) ? this.activeObj.defaultPhi : 1.38;
      this.velTheta = 0;
      this.velPhi = 0;
      this._userZoomed = false;
      this.targetRadius = this.defaultRadius || 6.9;
    }

    _disposeGroup(group) {
      const geometries = new Set();
      const materials = new Set();
      group.traverse((obj) => {
        if (obj.geometry) geometries.add(obj.geometry);
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => materials.add(m));
          } else {
            materials.add(obj.material);
          }
        }
      });
      geometries.forEach((g) => g.dispose());
      // Textures are shared via TEX_CACHE in flowers.js, so dispose materials only.
      materials.forEach((m) => m.dispose());
    }

    _getSnowZonesForScene(name) {
      if (name === 'rose') {
        return [{ x: 0, y: 0.36, z: 0.08, radius: 1.05, capacity: 6 }];
      }
      if (name === 'lotus') {
        return [{ x: 0, y: 0.44, z: 0, radius: 1.38, capacity: 7 }];
      }
      if (name === 'sunflower') {
        return [{ x: 0, y: 0.46, z: 0.08, radius: 1.18, capacity: 6 }];
      }
      if (name === 'lily') {
        return [
          { x: 0, y: 1.02, z: 0.22, radius: 0.68, capacity: 4 },
          { x: -1.18, y: 0.40, z: 0.16, radius: 0.62, capacity: 4 },
          { x: 1.18, y: 0.42, z: 0.14, radius: 0.62, capacity: 4 }
        ];
      }
      if (name === 'tulip') {
        return [
          { x: 0, y: 1.24, z: 0.16, radius: 0.56, capacity: 4 },
          { x: -1.06, y: 0.84, z: 0.24, radius: 0.50, capacity: 3 },
          { x: 1.06, y: 0.80, z: 0.18, radius: 0.50, capacity: 3 }
        ];
      }
      if (name === 'sakura' || name === 'shiuli') {
        return [
          { x: 0, y: 1.18, z: -0.34, radius: 0.58, capacity: 4 },
          { x: -1.20, y: 0.72, z: 0.16, radius: 0.56, capacity: 4 },
          { x: 1.20, y: 0.68, z: 0.12, radius: 0.56, capacity: 4 },
          { x: 0, y: 0.22, z: 0.44, radius: 0.56, capacity: 4 },
          { x: -0.74, y: 0.16, z: -0.94, radius: 0.50, capacity: 3 },
          { x: 0.76, y: 0.18, z: -0.90, radius: 0.50, capacity: 3 }
        ];
      }
      // Bouquet: independent snow-catch dome aligned to each of the 9 flower heads!
      return [
        { x: 0, y: 1.24, z: 0.08, radius: 0.72, capacity: 5 },
        { x: -1.06, y: 0.80, z: 0.34, radius: 0.56, capacity: 4 },
        { x: 1.06, y: 0.82, z: 0.32, radius: 0.56, capacity: 4 },
        { x: -0.72, y: 0.80, z: -0.78, radius: 0.54, capacity: 4 },
        { x: 0.74, y: 0.82, z: -0.76, radius: 0.54, capacity: 4 },
        { x: -0.48, y: 0.36, z: 0.86, radius: 0.44, capacity: 3 },
        { x: 0.50, y: 0.38, z: 0.84, radius: 0.44, capacity: 3 },
        { x: -1.26, y: 0.34, z: -0.22, radius: 0.44, capacity: 3 },
        { x: 1.26, y: 0.36, z: -0.20, radius: 0.44, capacity: 3 }
      ];
    }

    loadScene(name) {
      if (this.activeObj) {
        this.spinPivot.remove(this.activeObj.group);
      }
      this.opts.scene = name;
      let nextObj = this.sceneCache.get(name);
      if (!nextObj) {
        if (name === 'rose') nextObj = FF.buildSingleRoseScene();
        else if (name === 'sakura') nextObj = FF.buildSakuraScene();
        else if (name === 'lotus') nextObj = FF.buildLotusScene();
        else if (name === 'lily') nextObj = FF.buildLilyScene();
        else if (name === 'tulip') nextObj = FF.buildTulipScene();
        else if (name === 'sunflower') nextObj = FF.buildSunflowerScene();
        else if (name === 'shiuli') nextObj = FF.buildShiuliScene();
        else nextObj = FF.buildBouquetScene();
        nextObj.baseY = nextObj.group.position.y;
        this.sceneCache.set(name, nextObj);
      }

      this.activeObj = nextObj;
      this.activeObj.group.position.y = nextObj.baseY;
      this.spinAngle = 0;
      this.spinPivot.rotation.y = 0;
      this.spinPivot.add(this.activeObj.group);
      this.activeBaseY = nextObj.baseY;
      if (this.snow) {
        this.snow.setZones(this._getSnowZonesForScene(name), this.activeObj.group);
      }
      this.resetView();
      this.replayAnimation();
      if (this.flock && !this.opts.reducedMotion) this.flock.flutter(0.65);
    }

    replayAnimation() {
      this.introTime = this.opts.reducedMotion ? 99 : 0;
      if (this.activeObj) {
        this.activeObj.setProgress(this.opts.reducedMotion ? 1 : 0);
      }
      if (this.flock && !this.opts.reducedMotion) this.flock.flutter(0.85);
    }

    setPalette(pal) {
      if (pal in PALETTE_ID) {
        this.opts.palette = pal;
        this.asciiMat.uniforms.uPalette.value = PALETTE_ID[pal];
      }
    }

    setCharset(cs) {
      if (!GLYPH_SETS[cs]) return;
      this.opts.charset = cs;
      if (this.atlas.texture) this.atlas.texture.dispose();
      this.atlas = buildGlyphAtlas(GLYPH_SETS[cs]);
      this.asciiMat.uniforms.tGlyph.value = this.atlas.texture;
      this.asciiMat.uniforms.uGlyphCount.value = this.atlas.count;
    }

    setDensity(d) {
      if (!CELL_SIZES[d]) return;
      this.opts.density = d;
      this.resize();
    }

    setGlow(val) {
      this.opts.glow = val;
      this.compMat.uniforms.uGlow.value = val;
    }

    setScanlines(on) {
      this.opts.scanlines = Boolean(on);
      this.asciiMat.uniforms.uScanlines.value = on ? 1 : 0;
    }

    setRawMode(on) {
      this.opts.rawMode = Boolean(on);
      this.asciiMat.uniforms.uRawMode.value = on ? 1 : 0;
    }

    setReducedMotion(on) {
      this.opts.reducedMotion = Boolean(on);
      if (on && this.activeObj) {
        this.introTime = 99;
        this.activeObj.setProgress(1);
      }
    }

    setButterflies(on) {
      this.showButterflies = Boolean(on);
      if (this.flock) this.flock.setVisible(this.showButterflies);
    }

    setSnow(on) {
      this.showSnow = Boolean(on);
      if (this.snow) this.snow.setVisible(this.showSnow);
    }

    _handleLocalClick(clientX, clientY) {
      if (!this.activeObj || !this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this._ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -(((clientY - rect.top) / rect.height) * 2 - 1)
      );
      this._raycaster.setFromCamera(this._ndc, this.camera);
      const hits = this._raycaster.intersectObject(this.activeObj.group, true);
      if (hits && hits.length > 0) {
        const pt = hits[0].point;
        // React ONLY at the exact flower part the user clicked!
        if (this.flock && !this.opts.reducedMotion) {
          this.flock.scatter(pt, 3.6);
        }
        if (this.snow && !this.opts.reducedMotion) {
          this.snow.shakeAt(pt, 1.15);
        }
        this.spawnPetalBurstAt(pt, 18);
      } else if (this.flock && !this.opts.reducedMotion) {
        // Clicking empty space never shakes the flowers — just softly nudges nearby butterflies
        const dist = Math.max(4, this.radius * 0.8);
        this._raycaster.ray.at(dist, this._hoverWorld);
        this.flock.scatter(this._hoverWorld, 3.2);
      }
    }

    spawnPetalBurstAt(origin, count) {
      const ox = origin ? origin.x : 0;
      const oy = origin ? origin.y : 0.25;
      const oz = origin ? origin.z : 0;
      const paletteHex = [0xff5aa5, 0xffa6d2, 0xffd166, 0x35f5be];
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: paletteHex[i % paletteHex.length] });
        const mesh = new THREE.Mesh(this.burstGeo, mat);
        mesh.position.set(ox, oy, oz);
        const speed = 1.0 + Math.random() * 1.9;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.random() * Math.PI;
        this.scene.add(mesh);
        this.bursts.push({
          mesh,
          vx: Math.sin(ph) * Math.cos(th) * speed,
          vy: Math.abs(Math.cos(ph)) * speed * 0.75 + 0.55,
          vz: Math.sin(ph) * Math.sin(th) * speed,
          life: 0.85,
          decay: 0.65 + Math.random() * 0.4
        });
      }
    }

    spawnPetalBurst(count) {
      if (this.flock && !this.opts.reducedMotion) {
        this.flock.scatter(this._burstOrigin, 4.6);
      }
      if (this.snow && !this.opts.reducedMotion) {
        this.snow.shakeAll();
      }
      this.spawnPetalBurstAt(this._burstOrigin, count);
    }

    step(dt) {
      this.time += dt;
      this.asciiMat.uniforms.uTime.value = this.time;
      this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 8);

      if (!this.isDragging && this.pointers.size === 0) {
        const stepScale = dt * 60;
        const damp = Math.pow(0.92, stepScale);
        this.theta += this.velTheta * stepScale;
        this.phi = Math.max(0.28, Math.min(Math.PI - 0.28, this.phi + this.velPhi * stepScale));
        this.velTheta *= damp;
        this.velPhi *= damp;
      }

      this.camera.position.set(
        this.radius * Math.sin(this.phi) * Math.sin(this.theta),
        this.radius * Math.cos(this.phi) + 0.12,
        this.radius * Math.sin(this.phi) * Math.cos(this.theta)
      );
      this.camera.lookAt(0, -0.05, 0);

      // Update bouquet assemble / flower bloom animation + slow turntable rotation
      let flowerProgress = 1;
      if (this.activeObj) {
        if (!this.opts.reducedMotion && this.introTime < this.activeObj.duration) {
          this.introTime += dt;
          flowerProgress = Math.min(1, this.introTime / this.activeObj.duration);
          this.activeObj.setProgress(flowerProgress);
        } else if (this.opts.reducedMotion) {
          this.activeObj.setProgress(1);
        }

        // Smooth continuous slow rotation for all flowers (pauses gently while dragging)
        if (!this.opts.reducedMotion) {
          const targetSpeed = (this.isDragging || this.pointers.size > 0) ? 0.0 : 0.22;
          this.spinSpeed += (targetSpeed - this.spinSpeed) * Math.min(1, dt * 4.5);
          this.spinAngle += this.spinSpeed * dt;
          this.spinPivot.rotation.y = this.spinAngle;
        }
      }

      // Reactive hexagonal snowfall (settles on rotating petals, triggers head bounce/tilt & sheds when overloaded)
      let snowSag = 0;
      let snowTiltX = 0;
      let snowTiltZ = 0;
      let snowShake = 0;
      if (this.snow) {
        const res = this.snow.update(dt, this.time, this.opts.reducedMotion, flowerProgress, this.camera);
        if (res) {
          snowSag = res.sagOffset || 0;
          snowTiltX = res.tiltX || 0;
          snowTiltZ = res.tiltZ || 0;
          snowShake = res.shakeOffset || 0;
          if (this.activeObj && typeof this.activeObj.applySnowImpulse === 'function' && res.zoneStates) {
            this.activeObj.applySnowImpulse(res.zoneStates);
          }
        }
      }

      // Soft breathing sway + subtle snow-weight droop/tilt/shiver on the active flower
      if (this.activeObj && !this.opts.reducedMotion) {
        this.activeObj.group.position.y = (this.activeBaseY || 0) + Math.sin(this.time * 1.15) * 0.07 - snowSag;
        this.spinPivot.rotation.x = snowTiltX;
        this.spinPivot.rotation.z = snowTiltZ + snowShake * 0.045;
      }

      // Orbiting 3D glowing neon butterflies
      if (this.flock) {
        if (this.pointerIdleAt > 0 && this.time > this.pointerIdleAt) {
          this.flock.clearTarget();
          this.pointerIdleAt = 0;
        }
        this.flock.update(dt, this.time, this.opts.reducedMotion);
      }

      // Click / Petals 3D bursts
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy -= 2.4 * dt;
        b.life -= b.decay * dt;
        b.mesh.scale.setScalar(Math.max(0.01, b.life * 1.4));
        if (b.life <= 0) {
          this.scene.remove(b.mesh);
          b.mesh.material.dispose();
          this.bursts.splice(i, 1);
        }
      }
    }

    render() {
      if (!this.sceneRT || !this.asciiRT || !this.bloomRT1 || !this.bloomRT2) return;
      const r = this.renderer;

      // Pass 1: Render smooth lit 3D flowers to sceneRT
      r.setRenderTarget(this.sceneRT);
      r.clear();
      r.render(this.scene, this.camera);

      // Pass 2: Live GLSL ASCII post-process shader to asciiRT
      this.asciiMat.uniforms.tScene.value = this.sceneRT.texture;
      this.quadMesh.material = this.asciiMat;
      r.setRenderTarget(this.asciiRT);
      r.render(this.quadScene, this.quadCam);

      // Pass 3: Silky separable Gaussian blur (H + V at quarter res)
      this.quadMesh.material = this.blurMat;
      this.blurMat.uniforms.tInput.value = this.asciiRT.texture;
      this.blurMat.uniforms.uDir.value.set(1.6 / this.bloomRT1.width, 0);
      r.setRenderTarget(this.bloomRT1);
      r.render(this.quadScene, this.quadCam);

      this.blurMat.uniforms.tInput.value = this.bloomRT1.texture;
      this.blurMat.uniforms.uDir.value.set(0, 1.6 / this.bloomRT1.height);
      r.setRenderTarget(this.bloomRT2);
      r.render(this.quadScene, this.quadCam);

      // Second gentle pass for rich wide neon gas-tube halo
      this.blurMat.uniforms.tInput.value = this.bloomRT2.texture;
      this.blurMat.uniforms.uDir.value.set(2.4 / this.bloomRT1.width, 0);
      r.setRenderTarget(this.bloomRT1);
      r.render(this.quadScene, this.quadCam);

      this.blurMat.uniforms.tInput.value = this.bloomRT1.texture;
      this.blurMat.uniforms.uDir.value.set(0, 2.4 / this.bloomRT1.height);
      r.setRenderTarget(this.bloomRT2);
      r.render(this.quadScene, this.quadCam);

      // Pass 4: Composite crisp ASCII + Gaussian neon bloom to screen
      this.quadMesh.material = this.compMat;
      this.compMat.uniforms.tBase.value = this.asciiRT.texture;
      this.compMat.uniforms.tBloom.value = this.bloomRT2.texture;
      r.setRenderTarget(null);
      r.render(this.quadScene, this.quadCam);
    }

    exportPng() {
      this.render();
      return this.canvas.toDataURL('image/png');
    }

    start() {
      const loop = (ts) => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;
        this.step(dt);
        this.render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  global.WebGLAsciiFlowers = WebGLAsciiFlowers;
})(window);
