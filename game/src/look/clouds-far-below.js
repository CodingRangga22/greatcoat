// Once he is on his feet the sea is a long way down: clouds of cotton wadding lie all round the coat, just under its
// edge, and a few drift about his neck.
import * as THREE from 'three';
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { clamp } from '../coat/smooth-maths.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { mergeParts } from './build-shapes.js';

const TRIED = 760;
const REACH = { x: 3000, north: -3400, south: 2100 };
const ROUND_HIS_NECK = 16;
/** They come down past the edge of the country as it goes up. */
const COME_DOWN = 80;

function puffShape() {
  const white = new THREE.Color(1, 1, 1);
  return mergeParts([[0, 0, 0, 1], [0.85, -0.12, 0.2, 0.72], [-0.75, -0.16, 0.3, 0.68]].map(([x, y, z, r]) => {
    const ball = new THREE.SphereGeometry(r, 15, 9).translate(x, y, z);
    ball.deleteAttribute('uv');
    ball.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ball.attributes.position.count * 3).fill(white.r), 3));
    return ball;
  }));
}

export function cloudsRoundTheCoat() {
  const places = [];
  for (let k = 0; k < TRIED; k += 1) {
    const x = (hashOf(k, 13) * 2 - 1) * REACH.x;
    const z = REACH.south + hashOf(k, 31) * (REACH.north - REACH.south);
    const big = 75 + hashOf(k, 7) * 95;
    if (metresInsideTheCoat(x, z) > -big * 1.5 || Math.hypot(x - HEAD.x, z - HEAD.z) < HEAD.scale * 0.7) continue;
    places.push({ x, z, big, y: -6 + hashOf(k, 23) * 34, at: hashOf(k, 41) });
  }
  for (let k = 0; k < ROUND_HIS_NECK; k += 1) {
    const side = k % 2 ? 1 : -1;
    places.push({ x: side * (330 + hashOf(k, 3) * 700), z: HEAD.z - 120 - hashOf(k, 5) * 420, big: 46 + hashOf(k, 9) * 60, y: 70 + hashOf(k, 15) * 130, at: hashOf(k, 19) });
  }
  const mesh = new THREE.InstancedMesh(puffShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xb9a9c6, emissiveIntensity: 0.34 }), places.length);
  mesh.frustumCulled = false;
  const seat = new THREE.Object3D();
  return {
    mesh,
    /** `share` is how far he has got to his feet, 0 to 1. Afterwards they drift, very slowly. */
    gather(share, clock) {
      places.forEach(({ x, y, z, big, at }, n) => {
        const here = clamp((share - at * 0.35) / 0.35, 0, 1);
        const soft = here * here * (3 - 2 * here);
        seat.position.set(x + Math.sin(clock * 0.02 + at * 40) * 18, y + COME_DOWN * (1 - soft), z);
        seat.rotation.set(0, at * 60, 0);
        seat.scale.set(big * soft + 0.001, big * 0.5 * soft + 0.001, big * soft + 0.001);
        seat.updateMatrix();
        mesh.setMatrixAt(n, seat.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
