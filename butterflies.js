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
      emissive: 0xb80e6c,
      hudColor: 'rgba(255, 110, 198, 0.85)',
      boxColor: 'rgba(255, 68, 128, 0.72)'
    },
    cyan: {
      mid: 0x00bfff,
      edge: 0x4df9ff,
      tip: 0xe6ffff,
      emissive: 0x0668b8,
      hudColor: 'rgba(104, 240, 255, 0.85)',
      boxColor: 'rgba(255, 78, 108, 0.72)'
    }
  };

  function createSingleButterfly(opts) {
    const theme = WING_THEMES[opts.theme] || WING_THEMES.cyan;
    const root = new THREE.Group();

    // Glowing wing membrane material (double-sided, radiant self-lit)
    const wingMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });

    const leftFore = new THREE.Group();
    const rightFore = new THREE.Group();
    const leftHind = new THREE.Group();
    const rightHind = new THREE.Group();

    leftFore.add(new THREE.Mesh(createWingGeo(true, -1, theme), wingMat));
    rightFore.add(new THREE.Mesh(createWingGeo(true, 1, theme), wingMat));
    leftHind.add(new THREE.Mesh(createWingGeo(false, -1, theme), wingMat));
    rightHind.add(new THREE.Mesh(createWingGeo(false, 1, theme), wingMat));

    leftHind.position.set(0, -0.06, -0.02);
    rightHind.position.set(0, -0.06, -0.02);

    // Radiant white-hot thorax core + slender glowing abdomen + antennae
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0xfff8ff });
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
    thorax.scale.set(0.7, 1.55, 0.7);
    const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.018, 0.42, 7), bodyMat);
    abdomen.position.y = -0.34;

    [-1, 1].forEach((side) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.36, 5), bodyMat);
      ant.position.set(side * 0.1, 0.32, 0.04);
      ant.rotation.z = -side * 0.34;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), bodyMat);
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
      tracked: Boolean(opts.tracked),
      trail: [] // world positions for sparkling stardust & dashed HUD curve
    };
  }

  function createButterflyFlock(scene) {
    const group = new THREE.Group();
    const specs = [
      // Hero pair (scaled down ~35% so they feel delicate and accentuate the flowers!)
      { theme: 'cyan', scale: 0.36, radiusX: 2.35, radiusZ: 2.15, baseY: 0.85, ampY: 0.46, speed: 0.44, flapSpeed: 9.4, phase: 0.4, dir: 1, tracked: true },
      { theme: 'magenta', scale: 0.34, radiusX: 2.45, radiusZ: 2.25, baseY: 0.35, ampY: 0.52, speed: 0.38, flapSpeed: 8.6, phase: 3.3, dir: -1, tracked: true },
      // Supporting delicate orbiters around the flowers
      { theme: 'magenta', scale: 0.26, radiusX: 2.85, radiusZ: 2.5, baseY: 1.48, ampY: 0.36, speed: 0.5, flapSpeed: 10.8, phase: 1.7, dir: 1, tracked: false },
      { theme: 'cyan', scale: 0.28, radiusX: 2.75, radiusZ: 2.55, baseY: -0.45, ampY: 0.4, speed: 0.42, flapSpeed: 10.0, phase: 4.8, dir: -1, tracked: false },
      { theme: 'cyan', scale: 0.23, radiusX: 3.1, radiusZ: 2.8, baseY: 1.05, ampY: 0.48, speed: 0.58, flapSpeed: 11.6, phase: 2.4, dir: -1, tracked: false },
      { theme: 'magenta', scale: 0.24, radiusX: 2.95, radiusZ: 2.65, baseY: -0.1, ampY: 0.44, speed: 0.46, flapSpeed: 10.2, phase: 5.5, dir: 1, tracked: false }
    ];

    const butterflies = specs.map((sp) => {
      const bf = createSingleButterfly(sp);
      group.add(bf.group);
      return bf;
    });

    scene.add(group);

    function setVisible(on) {
      group.visible = Boolean(on);
      if (!group.visible) {
        for (let i = 0; i < butterflies.length; i++) {
          butterflies[i].trail.length = 0;
        }
      }
    }

    function update(dt, time, reducedMotion) {
      if (!group.visible) return;

      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        const t = (reducedMotion ? 0 : time * bf.speed * bf.dir) + bf.phase;
        const x = Math.cos(t) * bf.radiusX;
        const z = Math.sin(t) * bf.radiusZ;
        const y = bf.baseY + Math.sin(t * 2.0 + bf.phase) * bf.ampY;

        // Tangent look-ahead so butterfly banks smoothly along its 3D orbit!
        const tNext = t + 0.08 * bf.dir;
        const nx = Math.cos(tNext) * bf.radiusX;
        const nz = Math.sin(tNext) * bf.radiusZ;
        const ny = bf.baseY + Math.sin(tNext * 2.0 + bf.phase) * bf.ampY;

        bf.group.position.set(x, y, z);
        bf.group.lookAt(nx, ny, nz);
        // Tilt slightly so broad glowing wings catch camera & dramatic angles!
        bf.group.rotateX(Math.PI * 0.34);
        bf.group.rotateZ(Math.sin(t * 2.0) * 0.25);

        // Elastic wing flapping with slight fore/hind phase offset
        const ft = (reducedMotion ? 0.6 : time * bf.flapSpeed) + bf.phase * 2.1;
        const foreAngle = Math.sin(ft) * 0.88 + 0.14;
        const hindAngle = Math.sin(ft - 0.38) * 0.8 + 0.12;
        bf.leftFore.rotation.y = foreAngle;
        bf.rightFore.rotation.y = -foreAngle;
        bf.leftHind.rotation.y = hindAngle;
        bf.rightHind.rotation.y = -hindAngle;

        if (bf.tracked && !reducedMotion) {
          if (bf.trail.length >= 28) {
            const reused = bf.trail.shift();
            reused.set(x, y, z);
            bf.trail.push(reused);
          } else {
            bf.trail.push(new THREE.Vector3(x, y, z));
          }
        }
      }
    }

    return {
      group,
      butterflies,
      update,
      setVisible
    };
  }

  global.ButterflyFactory = { createButterflyFlock };
})(window);

