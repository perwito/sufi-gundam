import * as THREE from 'three';
import { PALETTE } from './shotScript.js';

/** Deterministic seeded PRNG */
export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

/**
 * Converts a grayscale heightfield canvas into a tangent-space RGB normal map
 * using a 3x3 Sobel gradient operator.
 */
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.0, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d');
  const src = hCtx.getImageData(0, 0, w, h).data;

  const { canvas: nCanvas, ctx: nCtx } = makeCanvas(w, h);
  const dstImg = nCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  nCtx.putImageData(dstImg, 0, 0);
  const tex = new THREE.CanvasTexture(nCanvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Photoreal weathered painted mecha armor PBR maps:
 * recessed panel seams, corner rivets, stenciled markings, crevice dust,
 * chipped bare-metal edge wear, Sobel normalMap, roughnessMap, and metalnessMap.
 */
export function createMechaArmorMaps(baseHex, seed = 42) {
  const size = 512;
  const rng = createRng(seed);
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);
  const { canvas: metalC, ctx: metalCtx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);

  const baseColor = new THREE.Color(baseHex);
  const r = Math.round(baseColor.r * 255);
  const g = Math.round(baseColor.g * 255);
  const b = Math.round(baseColor.b * 255);

  colCtx.fillStyle = `rgb(${r},${g},${b})`;
  colCtx.fillRect(0, 0, size, size);

  // Base roughness ~ 0.48 (gray ~ 122), base metalness ~ 0.22 (gray ~ 56)
  roughCtx.fillStyle = 'rgb(122,122,122)';
  roughCtx.fillRect(0, 0, size, size);

  metalCtx.fillStyle = 'rgb(56,56,56)';
  metalCtx.fillRect(0, 0, size, size);

  heightCtx.fillStyle = 'rgb(140,140,140)';
  heightCtx.fillRect(0, 0, size, size);

  // Subtle painted surface micro-variation
  for (let i = 0; i < 2000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 2 + rng() * 14;
    const delta = (rng() - 0.5) * 14;
    const alpha = 0.04 + rng() * 0.05;
    colCtx.fillStyle = `rgba(${Math.min(255, Math.max(0, r + delta))},${Math.min(
      255,
      Math.max(0, g + delta)
    )},${Math.min(255, Math.max(0, b + delta))},${alpha})`;
    colCtx.beginPath();
    colCtx.arc(x, y, rad, 0, Math.PI * 2);
    colCtx.fill();

    const rv = Math.round(108 + rng() * 38); // 0.42 - 0.57
    roughCtx.fillStyle = `rgba(${rv},${rv},${rv},0.18)`;
    roughCtx.beginPath();
    roughCtx.arc(x, y, rad, 0, Math.PI * 2);
    roughCtx.fill();
  }

  // Panel-line crevices + micro-bevel edge highlight + warm desert dust accumulation
  const gridLines = [96, 256, 416];
  for (const pos of gridLines) {
    colCtx.strokeStyle = 'rgba(158, 128, 88, 0.24)';
    colCtx.lineWidth = 8;
    colCtx.beginPath();
    colCtx.moveTo(0, pos);
    colCtx.lineTo(size, pos);
    colCtx.moveTo(pos, 0);
    colCtx.lineTo(pos, size);
    colCtx.stroke();

    // Bright micro-bevel edge highlight beside seam
    colCtx.strokeStyle = 'rgba(255, 250, 240, 0.16)';
    colCtx.lineWidth = 1.5;
    colCtx.beginPath();
    colCtx.moveTo(0, pos + 2);
    colCtx.lineTo(size, pos + 2);
    colCtx.moveTo(pos + 2, 0);
    colCtx.lineTo(pos + 2, size);
    colCtx.stroke();

    // Crisp recessed 1.5px dark seam
    colCtx.strokeStyle = 'rgba(20, 18, 16, 0.54)';
    colCtx.lineWidth = 1.5;
    colCtx.beginPath();
    colCtx.moveTo(0, pos);
    colCtx.lineTo(size, pos);
    colCtx.moveTo(pos, 0);
    colCtx.lineTo(pos, size);
    colCtx.stroke();

    heightCtx.strokeStyle = 'rgb(35,35,35)';
    heightCtx.lineWidth = 2.0;
    heightCtx.beginPath();
    heightCtx.moveTo(0, pos);
    heightCtx.lineTo(size, pos);
    heightCtx.moveTo(pos, 0);
    heightCtx.lineTo(pos, size);
    heightCtx.stroke();

    roughCtx.strokeStyle = 'rgb(185,185,185)';
    roughCtx.lineWidth = 2.5;
    roughCtx.beginPath();
    roughCtx.moveTo(0, pos);
    roughCtx.lineTo(size, pos);
    roughCtx.moveTo(pos, 0);
    roughCtx.lineTo(pos, size);
    roughCtx.stroke();
  }

  // Corner rivets near panel intersections + subtle vertical oil/rain grime streaks
  for (const gx of gridLines) {
    for (const gy of gridLines) {
      [
        [-10, -10],
        [10, -10],
        [-10, 10],
        [10, 10],
      ].forEach(([ox, oy]) => {
        const rx = gx + ox;
        const ry = gy + oy;
        colCtx.fillStyle = 'rgba(26, 24, 21, 0.52)';
        colCtx.beginPath();
        colCtx.arc(rx, ry, 2.0, 0, Math.PI * 2);
        colCtx.fill();

        // Oil/soot drip streak below rivet
        const dripH = 14 + rng() * 26;
        const dripGrad = colCtx.createLinearGradient(rx, ry, rx, ry + dripH);
        dripGrad.addColorStop(0, 'rgba(35, 30, 24, 0.16)');
        dripGrad.addColorStop(1, 'rgba(35, 30, 24, 0.0)');
        colCtx.fillStyle = dripGrad;
        colCtx.fillRect(rx - 1.2, ry, 2.4, dripH);

        heightCtx.fillStyle = 'rgb(200,200,200)';
        heightCtx.beginPath();
        heightCtx.arc(rx, ry, 1.9, 0, Math.PI * 2);
        heightCtx.fill();
      });
    }
  }

  // Warm desert dust patina near lower panel edge
  const dustPatina = colCtx.createLinearGradient(0, size * 0.72, 0, size);
  dustPatina.addColorStop(0, 'rgba(176, 144, 102, 0.0)');
  dustPatina.addColorStop(1, 'rgba(176, 144, 102, 0.14)');
  colCtx.fillStyle = dustPatina;
  colCtx.fillRect(0, size * 0.72, size, size * 0.28);

  // Chipped bare-metal edge wear along borders & random micro-scratches
  for (let i = 0; i < 160; i++) {
    const onEdge = rng() < 0.45;
    const x1 = onEdge ? (rng() < 0.5 ? rng() * 18 : size - rng() * 18) : rng() * size;
    const y1 = rng() * size;
    const len = 5 + rng() * 20;
    const ang = rng() * Math.PI * 2;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;

    // Bare titanium/steel gleam where paint chipped
    colCtx.strokeStyle = 'rgba(195, 198, 202, 0.35)';
    colCtx.lineWidth = onEdge ? 2.0 : 1.0;
    colCtx.beginPath();
    colCtx.moveTo(x1, y1);
    colCtx.lineTo(x2, y2);
    colCtx.stroke();

    metalCtx.strokeStyle = 'rgb(192,192,192)'; // ~0.75 metalness on chips
    metalCtx.lineWidth = onEdge ? 2.4 : 1.2;
    metalCtx.beginPath();
    metalCtx.moveTo(x1, y1);
    metalCtx.lineTo(x2, y2);
    metalCtx.stroke();

    roughCtx.strokeStyle = 'rgb(84,84,84)'; // ~0.33 roughness on bare metal
    roughCtx.lineWidth = onEdge ? 2.4 : 1.2;
    roughCtx.beginPath();
    roughCtx.moveTo(x1, y1);
    roughCtx.lineTo(x2, y2);
    roughCtx.stroke();

    heightCtx.strokeStyle = 'rgb(95,95,95)';
    heightCtx.lineWidth = 1.2;
    heightCtx.beginPath();
    heightCtx.moveTo(x1, y1);
    heightCtx.lineTo(x2, y2);
    heightCtx.stroke();
  }

  // Subtle stenciled service markings
  colCtx.fillStyle = 'rgba(40, 38, 35, 0.22)';
  colCtx.fillRect(114, 112, 26, 4);
  colCtx.fillRect(114, 120, 14, 3);
  colCtx.fillRect(274, 270, 22, 4);

  // Edge AO shading
  const grad = colCtx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.16)');
  grad.addColorStop(0.05, 'rgba(0,0,0,0)');
  grad.addColorStop(0.95, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  colCtx.fillStyle = grad;
  colCtx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const metalnessMap = new THREE.CanvasTexture(metalC);
  metalnessMap.wrapS = metalnessMap.wrapT = THREE.RepeatWrapping;

  const normalMap = heightCanvasToNormalTexture(heightC, 2.2, 1, 1);

  return { map, normalMap, roughnessMap, metalnessMap };
}

