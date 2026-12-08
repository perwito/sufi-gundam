import * as THREE from 'three';
import { createRng } from '../materials.js';

function createFloatingLabelSprite(text, accentHex = '#38F2FF') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(12, 16, 26, 0.84)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;

  const x = 18;
  const y = 14;
  const w = canvas.width - 36;
  const h = canvas.height - 28;
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 32px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.22, 0.27, 1);
  return sprite;
}

/**
 * B1_TECTONICS: Animated 3D B-roll of grinding continental plates over glowing magma + seismic waves
 */
export function createTectonicsBRoll() {
  const group = new THREE.Group();
  group.name = 'B1_TectonicsBRoll';

  // Glowing molten magma mantle bed
  const magmaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 16.0 + uTime * 1.6) * cos(vUv.y * 12.0 - uTime * 1.1);
        float w2 = sin((vUv.x + vUv.y) * 24.0 - uTime * 2.2);
        float heat = 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4);
        vec3 darkRock = vec3(0.28, 0.05, 0.02);
        vec3 orangeLava = vec3(0.98, 0.35, 0.04);
        vec3 brightGold = vec3(1.0, 0.82, 0.28);
        vec3 col = mix(darkRock, orangeLava, smoothstep(0.2, 0.68, heat));
        col = mix(col, brightGold, smoothstep(0.68, 0.96, heat));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const magmaBed = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), magmaMat);
  magmaBed.rotation.x = -Math.PI / 2;
  magmaBed.position.y = -0.35;
  group.add(magmaBed);

  // Two displaced continental crust slabs
  const rng = createRng(707);
  function buildCrustSlab(width, depth, height, colorHex) {
    const geo = new THREE.BoxGeometry(width, height, depth, 14, 4, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y > height * 0.3) {
        const ridge = Math.sin(x * 4.5 + z * 3.2) * 0.08 + (rng() - 0.5) * 0.035;
        pos.setY(i, y + ridge);
      }
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.86,
      metalness: 0.08,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const leftPlate = buildCrustSlab(1.15, 1.75, 0.34, 0x7c6248);
  leftPlate.position.set(-0.62, 0.02, 0);
  group.add(leftPlate);

  const rightPlate = buildCrustSlab(1.15, 1.75, 0.34, 0x9b7954);
  rightPlate.position.set(0.62, 0.02, 0);
  group.add(rightPlate);

  // Glowing fault-line magma fissure strip
  const fissure = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.22, 1.8),
    new THREE.MeshStandardMaterial({
      color: 0xff6a00,
      emissive: 0xff5500,
      emissiveIntensity: 2.2,
    })
  );
  fissure.position.set(0, -0.05, 0);
  group.add(fissure);

  // Concentric seismic shockwave rings
  const shockRings = [];
  for (let i = 0; i < 4; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38f2ff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.31, 40), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.26;
    group.add(ring);
    shockRings.push({ ring, mat: ringMat, phase: i * 0.25 });
  }

  // Rising glowing fracture sparks
  const sparkCount = 48;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkSeeds = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkSeeds.push({
      x: (rng() - 0.5) * 0.24,
      z: (rng() - 0.5) * 1.4,
      speed: 0.5 + rng() * 0.9,
      phase: rng(),
    });
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({ color: 0xffaa33, size: 0.06, transparent: true, opacity: 0.9 })
  );
  group.add(sparks);

  // Floating Educational Callout Labels
  const labelPlates = createFloatingLabelSprite('TECTONIC PLATES', '#FF8833');
  labelPlates.position.set(-0.42, 0.85, 0.3);
  group.add(labelPlates);

  const labelWaves = createFloatingLabelSprite('SEISMIC WAVES', '#38F2FF');
  labelWaves.position.set(0.38, 1.32, -0.1);
  group.add(labelWaves);

  function update(t) {
    magmaMat.uniforms.uTime.value = t;

    // Grinding stress & snap motion
    const cycle = (t * 0.45) % 1.0;
    const snap = cycle < 0.72 ? cycle * 0.14 : (1.0 - (cycle - 0.72) / 0.28) * 0.1;
    const microQuake = cycle > 0.72 ? Math.sin(t * 48.0) * 0.02 : 0;

    leftPlate.position.z = -snap + microQuake;
    leftPlate.position.x = -0.60 + microQuake * 0.5;
    rightPlate.position.z = snap - microQuake;
    rightPlate.position.x = 0.60 - microQuake * 0.5;

    shockRings.forEach((sr) => {
      const p = (t * 0.65 + sr.phase) % 1.0;
      const scale = 0.4 + p * 4.5;
      sr.ring.scale.setScalar(scale);
      sr.mat.opacity = (1.0 - p) * 0.85;
    });

    const sAttr = sparkGeo.getAttribute('position');
    for (let i = 0; i < sparkCount; i++) {
      const s = sparkSeeds[i];
      const p = (t * s.speed + s.phase) % 1.0;
      sAttr.setXYZ(i, s.x, 0.05 + p * 1.25, s.z);
    }
    sAttr.needsUpdate = true;
  }

  return { group, update };
}

