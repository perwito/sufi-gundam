import * as THREE from 'three';
import { PALETTE } from '../shotScript.js';
import { createRng } from '../materials.js';

/**
 * S2: Sacred Mountain / Desert Ridge
 * Procedural displaced rock ridge overlooking hazy desert valleys and distant white domes/minarets.
 */
export function createDesertRidgeScene() {
  const group = new THREE.Group();
  group.name = 'S2_DesertRidge';

  const rng = createRng(303);

  // Displaced rock ridge platform
  const ridgeGeo = new THREE.PlaneGeometry(18, 12, 48, 32);
  ridgeGeo.rotateX(-Math.PI / 2);
  const pos = ridgeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Keep foreground standing plateau flat near z in [-1.5, 2.5], drop off into valley behind
    const drop = z < -1.5 ? (z + 1.5) * 0.45 : 0;
    const rockNoise = (Math.sin(x * 1.3) * Math.cos(z * 1.1) + (rng() - 0.5) * 0.25) * 0.14;
    pos.setY(i, drop + rockNoise * (Math.abs(x) > 1.5 || z < -1.2 ? 1.0 : 0.15));
  }
  ridgeGeo.computeVertexNormals();

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xb88f5e,
    roughness: 0.9,
    metalness: 0.04,
  });
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.receiveShadow = true;
  group.add(ridge);

  // Distant desert valley & white domes/minarets
  const valley = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 50),
    new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneOchre, roughness: 0.95 })
  );
  valley.rotation.x = -Math.PI / 2;
  valley.position.set(0, -3.5, -24);
  group.add(valley);

  const whiteDomeMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.72 });
  for (let i = -2; i <= 2; i++) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      whiteDomeMat
    );
    dome.position.set(i * 3.8, -3.5, -16 - Math.abs(i));
    group.add(dome);

    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 4.8, 10), whiteDomeMat);
    minaret.position.set(i * 3.8 + 1.4, -1.1, -16.5);
    group.add(minaret);
  }

  return { group, update: () => {} };
}