export function createMechaMaterial(baseHex, options = {}) {
  const { map, normalMap, roughnessMap, metalnessMap } = createMechaArmorMaps(baseHex, options.seed || 42);
  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    metalnessMap,
    roughness: options.roughness ?? 1.0,
    metalness: options.metalness ?? 1.0,
    envMapIntensity: options.envMapIntensity ?? 1.0,
    vertexColors: options.vertexColors ?? false,
    ...options.extra,
  });
}

/**
 * Procedural woven Keffiyeh / Shemagh texture with crisp crimson & charcoal lattice
 */
export function createKeffiyehTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#F4EFE4';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.strokeStyle = '#8A1C24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y + 2);
      ctx.lineTo(x + step - 2, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step - 2);
      ctx.lineTo(x + 2, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(42, 34, 34, 0.36)';
      ctx.fillRect(x + step * 0.36, y + step * 0.36, step * 0.28, step * 0.28);

      ctx.fillStyle = 'rgba(138, 28, 36, 0.45)';
      ctx.fillRect(x + step * 0.42, y + step * 0.42, step * 0.16, step * 0.16);

      ctx.fillStyle = 'rgba(138, 28, 36, 0.55)';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + step - 4, y, 4, 4);
    }
  }

  ctx.fillStyle = '#8A1C24';
  ctx.fillRect(0, 0, size, 24);
  ctx.fillRect(0, size - 24, size, 24);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(0, 6, size, 10);
  ctx.fillRect(0, size - 16, size, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 2.5);
  return tex;
}