/**
 * B2_OPTICS: Animated 3D B-roll of Rayleigh Scattering (blue scatters sideways, gold passes through)
 */
export function createOpticsBRoll() {
  const group = new THREE.Group();
  group.name = 'B2_OpticsBRoll';

  // Glowing sunlight source sphere on left
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: 0xffdfa0,
      emissiveIntensity: 2.2,
    })
  );
  sunOrb.position.set(-0.92, 1.35, 0);
  group.add(sunOrb);

  // Incoming white sunlight beam
  const whiteBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.78, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
  );
  whiteBeam.rotation.z = Math.PI / 2;
  whiteBeam.position.set(-0.48, 1.35, 0);
  group.add(whiteBeam);

  // Cluster of translucent 3D air molecule spheres in the center
  const rng = createRng(909);
  const airMat = new THREE.MeshPhysicalMaterial({
    color: 0xaadfff,
    emissive: 0x2266aa,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  });
  const molecules = [];
  for (let i = 0; i < 16; i++) {
    const mol = new THREE.Mesh(new THREE.SphereGeometry(0.065 + rng() * 0.035, 16, 12), airMat);
    const base = new THREE.Vector3((rng() - 0.5) * 0.42, 1.35 + (rng() - 0.5) * 0.46, (rng() - 0.5) * 0.42);
    mol.position.copy(base);
    group.add(mol);
    molecules.push({ mesh: mol, base, phase: rng() * Math.PI * 2 });
  }

  // Animated short-wavelength blue scattered photon streams bouncing upward & sideways
  const bluePhotons = [];
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x38b6ff,
    emissive: 0x38b6ff,
    emissiveIntensity: 2.2,
  });
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), blueMat);
    const angle = (i % 2 === 0 ? 1 : -1) * (0.45 + rng() * 0.95);
    group.add(p);
    bluePhotons.push({ mesh: p, angle, phase: i / 18, speed: 0.7 + rng() * 0.4 });
  }

  // Long-wavelength warm golden & crimson beams passing straight through to right
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffb830,
    emissive: 0xffa61a,
    emissiveIntensity: 2.0,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff4d30,
    emissive: 0xff3b20,
    emissiveIntensity: 1.8,
  });

  const longPhotons = [];
  [-0.08, 0.0, 0.08].forEach((yOff, idx) => {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.05, 10),
      idx === 1 ? goldMat : redMat
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0.55, 1.35 + yOff, 0);
    group.add(beam);

    for (let k = 0; k < 4; k++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), idx === 1 ? goldMat : redMat);
      group.add(dot);
      longPhotons.push({ mesh: dot, yOff, phase: k / 4 + idx * 0.15 });
    }
  });

  const labelBlue = createFloatingLabelSprite('BLUE SCATTERS', '#38B6FF');
  labelBlue.position.set(0.0, 2.22, 0);
  group.add(labelBlue);

  const labelGold = createFloatingLabelSprite('GOLD PASSES THROUGH', '#FFB830');
  labelGold.position.set(0.32, 0.75, 0.2);
  group.add(labelGold);

  function update(t) {
    molecules.forEach((m) => {
      m.mesh.position.y = m.base.y + Math.sin(t * 2.1 + m.phase) * 0.04;
      m.mesh.position.x = m.base.x + Math.cos(t * 1.7 + m.phase) * 0.03;
    });

    bluePhotons.forEach((bp) => {
      const p = (t * bp.speed + bp.phase) % 1.0;
      const dist = p * 0.95;
      bp.mesh.position.set(
        Math.cos(bp.angle) * dist * 0.45,
        1.35 + Math.sin(bp.angle) * dist,
        Math.sin(t * 12 + bp.phase * 10) * 0.04
      );
      bp.mesh.scale.setScalar(1.0 - p * 0.45);
    });

    longPhotons.forEach((lp) => {
      const p = (t * 0.85 + lp.phase) % 1.0;
      lp.mesh.position.set(0.05 + p * 1.0, 1.35 + lp.yOff, 0);
    });
  }

  return { group, update };
}

