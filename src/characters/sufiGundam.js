import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import {
  createMechaMaterial,
  createClothMaterial,
  createKeffiyehTexture,
  createRobeMaps,
  createContactShadowTexture,
} from '../materials.js';
import {
  createSweptArmorShellGeo,
  createDomedPauldronGeo,
  createTaperedArmorPlateGeo,
  createCurvedHoseGeo,
  createOrganicDrapedRobeGeo,
  createLoftedProfileGeo,
} from '../geometryUtils.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createVFinBladeGeo(length = 0.21, baseH = 0.024, tipH = 0.005, depth = 0.01) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -baseH * 0.5);
  shape.lineTo(length, tipH * 0.2);
  shape.lineTo(length * 0.96, tipH * 1.15);
  shape.lineTo(0, baseH * 0.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth * 0.55,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.28);
  return geo;
}

function createHexShieldGeo(w, h, d, bevel = 0.014) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.85, hh);
  shape.lineTo(hw * 0.85, hh);
  shape.lineTo(hw, hh * 0.62);
  shape.lineTo(hw, -hh * 0.68);
  shape.lineTo(0, -hh);
  shape.lineTo(-hw, -hh * 0.68);
  shape.lineTo(-hw, hh * 0.62);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createScarfTailGeo(width = 0.10, length = 0.50, side = 1) {
  const geo = new THREE.PlaneGeometry(width, length, 8, 16);
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = -y / length;
    const sCurveZ = Math.sin(t * Math.PI * 1.15) * 0.030 - t * 0.018;
    const flareX = x * (1.0 + t * 0.26) + side * Math.sin(t * Math.PI * 0.8) * 0.018;
    const pleatZ = Math.sin((x / width) * Math.PI * 3.0) * 0.008 * t;
    pos.setX(i, flareX);
    pos.setZ(i, sCurveZ + pleatZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * PG Unleashed / Master-Grade Sufi Gundam Master
 * Heroic 8.5-head proportions, long athletic bent-knee A-stance legs,
 * pinched mechanical waist, swept fighter-jet chest, domed shoulder hoods,
 * and rich forest-emerald jacquard velvet robes with baked fold-valley AO.
 */
export function createSufiGundam() {
  const root = new THREE.Group();
  root.name = 'SufiGundamMaster';

  // --- CINEMA PBR MATERIALS (toned down white, aged gold, vertex-color cavity AO) ---
  const whiteArmor = createMechaMaterial(0xdfdad0, { seed: 11, vertexColors: true });
  const warmGreyArmor = createMechaMaterial(0xc8c1b4, { seed: 19, vertexColors: true });
  const darkFrame = createMechaMaterial(0x23272d, { seed: 22, vertexColors: true });
  const cobaltArmor = createMechaMaterial(0x1f4b87, { seed: 33, vertexColors: true });
  const crimsonArmor = createMechaMaterial(0x7c1820, { seed: 44, vertexColors: true });
  const goldTrim = createMechaMaterial(0xbc9630, { seed: 55, roughness: 0.34, metalness: 0.82, vertexColors: true });

  const chromeMetal = new THREE.MeshStandardMaterial({
    color: 0xd0d5da,
    roughness: 0.20,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });

  const copperAccent = new THREE.MeshStandardMaterial({
    color: 0xb06a2c,
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 1.25,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: PALETTE.cyanVisor,
    emissive: PALETTE.cyanVisor,
    emissiveIntensity: 2.8,
    roughness: 0.18,
    metalness: 0.1,
  });

  const visorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdffbff,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 1.5,
  });

  const emeraldMaps = createRobeMaps('#0A452B', '#B8922E', { openFront: true });
  const emeraldRobeMat = createClothMaterial({
    map: emeraldMaps.map,
    normalMap: emeraldMaps.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: emeraldMaps.roughnessMap,
    sheen: 0.65,
    sheenRoughness: 0.7,
    sheenColor: 0xb8922e,
    swayAmount: 0.038,
    swayPinY: 0.62,
    vertexColors: true,
  });

  const turbanWrapMat = createClothMaterial({
    map: emeraldMaps.map,
    normalMap: emeraldMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: emeraldMaps.roughnessMap,
    sheen: 0.65,
    sheenRoughness: 0.68,
    sheenColor: 0xb8922e,
    swayAmount: 0.0,
    swayPinY: 1.0,
  });

  const keffiyehMat = createClothMaterial({
    map: createKeffiyehTexture(),
    roughness: 0.88,
    sheen: 0.55,
    sheenRoughness: 0.75,
    sheenColor: 0xb8922e,
    swayAmount: 0.025,
    swayPinY: -0.05,
  });

  const fezMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c1820,
    roughness: 0.88,
    sheen: 0.65,
    sheenRoughness: 0.65,
    sheenColor: 0xb8922e,
  });

  const castReceive = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Grounded contact shadow AO disk
  const groundAO = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 0.84),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  groundAO.rotation.x = -Math.PI / 2;
  groundAO.position.set(0, 0.016, 0.02);
  root.add(groundAO);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // --- PELVIS & ANGLED FLOATING WAIST SKIRTS (pelvis.y = 1.15 for 8.5-head heroic leg ratio) ---
  const pelvis = new THREE.Group();
  pelvis.position.y = 1.15;
  bodyPivot.add(pelvis);

  const pelvisCore = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.30, botW: 0.25, h: 0.14, topD: 0.22, botD: 0.19, bevel: 0.012, power: 2.6 }),
      whiteArmor
    )
  );
  pelvis.add(pelvisCore);

  const crotchCenter = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.095, botW: 0.072, h: 0.19, topD: 0.25, botD: 0.21, bevel: 0.01, power: 2.6 }),
      crimsonArmor
    )
  );
  crotchCenter.position.set(0, -0.025, 0.016);
  pelvis.add(crotchCenter);

  const crotchVEmblem = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.06, botW: 0.022, h: 0.062, topD: 0.02, botD: 0.014, bevel: 0.004, power: 2.6 }),
      goldTrim
    )
  );
  crotchVEmblem.position.set(0, 0.0, 0.138);
  pelvis.add(crotchVEmblem);

  // Angled Floating Armor Skirts tilted outward so narrow waist & hip joints read clearly
  [-1, 1].forEach((side) => {
    const frontSkirt = new THREE.Group();
    frontSkirt.position.set(side * 0.118, -0.03, 0.128);
    frontSkirt.rotation.x = -0.18;
    frontSkirt.rotation.z = side * -0.06;
    const fMain = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.105, botW: 0.148, h: 0.23, topD: 0.034, botD: 0.042, bevel: 0.008, power: 2.8 }),
        whiteArmor
      )
    );
    fMain.position.y = -0.08;
    const fSub = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.07, botW: 0.09, h: 0.072, topD: 0.016, botD: 0.016, bevel: 0.004, power: 2.8 }),
        warmGreyArmor
      )
    );
    fSub.position.set(0, -0.035, 0.02);
    const fGold = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.055, botW: 0.075, h: 0.022, topD: 0.014, botD: 0.014, bevel: 0.003, power: 2.8 }),
        goldTrim
      )
    );
    fGold.position.set(0, -0.15, 0.02);
    frontSkirt.add(fMain, fSub, fGold);
    pelvis.add(frontSkirt);

    const sideSkirt = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.038, botW: 0.052, h: 0.25, topD: 0.175, botD: 0.23, bevel: 0.008, power: 2.8 }),
        warmGreyArmor
      )
    );
    sideSkirt.position.set(side * 0.215, -0.11, 0.0);
    sideSkirt.rotation.z = side * -0.18;
    pelvis.add(sideSkirt);

    const rearSkirt = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.115, botW: 0.158, h: 0.24, topD: 0.038, botD: 0.046, bevel: 0.008, power: 2.8 }),
        whiteArmor
      )
    );
    rearSkirt.position.set(side * 0.115, -0.12, -0.135);
    rearSkirt.rotation.x = 0.14;
    pelvis.add(rearSkirt);
  });

  // --- LONG SLEEK ATHLETIC LEGS (S-curve bent knee, swept aerodynamic greaves, low-profile boots) ---
  const thighGeo = createSweptArmorShellGeo({
    stations: [
      { y: -0.45, rx: 0.056, rz: 0.064, power: 2.3 },
      { y: -0.28, rx: 0.076, rz: 0.088, offsetZ: 0.008, power: 2.4 },
      { y: -0.10, rx: 0.078, rz: 0.090, offsetZ: 0.005, power: 2.4 },
      { y: -0.02, rx: 0.062, rz: 0.068, power: 2.2 },
    ],
    radialSegments: 28,
    frontCrease: 0.14,
    sideBevel: 0.08,
    aoTop: 0.78,
    aoBottom: 0.76,
  });

  const greaveGeo = createSweptArmorShellGeo({
    stations: [
      { y: -0.52, rx: 0.064, rz: 0.076, offsetZ: 0.0, power: 2.4 },
      { y: -0.36, rx: 0.082, rz: 0.102, offsetZ: -0.008, power: 2.5 },
      { y: -0.18, rx: 0.092, rz: 0.116, offsetZ: -0.015, power: 2.5 }, // swept calf cowl
      { y: -0.04, rx: 0.070, rz: 0.086, offsetZ: 0.006, power: 2.4 },
    ],
    radialSegments: 28,
    frontCrease: 0.14,
    sideBevel: 0.08,
    aoTop: 0.76,
    aoBottom: 0.76,
  });

  [-1, 1].forEach((side) => {
    const leg = new THREE.Group();
    const stepZ = side === -1 ? 0.045 : -0.035; // asymmetric natural stance
    leg.position.set(side * 0.14, -0.05, stepZ);
    leg.rotation.z = side * -0.06;
    leg.rotation.y = side * -0.07;
    pelvis.add(leg);

    const hipBall = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), darkFrame));
    hipBall.position.y = -0.02;
    leg.add(hipBall);

    // Thigh group pitched forward 6 deg (-0.105 rad) for athletic knee bend
    const thighGroup = new THREE.Group();
    thighGroup.rotation.x = -0.105;
    leg.add(thighGroup);

    const thigh = castReceive(new THREE.Mesh(thighGeo, whiteArmor));
    thighGroup.add(thigh);

    const thighSub = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.028, botW: 0.024, h: 0.28, topD: 0.105, botD: 0.085, bevel: 0.006, power: 2.5 }),
        warmGreyArmor
      )
    );
    thighSub.position.set(side * 0.074, -0.24, 0.0);
    thighGroup.add(thighSub);

    // Intricate Exposed Mechanical Knee Assembly + Sharp Forward Angular Knee-Fin
    const kneeJoint = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.142, 16), darkFrame));
    kneeJoint.rotation.z = Math.PI / 2;
    kneeJoint.position.set(0, -0.475, -0.01);
    thighGroup.add(kneeJoint);

    const kneePin = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.154, 6), copperAccent));
    kneePin.rotation.z = Math.PI / 2;
    kneePin.position.set(0, -0.475, -0.01);
    thighGroup.add(kneePin);

    const kneePiston = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 10), chromeMetal));
    kneePiston.position.set(0, -0.47, -0.075);
    thighGroup.add(kneePiston);

    // Shin group counter-rotated +0.105 rad so lower leg creates realistic S-curve
    const shinGroup = new THREE.Group();
    shinGroup.position.y = -0.48;
    shinGroup.rotation.x = 0.105;
    thighGroup.add(shinGroup);

    const kneeFinGuard = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.085, botW: 0.074, h: 0.165, topD: 0.058, botD: 0.048, bevel: 0.01, power: 2.6 }),
        whiteArmor
      )
    );
    kneeFinGuard.position.set(0, 0.03, 0.082);
    kneeFinGuard.rotation.x = 0.15;
    shinGroup.add(kneeFinGuard);

    const greave = castReceive(new THREE.Mesh(greaveGeo, whiteArmor));
    shinGroup.add(greave);

    const shinCreasePanel = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.044, botW: 0.058, h: 0.34, topD: 0.028, botD: 0.032, bevel: 0.005, power: 2.6 }),
        warmGreyArmor
      )
    );
    shinCreasePanel.position.set(0, -0.27, 0.088);
    shinGroup.add(shinCreasePanel);

    // Sculpted calf thruster cowl + twin chrome/copper verniers
    [-1, 1].forEach((vSide) => {
      const calfVernier = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.055, 12), chromeMetal));
      calfVernier.position.set(vSide * 0.036, -0.22, -0.115);
      calfVernier.rotation.x = 0.42;
      shinGroup.add(calfVernier);

      const calfBell = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.04, 10), copperAccent));
      calfBell.position.set(vSide * 0.036, -0.225, -0.12);
      calfBell.rotation.x = 0.42;
      shinGroup.add(calfBell);
    });

    // Ankle frame, twin chrome pistons & angled split ankle-guard wings
    const ankleFrame = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.09, 14), darkFrame));
    ankleFrame.position.y = -0.50;
    shinGroup.add(ankleFrame);

    [-1, 1].forEach((pSide) => {
      const ankleRod = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.10, 8), chromeMetal));
      ankleRod.position.set(pSide * 0.058, -0.50, 0.038);
      shinGroup.add(ankleRod);
    });

    const ankleGuard = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.125, botW: 0.165, h: 0.095, topD: 0.145, botD: 0.19, bevel: 0.01, power: 2.6 }),
        whiteArmor
      )
    );
    ankleGuard.position.set(0, -0.49, 0.012);
    shinGroup.add(ankleGuard);

    // Low-Profile Swept Armored Mecha Boot (counter-rotated so sole rests flat at y = 0.014)
    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.545, 0);
    footGroup.rotation.z = side * 0.06;
    shinGroup.add(footGroup);

    const heelStabilizer = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.12, botW: 0.14, h: 0.062, topD: 0.11, botD: 0.13, bevel: 0.008, power: 2.4 }),
        crimsonArmor
      )
    );
    heelStabilizer.position.set(0, -0.022, -0.038);
    footGroup.add(heelStabilizer);

    const instepPlate = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.105, botW: 0.13, h: 0.055, topD: 0.085, botD: 0.115, bevel: 0.008, power: 2.4 }),
        warmGreyArmor
      )
    );
    instepPlate.position.set(0, -0.014, 0.035);
    footGroup.add(instepPlate);

    const toeWedge = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.105, botW: 0.142, h: 0.048, topD: 0.105, botD: 0.16, bevel: 0.009, power: 2.3 }),
        crimsonArmor
      )
    );
    toeWedge.position.set(0, -0.032, 0.102);
    footGroup.add(toeWedge);

    const sole = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.145, botW: 0.152, h: 0.018, topD: 0.275, botD: 0.285, bevel: 0.004, power: 2.5 }),
        darkFrame
      )
    );
    sole.position.set(0, -0.056, 0.032);
    footGroup.add(sole);
  });

  // --- PINCHED MECHANICAL WAIST & SWEPT FIGHTER-JET TORSO ---
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  pelvis.add(torso);

  const waistFrameGeo = createLoftedProfileGeo([
    { y: 0.0, rx: 0.105, rz: 0.086, power: 2.4 },
    { y: 0.055, rx: 0.112, rz: 0.090, power: 2.4 },
    { y: 0.11, rx: 0.125, rz: 0.098, power: 2.6 },
  ], 24, true);
  const waistFrame = castReceive(new THREE.Mesh(waistFrameGeo, darkFrame));
  torso.add(waistFrame);

  // Braided chrome hydraulic hoses flanking waist
  [-1, 1].forEach((side) => {
    const hose = castReceive(
      new THREE.Mesh(
        createCurvedHoseGeo([
          new THREE.Vector3(side * 0.095, 0.125, 0.085),
          new THREE.Vector3(side * 0.145, 0.065, 0.015),
          new THREE.Vector3(side * 0.115, 0.04, -0.092),
        ], 0.01),
        chromeMetal
      )
    );
    torso.add(hose);
  });

  // Sculpted Crimson Core-Block Abdomen
  const abdomen = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.31, botW: 0.24, h: 0.15, topD: 0.22, botD: 0.18, bevel: 0.012, power: 2.6 }),
      crimsonArmor
    )
  );
  abdomen.position.y = 0.145;
  torso.add(abdomen);

  // Dramatic V-Tapered Swept Fighter-Jet Cobalt Upper Chest
  const chestHullGeo = createSweptArmorShellGeo({
    stations: [
      { y: 0.20, rx: 0.175, rz: 0.118, power: 2.5 },
      { y: 0.34, rx: 0.238, rz: 0.145, offsetZ: 0.015, power: 2.6 },
      { y: 0.48, rx: 0.252, rz: 0.138, offsetZ: 0.008, power: 2.6 },
      { y: 0.53, rx: 0.175, rz: 0.108, power: 2.4 },
    ],
    radialSegments: 32,
    frontCrease: 0.15,
    sideBevel: 0.08,
    aoTop: 0.78,
    aoBottom: 0.76,
  });
  const chestCore = castReceive(new THREE.Mesh(chestHullGeo, cobaltArmor));
  torso.add(chestCore);

  // Split Multi-Plane Cobalt Pectorals, Clavicles, 4-Fin Louvers & Shrouded V-Collar
  [-1, 1].forEach((side) => {
    const pec = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.165, botW: 0.145, h: 0.22, topD: 0.062, botD: 0.082, bevel: 0.012, power: 2.6 }),
        cobaltArmor
      )
    );
    pec.position.set(side * 0.14, 0.375, 0.138);
    pec.rotation.x = -0.14;
    pec.rotation.y = side * 0.12;
    torso.add(pec);

    const clavicle = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.10, botW: 0.125, h: 0.055, topD: 0.135, botD: 0.145, bevel: 0.006, power: 2.6 }),
        warmGreyArmor
      )
    );
    clavicle.position.set(side * 0.135, 0.495, 0.015);
    torso.add(clavicle);

    const ventBox = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.095, 0.022), darkFrame));
    ventBox.position.set(side * 0.14, 0.375, 0.172);
    ventBox.rotation.x = -0.14;
    ventBox.rotation.y = side * 0.12;
    torso.add(ventBox);

    for (let s = 0; s < 4; s++) {
      const sy = (s - 1.5) * 0.020;
      const slat = castReceive(
        new THREE.Mesh(
          createTaperedArmorPlateGeo({ topW: 0.094, botW: 0.094, h: 0.009, topD: 0.018, botD: 0.018, bevel: 0.002 }),
          goldTrim
        )
      );
      slat.position.set(side * 0.14, 0.375 + sy, 0.184 - sy * 0.14);
      slat.rotation.x = -0.14;
      slat.rotation.y = side * 0.12;
      torso.add(slat);
    }

    // High shrouded armored V-collar hugging the neck (eliminates Roblox neck peg!)
    const collarGuard = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.042, botW: 0.062, h: 0.092, topD: 0.155, botD: 0.185, bevel: 0.008, power: 2.6 }),
        whiteArmor
      )
    );
    collarGuard.position.set(side * 0.105, 0.535, 0.005);
    collarGuard.rotation.z = side * 0.24;
    torso.add(collarGuard);
  });

  // Angled Crimson Cockpit Fuselage + Brushed-Steel Latches
  const cockpitHatch = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.095, botW: 0.118, h: 0.24, topD: 0.095, botD: 0.118, bevel: 0.012, power: 2.6 }),
      crimsonArmor
    )
  );
  cockpitHatch.position.set(0, 0.325, 0.144);
  cockpitHatch.rotation.x = -0.06;
  torso.add(cockpitHatch);

  const cockpitGold = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.105, botW: 0.115, h: 0.046, topD: 0.08, botD: 0.09, bevel: 0.006, power: 2.6 }),
      goldTrim
    )
  );
  cockpitGold.position.set(0, 0.44, 0.152);
  torso.add(cockpitGold);

  const collarRing = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.022, 10, 24), goldTrim));
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 0.528, 0.0);
  torso.add(collarRing);

  // Dual-Thruster Backpack
  const backpack = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.27, botW: 0.30, h: 0.29, topD: 0.11, botD: 0.135, bevel: 0.014, power: 2.6 }),
      darkFrame
    )
  );
  backpack.position.set(0, 0.36, -0.19);
  torso.add(backpack);

  [-1, 1].forEach((side) => {
    const thruster = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.085, 14), chromeMetal));
    thruster.position.set(side * 0.082, 0.20, -0.215);
    thruster.rotation.x = 0.28;
    torso.add(thruster);

    const thrusterCore = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.06, 12), copperAccent));
    thrusterCore.position.set(side * 0.082, 0.19, -0.22);
    thrusterCore.rotation.x = 0.28;
    torso.add(thrusterCore);
  });

  // --- FOREST-EMERALD JACQUARD VELVET OPEN-FRONT JUBBAH & ASYMMETRIC KEFFIYEH ---
  const mantleGeo = createOrganicDrapedRobeGeo({
    height: 1.54,
    openHalfAngle: 0.74,
    shoulderRadius: 0.285,
    waistRadius: 0.265,
    hemRadius: 0.52,
    shoulderCurveHeight: 0.16,
    radialSegments: 48,
    heightSegments: 28,
    foldSeed: 1.4,
    foldDepth: 0.028,
    asymmetry: 0.3,
  });
  const mantle = castReceive(new THREE.Mesh(mantleGeo, emeraldRobeMat));
  mantle.position.set(0, -0.24, -0.04);
  torso.add(mantle);

  const keffiyehCollar = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.034, 10, 26), keffiyehMat));
  keffiyehCollar.rotation.x = Math.PI / 2 + 0.08;
  keffiyehCollar.position.set(0, 0.525, 0.01);
  torso.add(keffiyehCollar);

  // Asymmetric keffiyeh ribbons: longer flowing tail on left (-X), shorter folded tail on right (+X)
  [
    { side: -1, len: 0.54, x: -0.192 },
    { side: 1, len: 0.32, x: 0.188 },
  ].forEach(({ side, len, x }) => {
    const scarfGeo = createScarfTailGeo(0.10, len, side);
    const scarfTail = castReceive(new THREE.Mesh(scarfGeo, keffiyehMat));
    scarfTail.position.set(x, 0.51, 0.14);
    scarfTail.rotation.z = side * -0.05;
    scarfTail.rotation.y = side * 0.16;
    torso.add(scarfTail);

    for (let f = -2; f <= 2; f++) {
      const fringe = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.038, 0.004), goldTrim));
      fringe.position.set(x + side * 0.012 + f * 0.019, 0.51 - len - 0.015, 0.125);
      torso.add(fringe);
    }
  });

  // --- COMPACT AGGRESSIVE SCULPTED RX-78 HEAD (scale = 0.88, 8.5-head ratio!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.545, 0);
  headGroup.scale.setScalar(0.88);
  torso.add(headGroup);

  const neckGeo = createLoftedProfileGeo([
    { y: 0.0, rx: 0.062, rz: 0.062, power: 2.2 },
    { y: 0.075, rx: 0.052, rz: 0.052, power: 2.2 },
  ], 18, true);
  const neck = castReceive(new THREE.Mesh(neckGeo, darkFrame));
  headGroup.add(neck);

  [-1, 1].forEach((side) => {
    const neckPiston = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), chromeMetal));
    neckPiston.position.set(side * 0.052, 0.038, 0.008);
    neckPiston.rotation.z = side * 0.14;
    headGroup.add(neckPiston);
  });

  // Sleek Curved Helmet Cranium (zero boxiness)
  const craniumGeo = createSweptArmorShellGeo({
    stations: [
      { y: 0.07, rx: 0.082, rz: 0.088, offsetZ: -0.008, power: 2.3 },
      { y: 0.14, rx: 0.100, rz: 0.108, offsetZ: -0.005, power: 2.4 },
      { y: 0.21, rx: 0.096, rz: 0.106, offsetZ: -0.006, power: 2.3 },
      { y: 0.26, rx: 0.072, rz: 0.080, offsetZ: -0.010, power: 2.1 },
    ],
    radialSegments: 28,
    frontCrease: 0.10,
    sideBevel: 0.06,
    aoTop: 0.88,
    aoBottom: 0.78,
  });
  const helmet = castReceive(new THREE.Mesh(craniumGeo, whiteArmor));
  headGroup.add(helmet);

  [-1, 1].forEach((side) => {
    const cheekCowl = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.032, botW: 0.024, h: 0.14, topD: 0.14, botD: 0.165, bevel: 0.008, power: 2.4 }),
        whiteArmor
      )
    );
    cheekCowl.position.set(side * 0.088, 0.135, 0.012);
    cheekCowl.rotation.z = side * -0.15;
    cheekCowl.rotation.y = side * -0.14;
    headGroup.add(cheekCowl);

    const vulcan = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.038, 10), chromeMetal));
    vulcan.rotation.x = Math.PI / 2;
    vulcan.position.set(side * 0.05, 0.222, 0.095);
    headGroup.add(vulcan);
  });

  const crest = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.034, botW: 0.044, h: 0.064, topD: 0.19, botD: 0.215, bevel: 0.007, power: 2.5 }),
      whiteArmor
    )
  );
  crest.position.set(0, 0.245, 0.0);
  headGroup.add(crest);

  const crestCamera = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.018), visorMat);
  crestCamera.position.set(0, 0.248, 0.11);
  headGroup.add(crestCamera);

  // Aggressive Brow Overhang + Sharp V-Tapered Faceplate + Crimson Chin
  const browOverhang = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.135, botW: 0.125, h: 0.022, topD: 0.045, botD: 0.04, bevel: 0.004, power: 2.5 }),
      whiteArmor
    )
  );
  browOverhang.position.set(0, 0.198, 0.096);
  browOverhang.rotation.x = 0.25;
  headGroup.add(browOverhang);

  const facePlate = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.112, botW: 0.08, h: 0.094, topD: 0.046, botD: 0.036, bevel: 0.008, power: 2.4 }),
      whiteArmor
    )
  );
  facePlate.position.set(0, 0.12, 0.094);
  headGroup.add(facePlate);

  [-1, 1].forEach((side) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.014), darkFrame);
    slit.position.set(side * 0.022, 0.11, 0.115);
    slit.rotation.z = side * 0.14;
    headGroup.add(slit);
  });

  const chinGuard = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.044, botW: 0.03, h: 0.036, topD: 0.04, botD: 0.03, bevel: 0.005, power: 2.4 }),
      crimsonArmor
    )
  );
  chinGuard.position.set(0, 0.075, 0.104);
  headGroup.add(chinGuard);

  const eyeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.038, 0.034), darkFrame);
  eyeSocket.position.set(0, 0.178, 0.094);
  headGroup.add(eyeSocket);

  const noseBridge = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.042), whiteArmor));
  noseBridge.position.set(0, 0.178, 0.10);
  headGroup.add(noseBridge);

  [-1, 1].forEach((side) => {
    const eyeLens = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.018), visorMat);
    eyeLens.position.set(side * 0.036, 0.178, 0.106);
    eyeLens.rotation.z = side * 0.15;
    headGroup.add(eyeLens);
  });

  const visorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.034, 0.01), visorGlassMat);
  visorGlass.position.set(0, 0.178, 0.12);
  headGroup.add(visorGlass);

  // Sharp Swept Antique-Gold V-Fin
  const vFinCenter = castReceive(
    new THREE.Mesh(
      createTaperedArmorPlateGeo({ topW: 0.04, botW: 0.028, h: 0.05, topD: 0.032, botD: 0.026, bevel: 0.005, power: 2.6 }),
      crimsonArmor
    )
  );
  vFinCenter.position.set(0, 0.22, 0.118);
  headGroup.add(vFinCenter);

  const bladeGeo = createVFinBladeGeo(0.21, 0.024, 0.005, 0.01);
  [-1, 1].forEach((side) => {
    const blade = castReceive(new THREE.Mesh(bladeGeo, goldTrim));
    blade.position.set(side * 0.013, 0.222, 0.122);
    if (side === -1) blade.scale.x = -1;
    blade.rotation.z = side * 0.45;
    headGroup.add(blade);
  });

  // Tightly Wrapped Multi-Fold Emerald Turban + Slightly Tilted Crimson Fez + Tassel
  const turbanWraps = [
    { r: 0.118, tube: 0.032, y: 0.258, rx: Math.PI / 2 + 0.06, rz: 0.08 },
    { r: 0.114, tube: 0.030, y: 0.278, rx: Math.PI / 2 - 0.08, rz: -0.1 },
    { r: 0.106, tube: 0.028, y: 0.296, rx: Math.PI / 2 + 0.04, rz: 0.12 },
  ];
  turbanWraps.forEach((w) => {
    const wrap = castReceive(new THREE.Mesh(new THREE.TorusGeometry(w.r, w.tube, 12, 28), turbanWrapMat));
    wrap.rotation.set(w.rx, 0, w.rz);
    wrap.position.set(0, w.y, -0.015);
    headGroup.add(wrap);
  });

  const fezGroup = new THREE.Group();
  fezGroup.position.set(0, 0.30, -0.015);
  fezGroup.rotation.z = -0.07; // rakish 4 deg tilt
  headGroup.add(fezGroup);

  const fez = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.090, 0.132, 24), fezMat));
  fez.position.y = 0.062;
  fezGroup.add(fez);

  const fezBand = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.091, 0.018, 24), goldTrim));
  fezBand.position.y = 0.01;
  fezGroup.add(fezBand);

  const tasselPivot = new THREE.Group();
  tasselPivot.position.set(0.068, 0.122, 0.01);
  fezGroup.add(tasselPivot);

  const tasselCord = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, 0.062, 8), goldTrim));
  tasselCord.position.set(0.015, -0.028, 0.005);
  tasselCord.rotation.z = 0.48;
  tasselPivot.add(tasselCord);

  for (let ts = -1; ts <= 1; ts++) {
    const strand = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0075, 0.092, 8), goldTrim));
    strand.position.set(0.030 + ts * 0.0055, -0.092, 0.01 + ts * 0.004);
    strand.rotation.z = -0.08 + ts * 0.04;
    tasselPivot.add(strand);
  }

  // --- CURVED DOMED SHOULDER HOODS, SLEEK TAPERED ARMS & 2-SEGMENT FINGERS ---
  const pauldronDomeGeo = createDomedPauldronGeo(0.185, 0.165, 0.22);

  const upperArmGeo = createSweptArmorShellGeo({
    stations: [
      { y: -0.26, rx: 0.045, rz: 0.048, power: 2.3 },
      { y: -0.14, rx: 0.056, rz: 0.060, power: 2.4 },
      { y: -0.03, rx: 0.050, rz: 0.054, power: 2.3 },
    ],
    radialSegments: 22,
    frontCrease: 0.1,
    sideBevel: 0.06,
    aoTop: 0.78,
    aoBottom: 0.78,
  });

  const forearmGeo = createSweptArmorShellGeo({
    stations: [
      { y: -0.245, rx: 0.050, rz: 0.054, power: 2.4 },
      { y: -0.12, rx: 0.064, rz: 0.070, power: 2.6 },
      { y: -0.02, rx: 0.054, rz: 0.058, power: 2.4 },
    ],
    radialSegments: 24,
    frontCrease: 0.12,
    sideBevel: 0.08,
    aoTop: 0.78,
    aoBottom: 0.78,
  });

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.435, 0);
    torso.add(shoulder);

    const shoulderBall = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), chromeMetal));
    shoulderBall.position.set(side * -0.02, -0.01, 0);
    shoulder.add(shoulderBall);

    // Curved Domed Shoulder Hood + Warm-Grey Side Panel + Thruster Slit + Tarnished Gold Trim
    const pauldronDome = castReceive(new THREE.Mesh(pauldronDomeGeo, whiteArmor));
    pauldronDome.position.set(side * 0.038, 0.015, 0);
    pauldronDome.rotation.z = side * -0.20;
    if (side === -1) pauldronDome.scale.x = -1;
    shoulder.add(pauldronDome);

    const pauldronSidePanel = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.024, botW: 0.03, h: 0.078, topD: 0.12, botD: 0.14, bevel: 0.005, power: 2.6 }),
        warmGreyArmor
      )
    );
    pauldronSidePanel.position.set(side * 0.12, 0.0, 0);
    pauldronSidePanel.rotation.z = side * -0.20;
    shoulder.add(pauldronSidePanel);

    const pauldronVent = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.068), darkFrame));
    pauldronVent.position.set(side * 0.128, -0.015, 0);
    pauldronVent.rotation.z = side * -0.20;
    shoulder.add(pauldronVent);

    const pauldronTrim = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.185, botW: 0.195, h: 0.022, topD: 0.215, botD: 0.225, bevel: 0.005, power: 2.5 }),
        goldTrim
      )
    );
    pauldronTrim.position.set(side * 0.046, -0.062, 0);
    pauldronTrim.rotation.z = side * -0.20;
    shoulder.add(pauldronTrim);

    const upperArm = castReceive(new THREE.Mesh(upperArmGeo, whiteArmor));
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const elbowJoint = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.11, 14), darkFrame));
    elbowJoint.rotation.z = Math.PI / 2;
    elbow.add(elbowJoint);

    const elbowPin = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.12, 6), copperAccent));
    elbowPin.rotation.z = Math.PI / 2;
    elbow.add(elbowPin);

    const forearm = castReceive(new THREE.Mesh(forearmGeo, whiteArmor));
    elbow.add(forearm);

    const gauntletRidge = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.028, botW: 0.022, h: 0.16, topD: 0.064, botD: 0.05, bevel: 0.005, power: 2.5 }),
        warmGreyArmor
      )
    );
    gauntletRidge.position.set(side * 0.058, -0.125, 0);
    elbow.add(gauntletRidge);

    const wristCuff = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.105, botW: 0.112, h: 0.025, topD: 0.115, botD: 0.122, bevel: 0.004, power: 2.5 }),
        goldTrim
      )
    );
    wristCuff.position.y = -0.242;
    elbow.add(wristCuff);

    const wrist = new THREE.Group();
    wrist.position.y = -0.272;
    elbow.add(wrist);

    const palm = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.076, botW: 0.082, h: 0.074, topD: 0.04, botD: 0.044, bevel: 0.005, power: 2.4 }),
        darkFrame
      )
    );
    palm.position.y = -0.038;
    wrist.add(palm);

    const palmArmor = castReceive(
      new THREE.Mesh(
        createTaperedArmorPlateGeo({ topW: 0.07, botW: 0.076, h: 0.058, topD: 0.016, botD: 0.016, bevel: 0.004, power: 2.5 }),
        whiteArmor
      )
    );
    palmArmor.position.set(0, -0.038, 0.02);
    wrist.add(palmArmor);

    const fingers = [];
    for (let f = 0; f < 4; f++) {
      const proxPivot = new THREE.Group();
      proxPivot.position.set((f - 1.5) * 0.019, -0.072, 0);
      const proxMesh = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0065, 0.03, 8), darkFrame));
      proxMesh.position.y = -0.015;
      proxPivot.add(proxMesh);

      const distPivot = new THREE.Group();
      distPivot.position.y = -0.029;
      const distMesh = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.005, 0.024, 8), darkFrame));
      distMesh.position.y = -0.012;
      distPivot.add(distMesh);
      proxPivot.add(distPivot);

      wrist.add(proxPivot);
      fingers.push({ proxPivot, distPivot });
    }

    const thumbProx = new THREE.Group();
    thumbProx.position.set(side * -0.044, -0.032, 0.017);
    const thumbProxMesh = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0075, 0.024, 8), darkFrame));
    thumbProxMesh.position.y = -0.012;
    thumbProx.add(thumbProxMesh);

    const thumbDist = new THREE.Group();
    thumbDist.position.y = -0.023;
    const thumbDistMesh = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0055, 0.02, 8), darkFrame));
    thumbDistMesh.position.y = -0.01;
    thumbDist.add(thumbDistMesh);
    thumbProx.add(thumbDist);
    wrist.add(thumbProx);

    return { shoulder, elbow, wrist, fingers, thumbProx, thumbDist };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Sacred RX-78 Hexagonal Shield mounted on Left Forearm outer ridge
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.098, -0.135, 0.015);
  shieldGroup.rotation.y = -Math.PI / 2 + 0.16;

  const shieldBorder = castReceive(new THREE.Mesh(createHexShieldGeo(0.34, 0.64, 0.024, 0.01), whiteArmor));
  shieldBorder.position.z = -0.01;
  const shieldBase = castReceive(new THREE.Mesh(createHexShieldGeo(0.28, 0.57, 0.032, 0.01), crimsonArmor));
  shieldBase.position.z = 0.005;
  const shieldSlit = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.02), darkFrame));
  shieldSlit.position.set(0, 0.18, 0.02);

  const starA = castReceive(
    new THREE.Mesh(createTaperedArmorPlateGeo({ topW: 0.095, botW: 0.095, h: 0.095, topD: 0.02, botD: 0.02, bevel: 0.004 }), goldTrim)
  );
  starA.position.z = 0.025;
  const starB = castReceive(
    new THREE.Mesh(createTaperedArmorPlateGeo({ topW: 0.095, botW: 0.095, h: 0.095, topD: 0.02, botD: 0.02, bevel: 0.004 }), goldTrim)
  );
  starB.position.z = 0.025;
  starB.rotation.z = Math.PI / 4;

  shieldGroup.add(shieldBorder, shieldBase, shieldSlit, starA, starB);
  leftArm.elbow.add(shieldGroup);

  /**
   * Deterministic pose & animation update
   */
  function update(t, action, shotLocalT = t) {
    const breath = Math.sin(t * 2.1) * 0.007;
    bodyPivot.rotation.set(0, 0, 0);
    torso.position.y = 0.06 + breath;
    torso.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);

    tasselPivot.rotation.z = Math.sin(t * 2.8) * 0.06;
    tasselPivot.rotation.x = Math.cos(t * 2.3) * 0.04;

    // Relaxed bent athletic resting arms (zero stiff Roblox hang)
    leftArm.shoulder.rotation.set(0.06, 0.06, -0.16);
    leftArm.elbow.rotation.set(-0.45, 0, 0);
    leftArm.wrist.rotation.set(0, 0, 0);

    rightArm.shoulder.rotation.set(0.06, -0.06, 0.16);
    rightArm.elbow.rotation.set(-0.45, 0, 0);
    rightArm.wrist.rotation.set(0, 0, 0);

    let fingerCurl = 0.45;

    if (action === 'explanatory_gesture') {
      const lift = smoothstep(0.25, 1.2, shotLocalT);
      const sway = Math.sin(t * 2.4) * 0.07;

      rightArm.shoulder.rotation.set(-0.45 * lift + sway, 0.15 * lift, 0.20);
      rightArm.elbow.rotation.set(-1.15 * lift - 0.1 * (1 - lift), 0, 0);
      rightArm.wrist.rotation.set(0, -0.4 * lift, 0);

      leftArm.shoulder.rotation.set(-0.22 * lift - sway * 0.5, -0.08 * lift, -0.18);
      leftArm.elbow.rotation.set(-0.78 * lift - 0.15 * (1 - lift), 0, 0);
      fingerCurl = 0.25;
      headGroup.rotation.y = -0.12 + Math.sin(t * 1.1) * 0.04;
    } else if (action === 'comic_tilt') {
      // Deadpan head tilt + puzzled palm upturned
      const tilt = smoothstep(0.2, 0.75, shotLocalT);
      headGroup.rotation.z = 0.19 * tilt;
      headGroup.rotation.y = -0.16 * tilt;
      rightArm.shoulder.rotation.set(-0.35 * tilt, 0.1 * tilt, 0.24);
      rightArm.elbow.rotation.set(-1.1 * tilt - 0.35 * (1 - tilt), 0, 0);
      rightArm.wrist.rotation.y = -0.8 * tilt;
      fingerCurl = 0.12;
    } else if (action === 'dramatic_pose') {
      // Heroic golden-hour perfume-commercial pose
      const pose = smoothstep(0.2, 0.9, shotLocalT);
      torso.rotation.y = -0.14 * pose;
      headGroup.rotation.y = 0.12 * pose;
      headGroup.rotation.x = -0.06 * pose;
      leftArm.shoulder.rotation.set(-0.32 * pose, 0, -0.42 * pose - 0.16 * (1 - pose));
      leftArm.elbow.rotation.set(-0.72 * pose - 0.45 * (1 - pose), 0, 0);
      rightArm.shoulder.rotation.set(-0.42 * pose, 0, 0.45 * pose + 0.16 * (1 - pose));
      rightArm.elbow.rotation.set(-0.75 * pose - 0.45 * (1 - pose), 0, 0);
      fingerCurl = 0.1;
    } else if (action === 'whirl_dervish') {
      // Graceful spinning Sufi whirling dervish
      const spread = smoothstep(0.2, 0.85, shotLocalT);
      bodyPivot.rotation.y = shotLocalT * 2.6;
      leftArm.shoulder.rotation.set(-0.15 * spread, 0, -1.15 * spread - 0.16 * (1 - spread));
      leftArm.elbow.rotation.set(-0.22, 0, 0);
      rightArm.shoulder.rotation.set(-0.15 * spread, 0, 1.15 * spread + 0.16 * (1 - spread));
      rightArm.elbow.rotation.set(-0.22, 0, 0);
      headGroup.rotation.z = 0.08 * spread;
      fingerCurl = 0.08;
    } else if (action === 'wobble_recover') {
      // Comical dizzy damped sway before snapping back upright
      const decay = Math.exp(-shotLocalT * 1.1);
      bodyPivot.rotation.z = Math.sin(shotLocalT * 6.5) * 0.085 * decay;
      headGroup.rotation.z = Math.cos(shotLocalT * 7.2) * 0.12 * decay;
      leftArm.shoulder.rotation.z = -0.35 * decay - 0.16;
      rightArm.shoulder.rotation.z = 0.35 * decay + 0.16;
      fingerCurl = 0.25;
    } else if (action === 'respectful_bow') {
      const bowAmt = smoothstep(0.2, 1.0, shotLocalT);
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(0.06, -0.58, bowAmt);
      rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(-0.06, 0.45, bowAmt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(0.16, -0.22, bowAmt);
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.45, -1.45, bowAmt);
      rightArm.elbow.rotation.z = THREE.MathUtils.lerp(0, -0.45, bowAmt);
      rightArm.wrist.rotation.y = THREE.MathUtils.lerp(0, 0.2, bowAmt);

      torso.rotation.x = 0.28 * bowAmt;
      headGroup.rotation.x = THREE.MathUtils.degToRad(18) * bowAmt;
      fingerCurl = 0.35;
    } else if (action === 'payoff_earthquake_bow') {
      const isClassicDemo = t <= 8.2;
      const openPalms = isClassicDemo
        ? smoothstep(4.6, 5.15, t) * (1 - smoothstep(6.4, 6.85, t))
        : smoothstep(0.0, 0.55, shotLocalT);
      const bowAmt = isClassicDemo ? smoothstep(6.8, 7.45, t) : 0;

      leftArm.shoulder.rotation.x = -0.48 * openPalms + 0.06 * (1 - openPalms);
      leftArm.shoulder.rotation.z = -0.42 * openPalms - 0.16 * (1 - openPalms);
      leftArm.elbow.rotation.x = -0.85 * openPalms - 0.45 * (1 - openPalms);
      leftArm.wrist.rotation.y = 0.7 * openPalms;

      rightArm.shoulder.rotation.x = -0.48 * openPalms + 0.06 * (1 - openPalms);
      rightArm.shoulder.rotation.z = 0.42 * openPalms + 0.16 * (1 - openPalms);
      rightArm.elbow.rotation.x = -0.85 * openPalms - 0.45 * (1 - openPalms);
      rightArm.wrist.rotation.y = -0.7 * openPalms;

      fingerCurl = 0.45 * (1 - openPalms) + 0.05 * openPalms;

      if (bowAmt > 0) {
        rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.58, bowAmt);
        rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, 0.45, bowAmt);
        rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.22, bowAmt);
        rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -1.45, bowAmt);
        rightArm.elbow.rotation.z = THREE.MathUtils.lerp(0, -0.45, bowAmt);
        rightArm.wrist.rotation.y = THREE.MathUtils.lerp(rightArm.wrist.rotation.y, 0.2, bowAmt);

        torso.rotation.x = 0.28 * bowAmt;
        headGroup.rotation.x = THREE.MathUtils.degToRad(18) * bowAmt;
        headGroup.rotation.y = THREE.MathUtils.lerp(-0.1, 0, bowAmt);
        fingerCurl = THREE.MathUtils.lerp(fingerCurl, 0.35, bowAmt);
      } else {
        headGroup.rotation.y = -0.1;
      }
    }

    [leftArm, rightArm].forEach((arm, idx) => {
      const side = idx === 0 ? -1 : 1;
      arm.fingers.forEach(({ proxPivot, distPivot }) => {
        proxPivot.rotation.x = fingerCurl;
        distPivot.rotation.x = fingerCurl * 1.15;
      });
      arm.thumbProx.rotation.z = side * -fingerCurl * 0.5;
      arm.thumbDist.rotation.x = fingerCurl * 0.7;
    });
  }

  return { root, update };
}