/**
 * Procedural gold-embroidered robe PBR maps (map, normalMap, roughnessMap, bumpMap)
 */
export function createRobeMaps(baseHex = '#0A452B', trimHex = '#B8922E', options = {}) {
  const { openFront = false } = options;
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);
  const rng = createRng(77);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  heightCtx.fillStyle = 'rgb(128,128,128)';
  heightCtx.fillRect(0, 0, size, size);

  // Matte velvet/linen roughness ~ 0.88 (224)
  roughCtx.fillStyle = 'rgb(224,224,224)';
  roughCtx.fillRect(0, 0, size, size);

  // Tone-on-tone Islamic geometric damask jacquard micro-pattern
  const dStep = 32;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  ctx.lineWidth = 1.2;
  heightCtx.strokeStyle = 'rgb(142,142,142)';
  heightCtx.lineWidth = 1.2;
  roughCtx.strokeStyle = 'rgb(202,202,202)';
  roughCtx.lineWidth = 1.2;
  for (let y = 0; y < size; y += dStep) {
    for (let x = 0; x < size; x += dStep) {
      [ctx, heightCtx, roughCtx].forEach((c) => {
        c.beginPath();
        c.moveTo(x + dStep * 0.5, y + 3);
        c.lineTo(x + dStep - 3, y + dStep * 0.5);
        c.lineTo(x + dStep * 0.5, y + dStep - 3);
        c.lineTo(x + 3, y + dStep * 0.5);
        c.closePath();
        c.stroke();
      });
    }
  }

  // Woven linen threads + vertical drapery striations
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = `rgba(255,255,255,${0.015 + rng() * 0.022})`;
    ctx.fillRect(0, y, size, 1);
    const bv = Math.round(120 + rng() * 18);
    heightCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    heightCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    ctx.fillStyle = `rgba(0,0,0,${0.02 + rng() * 0.028})`;
    ctx.fillRect(x, 0, 1, size);
    const bv = Math.round(116 + rng() * 22);
    heightCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    heightCtx.fillRect(x, 0, 1, size);
  }

  // Raised gold-embroidered hem border (glossier ~0.38 roughness)
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, size - 26, size, 10);
  ctx.fillRect(0, size - 11, size, 5);
  heightCtx.fillStyle = 'rgb(220,220,220)';
  heightCtx.fillRect(0, size - 26, size, 10);
  heightCtx.fillRect(0, size - 11, size, 5);
  roughCtx.fillStyle = 'rgb(98,98,98)';
  roughCtx.fillRect(0, size - 26, size, 10);
  roughCtx.fillRect(0, size - 11, size, 5);

  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 2.5;
  heightCtx.strokeStyle = 'rgb(225,225,225)';
  heightCtx.lineWidth = 2.5;
  roughCtx.strokeStyle = 'rgb(102,102,102)';
  roughCtx.lineWidth = 2.5;
  for (let x = 0; x < size; x += 24) {
    [ctx, heightCtx, roughCtx].forEach((c) => {
      c.beginPath();
      c.moveTo(x + 12, size - 60);
      c.lineTo(x + 22, size - 48);
      c.lineTo(x + 12, size - 36);
      c.lineTo(x + 2, size - 48);
      c.closePath();
      c.stroke();
    });
  }

  if (openFront) {
    const drawLapel = (xStart, dir) => {
      ctx.fillStyle = trimHex;
      ctx.fillRect(xStart, 0, dir * 10, size);
      ctx.fillRect(xStart + dir * 16, 0, dir * 4, size);

      heightCtx.fillStyle = 'rgb(220,220,220)';
      heightCtx.fillRect(xStart, 0, dir * 10, size);
      heightCtx.fillRect(xStart + dir * 16, 0, dir * 4, size);

      roughCtx.fillStyle = 'rgb(98,98,98)';
      roughCtx.fillRect(xStart, 0, dir * 10, size);
      roughCtx.fillRect(xStart + dir * 16, 0, dir * 4, size);

      ctx.strokeStyle = trimHex;
      ctx.lineWidth = 2;
      heightCtx.strokeStyle = 'rgb(220,220,220)';
      heightCtx.lineWidth = 2;
      for (let y = 12; y < size - 64; y += 22) {
        const cx = xStart + dir * 24;
        [ctx, heightCtx].forEach((c) => {
          c.beginPath();
          c.moveTo(cx, y - 6);
          c.lineTo(cx + dir * 5, y);
          c.lineTo(cx, y + 6);
          c.lineTo(cx - dir * 5, y);
          c.closePath();
          c.stroke();
        });
      }
    };
    drawLapel(0, 1);
    drawLapel(size, -1);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(heightC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const normalMap = heightCanvasToNormalTexture(heightC, 1.8, 1, 1);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap, normalMap, roughnessMap };
}