/**
 * B3_ORBIT: Animated 3D B-roll of curved spacetime gravity well, spinning Earth, orbiting Moon & vectors
 */
export function createOrbitBRoll() {
  const group = new THREE.Group();
  group.name = 'B3_OrbitBRoll';

  // Curved spacetime gravity-well wireframe grid (-1/r funnel)
  const gridGeo = new THREE.PlaneGeometry(4.4, 4.4, 34, 34);
  gridGeo.rotateX(-Math.PI / 2);
  const gPos = gridGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const r = Math.hypot(x, z);
    const dip = -0.82 / (r * r + 0.35);
    gPos.setY(i, dip);
  }
  gridGeo.computeVertexNormals();

  const gridMesh = new THREE.Mesh(
    gridGeo,
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    })
  );
  gridMesh.position.y = 0.25;
  group.add(gridMesh);

  // Rotating procedural 3D Earth with cyan atmosphere rim halo
  const earthCanvas = document.createElement('canvas');
  earthCanvas.width = 512;
  earthCanvas.height = 256;
  const eCtx = earthCanvas.getContext('2d');
  eCtx.fillStyle = '#154d8a';
  eCtx.fillRect(0, 0, 512, 256);
  const rng = createRng(313);
  eCtx.fillStyle = '#2d7a47';
  for (let i = 0; i < 42; i++) {
    eCtx.beginPath();
    eCtx.ellipse(rng() * 512, 40 + rng() * 176, 18 + rng() * 44, 12 + rng() * 28, rng() * Math.PI, 0, Math.PI * 2);
    eCtx.fill();
  }
  const earthTex = new THREE.CanvasTexture(earthCanvas);
  earthTex.colorSpace = THREE.SRGBColorSpace;

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 28, 22),
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.55, metalness: 0.08 })
  );
  earth.position.set(0, 0.25, 0);
  group.add(earth);

  const atmoHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0.22, side: THREE.BackSide })
  );
  atmoHalo.position.copy(earth.position);
  group.add(atmoHalo);

  // Orbit ring path
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.012, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.72 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.y = 0.25;
  group.add(orbitRing);

  // Orbiting Moon + Gravity & Velocity 3D Vector Arrows
  const moonPivot = new THREE.Group();
  moonPivot.position.y = 0.25;
  group.add(moonPivot);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9d7d0, roughness: 0.85 })
  );
  moon.position.set(0.96, 0, 0);
  moonPivot.add(moon);

  function buildArrow(colorHex) {
    const arr = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), mat);
    shaft.position.y = 0.17;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 10), mat);
    head.position.y = 0.38;
    arr.add(shaft, head);
    return arr;
  }

  // Gravity arrow pointing inward toward Earth (-X from Moon)
  const gravArrow = buildArrow(0x38f2ff);
  gravArrow.position.set(0.84, 0, 0);
  gravArrow.rotation.z = Math.PI / 2;
  moonPivot.add(gravArrow);

  // Velocity arrow pointing tangentially (-Z from Moon)
  const velArrow = buildArrow(0xffb830);
  velArrow.position.set(0.96, 0, -0.11);
  velArrow.rotation.x = -Math.PI / 2;
  moonPivot.add(velArrow);

  const labelGrav = createFloatingLabelSprite('GRAVITY', '#38F2FF');
  labelGrav.position.set(-0.42, 1.15, 0);
  group.add(labelGrav);

  const labelVel = createFloatingLabelSprite('ORBITAL VELOCITY', '#FFB830');
  labelVel.position.set(0.42, 1.50, 0);
  group.add(labelVel);

  function update(t) {
    earth.rotation.y = t * 0.45;
    moonPivot.rotation.y = t * 0.85;
  }

  return { group, update };
}


