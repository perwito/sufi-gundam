import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import {
  createSandstoneMaps,
  createCarvedStoneMaps,
  createPrayerRugTexture,
  createPalmFrondTexture,
  createContactShadowTexture,
  createRng,
} from '../materials.js';

/**
 * S1: Sunlit Sandstone Courtyard
 * Variegated travertine floor, carved limestone Islamic arches & fluted columns,
 * arched botanical palm fronds, woven prayer rugs with contact AO,
 * shimmering sea/minaret horizon, drifting sunlit motes, and earthquake dust emitter.
 */
export function createCourtyardScene() {
  const group = new THREE.Group();
  group.name = 'S1_Courtyard';

  const { map: stoneMap, normalMap: stoneNormal, roughnessMap: stoneRough } = createSandstoneMaps(14, 14);
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: stoneMap,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: stoneRough,
    roughness: 1.0,
    metalness: 0.04,
  });

  const { map: archMap, normalMap: archNormal, roughnessMap: archRough } = createCarvedStoneMaps(2, 2);
  const carvedStoneMat = new THREE.MeshStandardMaterial({
    map: archMap,
    normalMap: archNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: archRough,
    roughness: 1.0,
    metalness: 0.04,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: PALETTE.antiqueGold,
    roughness: 0.36,
    metalness: 0.72,
    envMapIntensity: 1.1,
  });

  const contactShadowTex = createContactShadowTexture();
  const aoPlaneMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  // 1. Variegated Travertine Sandstone Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), sandstoneMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Woven Red-and-Gold Prayer Rugs with grounded AO planes
  const rugTex = createPrayerRugTexture();
  const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.9,
    metalness: 0.0,
  });

  const rugConfigs = [
    { x: -0.54, z: 0.05, w: 1.15, d: 1.85 },
    { x: 0.58, z: 0.12, w: 1.05, d: 1.75 },
  ];
  rugConfigs.forEach((rc) => {
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(rc.w * 1.12, rc.d * 1.08), aoPlaneMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(rc.x, 0.002, rc.z);
    group.add(ao);

    const rug = new THREE.Mesh(new THREE.BoxGeometry(rc.w, 0.012, rc.d), rugMat);
    rug.position.set(rc.x, 0.008, rc.z);
    rug.receiveShadow = true;
    rug.castShadow = true;
    group.add(rug);
  });

  // 3. Carved Limestone Pointed Islamic Arches, Fluted Columns & Cornice Frieze
  function buildPointedArchShape(width, height, thickness) {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const outerH = height;
    shape.moveTo(-hw - thickness, 0);
    shape.lineTo(-hw - thickness, outerH);
    shape.lineTo(hw + thickness, outerH);
    shape.lineTo(hw + thickness, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, height * 0.56);
    shape.quadraticCurveTo(hw * 0.85, height * 0.86, 0, height * 0.94);
    shape.quadraticCurveTo(-hw * 0.85, height * 0.86, -hw, height * 0.56);
    shape.lineTo(-hw, 0);
    shape.closePath();
    return shape;
  }

  const archShape = buildPointedArchShape(1.9, 3.3, 0.35);
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });

  // Sculpted stepped inner arch molding trim along the pointed arch contour
  const archTrimShape = buildPointedArchShape(1.86, 3.24, 0.065);
  const archTrimGeo = new THREE.ExtrudeGeometry(archTrimShape, {
    depth: 0.50,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });

  const plinthPatinaMat = new THREE.MeshStandardMaterial({
    color: 0xa68961,
    normalMap: archNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.9,
    metalness: 0.02,
  });

  // Fluted column shaft geometry (18 radial grooves)
  const flutedGeo = new THREE.CylinderGeometry(0.155, 0.185, 2.02, 36, 1);
  const fPos = flutedGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(x, z);
      const flute = Math.cos(ang * 18) * 0.008;
      const s = (r + flute) / r;
      fPos.setX(i, x * s);
      fPos.setZ(i, z * s);
    }
  }
  flutedGeo.computeVertexNormals();

  const archPositions = [-3.9, -1.3, 1.3, 3.9];
  archPositions.forEach((x) => {
    const arch = new THREE.Mesh(archGeo, carvedStoneMat);
    arch.position.set(x, 0, -4.4);
    arch.castShadow = true;
    arch.receiveShadow = true;
    group.add(arch);

    const archTrim = new THREE.Mesh(archTrimGeo, plinthPatinaMat);
    archTrim.position.set(x, 0, -4.425);
    archTrim.castShadow = true;
    archTrim.receiveShadow = true;
    group.add(archTrim);

    const cx = x - 1.12;
    const cz = -4.18;

    // Ground contact AO
    const colAO = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), aoPlaneMat);
    colAO.rotation.x = -Math.PI / 2;
    colAO.position.set(cx, 0.003, cz);
    group.add(colAO);

    // Beveled stepped plinth with weathered patina + torus base ring
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.54), plinthPatinaMat);
    plinth.position.set(cx, 0.045, cz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), carvedStoneMat);
    plinthUpper.position.set(cx, 0.12, cz);
    plinthUpper.castShadow = true;
    plinthUpper.receiveShadow = true;
    group.add(plinthUpper);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 10, 22), carvedStoneMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.set(cx, 0.16, cz);
    group.add(baseRing);

    // Fluted column shaft
    const col = new THREE.Mesh(flutedGeo, carvedStoneMat);
    col.position.set(cx, 1.18, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    // Tiered muqarnas-style carved capital with weathered gold inlay
    const capNeck = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 20), goldAccentMat);
    capNeck.rotation.x = Math.PI / 2;
    capNeck.position.set(cx, 2.20, cz);
    group.add(capNeck);

    const capLower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.14, 8), carvedStoneMat);
    capLower.position.set(cx, 2.28, cz);
    capLower.castShadow = true;
    group.add(capLower);

    const capAbacus = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.48), carvedStoneMat);
    capAbacus.position.set(cx, 2.40, cz);
    capAbacus.castShadow = true;
    group.add(capAbacus);

    const capInlay = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.025, 0.50), goldAccentMat);
    capInlay.position.set(cx, 2.36, cz);
    group.add(capInlay);
  });

  // Sculpted Sandstone Cornice Frieze across the top of the arcade
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.24, 0.62), carvedStoneMat);
  frieze.position.set(0, 3.42, -4.18);
  frieze.castShadow = true;
  frieze.receiveShadow = true;
  group.add(frieze);

  const friezeGold = new THREE.Mesh(new THREE.BoxGeometry(11.24, 0.04, 0.64), goldAccentMat);
  friezeGold.position.set(0, 3.31, -4.18);
  group.add(friezeGold);

  // Courtyard parapet wall behind arches
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 0.5), carvedStoneMat);
  parapet.position.set(0, 0.4, -4.8);
  parapet.receiveShadow = true;
  group.add(parapet);

  // 4. Shimmering Distant Sea & Detailed Mosque Dome/Minaret Horizon
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x2f6d8c,
    roughness: 0.14,
    metalness: 0.35,
    envMapIntensity: 1.4,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.3, -24);
  group.add(sea);

  const distantCityMat = new THREE.MeshStandardMaterial({
    color: 0xe6dccb,
    roughness: 0.85,
  });
  const windowVoidMat = new THREE.MeshStandardMaterial({ color: 0x3b3025, roughness: 0.9 });

  for (let i = -3; i <= 3; i++) {
    const dx = i * 2.8;
    const dz = -13.5 - Math.abs(i) * 0.6;
    const rad = 0.75 + (Math.abs(i) % 2) * 0.25;

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      distantCityMat
    );
    dome.position.set(dx, 0.2, dz);
    group.add(dome);

    // Finial spire + crescent
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.35, 8), goldAccentMat);
    finial.position.set(dx, 0.2 + rad + 0.16, dz);
    group.add(finial);

    if (i % 2 === 0) {
      const mx = dx + 1.1;
      const mz = -14.2;
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.6, 12), distantCityMat);
      minaret.position.set(mx, 1.8, mz);
      group.add(minaret);

      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.16, 12), goldAccentMat);
      balcony.position.set(mx, 2.75, mz);
      group.add(balcony);

      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.04), windowVoidMat);
      win.position.set(mx, 2.2, mz + 0.15);
      group.add(win);
    }
  }

  // 5. Realistic Arched Botanical Palm Trees (feathery alpha-cutout fronds + fibrous ringed trunk)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6f5136,
    roughness: 0.92,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
  });

  const frondTex = createPalmFrondTexture();
  const frondMat = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.4,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // Parabolic arched frond geometry (base at y=0, tip extending along +Y & drooping -Z)
  function createArchedFrondGeo(width = 1.15, length = 2.55) {
    const geo = new THREE.PlaneGeometry(width, length, 4, 14);
    geo.translate(0, length * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = y / length; // 0 at base, 1 at tip
      // Parabolic outward & downward droop arch
      const zOut = t * 2.05;
      const yArch = Math.sin(t * Math.PI * 0.72) * 0.68 - Math.pow(t, 2.1) * 0.62;
      // Slight V-fold cross-section across leaflet width
      const vFold = Math.abs(x) * 0.14;
      pos.setY(i, yArch - vFold);
      pos.setZ(i, zOut);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const archedFrondGeo = createArchedFrondGeo(1.15, 2.55);

  const palmCrowns = [];
  function createPalm(x, z, height, scale = 1) {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    palm.scale.setScalar(scale);

    // Fibrous ringed trunk
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.19, height, 12, 24);
    const tPos = trunkGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const py = tPos.getY(i);
      const px = tPos.getX(i);
      const pz = tPos.getZ(i);
      const ring = 1.0 + Math.sin(py * 18.0) * 0.055;
      tPos.setX(i, px * ring);
      tPos.setZ(i, pz * ring);
    }
    trunkGeo.computeVertexNormals();

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = height / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    palm.add(trunk);

    const crown = new THREE.Group();
    crown.position.y = height - 0.05;
    const frondCount = 12;
    for (let i = 0; i < frondCount; i++) {
      const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.15;
      const frondPivot = new THREE.Group();
      frondPivot.rotation.y = angle;
      frondPivot.rotation.x = i % 2 === 0 ? -0.18 : 0.14; // tiered upper/lower palm canopy
      const frond = new THREE.Mesh(archedFrondGeo, frondMat);
      frond.castShadow = true;
      frondPivot.add(frond);
      crown.add(frondPivot);
    }
    palm.add(crown);
    palmCrowns.push(crown);
    group.add(palm);
  }

  createPalm(-2.55, -2.9, 4.1, 1.0);
  createPalm(2.65, -3.1, 4.4, 1.05);

  // 6. Ambient Golden Sunlight Dust Motes (always drifting gently in S1)
  const rng = createRng(2026);
  const moteCount = 60;
  const moteBase = [];
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const bx = (rng() - 0.5) * 4.4;
    const by = 0.3 + rng() * 2.8;
    const bz = -1.5 + rng() * 3.2;
    moteBase.push({ x: bx, y: by, z: bz, phase: rng() * Math.PI * 2, speed: 0.4 + rng() * 0.5 });
    motePos[i * 3] = bx;
    motePos[i * 3 + 1] = by;
    motePos[i * 3 + 2] = bz;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe4b2,
    size: 0.032,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  group.add(motePoints);

  // 7. Earthquake Sandstone Dust & Debris Particle Emitter
  const dustCount = 160;
  const dustSeeds = [];
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustSeeds.push({
      x: (rng() - 0.5) * 4.8,
      z: -0.6 - rng() * 2.8,
      speedY: 0.9 + rng() * 1.6,
      driftX: (rng() - 0.5) * 0.45,
      delay: rng() * 0.55,
    });
    dustPositions[i * 3 + 1] = -10;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xd8b98a,
    size: 0.16,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  function update(t, quakeStart = 5.25, quakeEnd = 6.85) {
    // Gentle wind sway on palm crowns
    palmCrowns.forEach((crown, idx) => {
      crown.rotation.z = Math.sin(t * 1.4 + idx * 1.3) * 0.045;
      crown.rotation.x = Math.cos(t * 1.1 + idx) * 0.03;
    });

    // Drift golden dust motes lazily in sunlight
    const mAttr = moteGeo.getAttribute('position');
    for (let i = 0; i < moteCount; i++) {
      const m = moteBase[i];
      mAttr.setXYZ(
        i,
        m.x + Math.sin(t * m.speed + m.phase) * 0.14,
        m.y + Math.cos(t * m.speed * 0.7 + m.phase) * 0.09,
        m.z
      );
    }
    mAttr.needsUpdate = true;

    // Deterministic earthquake dust emitter
    if (t >= quakeStart && t <= quakeEnd + 1.0) {
      const elapsed = t - quakeStart;
      const fadeOut = 1 - THREE.MathUtils.smoothstep(t, quakeEnd - 0.2, quakeEnd + 0.9);
      dustMat.opacity = 0.62 * fadeOut;

      const posAttr = dustGeo.getAttribute('position');
      for (let i = 0; i < dustCount; i++) {
        const s = dustSeeds[i];
        const lt = Math.max(0, elapsed - s.delay);
        if (lt <= 0) {
          posAttr.setXYZ(i, s.x, -5, s.z);
        } else {
          const y = lt * s.speedY;
          const x = s.x + s.driftX * lt;
          posAttr.setXYZ(i, x, y, s.z);
        }
      }
      posAttr.needsUpdate = true;
    } else {
      dustMat.opacity = 0;
    }
  }

  return { group, update };
}