export function createRobeTexture(baseHex = '#0F5E3C', trimHex = '#D4AF37', options = {}) {
  return createRobeMaps(baseHex, trimHex, options).map;
}

/**
 * Portrait-grade elderly skin PBR maps: warm subsurface cheek/nose/ear variation,
 * subtle temple/eye-socket cooling, micro-pore/wrinkle normalMap, and roughnessMap.
 */
export function createPortraitSkinMaps() {
  const size = 512;
  const rng = createRng(191);
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#B47D58';
  colCtx.fillRect(0, 0, size, size);

  heightCtx.fillStyle = 'rgb(128,128,128)';
  heightCtx.fillRect(0, 0, size, size);

  // Natural skin roughness 0.48 - 0.65
  roughCtx.fillStyle = 'rgb(144,144,144)';
  roughCtx.fillRect(0, 0, size, size);

  // Warm rosy subsurface undertone patches + darker crease tonal variation
  for (let i = 0; i < 55; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 22 + rng() * 52;
    const warm = rng() > 0.35;
    const grad = colCtx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, warm ? 'rgba(198, 102, 76, 0.14)' : 'rgba(116, 86, 68, 0.13)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    colCtx.fillStyle = grad;
    colCtx.beginPath();
    colCtx.arc(x, y, rad, 0, Math.PI * 2);
    colCtx.fill();
  }

  // Micro-pores and natural fine skin grain
  for (let i = 0; i < 4500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 0.8 + rng() * 2.2;
    const d = (rng() - 0.5) * 14;
    colCtx.fillStyle = `rgba(${201 + d},${150 + d * 0.8},${112 + d * 0.7},0.10)`;
    colCtx.fillRect(x, y, rad, rad);

    const bv = Math.round(115 + rng() * 26);
    heightCtx.fillStyle = `rgba(${bv},${bv},${bv},0.38)`;
    heightCtx.fillRect(x, y, rad, rad);

    const rv = Math.round(134 + rng() * 38);
    roughCtx.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    roughCtx.fillRect(x, y, rad * 1.5, rad * 1.5);
  }

  // Gentle horizontal forehead lines
  heightCtx.strokeStyle = 'rgba(85,85,85,0.28)';
  heightCtx.lineWidth = 2;
  for (let y = 90; y <= 140; y += 16) {
    heightCtx.beginPath();
    heightCtx.moveTo(40, y);
    heightCtx.quadraticCurveTo(size * 0.5, y + 4, size - 40, y);
    heightCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = heightCanvasToNormalTexture(heightC, 1.5, 1, 1);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  return { map, normalMap, roughnessMap };
}

export function createSkinMaps() {
  const { map, normalMap, roughnessMap } = createPortraitSkinMaps();
  return { map, bumpMap: roughnessMap, normalMap, roughnessMap };
}

/**
 * Realistic salt-and-pepper silver-grey beard hair maps (albedo + Sobel strand normalMap)
 */
export function createBeardMaps() {
  const size = 256;
  const rng = createRng(404);
  const { canvas, ctx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);

  ctx.fillStyle = '#C2BEB5';
  ctx.fillRect(0, 0, size, size);
  heightCtx.fillStyle = 'rgb(128,128,128)';
  heightCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 1.5) {
    const pick = rng();
    const shade = pick > 0.7 ? '#E8E4DA' : pick > 0.32 ? '#C2BEB5' : '#9A968E';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1 + rng() * 1.4;

    const hv = Math.round(90 + rng() * 135);
    heightCtx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    heightCtx.lineWidth = 1.4;

    const c1 = (rng() - 0.5) * 8;
    const c2 = (rng() - 0.5) * 8;
    const end = (rng() - 0.5) * 5;

    [ctx, heightCtx].forEach((c) => {
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + c1, size * 0.35, x + c2, size * 0.7, x + end, size);
      c.stroke();
    });
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const normalMap = heightCanvasToNormalTexture(heightC, 2.4, 1, 1);
  return { map, normalMap };
}

