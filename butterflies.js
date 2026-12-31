/* ==========================================================================
   Tor jonno ful enechi — 3D Glowing Neon Morpho & Magenta Butterflies
   Inspired by viral cyber-neon butterflies: sweeping pointed wings,
   white-hot glowing cores, stardust trails & realistic 3D elastic flapping
   ========================================================================== */
(function (global) {
  'use strict';

  const THREE = global.THREE;

  function createWingGeo(isForewing, side, palette) {
    const uSegs = 12;
    const vSegs = 14;
    const cCore = new THREE.Color(0xffffff);
    const cMid = new THREE.Color(palette.mid);
    const cEdge = new THREE.Color(palette.edge);
    const cTip = new THREE.Color(palette.tip);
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
          // Tall dramatic sweeping pointed forewing (matches reference silhouette!)
          const span = Math.pow(v, 0.88) * 1.18;
          const leadY = 0.08 + Math.pow(v, 0.78) * 0.92 - Math.pow(v, 3.2) * 0.14;
          const trailY = -0.14 - Math.sin(v * Math.PI * 0.88) * 0.36 + v * 0.42;
          const localY = trailY + (leadY - trailY) * Math.pow(u, 0.82);
          const curve = Math.sin(v * Math.PI) * 0.09 + Math.sin(u * Math.PI) * 0.04;
          x = side * span * (0.35 + 0.65 * Math.sqrt(Math.max(0.02, u * 0.85 + 0.15)));
          y = localY;
          z = -curve * 0.6;
        } else {
          // Graceful smaller rounded/slightly scalloped hindwing
          const span = Math.pow(v, 0.82) * 0.78;
          const leadY = -0.02 - v * 0.06;
          const trailY = -0.18 - Math.sin(v * Math.PI * 0.92) * 0.64;
          const scallop = Math.sin(u * Math.PI * 3.0) * 0.03 * v;
          x = side * (span + scallop);
          y = trailY + (leadY - trailY) * u - v * 0.16;
          z = -Math.sin(v * Math.PI) * 0.06;
        }

        pos.push(x, y, z);

        // Radiant wing coloring: white-hot core -> vivid neon membrane -> glowing rim & subtle veins
        const dist = Math.hypot(x, y * 0.72);
        const vein = Math.pow(Math.abs(Math.sin((u * 4.5 - v * 1.1) * Math.PI)), 10) * 0.18;
        const rim = (v > 0.86 || u > 0.9 || u < 0.08) ? 0.36 : 0;

        if (dist < 0.34) {
          tmp.copy(cCore).lerp(cMid, dist / 0.34);
        } else if (dist < 0.92) {
          tmp.copy(cMid).lerp(cEdge, (dist - 0.34) / 0.58);
        } else {
          tmp.copy(cEdge).lerp(cTip, Math.min(1, (dist - 0.92) / 0.45));
        }
        // Subtle inner bright wing hotspot matching the glowing reference video!
        if (dist < 0.42 && u > 0.18 && u < 0.62) {
          tmp.lerp(cCore, (1 - dist / 0.42) * 0.75);
        }
        tmp.offsetHSL(0, 0, Math.min(0.45, vein + rim));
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

  const WING_THEMES = {
    magenta: {
      mid: 0xff289a,
      edge: 0xff82d6,
      tip: 0xffe6f7,
      emissive: 0xb80e6c
    },
    cyan: {
      mid: 0x00bfff,
      edge: 0x4df9ff,
      tip: 0xe6ffff,
      emissive: 0x0668b8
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
    const themeKey = WING_THEMES[opts.theme] ? opts.theme : 'cyan';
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
      // Hero pair (accentuate the flowers)
      { theme: 'cyan', scale: 0.36, radiusX: 2.35, radiusZ: 2.15, baseY: 0.85, ampY: 0.46, speed: 0.44, flapSpeed: 9.4, phase: 0.4, dir: 1 },
      { theme: 'magenta', scale: 0.34, radiusX: 2.45, radiusZ: 2.25, baseY: 0.35, ampY: 0.52, speed: 0.38, flapSpeed: 8.6, phase: 3.3, dir: -1 },
      // Mid-ring delicate orbiters
      { theme: 'magenta', scale: 0.27, radiusX: 2.85, radiusZ: 2.5, baseY: 1.48, ampY: 0.36, speed: 0.5, flapSpeed: 10.8, phase: 1.7, dir: 1 },
      { theme: 'cyan', scale: 0.28, radiusX: 2.75, radiusZ: 2.55, baseY: -0.45, ampY: 0.4, speed: 0.42, flapSpeed: 10.0, phase: 4.8, dir: -1 },
      { theme: 'cyan', scale: 0.24, radiusX: 3.1, radiusZ: 2.8, baseY: 1.05, ampY: 0.48, speed: 0.58, flapSpeed: 11.6, phase: 2.4, dir: -1 },
      { theme: 'magenta', scale: 0.25, radiusX: 2.95, radiusZ: 2.65, baseY: -0.1, ampY: 0.44, speed: 0.46, flapSpeed: 10.2, phase: 5.5, dir: 1 },
      // Extra lush swarm across varied altitudes, speeds, and radii
      { theme: 'cyan', scale: 0.26, radiusX: 2.6, radiusZ: 2.4, baseY: 1.82, ampY: 0.34, speed: 0.52, flapSpeed: 11.2, phase: 0.9, dir: -1 },
      { theme: 'magenta', scale: 0.22, radiusX: 3.25, radiusZ: 2.95, baseY: 0.65, ampY: 0.56, speed: 0.35, flapSpeed: 9.8, phase: 2.8, dir: 1 },
      { theme: 'cyan', scale: 0.21, radiusX: 3.35, radiusZ: 3.05, baseY: -0.82, ampY: 0.42, speed: 0.48, flapSpeed: 12.1, phase: 1.2, dir: 1 },
      { theme: 'magenta', scale: 0.23, radiusX: 2.55, radiusZ: 2.9, baseY: 1.28, ampY: 0.5, speed: 0.62, flapSpeed: 11.8, phase: 4.1, dir: -1 },
      { theme: 'cyan', scale: 0.25, radiusX: 3.0, radiusZ: 2.35, baseY: -0.25, ampY: 0.58, speed: 0.41, flapSpeed: 10.6, phase: 5.1, dir: 1 },
      { theme: 'magenta', scale: 0.2, radiusX: 3.45, radiusZ: 3.15, baseY: 1.56, ampY: 0.44, speed: 0.54, flapSpeed: 12.4, phase: 3.9, dir: -1 },
      { theme: 'cyan', scale: 0.22, radiusX: 2.25, radiusZ: 2.85, baseY: -1.05, ampY: 0.38, speed: 0.46, flapSpeed: 11.0, phase: 2.0, dir: -1 },
      { theme: 'magenta', scale: 0.27, radiusX: 3.15, radiusZ: 2.75, baseY: 0.18, ampY: 0.46, speed: 0.39, flapSpeed: 9.2, phase: 0.1, dir: 1 }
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