/**
 * B_HEART_LIGHT: Skrip 1 (Ikhlas) & Skrip 3 (Tahap Iman)
 * Radiant translucent emerald-gold 3D crystalline Qalb orb pulsing above an octagonal pedestal,
 * concentric golden rings, dimmed orbiting metallic coins fading in the periphery, and Malay labels.
 */
export function createHeartLightBRoll() {
  const group = new THREE.Group();
  group.name = 'B_HeartLight';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.32,
    metalness: 0.82,
    emissive: 0x3b2a06,
    emissiveIntensity: 0.4,
  });

  // Antique-gold octagonal pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 0.24, 8), goldMat);
  pedestal.position.y = 0.05;
  group.add(pedestal);

  const pedRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 8, 8), goldMat);
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.y = 0.17;
  group.add(pedRim);

  // Radiant crystalline Qalb (Heart) orb + inner emerald core
  const qalbCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 2),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 2.0,
      roughness: 0.18,
      metalness: 0.2,
    })
  );
  qalbCore.position.y = 1.05;
  group.add(qalbCore);

  const qalbShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.44, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x6ee7b7,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
    })
  );
  qalbShell.position.y = 1.05;
  group.add(qalbShell);

  // Concentric golden light rings
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.014, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.85 })
  );
  ring1.position.y = 1.05;
  group.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.01, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 })
  );
  ring2.position.y = 1.05;
  group.add(ring2);

  // Orbiting dimmed metallic coins/distractions in periphery
  const coinPivot = new THREE.Group();
  coinPivot.position.y = 1.05;
  group.add(coinPivot);

  const coinMat = new THREE.MeshStandardMaterial({
    color: 0x8f856b,
    roughness: 0.45,
    metalness: 0.8,
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.018, 16), coinMat);
    coin.position.set(Math.cos(a) * 1.15, Math.sin(a * 2) * 0.22, Math.sin(a) * 1.15);
    coin.rotation.x = Math.PI / 2;
    coinPivot.add(coin);
  }

  const lbl1 = createFloatingLabelSprite('IKHLAS DI HATI', '#10B981');
  lbl1.position.set(-0.32, 1.82, 0);
  group.add(lbl1);

  const lbl2 = createFloatingLabelSprite('ALLAH MELIHAT HATI', '#D4AF37');
  lbl2.position.set(0.32, 0.45, 0.15);
  group.add(lbl2);

  function update(t) {
    const pulse = 1.0 + Math.sin(t * 2.6) * 0.06;
    qalbCore.scale.setScalar(pulse);
    qalbCore.rotation.y = t * 0.65;
    qalbShell.rotation.y = -t * 0.4;
    qalbShell.rotation.z = Math.sin(t * 0.8) * 0.12;
    ring1.rotation.x = Math.PI / 3 + t * 0.4;
    ring1.rotation.y = t * 0.5;
    ring2.rotation.x = -Math.PI / 4 - t * 0.3;
    ring2.rotation.z = t * 0.35;
    coinPivot.rotation.y = t * 0.45;
  }

  return { group, update };
}

/**
 * B_SHIELD_TAUHID: Skrip 2 (Hak Kalimah) & Skrip 5 (Solah Sebagai Bukti Iman)
 * Monumental rotating 3D golden 8-point Rub el Hizb shield emblem, pulsing emerald barrier rings,
 * golden light pillars deflecting dark drifting sparks.
 */
