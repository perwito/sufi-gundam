import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import { createCalligraphyRingTexture, createRng } from '../materials.js';

/**
 * S3: Cosmic Calligraphy Cutaway
 * Glowing emerald sun orb, concentric counter-rotating Arabic-inspired geometric/calligraphic rings,
 * pulsing volumetric golden sunbeams, snow-capped mountain silhouettes, and warm cumulus clouds.
 */
export function createCosmicCalligraphyScene() {
  const group = new THREE.Group();
  group.name = 'S3_CosmicCalligraphy';

  // Warm golden-emerald sky backdrop sphere
  const skyGeo = new THREE.PlaneGeometry(30, 40);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTopColor: { value: new THREE.Color(0x16322c) },
      uMidColor: { value: new THREE.Color(0x285947) },
      uBotColor: { value: new THREE.Color(0xd8a86a) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uBotColor, uMidColor, smoothstep(0.0, 0.55, vUv.y));
        col = mix(col, uTopColor, smoothstep(0.55, 1.0, vUv.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: false,
  });
  const skyPlane = new THREE.Mesh(skyGeo, skyMat);
  skyPlane.position.set(0, 2.0, -10);
  group.add(skyPlane);

  // Glowing Emerald Sun Orb
  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 2.25, -3.5);
  group.add(sunGroup);

  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 32, 32),
    new THREE.MeshStandardMaterial({
      color: PALETTE.emeraldSun,
      emissive: PALETTE.emeraldSun,
      emissiveIntensity: 2.35,
      roughness: 0.2,
    })
  );
  sunGroup.add(sunOrb);

  // Concentric Counter-Rotating Calligraphic Rings
  const ringTexA = createCalligraphyRingTexture(24, 0);
  const ringTexB = createCalligraphyRingTexture(18, 1);

  const ring1 = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: ringTexA,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring1.position.z = 0.08;
  sunGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: ringTexB,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring2.position.z = 0.04;
  sunGroup.add(ring2);

  // Volumetric Golden Sunbeams (Additive Shader Rays)
  const rayMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffd27d) },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        float a = atan(p.y, p.x);
        float rays = 0.5 + 0.5 * sin(a * 14.0 + uTime * 0.45) * cos(a * 7.0 - uTime * 0.3);
        float falloff = smoothstep(0.5, 0.05, r);
        float alpha = rays * falloff * (0.32 + 0.08 * sin(uTime * 2.2));
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const rayQuad = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), rayMat);
  rayQuad.position.z = -0.1;
  sunGroup.add(rayQuad);

  // Snow-Capped Mountain Silhouettes
  const mtnDarkMat = new THREE.MeshStandardMaterial({ color: 0x26333d, roughness: 0.9 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.65 });

  const peaks = [
    { x: -2.2, h: 2.3, r: 1.7, z: -4.2 },
    { x: 0.1, h: 2.6, r: 2.1, z: -5.0 },
    { x: 2.3, h: 2.1, r: 1.6, z: -4.0 },
  ];
  peaks.forEach((p) => {
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 6), mtnDarkMat);
    mtn.position.set(p.x, p.h * 0.5 - 0.5, p.z);
    group.add(mtn);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.38, p.h * 0.38, 6), snowCapMat);
    cap.position.set(p.x, p.h * 0.81 - 0.5, p.z);
    group.add(cap);
  });

  // Warm Cumulus Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf7dfc2,
    emissive: 0x4a2f18,
    emissiveIntensity: 0.25,
    roughness: 0.95,
  });
  const rng = createRng(505);
  for (let c = 0; c < 6; c++) {
    const cloud = new THREE.Group();
    cloud.position.set((c - 2.5) * 1.4, 0.25 + rng() * 0.6, -2.5 - rng() * 1.5);
    for (let b = 0; b < 4; b++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + rng() * 0.22, 12, 10), cloudMat);
      puff.position.set((b - 1.5) * 0.28, rng() * 0.12, 0);
      cloud.add(puff);
    }
    group.add(cloud);
  }

  function update(t) {
    // Counter-rotate concentric calligraphy rings (±0.08 rad/s)
    ring1.rotation.z = t * 0.08;
    ring2.rotation.z = -t * 0.08;
    rayMat.uniforms.uTime.value = t;
  }

  return { group, update };
}
