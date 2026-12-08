import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import { createRng } from '../materials.js';

/**
 * S4: Dusk Skyscraper / Minaret Overlook
 * Futuristic lit skyline with crescent moon, circular tower platform, and glowing golden particles.
 */
export function createDuskOverlookScene() {
  const group = new THREE.Group();
  group.name = 'S4_DuskOverlook';

  // Circular tower platform
  const platformMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f3a,
    roughness: 0.48,
    metalness: 0.35,
  });
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.35, 36), platformMat);
  platform.position.y = -0.175;
  platform.receiveShadow = true;
  group.add(platform);

  const goldRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.15, 0.04, 10, 48),
    new THREE.MeshStandardMaterial({
      color: PALETTE.antiqueGold,
      emissive: PALETTE.antiqueGold,
      emissiveIntensity: 0.9,
      roughness: 0.35,
      metalness: 0.7,
    })
  );
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 0.02;
  group.add(goldRing);

  // Futuristic lit skyline + minarets
  const rng = createRng(808);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a2234, roughness: 0.5, metalness: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffc864,
    emissiveIntensity: 1.6,
  });

  for (let i = -5; i <= 5; i++) {
    const h = 4 + rng() * 8;
    const x = i * 2.2 + (rng() - 0.5) * 0.5;
    const z = -10 - rng() * 8;
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), towerMat);
    bldg.position.set(x, h / 2 - 4, z);
    group.add(bldg);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.14, 1.4, 8), winMat);
    spire.position.set(x, h - 4 + 0.7, z);
    group.add(spire);
  }

  // Crescent Moon
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffe6a3,
    emissiveIntensity: 1.8,
  });
  const moon = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 12, 24, Math.PI * 1.35), moonMat);
  moon.position.set(1.6, 3.8, -12);
  moon.rotation.z = 0.7;
  group.add(moon);

  // Glowing floating particles
  const pCount = 80;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (rng() - 0.5) * 5;
    pPos[i * 3 + 1] = rng() * 3.5;
    pPos[i * 3 + 2] = (rng() - 0.5) * 4;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: PALETTE.antiqueGold, size: 0.06, transparent: true, opacity: 0.85 });
  const particles = new THREE.Points(pGeo, pMat);
  group.add(particles);

  function update(t) {
    particles.rotation.y = t * 0.08;
  }

  return { group, update };
}