export function createBeardTexture() {
  return createBeardMaps().map;
}

/**
 * Botanical Date-Palm Frond alpha-cutout texture (central woody rachis + 42 feather leaflets per side)
 */
export function createPalmFrondTexture() {
  const w = 512;
  const h = 1024;
  const rng = createRng(512);
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  // Central woody rachis tapering from base (y=h) to tip (y=24)
  const rachisGrad = ctx.createLinearGradient(0, h, 0, 20);
  rachisGrad.addColorStop(0, '#7B673D');
  rachisGrad.addColorStop(0.5, '#596F31');
  rachisGrad.addColorStop(1, '#4C6B2C');
  ctx.fillStyle = rachisGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 10, h);
  ctx.lineTo(cx + 10, h);
  ctx.lineTo(cx + 2, 20);
  ctx.lineTo(cx - 2, 20);
  ctx.closePath();
  ctx.fill();

  // 42 pairs of feather leaflets
  const pairs = 42;
  for (let i = 0; i < pairs; i++) {
    const frac = i / (pairs - 1); // 0 at base, 1 at tip
    const y = h - 40 - frac * (h - 70);
    const env = Math.sin(Math.pow(frac, 0.72) * Math.PI);
    const len = 36 + env * 208;
    const width = 9 + env * 7;

    [-1, 1].forEach((side) => {
      const greenShift = Math.round((rng() - 0.5) * 18);
      const r = Math.max(25, Math.min(115, 56 + greenShift));
      const g = Math.max(60, Math.min(148, 102 + greenShift));
      const b = Math.max(20, Math.min(70, 38 + Math.round(greenShift * 0.5)));

      const tipX = cx + side * len;
      const tipY = y - len * (0.28 + frac * 0.35);

      const leafGrad = ctx.createLinearGradient(cx, y, tipX, tipY);
      leafGrad.addColorStop(0, `rgb(${r - 10},${g - 14},${b - 6})`);
      leafGrad.addColorStop(0.65, `rgb(${r + 12},${g + 16},${b + 6})`);
      leafGrad.addColorStop(1, `rgb(${r + 22},${g + 22},${b + 10})`);

      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(cx, y + width * 0.45);
      ctx.quadraticCurveTo(cx + side * len * 0.5, y - len * 0.14 - width * 0.6, tipX, tipY);
      ctx.quadraticCurveTo(cx + side * len * 0.52, y - len * 0.08 + width * 0.55, cx, y - width * 0.45);
      ctx.closePath();
      ctx.fill();

      // Subtle central leaflet vein
      ctx.strokeStyle = 'rgba(155, 185, 95, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.quadraticCurveTo(cx + side * len * 0.5, y - len * 0.11, tipX, tipY);
      ctx.stroke();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial ambient occlusion contact-shadow texture for grounding feet & bases
 */
export function createContactShadowTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cx, size * 0.06, cx, cx, size * 0.48);
  grad.addColorStop(0, 'rgba(20, 14, 8, 0.56)');
  grad.addColorStop(0.55, 'rgba(25, 18, 10, 0.24)');
  grad.addColorStop(1, 'rgba(25, 18, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates pleated cylindrical robe geometry.
 * Three.js CylinderGeometry places theta = 0 at +Z (camera front).
 */
export function createPleatedRobeGeometry({
  radiusTop = 0.22,
  radiusBottom = 0.42,
  height = 1.35,
  openHalfAngle = 0,
  radialSegments = 40,
  heightSegments = 20,
  pleatCount = 10,
  pleatDepth = 0.022,
  flarePower = 1.25,
} = {}) {
  const thetaStart = openHalfAngle;
  const thetaLength = Math.PI * 2 - openHalfAngle * 2;

  const geo = new THREE.CylinderGeometry(
    radiusTop,
    radiusBottom,
    height,
    radialSegments,
    heightSegments,
    true,
    thetaStart,
    thetaLength
  );

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const h = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    const rBase = THREE.MathUtils.lerp(radiusTop, radiusBottom, Math.pow(h, flarePower));
    const theta = Math.atan2(x, z);

    let edgeTaper = 1.0;
    if (openHalfAngle > 0) {
      const absTheta = Math.abs(theta);
      const distFromEdge = Math.max(0, absTheta - openHalfAngle);
      edgeTaper = THREE.MathUtils.smoothstep(distFromEdge, 0.0, 0.28);
    }

    const pleat = Math.sin(theta * pleatCount) * pleatDepth * h * edgeTaper;
    const rFinal = rBase + pleat;

    const currentR = Math.hypot(x, z);
    if (currentR > 1e-5) {
      const scale = rFinal / currentR;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared uniform registry for deterministic cloth wind sway
 */
export const clothUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
};

/**
 * MeshPhysicalMaterial with sheen + normalMap + roughnessMap + vertex-shader wind sway
 */
export function createClothMaterial(options = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: options.color ?? 0xffffff,
    map: options.map ?? null,
    bumpMap: options.bumpMap ?? null,
    bumpScale: options.bumpScale ?? 0.008,
    normalMap: options.normalMap ?? null,
    normalScale: options.normalScale ?? new THREE.Vector2(0.75, 0.75),
    roughnessMap: options.roughnessMap ?? null,
    roughness: options.roughness ?? (options.roughnessMap ? 1.0 : 0.88),
    metalness: 0.0,
    sheen: options.sheen ?? 0.65,
    sheenRoughness: options.sheenRoughness ?? 0.7,
    sheenColor: new THREE.Color(options.sheenColor ?? PALETTE.antiqueGold),
    side: options.side ?? THREE.DoubleSide,
    vertexColors: options.vertexColors ?? false,
  });

  const swayAmount = options.swayAmount ?? 0.045;
  const swayPinY = options.swayPinY ?? 0.85;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clothUniforms.uTime;
    shader.uniforms.uWindStrength = clothUniforms.uWindStrength;
    shader.uniforms.uSwayAmount = { value: swayAmount };
    shader.uniforms.uPinY = { value: swayPinY };

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uTime;
      uniform float uWindStrength;
      uniform float uSwayAmount;
      uniform float uPinY;`
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float clothWeight = clamp((uPinY - position.y) / max(0.25, uPinY + 0.6), 0.0, 1.0);
      clothWeight = clothWeight * clothWeight;
      float wave1 = sin(uTime * 1.9 + position.x * 3.1 + position.z * 2.4);
      float wave2 = cos(uTime * 2.7 + position.y * 4.2 + position.x * 1.7);
      transformed.x += (wave1 * 0.65 + wave2 * 0.35) * uSwayAmount * clothWeight * uWindStrength;
      transformed.z += (wave2 * 0.75 + wave1 * 0.25) * uSwayAmount * clothWeight * uWindStrength;
      transformed.y -= abs(wave1) * uSwayAmount * 0.18 * clothWeight * uWindStrength;`
    );
  };

  return mat;
}