export function createShieldTauhidBRoll() {
  const group = new THREE.Group();
  group.name = 'B_ShieldTauhid';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.28,
    metalness: 0.85,
    emissive: 0x4d3706,
    emissiveIntensity: 0.45,
  });

  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.8,
  });

  const shieldGroup = new THREE.Group();
  shieldGroup.position.y = 1.08;
  group.add(shieldGroup);

  // 8-point Rub el Hizb sacred shield
  const sq1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.08), goldMat);
  const sq2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.08), goldMat);
  sq2.rotation.z = Math.PI / 4;
  const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emeraldGlowMat);
  centerGem.scale.set(1, 1, 0.55);
  shieldGroup.add(sq1, sq2, centerGem);

  // Pulsing emerald barrier rings
  const barrierRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.71, 48), rMat);
    ring.position.y = 1.08;
    group.add(ring);
    barrierRings.push({ ring, mat: rMat, phase: i * 0.33 });
  }

  // Upward golden pillars of light
  [-0.88, 0.88].forEach((px) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.06, 2.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.38 })
    );
    pillar.position.set(px, 1.1, -0.35);
    group.add(pillar);
  });

  // Dark drifting sparks deflected outward
  const rng = createRng(818);
  const sparkCount = 36;
  const sparks = [];
  const darkSparkMat = new THREE.MeshBasicMaterial({ color: 0xff4433 });
  for (let i = 0; i < sparkCount; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), darkSparkMat);
    group.add(sp);
    sparks.push({
      mesh: sp,
      angle: rng() * Math.PI * 2,
      yOff: (rng() - 0.5) * 0.9,
      phase: rng(),
    });
  }

  const lbl1 = createFloatingLabelSprite('PERISAI TAUHID', '#D4AF37');
  lbl1.position.set(-0.3, 1.92, 0.1);
  group.add(lbl1);

  const lbl2 = createFloatingLabelSprite('JAGA HAK IMAN', '#10B981');
  lbl2.position.set(0.32, 0.34, 0.15);
  group.add(lbl2);

  function update(t) {
    shieldGroup.rotation.y = Math.sin(t * 0.9) * 0.35;
    centerGem.rotation.z = t * 0.8;

    barrierRings.forEach((br) => {
      const p = (t * 0.55 + br.phase) % 1.0;
      br.ring.scale.setScalar(0.8 + p * 0.95);
      br.mat.opacity = (1.0 - p) * 0.72;
    });

    sparks.forEach((s) => {
      const p = (t * 0.75 + s.phase) % 1.0;
      const rad = p < 0.45 ? 1.5 - p * 1.4 : 0.87 + (p - 0.45) * 1.5;
      s.mesh.position.set(Math.cos(s.angle) * rad, 1.08 + s.yOff, Math.sin(s.angle) * rad * 0.5);
    });
  }

  return { group, update };
}

/**
 * B_BALANCE_WINGS: Skrip 4 (Takut & Harap) & Skrip 6 (Fokus Hidup)
 * Sculpted 3D antique-gold balance beam rocking gently in equilibrium,
 * emerald orb (HARAP / AKHIRAT) vs warm-amber orb (TAKUT / DUNIA), framed by golden wing arcs.
 */
export function createBalanceWingsBRoll() {
  const group = new THREE.Group();
  group.name = 'B_BalanceWings';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.3,
    metalness: 0.85,
  });

  // Central pillar
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 1.45, 16), goldMat);
  stand.position.y = 0.65;
  group.add(stand);

  // Luminous golden wing arcs framing the scale
  [-1, 1].forEach((side) => {
    for (let w = 0; w < 3; w++) {
      const wing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68 + w * 0.14, 0.016, 8, 28, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({
          color: 0xffd27d,
          emissive: 0xd4af37,
          emissiveIntensity: 0.9 - w * 0.2,
        })
      );
      wing.position.set(side * 0.12, 1.2 + w * 0.08, -0.22);
      wing.rotation.z = side === -1 ? Math.PI * 0.35 : -Math.PI * 0.87;
      group.add(wing);
    }
  });

  // Balance beam pivot
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 1.38;
  group.add(beamPivot);

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.56, 12), goldMat);
  beam.rotation.z = Math.PI / 2;
  beamPivot.add(beam);

  // Left Pan + Glowing Emerald Orb (Harap / Akhirat)
  const leftPan = new THREE.Group();
  leftPan.position.set(-0.72, -0.32, 0);
  beamPivot.add(leftPan);
  const leftCord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6), goldMat);
  leftCord.position.y = 0.16;
  const leftPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.04, 20), goldMat);
  const emeraldOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2.0 })
  );
  emeraldOrb.position.y = 0.18;
  leftPan.add(leftCord, leftPlate, emeraldOrb);

  // Right Pan + Glowing Warm-Amber Orb (Takut / Dunia)
  const rightPan = new THREE.Group();
  rightPan.position.set(0.72, -0.32, 0);
  beamPivot.add(rightPan);
  const rightCord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6), goldMat);
  rightCord.position.y = 0.16;
  const rightPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.04, 20), goldMat);
  const amberOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.9 })
  );
  amberOrb.position.y = 0.18;
  rightPan.add(rightCord, rightPlate, amberOrb);

  const lbl1 = createFloatingLabelSprite('TAKUT & HARAP', '#D4AF37');
  lbl1.position.set(-0.28, 1.95, 0.1);
  group.add(lbl1);

  const lbl2 = createFloatingLabelSprite('DUNIA DI TANGAN', '#10B981');
  lbl2.position.set(0.30, 0.35, 0.15);
  group.add(lbl2);

  function update(t) {
    const tilt = Math.sin(t * 1.4) * 0.12;
    beamPivot.rotation.z = tilt;
    leftPan.rotation.z = -tilt;
    rightPan.rotation.z = -tilt;
  }

  return { group, update };
}

