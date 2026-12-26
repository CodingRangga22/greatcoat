// Everybody who could get to the Chin by dawn, with their arms in the air, and their hats rather higher.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { FINISHES, Workbench } from '../look/build-shapes.js';
import { LOOKS, shapeOf } from '../towns/people-wave-from-the-edge.js';

const PEOPLE = 84;
const HATS = 26;
const HAT_COLOURS = ['#f5c22e', '#2f6fb5', '#3f9a5a', '#fff7e6', '#f08a3c'];

function hatShape() {
  const b = new Workbench();
  b.post(0.2, 0.24, 0.26, '#ffffff', { at: [0, 0.13, 0], sides: 12 });
  b.post(0.42, 0.42, 0.05, '#ffffff', { sides: 14 });
  return b.finish().children[0].geometry;
}

/** Some stand along both ends of the planks, and leave the middle to her. The rest are up on the points of the collar. */
const ON_THE_PLANKS = 26;
const PLANKS = 6.1;
const places = Array.from({ length: PEOPLE }, (_, k) => {
  const side = k % 2 ? 1 : -1;
  if (k < ON_THE_PLANKS) return { x: side * (5.6 + hashOf(k, 4) * 4.6), z: -1416 - hashOf(k, 8) * 9, y: closedLandHeight(0, -1420) + PLANKS, big: 1 };
  const x = side * (34 + hashOf(k, 4) * 150);
  const z = -1424 - hashOf(k, 8) * 14;
  return { x, z, y: closedLandHeight(x, z), big: 1.5 };
});

export class CheeringUnderHisChin {
  constructor(scene) {
    this.group = new THREE.Group();
    this.kinds = LOOKS.map((look) => new THREE.InstancedMesh(shapeOf(look, 'both'), FINISHES.matt, Math.ceil(PEOPLE / LOOKS.length)));
    this.hats = new THREE.InstancedMesh(hatShape(), FINISHES.matt, HATS);
    for (let n = 0; n < HATS; n += 1) this.hats.setColorAt(n, new THREE.Color(HAT_COLOURS[n % HAT_COLOURS.length]));
    for (const mesh of [...this.kinds, this.hats]) { mesh.castShadow = true; mesh.frustumCulled = false; this.group.add(mesh); }
    this.seat = new THREE.Object3D();
    scene.add(this.group);
  }

  show(here, clock) {
    this.group.visible = here;
    if (!here) return;
    places.forEach(({ x, y, z, big }, k) => {
      const jump = Math.max(0, Math.sin(clock * 5.5 + k * 1.9)) * 0.5;
      this.seat.position.set(x, y + jump, z);
      this.seat.rotation.set(0, Math.PI + (hashOf(k, 6) - 0.5) * 0.8 + x * 0.012, Math.sin(clock * 6 + k) * 0.1);
      this.seat.scale.setScalar(big * (1 + hashOf(k, 2) * 0.2));
      this.seat.updateMatrix();
      this.kinds[k % LOOKS.length].setMatrixAt(Math.floor(k / LOOKS.length), this.seat.matrix);
    });
    for (let n = 0; n < HATS; n += 1) {
      const { x, y, z } = places[n * 2];
      const t = (clock * 0.55 + hashOf(n, 5)) % 1;
      this.seat.position.set(x, y + 2 + 30 * t * (1 - t) * (0.6 + hashOf(n, 9) * 0.6), z);
      this.seat.rotation.set(t * 9, n, t * 5);
      this.seat.scale.setScalar(1.5);
      this.seat.updateMatrix();
      this.hats.setMatrixAt(n, this.seat.matrix);
    }
    for (const mesh of [...this.kinds, this.hats]) mesh.instanceMatrix.needsUpdate = true;
  }
}