/**
 * Variegated weathered travertine / sandstone tile PBR maps (map, normalMap, roughnessMap)
 */
export function createSandstoneMaps(repeatX = 12, repeatY = 12) {
  const size = 512;
  const rng = createRng(99);
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);

  const step = 128;
  // Per-tile warm ochre / cream / sienna tonal shifts
  for (let ty = 0; ty < size; ty += step) {
    for (let tx = 0; tx < size; tx += step) {
      const shift = (rng() - 0.5) * 20;
      const r = Math.round(218 + shift);
      const g = Math.round(186 + shift * 0.85);
      const b = Math.round(140 + shift * 0.7);
      colCtx.fillStyle = `rgb(${r},${g},${b})`;
      colCtx.fillRect(tx, ty, step, step);

      const rv = Math.round(188 + rng() * 32); // 0.73 - 0.86 tile roughness
      roughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      roughCtx.fillRect(tx, ty, step, step);

      const hv = Math.round(135 + (rng() - 0.5) * 16);
      heightCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      heightCtx.fillRect(tx, ty, step, step);
    }
  }

  // Natural travertine mineral pitting & veins
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 1 + rng() * 6;
    const h = 1 + rng() * 3;
    const d = (rng() - 0.5) * 28;
    colCtx.fillStyle = `rgba(${214 + d},${182 + d},${135 + d},0.18)`;
    colCtx.fillRect(x, y, w, h);

    const b = Math.round(126 + d * 1.6);
    heightCtx.fillStyle = `rgba(${b},${b},${b},0.30)`;
    heightCtx.fillRect(x, y, w, h);
  }

  // Sandy mortar grout joints
  colCtx.strokeStyle = 'rgba(135, 108, 76, 0.65)';
  colCtx.lineWidth = 4;
  heightCtx.strokeStyle = 'rgb(40,40,40)';
  heightCtx.lineWidth = 6;
  roughCtx.strokeStyle = 'rgb(235,235,235)'; // ~0.92 grout roughness
  roughCtx.lineWidth = 6;

  for (let i = 0; i <= size; i += step) {
    [colCtx, heightCtx, roughCtx].forEach((c) => {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, size);
      c.moveTo(0, i);
      c.lineTo(size, i);
      c.stroke();
    });
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const normalMap = heightCanvasToNormalTexture(heightC, 2.4, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  return { map, normalMap, roughnessMap, bumpMap: roughnessMap };
}

