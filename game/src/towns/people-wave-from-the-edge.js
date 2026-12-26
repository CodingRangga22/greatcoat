// The people of a town that is cut off come down to the edge, where the road to them stops, and wave. When it is joined
// they go home and stand about among the stalls instead, which is what they wanted all along.
import * as THREE from 'three';
import { groundHeight } from '../zips/unzip-the-land-to-get-through.js';
import { FINISHES, mergeParts } from '../look/build-shapes.js';
import { makePerson } from '../errands/people-of-the-country.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { largerFrom } from './carters-on-the-roads.js';
import { TOWNS } from './8-towns-one-in-each-region.js';

const CAME_DOWN = 14;
export const LOOKS = [
  { coat: '#d9b45a', hat: 'flat', hatColour: '#6b4a33', wide: 1.1 },
  { coat: '#3f7f86', hat: 'bun', hatColour: '#8a5a3a', wide: 1.15 },
  { coat: '#7a5aa8', hat: 'tall', hatColour: '#33454c' },
  { coat: '#4f8a4a', hat: 'sou', hatColour: '#f5c22e', wide: 1.05 },
];

/** One person as a single shape: standing, waving one arm, or with both of them in the air. */
export function shapeOf(look, waving) {
  const person = makePerson(look);
  if (waving) person.userData.arms.forEach((arm, n) => { arm.rotation.z = n ? 2.6 : waving === 'both' ? -2.6 : -0.4; });
  person.updateMatrixWorld(true);
  const parts = [];
  person.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return mergeParts(parts);
}

export class PeopleOfTheTowns {
  constructor(scene) {
    const each = Math.ceil((TOWNS.length * CAME_DOWN) / LOOKS.length) + 4;
    this.meshes = [true, false].map((waving) => LOOKS.map((look) => {
      const mesh = new THREE.InstancedMesh(shapeOf(look, waving), FINISHES.matt, each);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }));
    this.seat = new THREE.Object3D();
  }

  update(state, clock, eye) {
    const drawn = this.meshes.map((kind) => kind.map(() => 0));
    for (const [t, town] of TOWNS.entries()) {
      const joined = state.joined.includes(town.id);
      const [cx, cz] = joined ? town.green : town.edge;
      const away = Math.hypot(cx - eye.x, cz - eye.z);
      if (away > 1100) continue;
      const kind = joined ? 1 : 0;
      for (let k = 0; k < CAME_DOWN; k += 1) {
        const look = (k + t) % LOOKS.length;
        // At the edge they stand in two ragged rows, facing out. On the green they stand about.
        const [f, g] = [hashOf(t, k), hashOf(k + 7, t)];
        const turn = joined ? f * Math.PI * 2 : town.facing + (f - 0.5) * 0.7;
        const [row, along] = [joined ? 0 : (k % 2) * -2.2 - g, joined ? 0 : ((k - CAME_DOWN / 2) * 1.5 + f) * Math.sqrt(largerFrom(away, 2.6))];
        const [x, z] = joined
          ? [cx + Math.sin(f * 6.28 + k) * (5 + g * 9), cz + Math.cos(f * 6.28 + k) * (5 + g * 9)]
          : [cx + Math.sin(town.facing) * row + Math.cos(town.facing) * along, cz + Math.cos(town.facing) * row - Math.sin(town.facing) * along];
        const jump = joined ? 0 : Math.max(0, Math.sin(clock * 5 + k * 1.7)) * 0.35;
        this.seat.position.set(x, groundHeight(state.coat, x, z) + jump, z);
        this.seat.rotation.set(0, turn, joined ? 0 : Math.sin(clock * 7 + k) * 0.13);
        this.seat.scale.setScalar((0.92 + g * 0.25) * largerFrom(away, 2.6));
        this.seat.updateMatrix();
        const mesh = this.meshes[kind][look];
        if (drawn[kind][look] < mesh.instanceMatrix.count) mesh.setMatrixAt(drawn[kind][look]++, this.seat.matrix);
      }
    }
    this.meshes.forEach((kind, a) => kind.forEach((mesh, b) => {
      mesh.count = drawn[a][b];
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }));
  }
}