/**
 * B_IMAN_BATTERY: Skrip 7 (Cara Mengecas Semula Iman Yang Lemah)
 * Sleek 3D holographic battery cylinder encircled by rotating gold rings, 5 energy bars
 * filling smoothly from 15% amber to 100% emerald, surrounded by glowing majlis-ilmu lanterns.
 */
export function createImanBatteryBRoll() {
  const group = new THREE.Group();
  group.name = 'B_ImanBattery';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.3,
    metalness: 0.84,
  });

  // Translucent holographic battery shell
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.32, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xa7f3d0,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
    })
  );
  shell.position.y = 1.05;
  group.add(shell);

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), goldMat);
  capTop.position.y = 1.76;
  group.add(capTop);

  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.10, 24), goldMat);
  capBot.position.y = 0.36;
  group.add(capBot);

  // 5 stacked glowing energy bars
  const bars = [];
  for (let b = 0; b < 5; b++) {
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 2.0,
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 20), barMat);
    bar.position.y = 0.56 + b * 0.24;
    group.add(bar);
    bars.push({ bar, mat: barMat, index: b });
  }

  // Rotating calligraphic gold orbit rings
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.015, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.82 })
  );
  ringA.position.y = 1.05;
  group.add(ringA);

  // Circle of warm glowing majlis-ilmu lanterns
  const lanternGroup = new THREE.Group();
  lanternGroup.position.y = 0.25;
  group.add(lanternGroup);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lx = Math.cos(a) * 0.92;
    const lz = Math.sin(a) * 0.92;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffaa33, emissiveIntensity: 1.8 })
    );
    lantern.position.set(lx, 0, lz);
    lanternGroup.add(lantern);
  }

  // Upward flowing energy motes
  const rng = createRng(606);
  const moteCount = 40;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    moteSeeds.push({ a: rng() * Math.PI * 2, r: 0.45 + rng() * 0.45, phase: rng(), speed: 0.45 + rng() * 0.45 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0x6ee7b7, size: 0.055, transparent: true, opacity: 0.9 })
  );
  group.add(motes);

  const lbl1 = createFloatingLabelSprite('CAS SEMULA IMAN', '#10B981');
  lbl1.position.set(-0.30, 1.98, 0.1);
  group.add(lbl1);

  const lbl2 = createFloatingLabelSprite('MAJLIS ILMU', '#FFB830');
  lbl2.position.set(0.32, 0.42, 0.2);
  group.add(lbl2);

  function update(t) {
    const charge = (t * 0.35) % 1.0; // smooth 0 -> 1 charge loop
    const activeCount = Math.ceil(charge * 5);

    bars.forEach(({ bar, mat, index }) => {
      const lit = index < activeCount;
      bar.visible = lit;
      if (lit) {
        const col = activeCount <= 2 ? 0xf59e0b : 0x10b981;
        mat.color.setHex(col);
        mat.emissive.setHex(col);
      }
    });

    ringA.rotation.x = Math.PI / 3 + t * 0.6;
    ringA.rotation.y = t * 0.8;
    lanternGroup.rotation.y = t * 0.3;

    const mAttr = moteGeo.getAttribute('position');
    for (let i = 0; i < moteCount; i++) {
      const m = moteSeeds[i];
      const p = (t * m.speed + m.phase) % 1.0;
      mAttr.setXYZ(i, Math.cos(m.a + p * 2) * m.r * (1 - p * 0.35), 0.25 + p * 1.55, Math.sin(m.a + p * 2) * m.r * (1 - p * 0.35));
    }
    mAttr.needsUpdate = true;
  }

  return { group, update };
}