/**
 * Weathered limestone ashlar masonry PBR maps for arches & fluted columns
 */
export function createCarvedStoneMaps(repeatX = 3, repeatY = 3) {
  const size = 512;
  const rng = createRng(212);
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: heightC, ctx: heightCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);

  const rowH = 64;
  const colW = 128;

  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    const offset = (row % 2) * (colW * 0.5);
    for (let col = -1; col < size / colW + 1; col++) {
      const x = col * colW + offset;
      const shift = (rng() - 0.5) * 18;
      colCtx.fillStyle = `rgb(${Math.round(220 + shift)},${Math.round(189 + shift * 0.9)},${Math.round(145 + shift * 0.75)})`;
      colCtx.fillRect(x, y, colW, rowH);

      const rv = Math.round(182 + rng() * 34);
      roughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      roughCtx.fillRect(x, y, colW, rowH);

      heightCtx.fillStyle = 'rgb(142,142,142)';
      heightCtx.fillRect(x, y, colW, rowH);

      // Mortar seam
      colCtx.strokeStyle = 'rgba(132, 105, 74, 0.5)';
      colCtx.lineWidth = 2.5;
      colCtx.strokeRect(x, y, colW, rowH);

      heightCtx.strokeStyle = 'rgb(65,65,65)';
      heightCtx.lineWidth = 3;
      heightCtx.strokeRect(x, y, colW, rowH);
    }
  }

  // Fine weathered sandstone grain
  for (let i = 0; i < 3200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = (rng() - 0.5) * 22;
    colCtx.fillStyle = `rgba(${212 + d},${182 + d},${138 + d},0.16)`;
    colCtx.fillRect(x, y, 2.5, 2.5);

    const hv = Math.round(128 + d * 1.4);
    heightCtx.fillStyle = `rgba(${hv},${hv},${hv},0.28)`;
    heightCtx.fillRect(x, y, 2.5, 2.5);
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const normalMap = heightCanvasToNormalTexture(heightC, 2.0, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  return { map, normalMap, roughnessMap };
}

/**
 * Procedural woven red-and-gold Islamic prayer rug texture
 */
export function createPrayerRugTexture() {
  const w = 512;
  const h = 768;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#7E1922';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 18;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  ctx.strokeStyle = '#F0D58C';
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 46, w - 92, h - 92);

  ctx.fillStyle = '#0D4A30';
  ctx.fillRect(64, 64, w - 128, h - 128);

  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(96, h - 96);
  ctx.lineTo(96, 260);
  ctx.quadraticCurveTo(96, 140, w / 2, 104);
  ctx.quadraticCurveTo(w - 96, 140, w - 96, 260);
  ctx.lineTo(w - 96, h - 96);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#8A1C24';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.52, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#EAE2D0';
  for (let x = 16; x < w - 16; x += 10) {
    ctx.fillRect(x, 0, 4, 14);
    ctx.fillRect(x, h - 14, 4, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural concentric Arabic-inspired geometric/calligraphic mandala ring texture
 */
export function createCalligraphyRingTexture(segments = 24, variant = 0) {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const outerR = 470;
  const innerR = 355;

  ctx.strokeStyle = variant === 0 ? '#D4AF37' : '#34D399';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    ctx.strokeStyle = variant === 0 ? '#FFE8A3' : '#6EE7B7';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -(innerR + 22));
    ctx.quadraticCurveTo(18, -(innerR + 65), -6, -(outerR - 22));
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(14, -(innerR + 58), 10, 0, Math.PI * 1.4);
    ctx.stroke();

    ctx.fillStyle = '#D4AF37';
    ctx.save();
    ctx.translate(0, -(innerR + outerR) * 0.5);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates physical PMREM IBL cubemaps (golden-hour & dusk) for realistic metallic/cloth reflections.
 */
export function createGoldenHourEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildEnv = ({ zenith, horizon, ground, sunColor, sunIntensity }) => {
    const envScene = new THREE.Scene();

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uZenith: { value: new THREE.Color(zenith) },
          uHorizon: { value: new THREE.Color(horizon) },
          uGround: { value: new THREE.Color(ground) },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          uniform vec3 uGround;
          varying vec3 vDir;
          void main() {
            float y = vDir.y;
            vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.75, max(0.0, y)));
            col = mix(col, uGround, smoothstep(0.0, 0.45, max(0.0, -y)));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    envScene.add(dome);

    // Bright directional sun orb inside IBL for specular metal glints
    const az = THREE.MathUtils.degToRad(45);
    const el = THREE.MathUtils.degToRad(28);
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(sunColor).multiplyScalar(sunIntensity) })
    );
    sun.position.set(
      Math.cos(el) * Math.sin(az) * 14,
      Math.sin(el) * 14,
      Math.cos(el) * Math.cos(az) * 14
    );
    envScene.add(sun);

    const rt = pmrem.fromScene(envScene, 0.04);
    return rt.texture;
  };

  const golden = buildEnv({
    zenith: 0x6a9bc7,
    horizon: 0xf0d2a5,
    ground: 0x9b7750,
    sunColor: 0xffe4b8,
    sunIntensity: 4.5,
  });

  const dusk = buildEnv({
    zenith: 0x131d36,
    horizon: 0x4b425e,
    ground: 0x1e2230,
    sunColor: 0xffc67d,
    sunIntensity: 2.2,
  });

  pmrem.dispose();
  return { golden, dusk };
}

