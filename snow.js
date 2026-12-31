/* ==========================================================================
   Tor jonno ful enechi — Reactive 3D Hexagonal Snowfall
   - Procedural 6-fold stellar-dendrite / sectored-plate crystal textures
     matching the uploaded snowflake macro photo (central hex core, spine
     ridges, ±60° side plates, crisp faceted ice-blue/white highlights)
   - Rotates with flowers in local coordinates, builds snow load per head,
     subtly droops under weight, and automatically sheds snow when overloaded
   ========================================================================== */
(function (global) {
  'use strict';

  const THREE = global.THREE;

  function drawFacetedArm(ctx, len, wBase, detailed) {
    // Crisp faceted stellar-plate arm with clear gaps between arms so ASCII renders all 6 points!
    const tipY = -len;

    ctx.beginPath();
    ctx.moveTo(-wBase * 0.34, -len * 0.14);
    ctx.lineTo(-wBase * 0.42, -len * 0.40);
    if (detailed) {
      // Clear ±60° side branches matching the macro snowflake photo
      ctx.lineTo(-wBase * 1.48, -len * 0.46);
      ctx.lineTo(-wBase * 1.88, -len * 0.62);
      ctx.lineTo(-wBase * 1.42, -len * 0.72);
      ctx.lineTo(-wBase * 0.62, -len * 0.56);
      // Distinct gap before upper shoulder plate
      ctx.lineTo(-wBase * 0.50, -len * 0.70);
      ctx.lineTo(-wBase * 1.05, -len * 0.78);
      ctx.lineTo(-wBase * 0.64, -len * 0.88);
    } else {
      ctx.lineTo(-wBase * 1.25, -len * 0.60);
      ctx.lineTo(-wBase * 0.84, -len * 0.76);
    }
    ctx.lineTo(-wBase * 0.28, -len * 0.94);
    ctx.lineTo(0, tipY);
    ctx.lineTo(wBase * 0.28, -len * 0.94);
    if (detailed) {
      ctx.lineTo(wBase * 0.64, -len * 0.88);
      ctx.lineTo(wBase * 1.05, -len * 0.78);
      ctx.lineTo(wBase * 0.50, -len * 0.70);
      ctx.lineTo(wBase * 0.62, -len * 0.56);
      ctx.lineTo(wBase * 1.42, -len * 0.72);
      ctx.lineTo(wBase * 1.88, -len * 0.62);
      ctx.lineTo(wBase * 1.48, -len * 0.46);
    } else {
      ctx.lineTo(wBase * 0.84, -len * 0.76);
      ctx.lineTo(wBase * 1.25, -len * 0.60);
    }
    ctx.lineTo(wBase * 0.42, -len * 0.40);
    ctx.lineTo(wBase * 0.34, -len * 0.14);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -len * 0.08, 0, tipY);
    grad.addColorStop(0, 'rgba(130, 198, 240, 0.76)');
    grad.addColorStop(0.55, 'rgba(170, 224, 255, 0.86)');
    grad.addColorStop(1, 'rgba(244, 252, 255, 0.98)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = detailed ? 2.6 : 3.0;
    ctx.strokeStyle = 'rgba(236, 248, 255, 0.95)';
    ctx.stroke();

    if (detailed) {
      ctx.save();
      ctx.strokeStyle = 'rgba(92, 162, 220, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-wBase * 0.18, -len * 0.24);
      ctx.lineTo(-wBase * 1.50, -len * 0.60);
      ctx.moveTo(wBase * 0.18, -len * 0.24);
      ctx.lineTo(wBase * 1.50, -len * 0.60);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.12);
      ctx.lineTo(0, -len * 0.96);
      ctx.moveTo(-wBase * 0.14, -len * 0.34);
      ctx.lineTo(-wBase * 1.62, -len * 0.63);
      ctx.moveTo(wBase * 0.14, -len * 0.34);
      ctx.lineTo(wBase * 1.62, -len * 0.63);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(0, -len * 0.12);
    ctx.lineTo(-wBase * 0.14, -len * 0.45);
    ctx.lineTo(0, -len * 0.94);
    ctx.lineTo(wBase * 0.14, -len * 0.45);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.fill();
  }

  function createSnowflakeTexture(detailed) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size * 0.5;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(c, c);

    // Keep background crisp black so ASCII preserves sharp dark gaps between all 6 crystal arms
    const halo = ctx.createRadialGradient(0, 0, size * 0.03, 0, 0, size * 0.26);
    halo.addColorStop(0, 'rgba(190, 232, 255, 0.16)');
    halo.addColorStop(1, 'rgba(160, 220, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // Inner translucent hexagonal core plate (just like the macro photo)
    const hexR = detailed ? 24 : 22;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * hexR;
      const py = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(222, 244, 255, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();

    // 6-fold symmetrical faceted stellar-plate arms
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2);
      drawFacetedArm(ctx, detailed ? 116 : 106, detailed ? 15 : 17, detailed);
      ctx.restore();
    }

    // Center crystal pin dot
    ctx.beginPath();
    ctx.arc(0, 0, detailed ? 5.5 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 1)';
    ctx.fill();

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function createSnowSystem(scene) {
    const isMobile = (global.innerWidth || 1024) < 600;
    const count = isMobile ? 185 : 290;

    const group = new THREE.Group();
    scene.add(group);

    const geo = new THREE.PlaneGeometry(1, 1);
    const texDendrite = createSnowflakeTexture(true);
    const texPlate = createSnowflakeTexture(false);

    // Calm, non-noisy two-layer contrast: soft dim background dust + delicate crisp hero crystals
    const matDendrite = new THREE.MeshBasicMaterial({
      map: texDendrite,
      color: 0xe6f6ff,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const matPlate = new THREE.MeshBasicMaterial({
      map: texPlate,
      color: 0xb5dfff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    // Pooled powdery snow impact puffs emitted when flakes land on or drop off flowers
    const puffGeo = new THREE.PlaneGeometry(0.065, 0.065);
    const puffMat = new THREE.MeshBasicMaterial({
      map: texPlate,
      color: 0xeaf8ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const puffs = [];
    for (let i = 0; i < 28; i++) {
      const pm = new THREE.Mesh(puffGeo, puffMat);
      pm.visible = false;
      group.add(pm);
      puffs.push({ mesh: pm, active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
    }
    let puffCursor = 0;

    function spawnPuff(x, y, z, n, speed) {
      for (let k = 0; k < n; k++) {
        const pf = puffs[puffCursor];
        puffCursor = (puffCursor + 1) % puffs.length;
        const a = Math.random() * Math.PI * 2;
        const spd = (speed || 0.55) * (0.45 + Math.random() * 0.75);
        pf.active = true;
        pf.x = x;
        pf.y = y;
        pf.z = z;
        pf.vx = Math.cos(a) * spd;
        pf.vy = 0.25 + Math.random() * 0.45;
        pf.vz = Math.sin(a) * spd;
        pf.maxLife = 0.35 + Math.random() * 0.25;
        pf.life = pf.maxLife;
        pf.mesh.position.set(x, y, z);
        pf.mesh.scale.setScalar(1.0);
        pf.mesh.visible = visible;
      }
    }

    const flakes = [];
    const _worldPos = new THREE.Vector3();
    const _localPos = new THREE.Vector3();
    const _zoneWorld = new THREE.Vector3();
    const _rootQuat = new THREE.Quaternion();
    const _localQuat = new THREE.Quaternion();
    const _euler = new THREE.Euler();

    let zones = [];
    let flowerRoot = null;
    let visible = true;
    let shakeCooldown = 0;
    let shedEvents = 0;
    let impactEvents = 0;
    let tiltX = 0;
    let tiltVelX = 0;
    let tiltZ = 0;
    let tiltVelZ = 0;
    let halfW = isMobile ? 3.8 : 7.8;
    let halfH = isMobile ? 6.2 : 4.4;

    function setBounds(w, h) {
      if (Number.isFinite(w) && w > 1.5) halfW = w;
      if (Number.isFinite(h) && h > 1.5) halfH = h;
    }

    function resetFlake(f, spreadY) {
      f.state = 'fall';
      f.zoneIdx = -1;
      const topY = halfH + 0.6;
      const botY = -halfH - 0.6;
      f.prevY = spreadY
        ? (botY + Math.random() * (topY - botY))
        : (topY + Math.random() * 2.2);
      const isHeroCrystal = f.isDetailed;
      // Uniform full-screen snowfall across the entire viewport width and depth
      f.x = (Math.random() - 0.5) * halfW * 2.0;
      f.y = f.prevY;
      f.z = (Math.random() - 0.5) * 6.2;
      f.vx = (Math.random() - 0.5) * 0.12;
      f.vy = -(isHeroCrystal ? (0.40 + Math.random() * 0.25) : (0.30 + Math.random() * 0.22));
      f.vz = (Math.random() - 0.5) * 0.08;
      f.spinZ = (Math.random() - 0.5) * (isHeroCrystal ? 0.68 : 1.0);
      f.spinX = (Math.random() - 0.5) * 0.5;
      f.rotX = Math.random() * Math.PI * 2;
      f.rotY = Math.random() * Math.PI * 2;
      f.rotZ = Math.random() * Math.PI * 2;
      f.swayPhase = Math.random() * Math.PI * 2;
      f.swayFreq = 0.55 + Math.random() * 0.55;
      f.swayAmp = 0.08 + Math.random() * 0.14;
      // Very small delicate snowflakes — quiet soft dust + crisp mini 6-fold crystals
      f.baseScale = isHeroCrystal
        ? (0.13 + Math.random() * 0.055)
        : (0.055 + Math.random() * 0.04);
      f.mesh.position.set(f.x, f.y, f.z);
      f.mesh.scale.setScalar(f.baseScale);
      f.mesh.rotation.set(Math.sin(f.rotX) * 0.22, Math.sin(f.rotY) * 0.24, f.rotZ);
      f.mesh.visible = visible;
    }

    for (let i = 0; i < count; i++) {
      // ~28% crisp 6-fold hero crystals, ~72% calm delicate soft background flakes (high density, low noise)
      const isDetailed = i % 7 < 2;
      const mesh = new THREE.Mesh(geo, isDetailed ? matDendrite : matPlate);
      group.add(mesh);
      const f = {
        mesh,
        isDetailed,
        state: 'fall',
        zoneIdx: -1,
        lx: 0, ly: 0, lz: 0,
        lRotX: 0, lRotY: 0, lRotZ: 0,
        x: 0, y: 0, z: 0, prevY: 0,
        vx: 0, vy: 0, vz: 0,
        spinX: 0, spinZ: 0,
        rotX: 0, rotY: 0, rotZ: 0,
        swayPhase: 0, swayFreq: 1, swayAmp: 0.2,
        baseScale: 0.2
      };
      resetFlake(f, true);
      flakes.push(f);
    }

    function setZones(rawZones, rootObj) {
      // Clear any settled flakes when switching flowers so snow never floats mid-air
      for (let i = 0; i < flakes.length; i++) {
        if (flakes[i].state === 'settled') {
          resetFlake(flakes[i], true);
        }
      }
      flowerRoot = rootObj || null;
      zones = (Array.isArray(rawZones) ? rawZones : []).map((z) => ({
        x: z.x || 0,
        y: z.y || 0,
        z: z.z || 0,
        radius: z.radius || 0.72,
        capacity: z.capacity || 6,
        count: 0,
        sag: 0,
        sagVel: 0,
        shake: 0,
        shakeVel: 0,
        worldX: 0,
        worldY: 0,
        worldZ: 0
      }));
      tiltX = 0; tiltVelX = 0;
      tiltZ = 0; tiltVelZ = 0;
    }

    function shedZone(idx, impulseScale) {
      const z = zones[idx];
      if (!z) return;
      const imp = impulseScale || 1.0;
      z.count = 0;
      shedEvents++;
      // Snappy spring rebound + lateral shiver shake as the flower drops its snow load
      z.sagVel -= 1.85 * imp;
      z.shakeVel += (Math.random() > 0.5 ? 1 : -1) * 3.8 * imp;
      tiltVelZ += (z.x > 0 ? 1 : -1) * 0.45 * imp;
      tiltVelX += (z.z > 0 ? -1 : 1) * 0.35 * imp;
      spawnPuff(z.worldX, z.worldY + 0.14, z.worldZ, 6, 0.85 * imp);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.state !== 'settled' || f.zoneIdx !== idx) continue;
        // Release straight from its current world position with radial spill off the petals
        f.mesh.getWorldPosition(_worldPos);
        const dx = _worldPos.x - z.worldX;
        const dz = _worldPos.z - z.worldZ;
        const d = Math.hypot(dx, dz) || 0.08;
        const out = (0.35 + Math.random() * 0.65) * imp;
        f.state = 'drop';
        f.zoneIdx = -1;
        f.x = _worldPos.x;
        f.y = _worldPos.y;
        f.z = _worldPos.z;
        f.vx = (dx / d) * out + (Math.random() - 0.5) * 0.25;
        f.vy = -(0.55 + Math.random() * 0.7) * imp;
        f.vz = (dz / d) * out + (Math.random() - 0.5) * 0.25;
        f.spinZ = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 2.4);
        f.spinX = (Math.random() - 0.5) * 3.0;
      }
    }

    function shakeAll() {
      if (shakeCooldown > 0) return;
      shakeCooldown = 0.22;
      for (let i = 0; i < zones.length; i++) {
        if (zones[i].count > 0) shedZone(i, 1.35);
      }
    }

    function setVisible(on) {
      visible = Boolean(on);
      group.visible = visible;
    }

    function update(dt, time, reducedMotion, flowerProgress) {
      if (!visible) return { sagOffset: 0, tiltX: 0, tiltZ: 0, shakeOffset: 0, zoneStates: null };
      if (shakeCooldown > 0) shakeCooldown -= dt;

      if (reducedMotion) {
        return { sagOffset: 0, tiltX: 0, tiltZ: 0, shakeOffset: 0, zoneStates: null };
      }

      const canCatch = Boolean(flowerRoot && (flowerProgress === undefined || flowerProgress > 0.42));
      if (flowerRoot) flowerRoot.updateMatrixWorld();

      // Update world positions of all flower snow-catch zones + spring-damper droop & shiver
      let totalSag = 0;
      let totalShake = 0;
      let targetTiltX = 0;
      let targetTiltZ = 0;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (flowerRoot) {
          _zoneWorld.set(z.x, z.y, z.z);
          flowerRoot.localToWorld(_zoneWorld);
          z.worldX = _zoneWorld.x;
          z.worldY = _zoneWorld.y;
          z.worldZ = _zoneWorld.z;
        }
        const loadRatio = z.capacity > 0 ? (z.count / z.capacity) : 0;
        const targetSag = loadRatio * 0.16;
        const sagForce = (targetSag - z.sag) * 24.0 - z.sagVel * 4.8;
        z.sagVel += sagForce * dt;
        z.sag += z.sagVel * dt;

        const shkForce = -z.shake * 56.0 - z.shakeVel * 5.8;
        z.shakeVel += shkForce * dt;
        z.shake += z.shakeVel * dt;

        totalSag += z.sag;
        totalShake += z.shake;
        targetTiltZ -= z.x * loadRatio * 0.045;
        targetTiltX += z.z * loadRatio * 0.045;
      }
      const avgSag = zones.length > 0 ? totalSag / zones.length : 0;
      const avgShake = zones.length > 0 ? totalShake / zones.length : 0;

      tiltVelX += ((targetTiltX - tiltX) * 18.0 - tiltVelX * 4.6) * dt;
      tiltX += tiltVelX * dt;
      tiltVelZ += ((targetTiltZ - tiltZ) * 18.0 - tiltVelZ * 4.6) * dt;
      tiltZ += tiltVelZ * dt;

      // Update powdery impact sparkles
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        if (!pf.active) continue;
        pf.life -= dt;
        if (pf.life <= 0) {
          pf.active = false;
          pf.mesh.visible = false;
          continue;
        }
        pf.vy -= 1.8 * dt;
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.z += pf.vz * dt;
        pf.mesh.position.set(pf.x, pf.y, pf.z);
        const s = (pf.life / pf.maxLife) * 1.15;
        pf.mesh.scale.setScalar(Math.max(0.05, s));
      }

      // Update every snowflake
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (f.state === 'settled') {
          const z = zones[f.zoneIdx];
          if (!z || !flowerRoot) {
            resetFlake(f, false);
            continue;
          }
          // Ride right on top of the rotating flower petals in true 3D world space!
          _worldPos.set(f.lx, f.ly, f.lz);
          flowerRoot.localToWorld(_worldPos);
          flowerRoot.getWorldQuaternion(_rootQuat);
          _euler.set(f.lRotX, f.lRotY, f.lRotZ);
          _localQuat.setFromEuler(_euler);
          f.mesh.position.copy(_worldPos);
          f.mesh.quaternion.copy(_rootQuat).multiply(_localQuat);
          f.mesh.scale.setScalar(f.baseScale * 0.94);
          continue;
        }

        if (f.state === 'drop') {
          // Avalanche / shed snow accelerates downward with faster tumble spin
          f.vy -= 3.4 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.z += f.vz * dt;
          f.vx *= Math.pow(0.96, dt * 60);
          f.vz *= Math.pow(0.96, dt * 60);
          f.rotX += f.spinX * dt;
          f.rotZ += f.spinZ * dt;
          f.mesh.position.set(f.x, f.y, f.z);
          f.mesh.rotation.set(f.rotX, f.rotY, f.rotZ);
          if (f.y < -halfH - 0.9) resetFlake(f, false);
          continue;
        }

        // Normal falling drift with gentle sinusoidal breeze sway
        f.prevY = f.y;
        const sway = Math.sin(time * f.swayFreq + f.swayPhase) * f.swayAmp;
        f.x += (f.vx + sway) * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        f.rotX += f.spinX * dt;
        f.rotZ += f.spinZ * dt;

        // Check collision against flower head snow zones
        let landed = false;
        if (canCatch && zones.length > 0) {
          for (let zi = 0; zi < zones.length; zi++) {
            const z = zones[zi];
            const dx = f.x - z.worldX;
            const dz = f.z - z.worldZ;
            const distSq = dx * dx + dz * dz;
            const r = z.radius * 0.92;
            const capY = z.worldY + 0.08 + Math.min(0.24, z.count * 0.025);
            if (distSq < r * r && f.prevY >= capY - 0.14 && f.y <= capY + 0.06) {
              // Convert exact landing spot into flower's local rotating coordinates
              _localPos.set(f.x, capY, f.z);
              flowerRoot.worldToLocal(_localPos);
              f.state = 'settled';
              f.zoneIdx = zi;
              f.lx = _localPos.x;
              f.ly = _localPos.y;
              f.lz = _localPos.z;
              // Gently tilted flat atop petals so the 6-fold crystal rests naturally
              f.lRotX = -1.15 + (Math.random() - 0.5) * 0.55;
              f.lRotY = (Math.random() - 0.5) * 0.6;
              f.lRotZ = Math.random() * Math.PI * 2;
              z.count++;
              impactEvents++;
              landed = true;

              // Visible flower catch reaction: crisp micro-nod, directional tilt, and powdery ice puff!
              z.sagVel += 0.42;
              z.shakeVel += (f.x >= z.worldX ? 1 : -1) * 0.65;
              tiltVelZ -= (f.x - z.worldX) * 0.08;
              tiltVelX += (f.z - z.worldZ) * 0.08;
              spawnPuff(f.x, capY + 0.02, f.z, 2, 0.42);

              // Too much snow accumulated above this flower? Drop it automatically!
              if (z.count >= z.capacity) {
                shedZone(zi, 1.0);
              }
              break;
            }
          }
        }

        if (!landed) {
          f.mesh.position.set(f.x, f.y, f.z);
          // Keep falling flakes mostly facing camera with gentle 3D sway so all 6 crystal arms stay crisp in ASCII
          f.mesh.rotation.set(Math.sin(f.rotX) * 0.22, Math.sin(f.rotY) * 0.24, f.rotZ);
          if (f.y < -halfH - 0.9 || Math.abs(f.x) > halfW + 1.2) resetFlake(f, false);
        }
      }

      return {
        sagOffset: avgSag,
        tiltX,
        tiltZ,
        shakeOffset: avgShake,
        zoneStates: zones
      };
    }

    function getStats() {
      let settled = 0;
      let dropping = 0;
      for (let i = 0; i < flakes.length; i++) {
        if (flakes[i].state === 'settled') settled++;
        else if (flakes[i].state === 'drop') dropping++;
      }
      return { total: flakes.length, settled, dropping, shedEvents, impactEvents, zones: zones.length };
    }

    return {
      group,
      setBounds,
      setZones,
      shakeAll,
      setVisible,
      update,
      getStats
    };
  }

  global.SnowFactory = { createSnowSystem };
})(window);
