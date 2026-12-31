/* ==========================================================================
   Tor jonno ful enechi — 3D Realistic Multi-Species Butterflies
   7 real butterfly species palettes (Monarch, Morpho, Swallowtail, Emerald,
   Peacock, Luna, Ulysses) with wing borders, veins, spots & reactive flight
   ========================================================================== */
(function (global) {
  'use strict';

  const THREE = global.THREE;

  function createWingGeo(isForewing, side, palette) {
    const uSegs = 12;
    const vSegs = 14;
    const cCore = new THREE.Color(palette.core);
    const cMid = new THREE.Color(palette.mid);
    const cOuter = new THREE.Color(palette.outer);
    const cBorder = new THREE.Color(palette.border);
    const cSpot = new THREE.Color(palette.spot);
    const cVein = new THREE.Color(palette.vein);
    const tmp = new THREE.Color();

    const pos = [];
    const col = [];
    const idx = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 body -> 1 wingtip
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs; // 0 trailing -> 1 leading edge

        let x, y, z;
        if (isForewing) {
          // Tall dramatic sweeping pointed forewing
          const span = Math.pow(v, 0.88) * 1.18;
          const leadY = 0.08 + Math.pow(v, 0.78) * 0.92 - Math.pow(v, 3.2) * 0.14;
          const trailY = -0.14 - Math.sin(v * Math.PI * 0.88) * 0.36 + v * 0.42;
          const localY = trailY + (leadY - trailY) * Math.pow(u, 0.82);
          const curve = Math.sin(v * Math.PI) * 0.09 + Math.sin(u * Math.PI) * 0.04;
          x = side * span * (0.35 + 0.65 * Math.sqrt(Math.max(0.02, u * 0.85 + 0.15)));
          y = localY;
          z = -curve * 0.6;
        } else {
          // Graceful rounded/slightly scalloped hindwing
          const span = Math.pow(v, 0.82) * 0.78;
          const leadY = -0.02 - v * 0.06;
          const trailY = -0.18 - Math.sin(v * Math.PI * 0.92) * 0.64;
          const scallop = Math.sin(u * Math.PI * 3.0) * 0.03 * v;
          x = side * (span + scallop);
          y = trailY + (leadY - trailY) * u - v * 0.16;
          z = -Math.sin(v * Math.PI) * 0.06;
        }

        pos.push(x, y, z);

        // Authentic wing coloration: inner base -> vivid body -> outer band -> dark border + veins + flecks
        if (v < 0.26) {
          tmp.copy(cCore).lerp(cMid, v / 0.26);
        } else if (v < 0.72) {
          tmp.copy(cMid).lerp(cOuter, (v - 0.26) / 0.46);
        } else {
          tmp.copy(cOuter).lerp(cBorder, Math.min(1, (v - 0.72) / 0.22));
        }

        // Dark wing veins radiating from thorax (Monarch / Swallowtail signature look)
        const veinWave = Math.pow(Math.abs(Math.sin((u * 4.4 - v * 0.85) * Math.PI)), 12);
        const veinStrength = (palette.veinStrength || 0.42) * veinWave * (0.35 + 0.65 * v);
        tmp.lerp(cVein, veinStrength);

        // Slight outer & leading-edge dark margin
        if (v > 0.84 || u > 0.91 || u < 0.07) {
          const borderMix = v > 0.88 ? 0.72 : 0.42;
          tmp.lerp(cBorder, borderMix);
        }

        // Submarginal pale flecks or eyespot highlight near outer wing margin
        const spotWave = Math.sin(u * Math.PI * 6.0) * Math.sin(v * Math.PI * 10.0);
        if (palette.spots && v > 0.78 && v < 0.95 && spotWave > 0.72) {
          tmp.lerp(cSpot, 0.88);
        } else if (palette.eyespots && !isForewing && v > 0.48 && v < 0.72 && u > 0.34 && u < 0.66) {
          const eyeD = Math.hypot((v - 0.6) * 4.5, (u - 0.5) * 4.0);
          if (eyeD < 0.52) tmp.lerp(cSpot, 0.9 - eyeD * 0.8);
        } else if (palette.band && isForewing && v > 0.42 && v < 0.68 && u > 0.25) {
          tmp.lerp(cSpot, 0.42 * Math.sin((v - 0.42) / 0.26 * Math.PI));
        }

        col.push(tmp.r, tmp.g, tmp.b);
      }
    }

    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = (iv + 1) * row + iu;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Real-world butterfly species color palettes tuned to stay luminous on dark canvas
  const WING_THEMES = {
    monarch: {
      core: 0xffb347,
      mid: 0xff7b14,
      outer: 0xe65300,
      border: 0x26140c,
      vein: 0x221108,
      spot: 0xfff5e0,
      veinStrength: 0.68,
      spots: true
    },
    morpho: {
      core: 0xbaf2ff,
      mid: 0x009dff,
      outer: 0x0066e6,
      border: 0x0b1c48,
      vein: 0x0d2b66,
      spot: 0xe8fbff,
      veinStrength: 0.28,
      spots: true
    },
    swallowtail: {
      core: 0xfff6a8,
      mid: 0xffd92e,
      outer: 0xf0ad00,
      border: 0x2a200e,
      vein: 0x2e220d,
      spot: 0x70d6ff,
      veinStrength: 0.56,
      spots: true,
      eyespots: true
    },
    emerald: {
      core: 0xb5ffdc,
      mid: 0x18d68c,
      outer: 0x0a9464,
      border: 0x0c2419,
      vein: 0x083826,
      spot: 0x62ffbe,
      veinStrength: 0.32,
      band: true
    },
    peacock: {
      core: 0xff925c,
      mid: 0xdf3b2c,
      outer: 0x991c18,
      border: 0x241010,
      vein: 0x3b120e,
      spot: 0xfff1c7,
      veinStrength: 0.36,
      eyespots: true,
      band: true
    },
    luna: {
      core: 0xf2ffe0,
      mid: 0xa2ef7f,
      outer: 0x5bc468,
      border: 0x285432,
      vein: 0x63a65e,
      spot: 0xffe48f,
      veinStrength: 0.24,
      eyespots: true
    },
    ulysses: {
      core: 0xe6d4ff,
      mid: 0x8257ff,
      outer: 0x5632c9,
      border: 0x170d33,
      vein: 0x221052,
      spot: 0xcfb2ff,
      veinStrength: 0.34,
      spots: true
    }
  };

  let SHARED_ASSETS = null;
  function getSharedAssets() {
    if (SHARED_ASSETS) return SHARED_ASSETS;
    const wings = {};
    Object.keys(WING_THEMES).forEach((key) => {
      const theme = WING_THEMES[key];
      wings[key] = {
        lf: createWingGeo(true, -1, theme),
        rf: createWingGeo(true, 1, theme),
        lh: createWingGeo(false, -1, theme),
        rh: createWingGeo(false, 1, theme)
      };
    });
    SHARED_ASSETS = {
      wings,
      wingMat: new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92
      }),
      bodyMat: new THREE.MeshBasicMaterial({ color: 0xfff8ff }),
      thoraxGeo: new THREE.SphereGeometry(0.11, 10, 8),
      abdomenGeo: new THREE.CylinderGeometry(0.032, 0.018, 0.42, 7),
      antGeo: new THREE.CylinderGeometry(0.008, 0.006, 0.36, 5),
      tipGeo: new THREE.SphereGeometry(0.026, 6, 6)
    };
    return SHARED_ASSETS;
  }

  function createSingleButterfly(opts) {
    const themeKey = WING_THEMES[opts.theme] ? opts.theme : 'monarch';
    const theme = WING_THEMES[themeKey];
    const assets = getSharedAssets();
    const wGeo = assets.wings[themeKey];
    const root = new THREE.Group();

    const leftFore = new THREE.Group();
    const rightFore = new THREE.Group();
    const leftHind = new THREE.Group();
    const rightHind = new THREE.Group();

    leftFore.add(new THREE.Mesh(wGeo.lf, assets.wingMat));
    rightFore.add(new THREE.Mesh(wGeo.rf, assets.wingMat));
    leftHind.add(new THREE.Mesh(wGeo.lh, assets.wingMat));
    rightHind.add(new THREE.Mesh(wGeo.rh, assets.wingMat));

    leftHind.position.set(0, -0.06, -0.02);
    rightHind.position.set(0, -0.06, -0.02);

    // Radiant white-hot thorax core + slender glowing abdomen + antennae
    const thorax = new THREE.Mesh(assets.thoraxGeo, assets.bodyMat);
    thorax.scale.set(0.7, 1.55, 0.7);
    const abdomen = new THREE.Mesh(assets.abdomenGeo, assets.bodyMat);
    abdomen.position.y = -0.34;

    [-1, 1].forEach((side) => {
      const ant = new THREE.Mesh(assets.antGeo, assets.bodyMat);
      ant.position.set(side * 0.1, 0.32, 0.04);
      ant.rotation.z = -side * 0.34;
      const tip = new THREE.Mesh(assets.tipGeo, assets.bodyMat);
      tip.position.set(side * 0.16, 0.48, 0.04);
      root.add(ant, tip);
    });

    root.add(thorax, abdomen, leftFore, rightFore, leftHind, rightHind);
    root.scale.setScalar(opts.scale || 0.52);

    return {
      group: root,
      leftFore,
      rightFore,
      leftHind,
      rightHind,
      themeName: opts.theme,
      theme,
      radiusX: opts.radiusX,
      radiusZ: opts.radiusZ,
      baseY: opts.baseY,
      ampY: opts.ampY,
      speed: opts.speed,
      flapSpeed: opts.flapSpeed,
      phase: opts.phase,
      dir: opts.dir || 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      flapBoost: 0,
      flapPhase: opts.phase * 2.1,
      seeded: false
    };
  }

  function createButterflyFlock(scene) {
    const group = new THREE.Group();
    const specs = [
      // Hero pair (Monarch & Blue Morpho framing the bouquet)
      { theme: 'monarch', scale: 0.36, radiusX: 2.35, radiusZ: 2.15, baseY: 0.85, ampY: 0.46, speed: 0.44, flapSpeed: 9.4, phase: 0.4, dir: 1 },
      { theme: 'morpho', scale: 0.35, radiusX: 2.45, radiusZ: 2.25, baseY: 0.35, ampY: 0.52, speed: 0.38, flapSpeed: 8.6, phase: 3.3, dir: -1 },
      // Mid-ring diverse real species
      { theme: 'swallowtail', scale: 0.29, radiusX: 2.85, radiusZ: 2.5, baseY: 1.48, ampY: 0.36, speed: 0.5, flapSpeed: 10.8, phase: 1.7, dir: 1 },
      { theme: 'emerald', scale: 0.28, radiusX: 2.75, radiusZ: 2.55, baseY: -0.45, ampY: 0.4, speed: 0.42, flapSpeed: 10.0, phase: 4.8, dir: -1 },
      { theme: 'peacock', scale: 0.27, radiusX: 3.1, radiusZ: 2.8, baseY: 1.05, ampY: 0.48, speed: 0.58, flapSpeed: 11.6, phase: 2.4, dir: -1 },
      { theme: 'luna', scale: 0.28, radiusX: 2.95, radiusZ: 2.65, baseY: -0.1, ampY: 0.44, speed: 0.46, flapSpeed: 10.2, phase: 5.5, dir: 1 },
      // Outer swarm cycling all 7 species at staggered heights, radii & speeds
      { theme: 'ulysses', scale: 0.26, radiusX: 2.6, radiusZ: 2.4, baseY: 1.82, ampY: 0.34, speed: 0.52, flapSpeed: 11.2, phase: 0.9, dir: -1 },
      { theme: 'swallowtail', scale: 0.23, radiusX: 3.25, radiusZ: 2.95, baseY: 0.65, ampY: 0.56, speed: 0.35, flapSpeed: 9.8, phase: 2.8, dir: 1 },
      { theme: 'monarch', scale: 0.24, radiusX: 3.35, radiusZ: 3.05, baseY: -0.82, ampY: 0.42, speed: 0.48, flapSpeed: 12.1, phase: 1.2, dir: 1 },
      { theme: 'ulysses', scale: 0.24, radiusX: 2.55, radiusZ: 2.9, baseY: 1.28, ampY: 0.5, speed: 0.62, flapSpeed: 11.8, phase: 4.1, dir: -1 },
      { theme: 'luna', scale: 0.25, radiusX: 3.0, radiusZ: 2.35, baseY: -0.25, ampY: 0.58, speed: 0.41, flapSpeed: 10.6, phase: 5.1, dir: 1 },
      { theme: 'peacock', scale: 0.22, radiusX: 3.45, radiusZ: 3.15, baseY: 1.56, ampY: 0.44, speed: 0.54, flapSpeed: 12.4, phase: 3.9, dir: -1 },
      { theme: 'morpho', scale: 0.24, radiusX: 2.25, radiusZ: 2.85, baseY: -1.05, ampY: 0.38, speed: 0.46, flapSpeed: 11.0, phase: 2.0, dir: -1 },
      { theme: 'emerald', scale: 0.27, radiusX: 3.15, radiusZ: 2.75, baseY: 0.18, ampY: 0.46, speed: 0.39, flapSpeed: 9.2, phase: 0.1, dir: 1 }
    ];

    const butterflies = specs.map((sp) => {
      const bf = createSingleButterfly(sp);
      group.add(bf.group);
      return bf;
    });

    scene.add(group);

    function setVisible(on) {
      group.visible = Boolean(on);
    }

    // Reactive target (cursor / touch point in 3D world space) + scatter impulse
    const attractPos = new THREE.Vector3();
    const orbitTarget = new THREE.Vector3();
    const tmpDelta = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    let attractWeight = 0;

    function setTarget(worldVec, weight) {
      if (worldVec) attractPos.copy(worldVec);
      attractWeight = weight != null ? Math.max(0, Math.min(1, weight)) : 1;
    }

    function clearTarget() {
      attractWeight = 0;
    }

    function scatter(origin, strength) {
      const power = strength || 4.4;
      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        if (origin) tmpDir.copy(bf.pos).sub(origin);
        else tmpDir.copy(bf.pos);
        if (tmpDir.lengthSq() < 0.01) {
          tmpDir.set(Math.cos(i * 1.1), 0.5, Math.sin(i * 1.1));
        }
        tmpDir.normalize();
        const impulse = power * (0.78 + (i % 3) * 0.16);
        bf.vel.x += tmpDir.x * impulse;
        bf.vel.y += Math.max(0.25, tmpDir.y + 0.35) * impulse * 0.72;
        bf.vel.z += tmpDir.z * impulse;
        bf.flapBoost = Math.min(1.6, bf.flapBoost + 1.15);
      }
    }

    function flutter(strength) {
      const s = strength || 0.75;
      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        bf.vel.y += s * (0.8 + (i % 2) * 0.45);
        bf.flapBoost = Math.min(1.4, bf.flapBoost + 0.75);
      }
    }

    function update(dt, time, reducedMotion) {
      if (!group.visible) return;
      const safeDt = Math.min(0.05, Math.max(0.001, dt));
      const damping = Math.pow(0.06, safeDt); // smooth exponential drag

      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        const t = (reducedMotion ? 0 : time * bf.speed * bf.dir) + bf.phase;
        const ox = Math.cos(t) * bf.radiusX;
        const oz = Math.sin(t) * bf.radiusZ;
        const oy = bf.baseY + Math.sin(t * 2.0 + bf.phase) * bf.ampY;
        orbitTarget.set(ox, oy, oz);

        // Gentle curiosity pull toward cursor/touch when hovering or dragging
        if (!reducedMotion && attractWeight > 0.01) {
          tmpDelta.copy(attractPos).sub(orbitTarget);
          const dist = tmpDelta.length();
          if (dist > 0.05) {
            const pull = Math.min(1.35, 2.2 / (dist + 0.8)) * attractWeight;
            orbitTarget.addScaledVector(tmpDelta.normalize(), pull * 0.9);
            bf.flapBoost = Math.max(bf.flapBoost, pull * 0.45);
          }
        }

        if (!bf.seeded || reducedMotion) {
          bf.pos.copy(orbitTarget);
          bf.vel.set(0, 0, 0);
          bf.seeded = true;
        } else {
          // Smooth spring back to orbit + velocity damping so scatter bursts feel airy and elastic!
          tmpDelta.copy(orbitTarget).sub(bf.pos);
          bf.vel.addScaledVector(tmpDelta, 4.2 * safeDt);
          bf.vel.multiplyScalar(damping);
          bf.pos.addScaledVector(bf.vel, safeDt);
        }

        // Look ahead along actual velocity (with orbit tangent fallback)
        const speedSq = bf.vel.lengthSq();
        if (!reducedMotion && speedSq > 0.18) {
          tmpDir.copy(bf.pos).add(bf.vel);
        } else {
          const tNext = t + 0.08 * bf.dir;
          tmpDir.set(
            Math.cos(tNext) * bf.radiusX,
            bf.baseY + Math.sin(tNext * 2.0 + bf.phase) * bf.ampY,
            Math.sin(tNext) * bf.radiusZ
          );
        }

        bf.group.position.copy(bf.pos);
        bf.group.lookAt(tmpDir);
        // Tilt slightly so broad glowing wings catch camera & dramatic angles!
        bf.group.rotateX(Math.PI * 0.34);
        bf.group.rotateZ(Math.sin(t * 2.0) * 0.25);

        // Elastic wing flapping with reactive speed boost when startled or curious
        if (!reducedMotion) {
          bf.flapBoost *= Math.pow(0.18, safeDt);
          bf.flapPhase += safeDt * bf.flapSpeed * (1 + bf.flapBoost * 1.15);
        }
        const ft = reducedMotion ? 0.6 + bf.phase * 2.1 : bf.flapPhase;
        const amp = 0.88 + Math.min(0.22, bf.flapBoost * 0.16);
        const foreAngle = Math.sin(ft) * amp + 0.14;
        const hindAngle = Math.sin(ft - 0.38) * (amp * 0.91) + 0.12;
        bf.leftFore.rotation.y = foreAngle;
        bf.rightFore.rotation.y = -foreAngle;
        bf.leftHind.rotation.y = hindAngle;
        bf.rightHind.rotation.y = -hindAngle;
      }
    }

    return {
      group,
      butterflies,
      update,
      setVisible,
      setTarget,
      clearTarget,
      scatter,
      flutter
    };
  }

  global.ButterflyFactory = { createButterflyFlock };
})(window);

