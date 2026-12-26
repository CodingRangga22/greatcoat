// The Sunflower Patch: a square of blue gingham from some other garment, sewn on with rope, and planted.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { paintedSurface } from '../look/painted-signs.js';

const HALF = 50;

const gingham = () => {
  const cloth = paintedSurface(256, 256, (b) => {
    b.fillStyle = '#f3ead3';
    b.fillRect(0, 0, 256, 256);
    b.fillStyle = 'rgba(70, 116, 178, 0.55)';
    for (const k of [0, 128]) {
      b.fillRect(k, 0, 64, 256);
      b.fillRect(0, k, 256, 64);
    }
  });
  cloth.map.wrapS = THREE.RepeatWrapping;
  cloth.map.wrapT = THREE.RepeatWrapping;
  cloth.map.repeat.set(8, 8);
  cloth.polygonOffset = true;
  cloth.polygonOffsetFactor = -2;
  cloth.polygonOffsetUnits = -2;
  return cloth;
};

export const sewOnTheSunflowerPatch = () => setOnTheLand('sunflowers', { turn: 0.16 }, (b, solid, group) => {
  const sheet = new THREE.PlaneGeometry(HALF * 2, HALF * 2, 24, 24).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setY(i, solid.ground(p.getX(i), p.getZ(i)) + 0.14);
  sheet.computeVertexNormals();
  const patch = new THREE.Mesh(sheet, gingham());
  patch.receiveShadow = true;
  group.add(patch);
  for (let n = 0; n < 13; n += 1) {
    const at = -HALF + 4 + n * 7.7;
    for (const [x, z, across] of [[at, -HALF, 1], [at, HALF, 1], [-HALF, at, 0], [HALF, at, 0]]) {
      const d = across ? [1.6, 3.4] : [3.4, 1.6];
      const y = solid.ground(x, z);
      b.rope([[x - d[0], y - 0.4, z - d[1]], [x, y + 1.1, z], [x + d[0], y - 0.4, z + d[1]]], 0.5, 'tape', { sides: 7, steps: 8 });
    }
  }
  for (let i = -5; i <= 5; i += 1) {
    for (let j = -5; j <= 5; j += 1) {
      const x = i * 8.4 + (hashOf(i, j) - 0.5) * 3.4;
      const z = j * 8.4 + (hashOf(j + 9, i) - 0.5) * 3.4;
      const y = solid.ground(x, z);
      const h = 7 + hashOf(i + 20, j) * 8;
      const r = 1.7 + hashOf(i, j + 31) * 0.9;
      b.post(0.17, 0.26, h, '#5f7f42', { at: [x, y + h / 2, z], sides: 6 });
      // Every face turns to the south, where the sun does its work.
      const nod = [1.22, 0, 0];
      b.post(r, r * 0.82, 0.24, '#f3b72b', { at: [x, y + h, z + 0.3], turned: nod, sides: 11 });
      b.post(r * 0.52, r * 0.56, 0.46, '#5a3a20', { at: [x, y + h + 0.04, z + 0.42], turned: nod, sides: 12 });
      for (const s of [-1, 1]) b.ball(0.9, '#6d8f48', { at: [x + s * 0.9, y + h * 0.5 + s * 0.5, z], size: [1.2, 0.16, 0.6], turned: [0, 0, s * 0.5], sides: 7 });
      solid.post(x, z, 0.3, y - 1, y + h - 1.5);
    }
  }
});