/**
 * Procedural Rayleigh/Mie Atmospheric Scattering Sky Dome with sun halo & drifting cirrus wisps.
 */
export function createSkyDome() {
  const az = THREE.MathUtils.degToRad(45);
  const el = THREE.MathUtils.degToRad(28);
  const sunDir = new THREE.Vector3(
    Math.cos(el) * Math.sin(az),
    Math.sin(el),
    Math.cos(el) * Math.cos(az)
  ).normalize();

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uZenith: { value: new THREE.Color(0x6a9bc7) },
    uHorizon: { value: new THREE.Color(0xeed0a2) },
    uSunColor: { value: new THREE.Color(0xfff0cf) },
    uCloudOpacity: { value: 0.22 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform float uCloudOpacity;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float y = clamp(dir.y, 0.0, 1.0);

        // Rayleigh gradient from warm ochre horizon to azure zenith
        vec3 sky = mix(uHorizon, uZenith, pow(y, 0.58));

        // Mie forward scattering around sun
        float sunCos = max(dot(dir, uSunDir), 0.0);
        float mieHalo = pow(sunCos, 6.0) * 0.35 + pow(sunCos, 48.0) * 0.45;
        float sunDisk = smoothstep(0.9985, 0.9996, sunCos) * 1.4;
        sky += uSunColor * (mieHalo + sunDisk);

        // Subtle drifting sunlit cirrus wisps in upper sky
        if (dir.y > 0.04 && uCloudOpacity > 0.01) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.4 + vec2(uTime * 0.015, uTime * 0.005);
          float c = noise(uv * 2.2) * 0.6 + noise(uv * 4.8) * 0.4;
          float cirrus = smoothstep(0.54, 0.82, c) * smoothstep(0.04, 0.25, dir.y);
          sky = mix(sky, mix(uHorizon, vec3(1.0, 0.96, 0.88), 0.55), cirrus * uCloudOpacity);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 20), mat);
  mesh.name = 'AtmosphericSkyDome';

  function update(t, sceneKey) {
    uniforms.uTime.value = t;
    if (sceneKey === 'S4') {
      uniforms.uZenith.value.setHex(0x111a30);
      uniforms.uHorizon.value.setHex(0x453d58);
      uniforms.uSunColor.value.setHex(0xffbe73);
      uniforms.uCloudOpacity.value = 0.08;
    } else if (sceneKey === 'S2') {
      uniforms.uZenith.value.setHex(0x7099be);
      uniforms.uHorizon.value.setHex(0xebc68e);
      uniforms.uSunColor.value.setHex(0xffebc2);
      uniforms.uCloudOpacity.value = 0.18;
    } else {
      uniforms.uZenith.value.setHex(0x6a9bc7);
      uniforms.uHorizon.value.setHex(0xeed0a2);
      uniforms.uSunColor.value.setHex(0xfff0cf);
      uniforms.uCloudOpacity.value = 0.22;
    }
  }

  return { mesh, update };
}
