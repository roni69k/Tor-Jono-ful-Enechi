/* ==========================================================================
   Tor jonno ful enechi — High-Detail Textured Three.js 3D Flowers
   Procedural CanvasTexture silk veins, velvety grain, AO base crevices,
   lily freckles, serrated veined leaves, urn rose hip, and bump maps
   ========================================================================== */
(function (global) {
  'use strict';

  const THREE = global.THREE;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /* --------------------------------------------------------------------------
     Procedural Botanical Texture + Bump Generators (Zero external images!)
     -------------------------------------------------------------------------- */
  const TEX_CACHE = {};

  function createPetalTextures(key, opts) {
    if (TEX_CACHE[key]) return TEX_CACHE[key];
    const size = 256;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = size; cCanvas.height = size;
    const ctx = cCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = size; bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d');

    const {
      baseHex = '#2e0214',
      midHex = '#e6186f',
      tipHex = '#ffd2ea',
      veinColor = 'rgba(255, 196, 224, 0.38)',
      shadowVein = 'rgba(42, 0, 18, 0.42)',
      stripeColor = null,
      freckles = false,
      ribCount = 19,
      rimBright = true
    } = opts;

    // Base rich gradient (deep AO base crevice -> saturated velvet mid -> luminous tip)
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0.0, baseHex);
    grad.addColorStop(0.28, baseHex);
    grad.addColorStop(0.62, midHex);
    grad.addColorStop(0.92, tipHex);
    grad.addColorStop(1.0, rimBright ? '#fff2fa' : tipHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle edge darkening vertically on sides + glowing bright rim at very tip
    const sideGrad = ctx.createLinearGradient(0, 0, size, 0);
    sideGrad.addColorStop(0, 'rgba(255,220,240,0.22)');
    sideGrad.addColorStop(0.12, 'rgba(0,0,0,0.0)');
    sideGrad.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    sideGrad.addColorStop(0.88, 'rgba(0,0,0,0.0)');
    sideGrad.addColorStop(1, 'rgba(255,220,240,0.22)');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, size, size);

    // Bump base
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    // Center bold stripe for Stargazer Lily
    if (stripeColor) {
      const sg = ctx.createLinearGradient(size * 0.35, 0, size * 0.65, 0);
      sg.addColorStop(0, 'rgba(0,0,0,0)');
      sg.addColorStop(0.5, stripeColor);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(size * 0.3, size * 0.14, size * 0.4, size * 0.72);
    }

    // Radiating botanical silk veins on BOTH color map and bump map!
    for (let i = 0; i < ribCount; i++) {
      const t = (i / (ribCount - 1)) * 2 - 1; // -1..1
      const endX = size * (0.5 + t * 0.52);
      const ctrlX = size * (0.5 + t * 0.24);
      const startX = size * (0.5 + t * 0.08);

      // Dark trough beside each vein for razor-sharp relief in ASCII!
      ctx.strokeStyle = shadowVein;
      ctx.lineWidth = i === Math.floor(ribCount / 2) ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(startX + 1.5, size);
      ctx.quadraticCurveTo(ctrlX + 1.5, size * 0.5, endX + 1.5, 0);
      ctx.stroke();

      // Highlighted raised silk vein ridge
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = i === Math.floor(ribCount / 2) ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(startX, size);
      ctx.quadraticCurveTo(ctrlX, size * 0.5, endX, 0);
      ctx.stroke();

      bCtx.strokeStyle = i === Math.floor(ribCount / 2) ? '#ffffff' : '#d8d8d8';
      bCtx.lineWidth = i === Math.floor(ribCount / 2) ? 3.6 : 2.2;
      bCtx.beginPath();
      bCtx.moveTo(startX, size);
      bCtx.quadraticCurveTo(ctrlX, size * 0.5, endX, 0);
      bCtx.stroke();
    }

    // Delicate velvety micro-grain speckles
    for (let k = 0; k < 520; k++) {
      const rx = ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1 * size;
      const ry = ((Math.sin(k * 78.233) * 19341.123) % 1 + 1) % 1 * size;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(rx, ry, 2, 2);
      bCtx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(40,40,40,0.12)';
      bCtx.fillRect(rx, ry, 2, 2);
    }

    // Tiger-freckles on Stargazer Lilies
    if (freckles) {
      for (let f = 0; f < 95; f++) {
        const u = (((Math.sin(f * 37.719) * 43758.5453) % 1 + 1) % 1) * 0.62 + 0.19;
        const v = (((Math.sin(f * 91.137) * 29831.771) % 1 + 1) % 1) * 0.52 + 0.24;
        const r = 2.0 + (f % 3) * 1.1;
        ctx.fillStyle = 'rgba(110, 6, 46, 0.85)';
        ctx.beginPath();
        ctx.arc(u * size, (1 - v) * size, r, 0, Math.PI * 2);
        ctx.fill();
        bCtx.fillStyle = '#303030';
        bCtx.beginPath();
        bCtx.arc(u * size, (1 - v) * size, r + 0.5, 0, Math.PI * 2);
        bCtx.fill();
      }
    }

    const map = new THREE.CanvasTexture(cCanvas);
    map.anisotropy = 4;
    const bumpMap = new THREE.CanvasTexture(bCanvas);
    TEX_CACHE[key] = { map, bumpMap };
    return TEX_CACHE[key];
  }

  function createLeafTextures() {
    if (TEX_CACHE.leaf) return TEX_CACHE.leaf;
    const size = 256;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = size; cCanvas.height = size;
    const ctx = cCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = size; bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0.0, '#04241c');
    grad.addColorStop(0.5, '#0b7054');
    grad.addColorStop(1.0, '#2ce2ab');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, size, size);

    // Bright center midrib
    ctx.strokeStyle = '#7affda';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(size * 0.5, size); ctx.lineTo(size * 0.5, 0); ctx.stroke();
    bCtx.strokeStyle = '#ffffff';
    bCtx.lineWidth = 6;
    bCtx.beginPath(); bCtx.moveTo(size * 0.5, size); bCtx.lineTo(size * 0.5, 0); bCtx.stroke();

    // Diagonal feather lateral veins
    for (let i = 1; i <= 9; i++) {
      const y0 = size - (i / 10) * size * 0.92;
      const y1 = y0 - 34;
      [-1, 1].forEach((side) => {
        ctx.strokeStyle = 'rgba(0, 20, 14, 0.55)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(size * 0.5, y0 + 2);
        ctx.quadraticCurveTo(size * 0.5 + side * 62, y0 - 10, size * 0.5 + side * 124, y1 + 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(130, 255, 220, 0.6)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(size * 0.5, y0);
        ctx.quadraticCurveTo(size * 0.5 + side * 62, y0 - 12, size * 0.5 + side * 124, y1);
        ctx.stroke();

        bCtx.strokeStyle = '#e5e5e5';
        bCtx.lineWidth = 2.6;
        bCtx.beginPath();
        bCtx.moveTo(size * 0.5, y0);
        bCtx.quadraticCurveTo(size * 0.5 + side * 62, y0 - 12, size * 0.5 + side * 124, y1);
        bCtx.stroke();
      });
    }

    const map = new THREE.CanvasTexture(cCanvas);
    const bumpMap = new THREE.CanvasTexture(bCanvas);
    TEX_CACHE.leaf = { map, bumpMap };
    return TEX_CACHE.leaf;
  }

  function createSunflowerDiscTextures() {
    if (TEX_CACHE.sunflower_disc) return TEX_CACHE.sunflower_disc;
    const size = 256;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = size; cCanvas.height = size;
    const ctx = cCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = size; bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d');

    const cx = size * 0.5;
    const cy = size * 0.5;
    const bg = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
    bg.addColorStop(0.0, '#1e0b02');
    bg.addColorStop(0.45, '#421a04');
    bg.addColorStop(0.78, '#8a3e08');
    bg.addColorStop(0.95, '#d98a16');
    bg.addColorStop(1.0, '#ffd452');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, 0, size, size);

    // Fibonacci spiral floret seeds so the center disc catches gorgeous ASCII texture!
    const golden = 2.399963229728653;
    const count = 260;
    for (let i = 0; i < count; i++) {
      const f = i / count;
      const r = Math.sqrt(f) * (size * 0.45);
      const a = i * golden;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const dotR = 2.2 + f * 3.0;
      ctx.fillStyle = f > 0.72 ? '#ffbd38' : (i % 3 === 0 ? '#78340c' : '#261003');
      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = f > 0.65 ? '#f0f0f0' : '#b8b8b8';
      bCtx.beginPath();
      bCtx.arc(x, y, dotR, 0, Math.PI * 2);
      bCtx.fill();
    }

    const map = new THREE.CanvasTexture(cCanvas);
    map.anisotropy = 4;
    const bumpMap = new THREE.CanvasTexture(bCanvas);
    TEX_CACHE.sunflower_disc = { map, bumpMap };
    return TEX_CACHE.sunflower_disc;
  }

  function makeTexturedPetalMat(texKey, texOpts, matOpts) {
    const tex = createPetalTextures(texKey, texOpts);
    return new THREE.MeshStandardMaterial(Object.assign({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 0.06,
      side: THREE.DoubleSide,
      roughness: 0.48,
      metalness: 0.04,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.08
    }, matOpts || {}));
  }

  /* --------------------------------------------------------------------------
     UV-mapped Curved Petal Geometry Builders
     -------------------------------------------------------------------------- */
  function createPetalGeo(opts) {
    const {
      uSegs = 12,
      vSegs = 14,
      width = 0.72,
      height = 1.0,
      cup = 0.24,
      curlTip = 0.34,
      notch = 0,
      pointy = false,
      ridgeAmp = 0.018
    } = opts;

    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      let wEnv;
      if (pointy) {
        wEnv = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.4 + 0.66 * (1 - Math.abs(v - 0.42)));
      } else {
        wEnv = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.94) * (0.36 + 0.72 * Math.sqrt(v));
      }
      for (let iu = 0; iu <= uSegs; iu++) {
        const uNorm = iu / uSegs;
        const u = uNorm * 2 - 1;
        const absU = Math.abs(u);
        const x = u * (width * 0.5) * wEnv;
        const notchDip = notch ? Math.pow(v, 3.2) * Math.exp(-u * u * 16) * notch * height : 0;
        const curlOut = Math.pow(Math.max(0, v - 0.48) / 0.52, 2.15) * curlTip * height;
        const veinRidge = Math.cos(u * 12.0) * ridgeAmp * Math.sin(v * Math.PI);
        const ruffle = Math.sin(u * 6.5) * Math.pow(v, 2.1) * 0.028 * height;
        const z = -cup * (1 - absU * absU) * Math.sin(v * Math.PI * 0.88) * width + curlOut + ruffle + veinRidge;
        const y = v * height - notchDip - curlOut * 0.46;
        pos.push(x, y, z);
        uvs.push(uNorm, v);
      }
    }

    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * row + iu, b = a + 1, c = (iv + 1) * row + iu, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function createRosePetalGeo(opts) {
    const {
      uSegs = 12,
      vSegs = 14,
      arcWidth = 1.35,
      radius = 0.28,
      height = 0.9,
      flare = 0.42,
      lipCurl = 0.26,
      tipPoint = 0.14
    } = opts;

    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      // Broad cupped rose-petal silhouette: narrow claw -> wide rounded shoulders -> soft dome top (no skinny spike!)
      const baseTaper = 0.24 + 0.76 * Math.pow(Math.min(1, v / 0.58), 0.72);
      const topRound = v < 0.7 ? 1.0 : Math.sqrt(Math.max(0.08, 1.0 - Math.pow((v - 0.7) / 0.3, 2) * 0.76));
      const wEnv = baseTaper * topRound;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uNorm = iu / uSegs;
        const u = uNorm * 2 - 1;
        const absU = Math.abs(u);
        const theta = u * (arcWidth * 0.5) * wEnv;
        const pointBias = tipPoint * Math.exp(-u * u * 6.0) * Math.pow(v, 2.5);
        const shoulderArch = Math.pow(absU, 2.2) * Math.pow(v, 2.0) * height * 0.14;
        const belly = Math.sin(v * Math.PI * 0.88) * flare * (0.45 + 0.55 * (1 - absU * 0.5));
        // Classic velvety rose lip roll only on the very top margin (v > 0.74)
        const lipRoll = Math.pow(Math.max(0, v - 0.74) / 0.26, 2.0) * lipCurl * (0.42 + 0.58 * (1 - absU * 0.45));
        const rib = Math.cos(u * 10.0) * 0.006 * Math.sin(v * Math.PI);
        const ruffle = Math.sin(u * 4.2) * Math.pow(v, 2.6) * 0.01;
        const rLocal = radius + belly + lipRoll + ruffle + rib;
        pos.push(Math.sin(theta) * rLocal, v * height + pointBias - shoulderArch - lipRoll * 0.45, Math.cos(theta) * rLocal - radius);
        uvs.push(uNorm, v);
      }
    }

    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * row + iu, b = a + 1, c = (iv + 1) * row + iu, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function createLeafGeo(len, width, serrated) {
    const uSegs = 8, vSegs = 12;
    const pos = [], uvs = [], idx = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const tooth = serrated && v > 0.1 && v < 0.94 ? (0.86 + 0.18 * (iv % 2)) : 1;
      const env = Math.sin(v * Math.PI) * (0.86 + 0.2 * (1 - v)) * tooth;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uNorm = iu / uSegs;
        const u = uNorm * 2 - 1;
        const absU = Math.abs(u);
        pos.push(
          u * (width * 0.5) * env,
          Math.sin(v * Math.PI * 0.9) * len * 0.26 - Math.pow(v, 1.8) * len * 0.28 + absU * 0.06 * width,
          v * len
        );
        uvs.push(uNorm, v);
      }
    }
    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * row + iu, b = a + 1, c = (iv + 1) * row + iu, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /* --------------------------------------------------------------------------
     Flower Constructors
     -------------------------------------------------------------------------- */

  function createRose(opts) {
    const {
      scale = 1,
      petalCount = 34,
      texKey = 'rose_main',
      baseHex = '#2e0112',
      midHex = '#df146b',
      tipHex = '#ffc8e6',
      stemHeight = 0,
      withLeaves = false
    } = opts || {};

    const root = new THREE.Group();
    const head = new THREE.Group();
    root.add(head);

    const petalMat = makeTexturedPetalMat(texKey, {
      baseHex,
      midHex,
      tipHex,
      veinColor: 'rgba(255, 194, 224, 0.36)',
      shadowVein: 'rgba(30, 0, 12, 0.6)',
      ribCount: 17,
      rimBright: false
    }, { roughness: 0.52, bumpScale: 0.08, emissive: new THREE.Color(0x2c0314), emissiveIntensity: 0.1 });

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c0424, emissive: 0xaa114e, emissiveIntensity: 0.16, roughness: 0.6 })
    );
    core.position.y = 0.22;
    core.scale.set(0.85, 1.4, 0.85);
    head.add(core);

    const golden = 2.399963229728653;
    const hingedPetals = [];
    for (let i = 0; i < petalCount; i++) {
      const layer = i / Math.max(1, petalCount - 1);
      // True hybrid tea rose proportions: tight swirling high center, broad rounded petals, modest outer flare
      const baseR = 0.03 + Math.pow(layer, 1.38) * 0.24;
      const pGeo = createRosePetalGeo({
        uSegs: 11, vSegs: 13,
        arcWidth: lerp(2.42, 1.56, layer),
        radius: baseR,
        height: lerp(0.68, 0.9, Math.pow(layer, 0.78)),
        flare: lerp(0.018, 0.135, layer),
        lipCurl: lerp(0.02, 0.18, Math.pow(layer, 1.4)),
        tipPoint: lerp(0.0, 0.028, layer)
      });

      const az = new THREE.Group();
      az.rotation.y = i * golden;
      const hg = new THREE.Group();
      hg.position.set(0, -layer * 0.14, baseR);
      const mesh = new THREE.Mesh(pGeo, petalMat);
      // Consistent subtle spiral twist creates the signature rose vortex swirl from above
      mesh.rotation.z = lerp(0.16, 0.06, layer) + Math.sin(i * 1.9) * 0.025;
      hg.add(mesh);
      az.add(hg);
      head.add(az);

      // Progressive stratification: upright spiral heart -> cupped chalice -> softly rolled outer petals (~25°)
      const openAngle = layer < 0.35
        ? lerp(-0.18, 0.04, layer / 0.35)
        : layer < 0.72
          ? lerp(0.04, 0.26, (layer - 0.35) / 0.37)
          : lerp(0.26, 0.44, (layer - 0.72) / 0.28);
      hingedPetals.push({
        hinge: hg,
        closedX: lerp(-0.24, 0.0, layer),
        openX: openAngle,
        delay: layer * 0.58
      });
    }

    // Urn-shaped green rose hip
    const hipPts = [
      new THREE.Vector2(0.055, -0.58),
      new THREE.Vector2(0.075, -0.38),
      new THREE.Vector2(0.24, -0.22),
      new THREE.Vector2(0.32, -0.08),
      new THREE.Vector2(0.24, 0.02)
    ];
    const leafTex = createLeafTextures();
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex.map, bumpMap: leafTex.bumpMap, bumpScale: 0.07,
      side: THREE.DoubleSide, roughness: 0.48, emissive: new THREE.Color(0x021810), emissiveIntensity: 0.08
    });
    head.add(new THREE.Mesh(new THREE.LatheGeometry(hipPts, 16), leafMat));

    const sepalGeo = createPetalGeo({ uSegs: 5, vSegs: 8, width: 0.24, height: 0.68, cup: 0.12, curlTip: 0.34, pointy: true });
    for (let s = 0; s < 5; s++) {
      const az = new THREE.Group();
      az.rotation.y = (s / 5) * Math.PI * 2 + 0.3;
      const hg = new THREE.Group();
      hg.position.set(0, -0.18, 0.19);
      hg.rotation.x = 1.94;
      hg.add(new THREE.Mesh(sepalGeo, leafMat));
      az.add(hg);
      head.add(az);
    }

    if (stemHeight > 0) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.54, 0),
        new THREE.Vector3(0.09, -0.5 - stemHeight * 0.32, 0.04),
        new THREE.Vector3(-0.08, -0.5 - stemHeight * 0.68, -0.04),
        new THREE.Vector3(0.02, -0.5 - stemHeight, 0)
      ]);
      const stemMat = new THREE.MeshStandardMaterial({
        color: 0x0e8c68, emissive: 0x021810, emissiveIntensity: 0.12, roughness: 0.5
      });
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.052, 8, false), stemMat));

      const thornGeo = new THREE.ConeGeometry(0.04, 0.16, 6);
      [0.24, 0.46, 0.72].forEach((ft, idx) => {
        const pt = curve.getPoint(ft);
        const thorn = new THREE.Mesh(thornGeo, stemMat);
        const side = idx % 2 === 0 ? 1 : -1;
        thorn.position.set(pt.x + side * 0.075, pt.y, pt.z);
        thorn.rotation.z = -side * 1.15;
        root.add(thorn);
      });

      if (withLeaves) {
        const leafGeo = createLeafGeo(0.95, 0.52, true);
        [
          { pt: curve.getPoint(0.32), ry: 0.65, rx: 0.38, s: 1.0 },
          { pt: curve.getPoint(0.58), ry: -2.25, rx: 0.42, s: 0.92 }
        ].forEach((sprig) => {
          const sg = new THREE.Group();
          sg.position.copy(sprig.pt);
          sg.rotation.set(sprig.rx, sprig.ry, 0);
          sg.scale.setScalar(sprig.s);
          const cLeaf = new THREE.Mesh(leafGeo, leafMat);
          cLeaf.position.set(0, 0, 0.25);
          sg.add(cLeaf);
          [-1, 1].forEach((side) => {
            const sideLf = new THREE.Mesh(leafGeo, leafMat);
            sideLf.scale.setScalar(0.68);
            sideLf.position.set(side * 0.12, 0, 0.16);
            sideLf.rotation.y = side * 0.92;
            sg.add(sideLf);
          });
          root.add(sg);
        });
      }
    }

    root.scale.setScalar(scale);
    return {
      group: root,
      head,
      setBloom(progress) {
        for (let i = 0; i < hingedPetals.length; i++) {
          const p = hingedPetals[i];
          const lt = clamp((progress - p.delay) / (1 - 0.58), 0, 1);
          p.hinge.rotation.x = lerp(p.closedX, p.openX, 1 - Math.pow(1 - lt, 3));
        }
      }
    };
  }

  function createSakura(opts) {
    const { scale = 1 } = opts || {};
    const group = new THREE.Group();
    const petalMat = makeTexturedPetalMat('sakura', {
      baseHex: '#7a0d42',
      midHex: '#ff6cae',
      tipHex: '#ffeaf5',
      veinColor: 'rgba(255, 224, 240, 0.52)',
      shadowVein: 'rgba(130, 12, 62, 0.45)',
      ribCount: 15
    }, { roughness: 0.44, bumpScale: 0.06, emissive: new THREE.Color(0x3a061e), emissiveIntensity: 0.14 });

    const petalGeo = createPetalGeo({ uSegs: 11, vSegs: 13, width: 0.78, height: 0.94, cup: 0.22, curlTip: 0.22, notch: 0.17, ridgeAmp: 0.015 });
    const petals = [];
    for (let i = 0; i < 5; i++) {
      const az = new THREE.Group();
      az.rotation.y = (i / 5) * Math.PI * 2;
      const hg = new THREE.Group();
      hg.position.set(0, 0, 0.08);
      hg.add(new THREE.Mesh(petalGeo, petalMat));
      az.add(hg);
      group.add(az);
      petals.push(hg);
    }

    const filMat = new THREE.MeshStandardMaterial({ color: 0xff8bbd, emissive: 0x3b0a20, emissiveIntensity: 0.15 });
    const anthMat = new THREE.MeshStandardMaterial({ color: 0xffcf54, emissive: 0x996000, emissiveIntensity: 0.4 });
    for (let s = 0; s < 16; s++) {
      const a = (s / 16) * Math.PI * 2 + (s % 2) * 0.12;
      const tilt = 0.26 + (s % 3) * 0.17;
      const len = 0.34 + (s % 2) * 0.1;
      const sg = new THREE.Group();
      sg.rotation.y = a; sg.rotation.x = tilt;
      const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, len, 5), filMat);
      fil.position.y = len * 0.5;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), anthMat);
      tip.position.y = len;
      sg.add(fil, tip);
      group.add(sg);
    }

    group.scale.setScalar(scale);
    return {
      group,
      setBloom(progress) {
        const angle = lerp(0.28, 1.32, 1 - Math.pow(1 - clamp(progress, 0, 1), 3));
        for (let i = 0; i < petals.length; i++) petals[i].rotation.x = angle;
      }
    };
  }

  function createLotus(scale) {
    const group = new THREE.Group();
    const innerMat = makeTexturedPetalMat('lotus_inner', {
      baseHex: '#4f0524', midHex: '#e63082', tipHex: '#ffeaf5',
      veinColor: 'rgba(255, 224, 240, 0.62)', shadowVein: 'rgba(72, 4, 34, 0.58)', ribCount: 21
    }, { roughness: 0.46, bumpScale: 0.09, emissive: new THREE.Color(0x340418), emissiveIntensity: 0.14 });

    const outerMat = makeTexturedPetalMat('lotus_outer', {
      baseHex: '#330218', midHex: '#b81a62', tipHex: '#ffbddb',
      veinColor: 'rgba(255, 198, 224, 0.56)', shadowVein: 'rgba(54, 0, 22, 0.62)', ribCount: 23
    }, { roughness: 0.5, bumpScale: 0.09, emissive: new THREE.Color(0x2a0312), emissiveIntensity: 0.14 });

    // Dimpled golden seed pod receptacle with dark contrasting seed sockets!
    const podMat = new THREE.MeshStandardMaterial({ color: 0xf2b705, emissive: 0x5c3c00, emissiveIntensity: 0.2, roughness: 0.55 });
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.16, 0.36, 18), podMat);
    pod.position.y = 0.22;
    group.add(pod);

    const holeMat = new THREE.MeshStandardMaterial({ color: 0x452800, roughness: 0.9 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = i < 5 ? 0.12 : 0.26;
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), holeMat);
      h.position.set(Math.cos(a) * r, 0.39, Math.sin(a) * r);
      group.add(h);
    }

    // Ring of golden stamens around the pod
    const stMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x805600, emissiveIntensity: 0.35 });
    for (let s = 0; s < 28; s++) {
      const a = (s / 28) * Math.PI * 2;
      const sg = new THREE.Group();
      sg.rotation.y = a; sg.rotation.x = 0.42 + (s % 2) * 0.14;
      sg.position.set(Math.sin(a) * 0.28, 0.08, Math.cos(a) * 0.28);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.34, 5), stMat);
      bar.position.y = 0.17;
      sg.add(bar);
      group.add(sg);
    }

    const tiers = [
      { count: 6, rad: 0.3, w: 0.62, h: 1.05, openX: 0.62, phase: 0, delay: 0.0, mat: innerMat },
      { count: 8, rad: 0.38, w: 0.78, h: 1.38, openX: 0.96, phase: 0.39, delay: 0.2, mat: innerMat },
      { count: 10, rad: 0.44, w: 0.86, h: 1.66, openX: 1.28, phase: 0.18, delay: 0.4, mat: outerMat }
    ];
    const hinges = [];
    tiers.forEach((t) => {
      const geo = createPetalGeo({ uSegs: 11, vSegs: 14, width: t.w, height: t.h, cup: 0.36, curlTip: 0.18, pointy: true, ridgeAmp: 0.025 });
      for (let i = 0; i < t.count; i++) {
        const az = new THREE.Group();
        az.rotation.y = (i / t.count) * Math.PI * 2 + t.phase;
        const hg = new THREE.Group();
        hg.position.set(0, -0.05, t.rad);
        hg.add(new THREE.Mesh(geo, t.mat));
        az.add(hg);
        group.add(az);
        hinges.push({ hg, openX: t.openX, closedX: 0.18, delay: t.delay });
      }
    });

    // Subtle emerald water ripple rings
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x16b892, emissive: 0x054234, emissiveIntensity: 0.22, roughness: 0.4 });
    [1.68, 2.24, 2.76].forEach((r, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.032 - idx * 0.005, 8, 56), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.35;
      group.add(ring);
    });

    group.scale.setScalar(scale || 1);
    return {
      group,
      setBloom(progress) {
        for (let i = 0; i < hinges.length; i++) {
          const h = hinges[i];
          const lt = clamp((progress - h.delay) / 0.62, 0, 1);
          h.hg.rotation.x = lerp(h.closedX, h.openX, 1 - Math.pow(1 - lt, 3));
        }
      }
    };
  }

  function createLily(scale) {
    const group = new THREE.Group();
    const petalMat = makeTexturedPetalMat('lily', {
      baseHex: '#7da838',
      midHex: '#e62e7e',
      tipHex: '#fff4fa',
      veinColor: 'rgba(255, 224, 240, 0.55)',
      shadowVein: 'rgba(92, 6, 42, 0.52)',
      stripeColor: 'rgba(210, 18, 86, 0.92)',
      freckles: true,
      ribCount: 17
    }, { roughness: 0.44, bumpScale: 0.08, emissive: new THREE.Color(0x320616), emissiveIntensity: 0.14 });

    const petalGeo = createPetalGeo({ uSegs: 11, vSegs: 14, width: 0.72, height: 1.48, cup: 0.26, curlTip: 0.68, pointy: true, ridgeAmp: 0.022 });
    const hinges = [];
    for (let i = 0; i < 6; i++) {
      const az = new THREE.Group();
      az.rotation.y = (i / 6) * Math.PI * 2;
      const hg = new THREE.Group();
      hg.position.set(0, 0, 0.08);
      const m = new THREE.Mesh(petalGeo, petalMat);
      if (i % 2 === 1) m.scale.set(0.88, 0.94, 1);
      hg.add(m);
      az.add(hg);
      group.add(az);
      hinges.push(hg);
    }

    const filMat = new THREE.MeshStandardMaterial({ color: 0x8ad89a, emissive: 0x10381e, emissiveIntensity: 0.15 });
    const anthMat = new THREE.MeshStandardMaterial({ color: 0xff8c1a, emissive: 0x803600, emissiveIntensity: 0.35 });
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.26;
      const sg = new THREE.Group();
      sg.rotation.y = a; sg.rotation.x = 0.26;
      const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.95, 6), filMat);
      fil.position.y = 0.48;
      const anther = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), anthMat);
      anther.position.set(0, 0.95, 0);
      sg.add(fil, anther);
      group.add(sg);
    }

    group.scale.setScalar(scale || 1);
    return {
      group,
      setBloom(progress) {
        const angle = lerp(0.24, 1.16, 1 - Math.pow(1 - clamp(progress, 0, 1), 3));
        for (let i = 0; i < hinges.length; i++) hinges[i].rotation.x = angle;
      }
    };
  }

  function createTulip(opts) {
    const {
      scale = 1,
      texKey = 'tulip_rose',
      baseHex = '#38031c',
      midHex = '#f02b7e',
      tipHex = '#ffd2c8'
    } = opts || {};

    const group = new THREE.Group();
    const petalMat = makeTexturedPetalMat(texKey, {
      baseHex,
      midHex,
      tipHex,
      veinColor: 'rgba(255, 224, 214, 0.45)',
      shadowVein: 'rgba(48, 0, 22, 0.5)',
      ribCount: 15
    }, { roughness: 0.42, bumpScale: 0.07, emissive: new THREE.Color(0x3a0518), emissiveIntensity: 0.14 });

    const petalGeo = createPetalGeo({
      uSegs: 11,
      vSegs: 14,
      width: 0.86,
      height: 1.24,
      cup: 0.46,
      curlTip: 0.08,
      pointy: false,
      ridgeAmp: 0.018
    });

    const hinges = [];
    for (let i = 0; i < 6; i++) {
      const inner = i < 3;
      const az = new THREE.Group();
      az.rotation.y = ((i % 3) / 3) * Math.PI * 2 + (inner ? 0 : Math.PI / 3);
      const hg = new THREE.Group();
      hg.position.set(0, inner ? 0.02 : -0.02, inner ? 0.14 : 0.2);
      const m = new THREE.Mesh(petalGeo, petalMat);
      if (inner) m.scale.set(0.94, 0.96, 0.96);
      hg.add(m);
      az.add(hg);
      group.add(az);
      hinges.push({
        hg,
        closedX: inner ? -0.18 : -0.08,
        openX: inner ? 0.14 : 0.34,
        delay: inner ? 0.0 : 0.16
      });
    }

    // Inner golden stamens & emerald pistil
    const pistil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.07, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: 0x3fd68e, emissive: 0x0b4a2b, emissiveIntensity: 0.25, roughness: 0.5 })
    );
    pistil.position.y = 0.28;
    group.add(pistil);

    const anthMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x996000, emissiveIntensity: 0.38 });
    const filMat = new THREE.MeshStandardMaterial({ color: 0xfff0a6, emissive: 0x4a3400, emissiveIntensity: 0.2 });
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.3;
      const sg = new THREE.Group();
      sg.rotation.y = a;
      sg.rotation.x = 0.22;
      sg.position.set(Math.sin(a) * 0.09, 0.06, Math.cos(a) * 0.09);
      const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.42, 5), filMat);
      fil.position.y = 0.21;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.03), anthMat);
      tip.position.y = 0.44;
      sg.add(fil, tip);
      group.add(sg);
    }

    group.scale.setScalar(scale);
    return {
      group,
      setBloom(progress) {
        for (let i = 0; i < hinges.length; i++) {
          const h = hinges[i];
          const lt = clamp((progress - h.delay) / 0.84, 0, 1);
          h.hg.rotation.x = lerp(h.closedX, h.openX, 1 - Math.pow(1 - lt, 3));
        }
      }
    };
  }

  function createSunflower(scale) {
    const group = new THREE.Group();
    const head = new THREE.Group();
    group.add(head);

    const discTex = createSunflowerDiscTextures();
    const discMat = new THREE.MeshStandardMaterial({
      map: discTex.map,
      bumpMap: discTex.bumpMap,
      bumpScale: 0.11,
      roughness: 0.72,
      emissive: new THREE.Color(0x281002),
      emissiveIntensity: 0.16
    });
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.76, 26, 16), discMat);
    disc.scale.set(1, 0.32, 1);
    disc.rotation.x = 0;
    head.add(disc);

    const innerPetalMat = makeTexturedPetalMat('sunflower_inner', {
      baseHex: '#943c00',
      midHex: '#ffbe0b',
      tipHex: '#fff5b8',
      veinColor: 'rgba(255, 248, 198, 0.52)',
      shadowVein: 'rgba(116, 48, 0, 0.55)',
      ribCount: 11
    }, { roughness: 0.46, bumpScale: 0.07, emissive: new THREE.Color(0x4d2a00), emissiveIntensity: 0.14 });

    const outerPetalMat = makeTexturedPetalMat('sunflower_outer', {
      baseHex: '#702b00',
      midHex: '#f59e0b',
      tipHex: '#ffe57f',
      veinColor: 'rgba(255, 232, 148, 0.48)',
      shadowVein: 'rgba(92, 34, 0, 0.58)',
      ribCount: 11
    }, { roughness: 0.48, bumpScale: 0.07, emissive: new THREE.Color(0x3a1c00), emissiveIntensity: 0.12 });

    const petalGeo = createPetalGeo({
      uSegs: 7,
      vSegs: 11,
      width: 0.34,
      height: 1.06,
      cup: 0.12,
      curlTip: 0.18,
      pointy: true,
      ridgeAmp: 0.015
    });

    const hinges = [];
    const tiers = [
      { count: 16, rad: 0.66, y: 0.04, phase: 0, delay: 0.0, mat: innerPetalMat, openX: 1.38, sc: 0.94 },
      { count: 18, rad: 0.69, y: -0.02, phase: 0.18, delay: 0.18, mat: outerPetalMat, openX: 1.54, sc: 1.06 }
    ];
    tiers.forEach((t) => {
      for (let i = 0; i < t.count; i++) {
        const az = new THREE.Group();
        az.rotation.y = (i / t.count) * Math.PI * 2 + t.phase;
        const hg = new THREE.Group();
        hg.position.set(0, t.y, t.rad);
        const m = new THREE.Mesh(petalGeo, t.mat);
        m.scale.setScalar(t.sc);
        m.rotation.z = Math.sin(i * 2.1) * 0.05;
        hg.add(m);
        az.add(hg);
        head.add(az);
        hinges.push({ hg, closedX: 0.25, openX: t.openX, delay: t.delay });
      }
    });

    // Green back calyx bracts & receptacle base so 360° orbit looks complete from behind
    const leafTex = createLeafTextures();
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex.map, bumpMap: leafTex.bumpMap, bumpScale: 0.07,
      side: THREE.DoubleSide, roughness: 0.5, emissive: new THREE.Color(0x021810), emissiveIntensity: 0.08
    });
    const backCap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.22, 0.34, 18), leafMat);
    backCap.position.y = -0.22;
    head.add(backCap);

    const sepalGeo = createPetalGeo({ uSegs: 5, vSegs: 7, width: 0.34, height: 0.68, cup: 0.14, curlTip: 0.32, pointy: true });
    for (let s = 0; s < 12; s++) {
      const az = new THREE.Group();
      az.rotation.y = (s / 12) * Math.PI * 2;
      const hg = new THREE.Group();
      hg.position.set(0, -0.14, 0.62);
      hg.rotation.x = 1.98;
      hg.add(new THREE.Mesh(sepalGeo, leafMat));
      az.add(hg);
      head.add(az);
    }

    head.position.y = 0.68;
    head.rotation.x = 0.88;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.48, -0.16),
      new THREE.Vector3(0.08, -0.42, -0.12),
      new THREE.Vector3(-0.08, -1.28, 0.02),
      new THREE.Vector3(0.02, -2.0, 0.06)
    ]);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x109168, emissive: 0x021a12, emissiveIntensity: 0.12, roughness: 0.52
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.082, 8, false), stemMat));

    const leafGeo = createLeafGeo(1.18, 0.78, true);
    [
      { pt: curve.getPoint(0.42), ry: 1.05, rx: 0.32, s: 1.0 },
      { pt: curve.getPoint(0.68), ry: -1.15, rx: 0.38, s: 0.9 }
    ].forEach((lf) => {
      const lg = new THREE.Group();
      lg.position.copy(lf.pt);
      lg.rotation.set(lf.rx, lf.ry, 0);
      lg.scale.setScalar(lf.s);
      lg.add(new THREE.Mesh(leafGeo, leafMat));
      group.add(lg);
    });

    group.scale.setScalar(scale || 1);
    return {
      group,
      setBloom(progress) {
        for (let i = 0; i < hinges.length; i++) {
          const h = hinges[i];
          const lt = clamp((progress - h.delay) / 0.82, 0, 1);
          h.hg.rotation.x = lerp(h.closedX, h.openX, 1 - Math.pow(1 - lt, 3));
        }
      }
    };
  }

  function createShiuli(scale) {
    const group = new THREE.Group();
    const petalMat = makeTexturedPetalMat('shiuli_petal', {
      baseHex: '#7ad8e8',
      midHex: '#eaf8ff',
      tipHex: '#ffffff',
      veinColor: 'rgba(186, 232, 248, 0.52)',
      shadowVein: 'rgba(64, 146, 178, 0.36)',
      ribCount: 11
    }, { roughness: 0.4, bumpScale: 0.05, emissive: new THREE.Color(0x1e4a58), emissiveIntensity: 0.16 });

    const petalGeo = createPetalGeo({
      uSegs: 7,
      vSegs: 11,
      width: 0.36,
      height: 0.92,
      cup: 0.14,
      curlTip: 0.12,
      pointy: true,
      ridgeAmp: 0.012
    });

    const hinges = [];
    for (let i = 0; i < 7; i++) {
      const az = new THREE.Group();
      az.rotation.y = (i / 7) * Math.PI * 2;
      const hg = new THREE.Group();
      hg.position.set(0, 0.08, 0.09);
      const m = new THREE.Mesh(petalGeo, petalMat);
      m.rotation.z = 0.24; // signature pinwheel twist of Bengali shiuli!
      hg.add(m);
      az.add(hg);
      group.add(az);
      hinges.push(hg);
    }

    // Iconic bright fiery orange-coral tubular stalk & throat
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xff6a1a,
      emissive: 0xcc3800,
      emissiveIntensity: 0.42,
      roughness: 0.44
    });
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.045, 0.58, 12), tubeMat);
    stalk.position.y = -0.18;
    group.add(stalk);

    const eye = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.036, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xff9b38, emissive: 0xd94800, emissiveIntensity: 0.45, roughness: 0.38 })
    );
    eye.rotation.x = Math.PI / 2;
    eye.position.y = 0.09;
    group.add(eye);

    group.scale.setScalar(scale || 1);
    return {
      group,
      setBloom(progress) {
        const angle = lerp(0.32, 1.48, 1 - Math.pow(1 - clamp(progress, 0, 1), 3));
        for (let i = 0; i < hinges.length; i++) hinges[i].rotation.x = angle;
      }
    };
  }

  /* --------------------------------------------------------------------------
     5 Scene Builders
     -------------------------------------------------------------------------- */
  function createSatinRibbonTexture() {
    if (TEX_CACHE.satin_gold) return TEX_CACHE.satin_gold;
    const size = 128;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = size; cCanvas.height = size;
    const ctx = cCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = size; bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d');

    // Crosswise stitched satin hem -> dark antique gold -> luminous champagne silk sheen center
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#7a4e08');
    grad.addColorStop(0.08, '#c98e1b');
    grad.addColorStop(0.32, '#f5c84c');
    grad.addColorStop(0.5, '#fff0a6');
    grad.addColorStop(0.68, '#f0ba38');
    grad.addColorStop(0.92, '#c28618');
    grad.addColorStop(1.0, '#724806');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle longitudinal silk shimmer threads
    for (let i = 0; i < 24; i++) {
      const y = (i / 24) * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,210,0.08)' : 'rgba(90,52,0,0.08)';
      ctx.fillRect(0, y, size, 2);
    }

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#d8d8d8';
    bCtx.fillRect(0, 8, size, 4);
    bCtx.fillRect(0, size - 12, size, 4);

    const map = new THREE.CanvasTexture(cCanvas);
    const bumpMap = new THREE.CanvasTexture(bCanvas);
    TEX_CACHE.satin_gold = { map, bumpMap };
    return TEX_CACHE.satin_gold;
  }

  function buildBouquetScene() {
    const root = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x0e946e, emissive: 0x021c14, emissiveIntensity: 0.12, roughness: 0.5 });
    const leafTex = createLeafTextures();
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex.map, bumpMap: leafTex.bumpMap, bumpScale: 0.07,
      side: THREE.DoubleSide, roughness: 0.48, emissive: new THREE.Color(0x021810), emissiveIntensity: 0.08
    });
    const leafGeo = createLeafGeo(1.18, 0.62, true);

    // Flat curved satin sash wrapping cleanly around the waist (back -> front knot)
    function makeGrowableSashHalf(side, mat) {
      const segs = 24;
      const wSegs = 4;
      const height = 0.25;
      const baseR = 0.36;
      const pos = [], uvs = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const s = i / segs; // 0 = back (PI), 1 = front knot (0)
        const ang = side * Math.PI * (1 - s);
        const cx = Math.sin(ang) * baseR;
        const cz = Math.cos(ang) * baseR;
        const nx = Math.sin(ang);
        const nz = Math.cos(ang);
        for (let j = 0; j <= wSegs; j++) {
          const v = j / wSegs; // 0..1 across width
          const vSym = v * 2 - 1;
          const bulge = (1 - vSym * vSym) * 0.04;
          const cinch = 1 - Math.sin(s * Math.PI * 0.5) * 0.08;
          pos.push(cx * cinch + nx * bulge, vSym * height * 0.5 * (0.94 + 0.06 * Math.cos(s * Math.PI)), cz * cinch + nz * bulge);
          uvs.push(s, v);
        }
      }
      const row = wSegs + 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < wSegs; j++) {
          const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      const perSeg = wSegs * 6;
      const total = segs * perSeg;
      return {
        mesh,
        setGrow(p) {
          const c = clamp(p, 0, 1);
          if (c <= 0.005) { mesh.visible = false; geo.setDrawRange(0, 0); return; }
          mesh.visible = true;
          const n = Math.max(1, Math.min(segs, Math.round(c * segs)));
          geo.setDrawRange(0, Math.min(total, n * perSeg));
        }
      };
    }

    // Sculpted flat teardrop folded satin bow loop (origin directly at knot 0,0,0!)
    function makeSatinBowLoopGeo(side) {
      const segs = 26;
      const wSegs = 4;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.28, 0.21, 0.14),
        new THREE.Vector3(side * 0.72, 0.26, 0.1),
        new THREE.Vector3(side * 0.8, -0.04, 0.05),
        new THREE.Vector3(side * 0.42, -0.22, 0.04),
        new THREE.Vector3(0, -0.02, 0)
      ]);
      const pos = [], uvs = [], idx = [];
      const tmp = new THREE.Vector3();
      const tan = new THREE.Vector3();
      const sideVec = new THREE.Vector3();
      const fwd = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        curve.getPoint(s, tmp);
        curve.getTangent(s, tan).normalize();
        sideVec.crossVectors(tan, fwd).normalize();
        // Narrow pinched at knot, wide plush folded silk at the outer ear!
        const w = lerp(0.11, 0.34, Math.sin(s * Math.PI));
        for (let j = 0; j <= wSegs; j++) {
          const v = j / wSegs;
          const vSym = v * 2 - 1;
          const arch = (1 - vSym * vSym) * 0.055 * Math.sin(s * Math.PI);
          pos.push(
            tmp.x + sideVec.x * vSym * w * 0.5,
            tmp.y + sideVec.y * vSym * w * 0.5,
            tmp.z + sideVec.z * vSym * w * 0.5 + arch
          );
          uvs.push(s, v);
        }
      }
      const row = wSegs + 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < wSegs; j++) {
          const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }

    // Flowing swallowtail V-notched flat satin ribbon tail (origin at knot 0,0,0!)
    function makeGrowableTail(side, mat) {
      const segs = 20;
      const wSegs = 4;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, -0.04, 0.02),
        new THREE.Vector3(side * 0.24, -0.44, 0.14),
        new THREE.Vector3(side * 0.42, -0.88, 0.08),
        new THREE.Vector3(side * 0.56, -1.24, 0.0)
      ]);
      const pos = [], uvs = [], idx = [];
      const tmp = new THREE.Vector3();
      const tan = new THREE.Vector3();
      const right = new THREE.Vector3();
      const fwd = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        curve.getPoint(s, tmp);
        curve.getTangent(s, tan).normalize();
        right.crossVectors(tan, fwd).normalize();
        const w = lerp(0.12, 0.25, Math.pow(s, 0.7));
        for (let j = 0; j <= wSegs; j++) {
          const v = j / wSegs;
          const vSym = v * 2 - 1;
          // Classic florist V-notch swallowtail cut at the very bottom!
          const notch = s > 0.85 ? (1 - Math.abs(vSym)) * 0.16 * ((s - 0.85) / 0.15) : 0;
          const flutter = Math.sin(s * Math.PI * 2) * 0.03 * vSym;
          pos.push(
            tmp.x + right.x * vSym * w * 0.5,
            tmp.y + right.y * vSym * w * 0.5 + notch,
            tmp.z + right.z * vSym * w * 0.5 + flutter
          );
          uvs.push(s, v);
        }
      }
      const row = wSegs + 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < wSegs; j++) {
          const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      const perSeg = wSegs * 6;
      const total = segs * perSeg;
      return {
        mesh,
        setGrow(p) {
          const c = clamp(p, 0, 1);
          if (c <= 0.005) { mesh.visible = false; geo.setDrawRange(0, 0); return; }
          mesh.visible = true;
          const n = Math.max(1, Math.min(segs, Math.round(c * segs)));
          geo.setDrawRange(0, Math.min(total, n * perSeg));
        }
      };
    }

    // Pivot all stems & flowers around the ribbon knot waist so gathering pulls them tightly together
    const WAIST_Y = -0.78;
    const stemUnits = [];
    // Balanced florist dome layout: outer roses & sakuras cleanly spaced, zero overlapping hips or stabbing stems
    const blossoms = [
      {
        type: 'rose',
        bot: [0, -2.08, -0.02],
        pos: [0, 1.06, 0.08], rot: [0.34, 0.06, 0], scale: 0.96, petalCount: 32,
        key: 'rose_main', base: '#2e0112', mid: '#f01672', tip: '#ffd2eb',
        bloomOffset: 0.0, splay: 0.0
      },
      {
        type: 'rose',
        bot: [0.22, -2.04, -0.08],
        pos: [-1.06, 0.62, 0.34], rot: [0.46, -0.32, 0.42], scale: 0.72, petalCount: 24,
        key: 'rose_dark', base: '#24010c', mid: '#c41052', tip: '#ffa8d0',
        bloomOffset: 0.05, splay: 0.16
      },
      {
        type: 'rose',
        bot: [-0.22, -2.02, -0.08],
        pos: [1.06, 0.64, 0.32], rot: [0.46, 0.34, -0.42], scale: 0.74, petalCount: 24,
        key: 'rose_bright', base: '#380218', mid: '#ff388c', tip: '#ffe0f2',
        bloomOffset: 0.08, splay: 0.16
      },
      {
        type: 'rose',
        bot: [0.16, -2.0, 0.14],
        pos: [-0.72, 0.62, -0.78], rot: [-0.40, -0.72, 0.34], scale: 0.68, petalCount: 22,
        key: 'rose_main', base: '#2e0112', mid: '#f01672', tip: '#ffd2eb',
        bloomOffset: 0.11, splay: 0.15
      },
      {
        type: 'rose',
        bot: [-0.16, -2.0, 0.14],
        pos: [0.74, 0.64, -0.76], rot: [-0.40, 0.72, -0.34], scale: 0.68, petalCount: 22,
        key: 'rose_dark', base: '#24010c', mid: '#c41052', tip: '#ffa8d0',
        bloomOffset: 0.14, splay: 0.15
      },
      {
        type: 'sakura',
        bot: [0.12, -1.98, -0.14],
        pos: [-0.48, 0.24, 0.86], rot: [0.92, -0.22, 0.20], scale: 0.58,
        bloomOffset: 0.17, splay: 0.14
      },
      {
        type: 'sakura',
        bot: [-0.12, -1.98, -0.14],
        pos: [0.50, 0.26, 0.84], rot: [0.90, 0.24, -0.18], scale: 0.58,
        bloomOffset: 0.19, splay: 0.14
      },
      {
        type: 'sakura',
        bot: [0.24, -1.98, 0.06],
        pos: [-1.26, 0.22, -0.22], rot: [0.54, -1.12, 0.50], scale: 0.54,
        bloomOffset: 0.21, splay: 0.18
      },
      {
        type: 'sakura',
        bot: [-0.24, -1.98, 0.06],
        pos: [1.26, 0.24, -0.20], rot: [0.54, 1.12, -0.50], scale: 0.54,
        bloomOffset: 0.23, splay: 0.18
      }
    ];

    const upVec = new THREE.Vector3(0, 1, 0);
    const downLocal = new THREE.Vector3(0, -1, 0);
    blossoms.forEach((b) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, WAIST_Y, 0);
      root.add(pivot);

      const finalPos = new THREE.Vector3(b.pos[0], b.pos[1] - WAIST_Y, b.pos[2]);
      const euler = new THREE.Euler(b.rot[0], b.rot[1], b.rot[2], 'XYZ');
      const downDir = downLocal.clone().applyEuler(euler).normalize();

      // Exact calyx base dock point along the tilted flower's own local axis (ZERO stem poking through petals!)
      const hipDepth = b.type === 'rose' ? 0.54 * b.scale : 0.11 * b.scale;
      const stemDock = finalPos.clone().addScaledVector(downDir, hipDepth);
      // Tangent control point continues smoothly along the flower's axis into the bouquet waist!
      const neckPt = stemDock.clone().addScaledVector(downDir, b.type === 'rose' ? 0.42 : 0.34);
      const waistPt = new THREE.Vector3(b.pos[0] * 0.11, 0.0, b.pos[2] * 0.11);
      const botPt = new THREE.Vector3(b.bot[0], b.bot[1] - WAIST_Y, b.bot[2]);

      const curve = new THREE.CatmullRomCurve3([botPt, waistPt, neckPt, stemDock]);
      pivot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.046, 8, false), stemMat));

      const flower = b.type === 'rose'
        ? createRose({ scale: b.scale, petalCount: b.petalCount, texKey: b.key, baseHex: b.base, midHex: b.mid, tipHex: b.tip })
        : createSakura({ scale: b.scale });

      // Grow from tight bud perched right at stemDock outward along the exact stem axis to finalPos
      const budPos = stemDock.clone().addScaledVector(downDir, -hipDepth * 0.38);
      flower.group.position.copy(finalPos);
      flower.group.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      pivot.add(flower.group);

      const radial = new THREE.Vector3(b.pos[0], 0, b.pos[2]);
      const axis = radial.lengthSq() > 0.001
        ? new THREE.Vector3().crossVectors(upVec, radial.normalize()).normalize()
        : new THREE.Vector3(1, 0, 0);

      stemUnits.push({
        pivot,
        axis,
        splay: b.splay,
        flower,
        budPos,
        finalPos,
        targetScale: b.scale,
        targetRotX: b.rot[0],
        targetRotZ: b.rot[2],
        bloomOffset: b.bloomOffset
      });
    });

    // Growing collar leaves framing the bouquet waist cleanly below the flower heads
    const leavesGroup = new THREE.Group();
    leavesGroup.position.set(0, WAIST_Y, 0);
    root.add(leavesGroup);
    const collarLeaves = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const lg = new THREE.Group();
      lg.position.set(Math.cos(a) * 0.34, 0.24, Math.sin(a) * 0.34);
      lg.rotation.set(0.46, a + Math.PI / 2, 0);
      lg.add(new THREE.Mesh(leafGeo, leafMat));
      leavesGroup.add(lg);
      collarLeaves.push({
        obj: lg,
        angle: a,
        delay: 0.10 + (i % 5) * 0.036 + (i >= 5 ? 0.02 : 0),
        targetScale: 0.88
      });
    }

    // Real flat gold satin ribbon: sash wraps waist -> folded knot cinches -> teardrop bow ears open -> notched tails drape
    const satinTex = createSatinRibbonTexture();
    const satinMat = new THREE.MeshStandardMaterial({
      map: satinTex.map,
      bumpMap: satinTex.bumpMap,
      bumpScale: 0.04,
      side: THREE.DoubleSide,
      roughness: 0.32,
      metalness: 0.58,
      emissive: new THREE.Color(0x523400),
      emissiveIntensity: 0.2
    });

    const ribbonGroup = new THREE.Group();
    ribbonGroup.position.set(0, WAIST_Y, 0);
    const sashParts = [];
    const bowLoops = [];
    const ribbonTails = [];

    [-1, 1].forEach((side) => {
      const sh = makeGrowableSashHalf(side, satinMat);
      ribbonGroup.add(sh.mesh);
      sashParts.push(sh);

      const loopMesh = new THREE.Mesh(makeSatinBowLoopGeo(side), satinMat);
      loopMesh.position.set(0, 0, 0.44);
      ribbonGroup.add(loopMesh);
      bowLoops.push({ mesh: loopMesh, side });

      const tl = makeGrowableTail(side, satinMat);
      tl.mesh.position.set(0, -0.02, 0.45);
      ribbonGroup.add(tl.mesh);
      ribbonTails.push({ tail: tl, side });
    });

    // Sculpted slightly pinched satin knot wrap (not a marble ball!)
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), satinMat);
    knot.scale.set(1.05, 1.32, 0.72);
    knot.position.set(0, 0, 0.45);
    ribbonGroup.add(knot);
    root.add(ribbonGroup);

    const smoothSine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const easeOutBack = (x) => {
      const c1 = 1.55;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };

    // Per-stem snow reaction offsets (updated live by SnowFactory)
    const stemSnowSags = stemUnits.map(() => 0);
    const stemSnowShakes = stemUnits.map(() => 0);
    let currentProgress = 0;

    function updateStems(p) {
      // Elastic florist gather cinch as the gold satin sash wraps (t = 0.34 -> 0.56)
      const gatherT = clamp((p - 0.34) / 0.22, 0, 1);
      const gatherEase = smoothSine(gatherT);
      const squeezeBounce = Math.sin(clamp((p - 0.48) / 0.22, 0, 1) * Math.PI) * -0.055;

      for (let i = 0; i < stemUnits.length; i++) {
        const u = stemUnits[i];
        const sSag = stemSnowSags[i] || 0;
        const sShk = stemSnowShakes[i] || 0;
        // Move the entire stem + flower pivot TOGETHER so the flower never detaches from its stem!
        const stemTilt = u.splay * Math.max(0, 1 - gatherEase + squeezeBounce) + sSag * 0.55 + sShk * 0.18;
        if (u.splay > 0 || stemTilt !== 0) {
          u.pivot.quaternion.setFromAxisAngle(u.axis, stemTilt);
        }
        const flowerT = clamp((p - u.bloomOffset * 0.62) / (1.0 - u.bloomOffset * 0.62), 0, 1);
        const growEase = smoothSine(flowerT);
        const bloomEase = Math.pow(easeOutCubic(flowerT), 1.15);
        const headNod = Math.sin(flowerT * Math.PI) * 0.05 * (1 - flowerT);

        u.flower.group.visible = true;
        u.flower.group.position.lerpVectors(u.budPos, u.finalPos, growEase);
        u.flower.group.scale.setScalar(lerp(0.36, 1.0, growEase) * u.targetScale);
        u.flower.group.rotation.x = lerp(u.targetRotX * 0.85, u.targetRotX, bloomEase) + headNod;
        u.flower.group.rotation.z = u.targetRotZ + Math.sin(flowerT * Math.PI * 1.3 + i) * 0.025 * (1 - flowerT);
        u.flower.setBloom(bloomEase);
      }
      return gatherEase;
    }

    root.position.y = 0.08;
    return {
      group: root,
      duration: 2.8,
      defaultPhi: 1.4,
      applySnowImpulse(zoneStates) {
        if (!Array.isArray(zoneStates)) return;
        for (let i = 0; i < stemUnits.length; i++) {
          const zs = zoneStates[i];
          stemSnowSags[i] = zs ? (zs.sag || 0) : 0;
          stemSnowShakes[i] = zs ? (zs.shake || 0) : 0;
        }
        if (currentProgress >= 0.99) updateStems(1);
      },
      setProgress(t) {
        const p = clamp(t, 0, 1);
        currentProgress = p;

        // Subtle brisk florist turn-to-front arc as stems gather & tie
        root.rotation.y = lerp(-0.28, 0, smoothSine(p));

        const gatherEase = updateStems(p);

        // 2) Emerald collar leaves spring open from the stem cluster alongside the flowers (t = 0.08 -> 0.58)
        leavesGroup.scale.set(lerp(1.18, 1.0, gatherEase), 1.0, lerp(1.18, 1.0, gatherEase));
        for (let i = 0; i < collarLeaves.length; i++) {
          const lf = collarLeaves[i];
          const lt = clamp((p - lf.delay * 0.72) / 0.44, 0, 1);
          if (lt <= 0.015) {
            lf.obj.visible = false;
          } else {
            const le = easeOutBack(lt);
            const r = lerp(0.14, 0.36, clamp(le, 0, 1.08));
            lf.obj.visible = true;
            lf.obj.position.set(Math.cos(lf.angle) * r, lerp(-0.34, -0.18, clamp(le, 0, 1.05)) - WAIST_Y, Math.sin(lf.angle) * r);
            lf.obj.scale.setScalar(lerp(0.06, lf.targetScale, Math.max(0.06, le)));
            lf.obj.rotation.x = lerp(-0.85, 0.32, le);
          }
        }

        // 3) Flat gold satin sash sweeps rapidly around waist & cinches snugly (t = 0.34 -> 0.54)
        const sashT = clamp((p - 0.34) / 0.2, 0, 1);
        const sashEase = easeOutCubic(sashT);
        const cinch = lerp(1.36, 1.0, sashEase) - Math.sin(sashT * Math.PI) * 0.03;
        ribbonGroup.scale.set(cinch, 1.0, cinch);
        for (let i = 0; i < sashParts.length; i++) sashParts[i].setGrow(sashEase);

        // 4) Central folded satin knot pinches tight across the front (t = 0.48 -> 0.58)
        const knotT = clamp((p - 0.48) / 0.1, 0, 1);
        if (knotT <= 0.005) {
          knot.visible = false;
        } else {
          knot.visible = true;
          const ke = easeOutBack(knotT);
          knot.scale.set(lerp(0.1, 1.05, ke), lerp(0.1, 1.32, ke), lerp(0.1, 0.72, ke));
        }

        // 5) Flat teardrop bow loops spring outward with subtle satin bounce (t = 0.54 -> 0.72)
        const loopT = clamp((p - 0.54) / 0.18, 0, 1);
        if (loopT <= 0.005) {
          for (let i = 0; i < bowLoops.length; i++) bowLoops[i].mesh.visible = false;
        } else {
          const le = easeOutBack(loopT);
          for (let i = 0; i < bowLoops.length; i++) {
            const bl = bowLoops[i];
            bl.mesh.visible = true;
            bl.mesh.scale.set(lerp(0.05, 1.0, Math.max(0.05, le)), lerp(0.2, 1.0, le), lerp(0.2, 1.0, le));
            bl.mesh.rotation.y = bl.side * lerp(-0.58, 0.0, clamp(le, 0, 1.1));
            bl.mesh.rotation.z = bl.side * lerp(-0.3, 0.0, clamp(le, 0, 1.1));
          }
        }

        // 6) Swallowtail satin tails cascade down with damped pendulum sway (t = 0.60 -> 0.86)
        const tailT = clamp((p - 0.6) / 0.26, 0, 1);
        const tailEase = easeOutCubic(tailT);
        const sway = Math.sin(tailT * Math.PI * 2.4) * Math.exp(-tailT * 2.6) * 0.16;
        for (let i = 0; i < ribbonTails.length; i++) {
          const rt = ribbonTails[i];
          rt.tail.setGrow(tailEase);
          rt.tail.mesh.rotation.z = rt.side * sway;
        }
      }
    };
  }

  function buildSingleRoseScene() {
    const rose = createRose({ scale: 1.5, petalCount: 34, stemHeight: 2.0, withLeaves: true });
    rose.group.position.set(0, 0.56, 0);
    rose.group.rotation.set(0.42, -0.1, 0);
    return {
      group: rose.group,
      duration: 2.6,
      defaultPhi: 1.32,
      setProgress(t) {
        rose.setBloom(t);
        rose.group.rotation.y = -0.1 + (1 - Math.pow(1 - clamp(t, 0, 1), 3)) * 0.42;
      }
    };
  }

  function buildSakuraScene() {
    const group = new THREE.Group();
    const blossoms = [];
    [
      { pos: [0, 0.12, 0.48], rot: [1.05, 0, 0], scale: 1.02, d: 0.0 },
      { pos: [-1.22, 0.72, 0.14], rot: [0.85, -0.4, 0.3], scale: 0.84, d: 0.1 },
      { pos: [1.22, 0.68, 0.1], rot: [0.84, 0.42, -0.28], scale: 0.86, d: 0.14 },
      { pos: [-0.92, -0.82, 0.42], rot: [1.2, -0.3, 0.2], scale: 0.78, d: 0.18 },
      { pos: [0.94, -0.78, 0.38], rot: [1.18, 0.32, -0.22], scale: 0.78, d: 0.22 },
      { pos: [0, 1.18, -0.36], rot: [0.55, 0.1, 0], scale: 0.8, d: 0.26 },
      { pos: [-0.74, 0.12, -0.96], rot: [-1.05, -0.8, 0.2], scale: 0.82, d: 0.28 },
      { pos: [0.76, 0.14, -0.92], rot: [-1.02, 0.82, -0.2], scale: 0.82, d: 0.3 },
      { pos: [0, -0.92, -0.68], rot: [-1.35, 0, 0], scale: 0.76, d: 0.32 }
    ].forEach((b) => {
      const sk = createSakura({ scale: b.scale });
      sk.group.position.set(b.pos[0], b.pos[1], b.pos[2]);
      sk.group.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      group.add(sk.group);
      blossoms.push({ sk, delay: b.d });
    });
    return {
      group,
      duration: 2.3,
      defaultPhi: 1.44,
      setProgress(t) {
        for (let i = 0; i < blossoms.length; i++) {
          blossoms[i].sk.setBloom(clamp((t - blossoms[i].delay) / 0.65, 0, 1));
        }
      }
    };
  }

  function buildLotusScene() {
    const lotus = createLotus(0.95);
    lotus.group.position.set(0, -0.15, 0);
    return {
      group: lotus.group,
      duration: 2.5,
      defaultPhi: 1.04, // Classic dramatic 3/4 view showing seed pod, layered veined petals & ripple rings!
      setProgress(t) {
        lotus.setBloom(t);
      }
    };
  }

  function buildLilyScene() {
    const group = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x0e8e6a, emissive: 0x021a12, emissiveIntensity: 0.12, roughness: 0.5 });
    const leafTex = createLeafTextures();
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex.map, bumpMap: leafTex.bumpMap, bumpScale: 0.07,
      side: THREE.DoubleSide, roughness: 0.48, emissive: new THREE.Color(0x021810), emissiveIntensity: 0.08
    });
    const leafGeo = createLeafGeo(1.38, 0.42, false);

    const lilies = [];
    [
      { pos: [0, 0.88, 0.22], rot: [0.68, 0, 0], scale: 0.92, d: 0.05 },
      { pos: [-1.18, 0.22, 0.16], rot: [0.85, -0.45, 0.56], scale: 0.78, d: 0.18 },
      { pos: [1.18, 0.24, 0.14], rot: [0.84, 0.46, -0.54], scale: 0.78, d: 0.24 }
    ].forEach((ld) => {
      const ly = createLily(ld.scale);
      ly.group.position.set(ld.pos[0], ld.pos[1], ld.pos[2]);
      ly.group.rotation.set(ld.rot[0], ld.rot[1], ld.rot[2]);
      group.add(ly.group);
      lilies.push({ ly, delay: ld.d });

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ld.pos[0], ld.pos[1], ld.pos[2]),
        new THREE.Vector3(ld.pos[0] * 0.26, -0.68, 0.06),
        new THREE.Vector3(ld.pos[0] * -0.1, -1.9, 0)
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.052, 7, false), stemMat));
    });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const lg = new THREE.Group();
      lg.position.set(0, -0.78 - (i % 2) * 0.32, 0);
      lg.rotation.set(0.35, a, 0);
      lg.add(new THREE.Mesh(leafGeo, leafMat));
      group.add(lg);
    }

    return {
      group,
      duration: 2.5,
      defaultPhi: 1.38,
      setProgress(t) {
        for (let i = 0; i < lilies.length; i++) {
          lilies[i].ly.setBloom(clamp((t - lilies[i].delay) / 0.68, 0, 1));
        }
      }
    };
  }

  function buildTulipScene() {
    const group = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x0e946e, emissive: 0x021c14, emissiveIntensity: 0.12, roughness: 0.5 });
    const leafTex = createLeafTextures();
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex.map, bumpMap: leafTex.bumpMap, bumpScale: 0.07,
      side: THREE.DoubleSide, roughness: 0.46, emissive: new THREE.Color(0x021810), emissiveIntensity: 0.08
    });
    const leafGeo = createLeafGeo(2.05, 0.48, false);

    const tulips = [];
    const defs = [
      { pos: [0, 0.92, 0.16], rot: [0.16, 0.15, 0], scale: 0.95, key: 'tulip_rose', base: '#38031c', mid: '#ff2b84', tip: '#ffd8eb', d: 0.04 },
      { pos: [-1.06, 0.56, 0.24], rot: [0.22, -0.35, 0.34], scale: 0.84, key: 'tulip_peach', base: '#4a0d08', mid: '#ff6d42', tip: '#ffe4c4', d: 0.16 },
      { pos: [1.06, 0.52, 0.18], rot: [0.2, 0.38, -0.34], scale: 0.84, key: 'tulip_orchid', base: '#2c063e', mid: '#b54aff', tip: '#f5d9ff', d: 0.26 }
    ];
    defs.forEach((td) => {
      const tp = createTulip({ scale: td.scale, texKey: td.key, baseHex: td.base, midHex: td.mid, tipHex: td.tip });
      tp.group.position.set(td.pos[0], td.pos[1], td.pos[2]);
      tp.group.rotation.set(td.rot[0], td.rot[1], td.rot[2]);
      group.add(tp.group);
      tulips.push({ tp, delay: td.d });

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(td.pos[0], td.pos[1], td.pos[2]),
        new THREE.Vector3(td.pos[0] * 0.45, -0.45, td.pos[2] * 0.45),
        new THREE.Vector3(td.pos[0] * -0.1, -1.92, 0)
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.056, 7, false), stemMat));
    });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const lg = new THREE.Group();
      lg.position.set(Math.cos(a) * 0.12, -1.56, Math.sin(a) * 0.12);
      lg.rotation.set(-0.92 + (i % 2) * 0.14, a, 0);
      lg.add(new THREE.Mesh(leafGeo, leafMat));
      group.add(lg);
    }

    return {
      group,
      duration: 2.3,
      defaultPhi: 1.38,
      setProgress(t) {
        for (let i = 0; i < tulips.length; i++) {
          tulips[i].tp.setBloom(clamp((t - tulips[i].delay) / 0.72, 0, 1));
        }
      }
    };
  }

  function buildSunflowerScene() {
    const sf = createSunflower(1.06);
    sf.group.position.set(0, -0.05, 0);
    return {
      group: sf.group,
      duration: 2.4,
      defaultPhi: 1.36,
      setProgress(t) {
        sf.setBloom(t);
        sf.group.rotation.y = (1 - Math.pow(1 - clamp(t, 0, 1), 3)) * 0.3;
      }
    };
  }

  function buildShiuliScene() {
    const group = new THREE.Group();
    const blossoms = [];
    [
      { pos: [0, 0.16, 0.42], rot: [0.98, 0.1, 0], scale: 1.0, d: 0.0 },
      { pos: [-1.18, 0.68, 0.18], rot: [0.84, -0.35, 0.32], scale: 0.84, d: 0.08 },
      { pos: [1.18, 0.62, 0.12], rot: [0.82, 0.38, -0.28], scale: 0.86, d: 0.12 },
      { pos: [-0.88, -0.82, 0.34], rot: [1.22, -0.26, 0.2], scale: 0.8, d: 0.16 },
      { pos: [0.9, -0.78, 0.3], rot: [1.18, 0.28, -0.22], scale: 0.8, d: 0.2 },
      { pos: [0, 1.12, -0.34], rot: [0.62, 0.15, 0], scale: 0.82, d: 0.24 },
      { pos: [-0.74, 0.08, -0.92], rot: [-1.02, -0.82, 0.18], scale: 0.8, d: 0.26 },
      { pos: [0.76, 0.12, -0.9], rot: [-1.0, 0.8, -0.18], scale: 0.8, d: 0.28 },
      { pos: [0, -0.96, -0.62], rot: [-1.28, 0, 0], scale: 0.76, d: 0.3 }
    ].forEach((b) => {
      const sh = createShiuli(b.scale);
      sh.group.position.set(b.pos[0], b.pos[1], b.pos[2]);
      sh.group.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      group.add(sh.group);
      blossoms.push({ sh, delay: b.d });
    });
    return {
      group,
      duration: 2.2,
      defaultPhi: 1.42,
      setProgress(t) {
        for (let i = 0; i < blossoms.length; i++) {
          blossoms[i].sh.setBloom(clamp((t - blossoms[i].delay) / 0.65, 0, 1));
        }
      }
    };
  }

  global.FlowerFactory = {
    buildBouquetScene,
    buildSingleRoseScene,
    buildSakuraScene,
    buildLotusScene,
    buildLilyScene,
    buildTulipScene,
    buildSunflowerScene,
    buildShiuliScene
  };
})(window);
