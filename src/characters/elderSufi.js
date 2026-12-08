import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import {
  createClothMaterial,
  createRobeMaps,
  createPortraitSkinMaps,
  createBeardMaps,
  createContactShadowTexture,
} from '../materials.js';
import {
  createLoftedProfileGeo,
  createSculptedHumanHeadGeo,
  createOrganicDrapedRobeGeo,
  createBeardLockGeo,
} from '../geometryUtils.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Elderly Bearded Sufi Master
 * Contrapposto human posture, weathered olive-tan portrait skin, living eyes,
 * 20 sleek salt-and-pepper beard locks, forest-emerald jacquard velvet bisht
 * and unbleached linen ivory thobe with baked per-vertex fold AO.
 */
export function createElderSufi() {
  const root = new THREE.Group();
  root.name = 'ElderlySufiMaster';

  // --- MATERIALS ---
  const skinMaps = createPortraitSkinMaps();
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinMaps.map,
    normalMap: skinMaps.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: skinMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    sheen: 0.16,
    sheenColor: new THREE.Color(0xffbfa0),
    sheenRoughness: 0.85,
  });

  const beardMaps = createBeardMaps();
  const beardMat = new THREE.MeshStandardMaterial({
    map: beardMaps.map,
    normalMap: beardMaps.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.86,
    metalness: 0.0,
    vertexColors: true,
  });

  const silkMaps = createRobeMaps('#E8E2D4', '#D8CEBC', { openFront: false });
  const whiteSilkMat = createClothMaterial({
    map: silkMaps.map,
    normalMap: silkMaps.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: silkMaps.roughnessMap,
    sheen: 0.55,
    sheenRoughness: 0.72,
    sheenColor: 0xfff0d4,
    swayAmount: 0.0,
    swayPinY: 1.0,
    vertexColors: false,
  });

  const thobeMaps = createRobeMaps('#E2D8C5', '#B8922E', { openFront: false });
  const thobeMat = createClothMaterial({
    map: thobeMaps.map,
    normalMap: thobeMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: thobeMaps.roughnessMap,
    sheen: 0.5,
    sheenRoughness: 0.75,
    sheenColor: 0xb8922e,
    swayAmount: 0.015,
    swayPinY: 0.65,
    vertexColors: true,
  });

  const cloakMaps = createRobeMaps('#0A452B', '#B8922E', { openFront: true });
  const cloakMat = createClothMaterial({
    map: cloakMaps.map,
    normalMap: cloakMaps.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: cloakMaps.roughnessMap,
    sheen: 0.65,
    sheenRoughness: 0.7,
    sheenColor: 0xb8922e,
    swayAmount: 0.028,
    swayPinY: 0.62,
    vertexColors: true,
  });

  const cloakTrimMat = createClothMaterial({
    map: cloakMaps.map,
    normalMap: cloakMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: cloakMaps.roughnessMap,
    sheen: 0.65,
    sheenRoughness: 0.7,
    sheenColor: 0xb8922e,
    swayAmount: 0.0,
    swayPinY: 1.0,
    vertexColors: false,
  });

  const sashMat = createClothMaterial({
    color: 0x7c1820,
    roughness: 0.82,
    sheen: 0.65,
    sheenRoughness: 0.65,
    sheenColor: 0xb8922e,
    swayAmount: 0.0,
    swayPinY: 1.0,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xbc9630,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 1.15,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x452614,
    roughness: 0.55,
    metalness: 0.08,
  });

  const amberBeadMat = new THREE.MeshPhysicalMaterial({
    color: 0xc26d1f,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.3,
  });

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe2, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x422816, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0e0a06, roughness: 0.15 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.25,
    envMapIntensity: 1.6,
  });
  const lipShadowMat = new THREE.MeshStandardMaterial({ color: 0x8f5d47, roughness: 0.68 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x946447, roughness: 0.78 });
  const browCreaseMat = new THREE.MeshStandardMaterial({ color: 0x36322b, roughness: 0.88 });

  const castReceive = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // Grounded radial contact-shadow AO disk
  const groundAO = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.88),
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

  // --- TRADITIONAL LEATHER SLIPPERS (subtle asymmetric contrapposto foot placement) ---
  [-1, 1].forEach((side) => {
    const slipper = castReceive(
      new THREE.Mesh(
        createLoftedProfileGeo([
          { y: -0.022, rx: 0.044, rz: 0.095, power: 2.2 },
          { y: 0.0, rx: 0.048, rz: 0.10, power: 2.0 },
          { y: 0.022, rx: 0.036, rz: 0.075, offsetZ: -0.012, power: 2.0 },
        ], 16, true),
        leatherMat
      )
    );
    const zOffset = side === -1 ? 0.155 : 0.115;
    slipper.position.set(side * 0.095, 0.036, zOffset);
    slipper.rotation.y = side * -0.10;
    root.add(slipper);
  });

  // --- LOWER ORGANIC DRAPED UNBLEACHED LINEN THOBE SKIRT ---
  const lowerThobeGeo = createOrganicDrapedRobeGeo({
    height: 0.94,
    openHalfAngle: 0,
    shoulderRadius: 0.215,
    waistRadius: 0.20,
    hemRadius: 0.35,
    shoulderCurveHeight: 0.08,
    radialSegments: 48,
    heightSegments: 22,
    foldSeed: 2.1,
    foldDepth: 0.018,
    asymmetry: 0.35,
  });
  const lowerThobe = castReceive(new THREE.Mesh(lowerThobeGeo, thobeMat));
  lowerThobe.position.y = 0.50;
  lowerThobe.rotation.y = -0.04; // subtle contrapposto hip angle
  root.add(lowerThobe);

  // --- TORSO PIVOT (y = 0.92 for breathing & respectful bow) ---
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  root.add(torso);

  // Sloped-Shoulder Upper Linen Thobe Tunic (tucked cleanly inside outer bisht shoulders)
  const upperThobeGeo = createOrganicDrapedRobeGeo({
    height: 0.50,
    openHalfAngle: 0,
    shoulderRadius: 0.172,
    waistRadius: 0.182,
    hemRadius: 0.195,
    shoulderCurveHeight: 0.11,
    radialSegments: 40,
    heightSegments: 16,
    foldSeed: 0.7,
    foldDepth: 0.008,
    asymmetry: 0.25,
  });
  const upperThobe = castReceive(new THREE.Mesh(upperThobeGeo, thobeMat));
  upperThobe.position.y = 0.22;
  torso.add(upperThobe);

  // Embroidered Tarnished Gold Chest Placket & Collar (clearly visible in front of upperThobe)
  const placket = castReceive(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.28, 0.02), goldTrimMat));
  placket.position.set(0, 0.26, 0.182);
  torso.add(placket);

  const collarBand = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 8, 22), goldTrimMat));
  collarBand.rotation.x = Math.PI / 2;
  collarBand.position.set(0, 0.468, 0.01);
  torso.add(collarBand);

  // Contoured Crimson-and-Gold Woven Waist Sash (Hizam)
  const sashGeo = createLoftedProfileGeo([
    { y: -0.055, rx: 0.214, rz: 0.205, power: 2.0 },
    { y: 0.0, rx: 0.205, rz: 0.198, power: 2.0 },
    { y: 0.055, rx: 0.208, rz: 0.200, power: 2.0 },
  ], 28, true);
  const sash = castReceive(new THREE.Mesh(sashGeo, sashMat));
  sash.position.y = 0.05;
  torso.add(sash);

  const sashGoldTop = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.008, 8, 28), goldTrimMat));
  sashGoldTop.rotation.x = Math.PI / 2;
  sashGoldTop.position.y = 0.104;
  torso.add(sashGoldTop);

  const sashGoldBot = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.008, 8, 28), goldTrimMat));
  sashGoldBot.rotation.x = Math.PI / 2;
  sashGoldBot.position.y = -0.004;
  torso.add(sashGoldBot);

  // --- SLOPED-SHOULDER OPEN-FRONT FOREST-EMERALD JACQUARD VELVET BISHT ---
  const cloakGeo = createOrganicDrapedRobeGeo({
    height: 1.34,
    openHalfAngle: 0.56,
    shoulderRadius: 0.24,
    waistRadius: 0.235,
    hemRadius: 0.42,
    shoulderCurveHeight: 0.16,
    radialSegments: 48,
    heightSegments: 28,
    foldSeed: 3.3,
    foldDepth: 0.026,
    asymmetry: 0.35,
  });
  const outerCloak = castReceive(new THREE.Mesh(cloakGeo, cloakMat));
  outerCloak.position.set(0, -0.17, -0.015);
  torso.add(outerCloak);

  // --- ANATOMICAL HEAD, LIVING EYES, 20 SLEEK SALT-AND-PEPPER BEARD LOCKS & TURBAN ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.525, 0);
  torso.add(headGroup);

  const neckGeo = createLoftedProfileGeo([
    { y: -0.01, rx: 0.066, rz: 0.064, power: 2.0 },
    { y: 0.035, rx: 0.056, rz: 0.054, power: 2.0 },
    { y: 0.075, rx: 0.052, rz: 0.052, power: 2.0 },
  ], 18, true);
  const neck = castReceive(new THREE.Mesh(neckGeo, skinMat));
  headGroup.add(neck);

  const headMesh = castReceive(new THREE.Mesh(createSculptedHumanHeadGeo(0.114), skinMat));
  headMesh.position.y = 0.115;
  headGroup.add(headMesh);

  const noseBridge = castReceive(
    new THREE.Mesh(
      createLoftedProfileGeo([
        { y: -0.022, rx: 0.012, rz: 0.016, power: 2.0 },
        { y: 0.022, rx: 0.008, rz: 0.011, power: 2.0 },
      ], 12, true),
      skinMat
    )
  );
  noseBridge.position.set(0, 0.118, 0.104);
  noseBridge.rotation.x = -0.24;
  headGroup.add(noseBridge);

  const noseTip = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), skinMat));
  noseTip.position.set(0, 0.096, 0.116);
  headGroup.add(noseTip);

  [-1, 1].forEach((side) => {
    const nostrilWing = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), skinMat));
    nostrilWing.position.set(side * 0.012, 0.093, 0.109);
    headGroup.add(nostrilWing);
  });

  const mouth = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 8), lipShadowMat));
  mouth.scale.set(1.2, 0.34, 0.55);
  mouth.position.set(0, 0.064, 0.098);
  headGroup.add(mouth);

  const browLockGeo = createBeardLockGeo(0.036, 0.0055, 0.0018, 0.005, 0.01, 0.72);
  [-1, 1].forEach((side) => {
    const socket = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), socketMat));
    socket.scale.set(1.2, 0.85, 0.35);
    socket.position.set(side * 0.033, 0.128, 0.088);
    headGroup.add(socket);

    const browLock = castReceive(new THREE.Mesh(browLockGeo, beardMat));
    browLock.position.set(side * 0.016, 0.146, 0.099);
    browLock.rotation.z = side * 1.38;
    browLock.rotation.y = side * -0.2;
    headGroup.add(browLock);

    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 10), scleraMat);
    eyeWhite.scale.set(1.15, 0.75, 0.65);
    eyeWhite.position.set(side * 0.033, 0.128, 0.095);
    headGroup.add(eyeWhite);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0076, 12, 10), irisMat);
    iris.position.set(side * 0.033, 0.128, 0.102);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), pupilMat);
    pupil.position.set(side * 0.033, 0.128, 0.107);
    headGroup.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 12, 10), corneaMat);
    cornea.position.set(side * 0.033, 0.128, 0.103);
    headGroup.add(cornea);

    const upperLid = castReceive(
      new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), skinMat)
    );
    upperLid.position.set(side * 0.033, 0.130, 0.096);
    upperLid.rotation.x = 0.35;
    headGroup.add(upperLid);

    const ear = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), skinMat));
    ear.scale.set(0.42, 0.95, 0.72);
    ear.position.set(side * 0.095, 0.11, -0.005);
    headGroup.add(ear);
  });

  // --- 20 SLEEK, TIGHTER SALT-AND-PEPPER BEARD LOCKS (no puffy snowball mass!) ---
  const beardGroup = new THREE.Group();
  headGroup.add(beardGroup);

  const lockSpecs = [
    // Pointed/dignified central chin beard tapering over upper collar
    { x: 0.0, y: 0.044, z: 0.088, len: 0.185, br: 0.015, tr: 0.002, cz: 0.020, cx: 0.0, ao: 0.80 },
    { x: -0.014, y: 0.048, z: 0.086, len: 0.175, br: 0.014, tr: 0.002, cz: 0.018, cx: -0.006, ao: 0.78 },
    { x: 0.014, y: 0.048, z: 0.086, len: 0.175, br: 0.014, tr: 0.002, cz: 0.018, cx: 0.006, ao: 0.78 },
    { x: -0.028, y: 0.052, z: 0.080, len: 0.155, br: 0.013, tr: 0.002, cz: 0.016, cx: -0.010, ao: 0.75 },
    { x: 0.028, y: 0.052, z: 0.080, len: 0.155, br: 0.013, tr: 0.002, cz: 0.016, cx: 0.010, ao: 0.75 },
    { x: -0.007, y: 0.032, z: 0.091, len: 0.175, br: 0.013, tr: 0.0018, cz: 0.020, cx: 0.004, ao: 0.84 },
    { x: 0.007, y: 0.032, z: 0.091, len: 0.175, br: 0.013, tr: 0.0018, cz: 0.020, cx: -0.004, ao: 0.84 },
    // Under-jaw inner depth shadow locks
    { x: 0.0, y: 0.024, z: 0.072, len: 0.15, br: 0.015, tr: 0.003, cz: 0.012, cx: 0.0, ao: 0.58 },
    { x: -0.020, y: 0.026, z: 0.070, len: 0.14, br: 0.014, tr: 0.003, cz: 0.012, cx: -0.005, ao: 0.58 },
    { x: 0.020, y: 0.026, z: 0.070, len: 0.14, br: 0.014, tr: 0.003, cz: 0.012, cx: 0.005, ao: 0.58 },
    // Cheek-hugging jawline & sideburn locks
    { x: -0.044, y: 0.066, z: 0.068, len: 0.13, br: 0.012, tr: 0.002, cz: 0.012, cx: -0.010, ao: 0.70 },
    { x: 0.044, y: 0.066, z: 0.068, len: 0.13, br: 0.012, tr: 0.002, cz: 0.012, cx: 0.010, ao: 0.70 },
    { x: -0.058, y: 0.086, z: 0.054, len: 0.12, br: 0.011, tr: 0.002, cz: 0.010, cx: -0.012, ao: 0.68 },
    { x: 0.058, y: 0.086, z: 0.054, len: 0.12, br: 0.011, tr: 0.002, cz: 0.010, cx: 0.012, ao: 0.68 },
    { x: -0.070, y: 0.104, z: 0.040, len: 0.105, br: 0.011, tr: 0.0018, cz: 0.008, cx: -0.010, ao: 0.66 },
    { x: 0.070, y: 0.104, z: 0.040, len: 0.105, br: 0.011, tr: 0.0018, cz: 0.008, cx: 0.010, ao: 0.66 },
    // Sunlit front sculpted strand highlights
    { x: -0.018, y: 0.042, z: 0.094, len: 0.15, br: 0.011, tr: 0.0015, cz: 0.019, cx: -0.006, ao: 0.88 },
    { x: 0.018, y: 0.042, z: 0.094, len: 0.15, br: 0.011, tr: 0.0015, cz: 0.019, cx: 0.006, ao: 0.88 },
    { x: 0.0, y: 0.038, z: 0.096, len: 0.165, br: 0.012, tr: 0.0015, cz: 0.021, cx: 0.003, ao: 0.90 },
    { x: 0.0, y: 0.018, z: 0.090, len: 0.15, br: 0.012, tr: 0.0018, cz: 0.015, cx: -0.003, ao: 0.78 },
  ];

  lockSpecs.forEach((lk) => {
    const geo = createBeardLockGeo(lk.len, lk.br, lk.tr, lk.cz, lk.cx, lk.ao);
    const mesh = castReceive(new THREE.Mesh(geo, beardMat));
    mesh.position.set(lk.x, lk.y, lk.z);
    beardGroup.add(mesh);
  });

  // 4 layered curved mustache locks
  [-1, 1].forEach((side) => {
    const m1 = castReceive(new THREE.Mesh(createBeardLockGeo(0.052, 0.011, 0.0025, 0.007, side * 0.020, 0.82), beardMat));
    m1.position.set(side * 0.006, 0.079, 0.107);
    m1.rotation.z = side * 1.15;
    beardGroup.add(m1);

    const m2 = castReceive(new THREE.Mesh(createBeardLockGeo(0.044, 0.009, 0.002, 0.005, side * 0.016, 0.76), beardMat));
    m2.position.set(side * 0.011, 0.075, 0.106);
    m2.rotation.z = side * 1.05;
    beardGroup.add(m2);
  });

  const turbanBrowTrim = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.0065, 8, 24), browCreaseMat));
  turbanBrowTrim.rotation.x = Math.PI / 2;
  turbanBrowTrim.position.set(0, 0.172, 0.004);
  headGroup.add(turbanBrowTrim);

  // Hand-Wrapped Off-White Linen Turban (Imamah) + Emerald Kupiah + Draped Shamla Tail
  const kupiah = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.096, 0.10, 22), cloakTrimMat));
  kupiah.position.y = 0.228;
  headGroup.add(kupiah);

  const imamahFolds = [
    { r: 0.112, tube: 0.033, y: 0.184, rx: Math.PI / 2 + 0.10, ry: 0.06, rz: 0.16 },
    { r: 0.115, tube: 0.033, y: 0.198, rx: Math.PI / 2 - 0.12, ry: -0.05, rz: -0.18 },
    { r: 0.111, tube: 0.031, y: 0.214, rx: Math.PI / 2 + 0.13, ry: 0.07, rz: 0.22 },
    { r: 0.106, tube: 0.029, y: 0.228, rx: Math.PI / 2 - 0.08, ry: -0.06, rz: -0.12 },
    { r: 0.098, tube: 0.027, y: 0.242, rx: Math.PI / 2 + 0.05, ry: 0.04, rz: 0.09 },
  ];
  imamahFolds.forEach((f) => {
    const fold = castReceive(new THREE.Mesh(new THREE.TorusGeometry(f.r, f.tube, 12, 28), whiteSilkMat));
    fold.rotation.set(f.rx, f.ry, f.rz);
    fold.position.set(0, f.y, 0.0);
    headGroup.add(fold);
  });

  const shamlaGeo = createOrganicDrapedRobeGeo({
    height: 0.28,
    openHalfAngle: 1.95,
    shoulderRadius: 0.034,
    waistRadius: 0.040,
    hemRadius: 0.052,
    shoulderCurveHeight: 0.04,
    radialSegments: 16,
    heightSegments: 12,
    foldSeed: 1.2,
    foldDepth: 0.006,
  });
  const shamla = castReceive(new THREE.Mesh(shamlaGeo, whiteSilkMat));
  shamla.position.set(-0.068, 0.02, -0.095);
  shamla.rotation.z = -0.14;
  shamla.rotation.x = 0.14;
  headGroup.add(shamla);

  // --- CONTOURED SLEEVES, KNUCKLED CLASPED HANDS & STRUNG AMBER TASBIH ---
  const upperSleeveGeo = createLoftedProfileGeo([
    { y: -0.23, rx: 0.076, rz: 0.076, power: 2.0 },
    { y: -0.12, rx: 0.072, rz: 0.072, power: 2.0 },
    { y: -0.01, rx: 0.064, rz: 0.064, power: 2.0 },
  ], 22, true);

  const lowerSleeveGeo = createLoftedProfileGeo([
    { y: -0.21, rx: 0.076, rz: 0.076, power: 2.0 },
    { y: -0.14, rx: 0.072, rz: 0.072, power: 2.0 },
    { y: -0.06, rx: 0.075, rz: 0.075, power: 2.0 },
    { y: 0.0, rx: 0.068, rz: 0.068, power: 2.0 },
  ], 22, true);

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.20, 0.42, 0.0);
    torso.add(shoulder);

    const upperSleeve = castReceive(new THREE.Mesh(upperSleeveGeo, cloakTrimMat));
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    shoulder.add(elbow);

    const elbowWrinkle = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 18), cloakTrimMat));
    elbowWrinkle.rotation.x = Math.PI / 2;
    elbowWrinkle.position.y = 0.0;
    elbow.add(elbowWrinkle);

    const lowerSleeve = castReceive(new THREE.Mesh(lowerSleeveGeo, cloakTrimMat));
    elbow.add(lowerSleeve);

    const cuffGold = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.008, 8, 20), goldTrimMat));
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.205;
    elbow.add(cuffGold);

    const innerCuff = castReceive(
      new THREE.Mesh(
        createLoftedProfileGeo([
          { y: -0.235, rx: 0.044, rz: 0.042, power: 2.0 },
          { y: -0.18, rx: 0.048, rz: 0.046, power: 2.0 },
        ], 16, true),
        thobeMat
      )
    );
    elbow.add(innerCuff);

    const hand = new THREE.Group();
    hand.position.y = -0.242;
    elbow.add(hand);

    const palm = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), skinMat));
    palm.scale.set(0.95, 1.25, 0.6);
    palm.position.y = -0.024;
    hand.add(palm);

    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.0135;
      const prox = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.006, 0.024, 8), skinMat));
      prox.position.set(fx, -0.052, 0.006);
      prox.rotation.x = 0.45;
      hand.add(prox);

      const dist = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0045, 0.02, 8), skinMat));
      dist.position.set(fx, -0.068, 0.016);
      dist.rotation.x = 0.85;
      hand.add(dist);
    }

    const thumb = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.006, 0.034, 8), skinMat));
    thumb.position.set(side * -0.026, -0.025, 0.018);
    thumb.rotation.z = side * 0.55;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const tasbihPivot = new THREE.Group();
  tasbihPivot.position.set(0.0, 0.145, 0.235);
  torso.add(tasbihPivot);

  const tasbihCord = castReceive(new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0022, 6, 24), goldTrimMat));
  tasbihCord.scale.set(0.75, 1.4, 1.0);
  tasbihCord.position.set(0, -0.065, 0);
  tasbihPivot.add(tasbihCord);

  const beadCount = 16;
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    const bead = castReceive(new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 10), amberBeadMat));
    bead.position.set(Math.sin(a) * 0.033, -0.065 + Math.cos(a) * 0.062, Math.sin(a) * 0.008);
    tasbihPivot.add(bead);
  }

  for (let ts = -1; ts <= 1; ts++) {
    const strand = castReceive(new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.005, 0.048, 8), goldTrimMat));
    strand.position.set(ts * 0.004, -0.15, ts * 0.002);
    strand.rotation.z = ts * 0.06;
    tasbihPivot.add(strand);
  }

  /**
   * Deterministic pose & animation update (with subtle contrapposto shoulder/hip counter-twist)
   */
  function update(t, action, shotLocalT = t) {
    const breath = Math.sin(t * 1.9 + 0.7) * 0.006;
    torso.position.y = 0.92 + breath;
    torso.rotation.set(0, 0.06, 0); // subtle natural contrapposto counter-twist
    headGroup.rotation.set(0, 0.14, 0);

    tasbihPivot.rotation.z = Math.sin(t * 1.8 + 0.5) * 0.045;
    tasbihPivot.rotation.x = Math.cos(t * 1.5) * 0.03;

    // Natural relaxed clasped-hands pose (left hand resting gently over right wrist)
    leftArm.shoulder.rotation.set(-0.20, 0.04, -0.14);
    leftArm.elbow.rotation.set(-0.82, 0, 0.60);
    leftArm.hand.rotation.set(0.15, 0.3, 0.15);

    rightArm.shoulder.rotation.set(-0.16, -0.04, 0.14);
    rightArm.elbow.rotation.set(-0.74, 0, -0.56);
    rightArm.hand.rotation.set(0.15, -0.3, -0.15);

    if (action === 'explanatory_gesture') {
      headGroup.rotation.x = Math.sin(t * 2.2) * 0.05;
    } else if (action === 'elder_side_eye') {
      // Deadpan skeptical side-eye glance toward Sufi Gundam with slow head shake
      headGroup.rotation.y = 0.28 + Math.sin(shotLocalT * 2.2) * 0.07;
      headGroup.rotation.x = 0.07;
    } else if (action === 'comic_tilt') {
      headGroup.rotation.z = -0.08 * smoothstep(0.2, 0.8, shotLocalT);
      headGroup.rotation.x = Math.sin(t * 3.0) * 0.04;
    } else if (action === 'dramatic_pose' || action === 'whirl_dervish' || action === 'wobble_recover') {
      headGroup.rotation.y = 0.22;
      headGroup.rotation.x = Math.sin(t * 2.0) * 0.04;
    } else if (action === 'respectful_bow') {
      const bowAmt = smoothstep(0.2, 1.0, shotLocalT);
      torso.rotation.x = 0.24 * bowAmt;
      torso.rotation.y = THREE.MathUtils.lerp(0.06, 0.0, bowAmt);
      headGroup.rotation.x = THREE.MathUtils.degToRad(14) * bowAmt;
      headGroup.rotation.y = THREE.MathUtils.lerp(0.14, 0.0, bowAmt);

      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(-0.16, -0.42, bowAmt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(0.14, 0.04, bowAmt);
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.74, -1.18, bowAmt);
      rightArm.elbow.rotation.z = THREE.MathUtils.lerp(-0.56, -0.78, bowAmt);
    } else if (action === 'payoff_earthquake_bow') {
      const bowAmt = t <= 8.2 ? smoothstep(6.85, 7.5, t) : 0;
      torso.rotation.x = 0.24 * bowAmt;
      torso.rotation.y = THREE.MathUtils.lerp(0.06, 0.0, bowAmt);
      headGroup.rotation.x = THREE.MathUtils.degToRad(14) * bowAmt;
      headGroup.rotation.y = THREE.MathUtils.lerp(0.14, 0.0, bowAmt);

      if (bowAmt > 0) {
        rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(-0.16, -0.42, bowAmt);
        rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(0.14, 0.04, bowAmt);
        rightArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.74, -1.18, bowAmt);
        rightArm.elbow.rotation.z = THREE.MathUtils.lerp(-0.56, -0.78, bowAmt);
      }
    }
  }

  return { root, update };
}
