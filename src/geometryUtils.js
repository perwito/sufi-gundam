import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function signedPow(val, exp) {
  return Math.sign(val) * Math.pow(Math.abs(val), exp);
}

/**
 * Smooth lofted 3D profile from bottom-to-top cross-section stations.
 */
export function createLoftedProfileGeo(stations, radialSegments = 28, closedEnds = true) {
  const numStations = stations.length;
  const stride = radialSegments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const minY = stations[0].y;
  const maxY = stations[numStations - 1].y;
  const heightSpan = Math.max(1e-5, maxY - minY);

  for (let s = 0; s < numStations; s++) {
    const st = stations[s];
    const pExp = 2.0 / (st.power ?? 2.0);
    const ox = st.offsetX ?? 0;
    const oz = st.offsetZ ?? 0;
    const twist = st.twist ?? 0;
    const v = (st.y - minY) / heightSpan;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const a = u * Math.PI * 2 + twist;
      const sx = signedPow(Math.sin(a), pExp) * st.rx + ox;
      const sz = signedPow(Math.cos(a), pExp) * st.rz + oz;

      positions.push(sx, st.y, sz);
      uvs.push(u, v);
    }
  }

  for (let s = 0; s < numStations - 1; s++) {
    for (let j = 0; j < radialSegments; j++) {
      const i00 = s * stride + j;
      const i10 = s * stride + j + 1;
      const i01 = (s + 1) * stride + j;
      const i11 = (s + 1) * stride + j + 1;

      indices.push(i00, i10, i11);
      indices.push(i00, i11, i01);
    }
  }

  if (closedEnds) {
    const bot = stations[0];
    const botCenterIdx = positions.length / 3;
    positions.push(bot.offsetX ?? 0, bot.y, bot.offsetZ ?? 0);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(botCenterIdx, j + 1, j);
    }

    const top = stations[numStations - 1];
    const topStart = (numStations - 1) * stride;
    const topCenterIdx = positions.length / 3;
    positions.push(top.offsetX ?? 0, top.y, top.offsetZ ?? 0);
    uvs.push(0.5, 1);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(topCenterIdx, topStart + j, topStart + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek non-boxy faceted & curved mecha armor shell (power 2.2..2.8)
 * with angled front ridge crease and baked top/bottom joint cavity AO.
 */
export function createSweptArmorShellGeo({
  stations,
  radialSegments = 28,
  frontCrease = 0.12,
  sideBevel = 0.08,
  aoTop = 0.80,
  aoBottom = 0.78,
} = {}) {
  const numStations = stations.length;
  const stride = radialSegments + 1;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const minY = stations[0].y;
  const maxY = stations[numStations - 1].y;
  const heightSpan = Math.max(1e-5, maxY - minY);

  for (let s = 0; s < numStations; s++) {
    const st = stations[s];
    const pExp = 2.0 / (st.power ?? 2.45);
    const ox = st.offsetX ?? 0;
    const oz = st.offsetZ ?? 0;
    const v = (st.y - minY) / heightSpan;

    // Baked cavity darkening near top and bottom armor seams
    let ao = 1.0;
    if (v < 0.2) ao = THREE.MathUtils.lerp(aoBottom, 1.0, smoothstep(0.0, 0.2, v));
    else if (v > 0.8) ao = THREE.MathUtils.lerp(1.0, aoTop, smoothstep(0.8, 1.0, v));

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const a = u * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);

      let sx = signedPow(sinA, pExp) * st.rx + ox;
      let sz = signedPow(cosA, pExp) * st.rz + oz;

      // Angled front aerodynamic ridge crease (+Z) & sculpted side bevel chamfer
      if (cosA > 0) {
        sz += Math.pow(cosA, 3.0) * st.rz * frontCrease;
      }
      sx *= 1.0 - Math.pow(Math.abs(sinA * cosA), 2.0) * sideBevel;

      // Slight underside/back cavity AO
      const sideAO = cosA < -0.35 ? 0.90 : 1.0;
      const c = ao * sideAO;

      positions.push(sx, st.y, sz);
      uvs.push(u, v);
      colors.push(c, c, c);
    }
  }

  for (let s = 0; s < numStations - 1; s++) {
    for (let j = 0; j < radialSegments; j++) {
      const i00 = s * stride + j;
      const i10 = s * stride + j + 1;
      const i01 = (s + 1) * stride + j;
      const i11 = (s + 1) * stride + j + 1;

      indices.push(i00, i10, i11);
      indices.push(i00, i11, i01);
    }
  }

  // Bottom cap
  const bot = stations[0];
  const botCenterIdx = positions.length / 3;
  positions.push(bot.offsetX ?? 0, bot.y, bot.offsetZ ?? 0);
  uvs.push(0.5, 0);
  colors.push(aoBottom * 0.9, aoBottom * 0.9, aoBottom * 0.9);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(botCenterIdx, j + 1, j);
  }

  // Top cap
  const top = stations[numStations - 1];
  const topStart = (numStations - 1) * stride;
  const topCenterIdx = positions.length / 3;
  positions.push(top.offsetX ?? 0, top.y, top.offsetZ ?? 0);
  uvs.push(0.5, 1);
  colors.push(aoTop * 0.95, aoTop * 0.95, aoTop * 0.95);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(topCenterIdx, topStart + j, topStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved, swept-hood shoulder armor dome over the deltoid with angled skirt flare & inner-edge AO.
 */
export function createDomedPauldronGeo(width = 0.19, height = 0.17, depth = 0.22) {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  return createSweptArmorShellGeo({
    stations: [
      { y: -hh, rx: hw * 1.06, rz: hd * 1.04, offsetX: 0.008, power: 2.6 },
      { y: -hh * 0.45, rx: hw * 1.0, rz: hd * 1.0, power: 2.5 },
      { y: hh * 0.15, rx: hw * 0.88, rz: hd * 0.92, offsetX: -0.006, power: 2.3 },
      { y: hh * 0.7, rx: hw * 0.65, rz: hd * 0.72, offsetX: -0.014, power: 2.1 },
      { y: hh, rx: hw * 0.36, rz: hd * 0.44, offsetX: -0.02, power: 2.0 },
    ],
    radialSegments: 26,
    frontCrease: 0.1,
    sideBevel: 0.06,
    aoTop: 0.92,
    aoBottom: 0.74,
  });
}

/**
 * Tapered beveled trapezoidal armor plate (using sleek swept superellipses, power = 2.8).
 */
export function createTaperedArmorPlateGeo({
  topW = 0.14,
  botW = 0.18,
  h = 0.22,
  topD = 0.08,
  botD = 0.10,
  bevel = 0.012,
  topTiltZ = 0,
  frontSlope = 0,
  power = 2.8,
} = {}) {
  const b = Math.min(bevel, h * 0.22, topW * 0.2, botW * 0.2);
  const hh = h * 0.5;

  return createSweptArmorShellGeo({
    stations: [
      {
        y: -hh,
        rx: Math.max(0.005, botW * 0.5 - b),
        rz: Math.max(0.005, botD * 0.5 - b),
        offsetZ: frontSlope * -0.5,
        power,
      },
      {
        y: -hh + b,
        rx: botW * 0.5,
        rz: botD * 0.5,
        offsetZ: frontSlope * -0.45,
        power,
      },
      {
        y: 0,
        rx: (topW + botW) * 0.25,
        rz: (topD + botD) * 0.25,
        offsetX: topTiltZ * 0.2,
        offsetZ: 0,
        power,
      },
      {
        y: hh - b,
        rx: topW * 0.5,
        rz: topD * 0.5,
        offsetX: topTiltZ * 0.45,
        offsetZ: frontSlope * 0.45,
        power,
      },
      {
        y: hh,
        rx: Math.max(0.005, topW * 0.5 - b),
        rz: Math.max(0.005, topD * 0.5 - b),
        offsetX: topTiltZ * 0.5,
        offsetZ: frontSlope * 0.5,
        power,
      },
    ],
    radialSegments: 24,
    frontCrease: 0.08,
    sideBevel: 0.06,
    aoTop: 0.88,
    aoBottom: 0.84,
  });
}

/**
 * Curved hydraulic hose / braided cable geometry along 3D control points.
 */
export function createCurvedHoseGeo(points, radius = 0.011, tubularSegments = 16, radialSegments = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Vertex-sculpted anatomical human head geometry.
 */
export function createSculptedHumanHeadGeo(radius = 0.114) {
  const geo = new THREE.SphereGeometry(radius, 36, 28);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.88;
    y *= 1.12;
    z *= 0.98;

    if (y < -0.015) {
      const jawT = smoothstep(-0.015, -radius * 1.12, y);
      x *= 1.0 - jawT * 0.34;
      if (z > 0) {
        z += jawT * 0.014 * Math.exp(-(x * x) / 0.0022);
      } else {
        z *= 1.0 - jawT * 0.25;
      }
    }

    if (y > radius * 0.45) {
      const topT = smoothstep(radius * 0.45, radius * 1.12, y);
      x *= 1.0 - topT * 0.08;
    }

    if (z > 0.03) {
      const ax = Math.abs(x);

      const eyeMaskX = Math.exp(-Math.pow((ax - 0.034) / 0.017, 2));
      const eyeMaskY = Math.exp(-Math.pow((y - 0.016) / 0.016, 2));
      z -= eyeMaskX * eyeMaskY * 0.012;

      const browMaskX = Math.exp(-Math.pow(ax / 0.056, 2));
      const browMaskY = Math.exp(-Math.pow((y - 0.038) / 0.012, 2));
      z += browMaskX * browMaskY * 0.008;

      const cheekMaskX = Math.exp(-Math.pow((ax - 0.052) / 0.018, 2));
      const cheekMaskY = Math.exp(-Math.pow((y + 0.01) / 0.018, 2));
      z += cheekMaskX * cheekMaskY * 0.007;
      x += Math.sign(x) * cheekMaskX * cheekMaskY * 0.004;

      const templeMaskX = Math.exp(-Math.pow((ax - 0.078) / 0.015, 2));
      const templeMaskY = Math.exp(-Math.pow((y - 0.035) / 0.022, 2));
      x -= Math.sign(x) * templeMaskX * templeMaskY * 0.006;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Organic draped robe geometry with sloped shoulder curve, asymmetric hand-folded drapery,
 * and baked per-vertex cavity Ambient Occlusion in fold valleys, collar, and lower hem.
 */
export function createOrganicDrapedRobeGeo({
  height = 1.38,
  openHalfAngle = 0,
  shoulderRadius = 0.22,
  waistRadius = 0.20,
  hemRadius = 0.40,
  shoulderCurveHeight = 0.15,
  radialSegments = 48,
  heightSegments = 28,
  foldSeed = 1.0,
  foldDepth = 0.022,
  asymmetry = 0.0,
} = {}) {
  const thetaStart = openHalfAngle;
  const thetaLength = Math.PI * 2 - openHalfAngle * 2;

  const geo = new THREE.CylinderGeometry(
    shoulderRadius,
    hemRadius,
    height,
    radialSegments,
    heightSegments,
    true,
    thetaStart,
    thetaLength
  );

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const shoulderFrac = THREE.MathUtils.clamp(shoulderCurveHeight / height, 0.08, 0.3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const h = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1); // 0 = collar, 1 = hem
    const theta = Math.atan2(x, z);

    let rProfile;
    if (h < shoulderFrac) {
      const st = h / shoulderFrac;
      const curve = Math.sin(st * Math.PI * 0.5);
      rProfile = THREE.MathUtils.lerp(shoulderRadius * 0.54, shoulderRadius, curve);
    } else if (h < 0.36) {
      const wt = (h - shoulderFrac) / (0.36 - shoulderFrac);
      rProfile = THREE.MathUtils.lerp(shoulderRadius, waistRadius, smoothstep(0, 1, wt));
    } else {
      const ht = (h - 0.36) / 0.64;
      rProfile = THREE.MathUtils.lerp(waistRadius, hemRadius, Math.pow(ht, 1.18));
    }

    let edgeTaper = 1.0;
    if (openHalfAngle > 0) {
      const distFromEdge = Math.max(0, Math.abs(theta) - openHalfAngle);
      edgeTaper = smoothstep(0.0, 0.28, distFromEdge);
    }

    // Asymmetric phase modulation so left/right folds never mirror identically
    const asymShift = asymmetry * (Math.sin(theta + h * 1.4) * 0.65);
    const foldEnvelope = smoothstep(0.12, 0.85, h);
    const harmonics =
      Math.sin(theta * 7 + foldSeed + asymShift) +
      0.55 * Math.sin(theta * 13 - foldSeed * 1.7 + asymShift * 0.7) +
      0.3 * Math.cos(theta * 19 + h * 2.0);

    const rFinal = rProfile + harmonics * foldDepth * foldEnvelope * edgeTaper;

    const lateralScale = 1.0 + 0.08 * (1.0 - h);
    const currentR = Math.hypot(x, z);
    if (currentR > 1e-5) {
      const scale = rFinal / currentR;
      pos.setX(i, x * scale * lateralScale);
      pos.setZ(i, z * scale);
    }

    // Bake procedural drapery fold AO into vertex colors:
    // concave fold valleys darken (0.56..0.72), convex ridges stay bright (1.02..1.05)
    const normHarm = THREE.MathUtils.clamp(harmonics / 1.65, -1, 1);
    const foldAO = normHarm < 0
      ? THREE.MathUtils.lerp(1.0, 0.56, -normHarm * foldEnvelope * edgeTaper)
      : THREE.MathUtils.lerp(1.0, 1.04, normHarm * foldEnvelope * edgeTaper);

    // Subtle under-arm/collar shadow AO near top & hem dust/contact darkening near bottom
    const collarAO = h < 0.14 ? THREE.MathUtils.lerp(0.84, 1.0, h / 0.14) : 1.0;
    const hemAO = h > 0.88 ? THREE.MathUtils.lerp(1.0, 0.86, (h - 0.88) / 0.12) : 1.0;

    const ao = THREE.MathUtils.clamp(foldAO * collarAO * hemAO, 0.48, 1.05);
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao * 0.99;
    colors[i * 3 + 2] = ao * 0.97;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gracefully curving, variable-radius tapered hair lock with baked root-to-tip & inner-shadow AO.
 */
export function createBeardLockGeo(
  length = 0.16,
  baseRadius = 0.014,
  tipRadius = 0.002,
  curveZ = 0.02,
  curveX = 0.0,
  innerAO = 0.72
) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(curveX * 0.35, -length * 0.33, curveZ * 0.85),
    new THREE.Vector3(curveX * 0.8, -length * 0.68, curveZ * 0.6),
    new THREE.Vector3(curveX, -length, curveZ * 0.15),
  ]);

  const tubularSegments = 14;
  const radialSegments = 10;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const pts = curve.getPoints(tubularSegments);

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const stride = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const r = THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(u, 0.85)) * (1.0 - Math.pow(u, 5) * 0.8);
    const P = pts[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Root/under-jaw AO smoothly transitioning to sunlit outer curve
    const rootAO = THREE.MathUtils.lerp(innerAO, 1.0, smoothstep(0.0, 0.45, u));

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const ang = v * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const vx = P.x + r * (cosA * N.x + sinA * B.x);
      const vy = P.y + r * (cosA * N.y + sinA * B.y);
      const vz = P.z + r * (cosA * N.z + sinA * B.z);

      const sideShade = THREE.MathUtils.lerp(innerAO * 0.95, 1.0, 0.5 + 0.5 * cosA);
      const ao = rootAO * sideShade;

      positions.push(vx, vy, vz);
      uvs.push(v, u);
      colors.push(ao, ao, ao);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const i00 = i * stride + j;
      const i01 = i * stride + j + 1;
      const i10 = (i + 1) * stride + j;
      const i11 = (i + 1) * stride + j + 1;

      indices.push(i00, i01, i11);
      indices.push(i00, i11, i10);
    }
  }

  const tipCenterIdx = positions.length / 3;
  const endPt = pts[tubularSegments];
  positions.push(endPt.x, endPt.y - 0.002, endPt.z);
  uvs.push(0.5, 1.0);
  colors.push(0.95, 0.95, 0.95);
  const lastRow = tubularSegments * stride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(tipCenterIdx, lastRow + j + 1, lastRow + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
