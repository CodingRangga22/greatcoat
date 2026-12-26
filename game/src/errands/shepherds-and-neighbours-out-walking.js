// People out on the land by day: a shepherd with every flock, and two neighbours walking to and fro past it.
// They keep to open ground, step aside for a cart, and go home when it gets dark.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { FLOCKS } from '../look/sheep-that-graze-and-scatter.js';
import { mergeParts } from '../look/build-shapes.js';
import { openGround } from '../look/woods-orchards-and-hedges.js';
import { makePerson } from './people-of-the-country.js';

const SEEN_FROM = 420;
const STROLL = 1.3;
const ARM_LENGTH = 1.8;
const GIVES_WAY = 6;
const HOME_BY = 0.5;

const crook = (b) => b.rope([[0.5, 0.05, 0.12], [0.5, 1.9, 0.12], [0.5, 2.2, 0.2], [0.5, 2.24, 0.42], [0.5, 2.04, 0.48]], 0.045, '#8a5a34', { sides: 6 });
const LOOKS = [
  { coat: '#d9b45a', hat: 'flat', hatColour: '#6b4a33', wide: 1.1, tall: 1.2, beard: '#f0ece2', extra: crook },
  { coat: '#3f7f86', hat: 'bun', hatColour: '#8a5a3a', wide: 1.15, tall: 1.12 },
  { coat: '#8a5a7a', hat: 'tall', hatColour: '#33454c', wide: 1, tall: 1.2 },
];

/** One mesh of a whole person, arms and all, so that everyone who looks alike is drawn at once. */
function oneShape(look) {
  const person = makePerson(look);
  person.updateMatrixWorld(true);
  const parts = [];
  person.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return mergeParts(parts);
}

/** How far a walk can go from its middle, up to 14 m, before it meets a hedge, a road or water. */
function openStretch(x, z, dx, dz) {
  let reach = 0;
  while (reach < 14 && openGround(x + dx * (reach + 2), z + dz * (reach + 2)) && openGround(x - dx * (reach + 2), z - dz * (reach + 2))) reach += 2;
  return reach;
}

export class NeighboursOutWalking {
  constructor(scene) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.6 });
    this.walks = FLOCKS.flatMap(([fx, fz], n) => {
      const heading = n * 1.9 + 0.5;
      const [dx, dz] = [Math.sin(heading), Math.cos(heading)];
      const [x, z] = [fx + 12, fz + 4];
      const reach = openStretch(x, z, dx, dz);
      const people = [];
      if (openGround(fx + 4, fz + 9)) people.push({ look: 0, x: fx + 4, z: fz + 9, dx, dz, reach: 0, aside: 0 });
      if (openGround(x, z)) for (const s of [-1, 1]) people.push({ look: s < 0 ? 1 : 2, x, z, dx, dz, reach, aside: (s * ARM_LENGTH) / 2 });
      return people;
    });
    this.meshes = LOOKS.map((look, n) => {
      const mesh = new THREE.InstancedMesh(oneShape(look), material, Math.max(1, this.walks.filter((w) => w.look === n).length));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
    this.seat = new THREE.Object3D();
  }

  /** `comer` is whoever is coming through; everyone makes room. */
  update(clock, night, high, comer) {
    const drawn = this.meshes.map(() => 0);
    const out = night < HOME_BY && !high;
    if (out) {
      for (const w of this.walks) {
        // There and back again, turning at each end.
        const round = w.reach ? (clock * STROLL + w.x) % (w.reach * 4) : 0;
        const going = round < w.reach * 2;
        const along = going ? round - w.reach : w.reach * 3 - round;
        let x = w.x + w.dx * along + w.dz * w.aside;
        let z = w.z + w.dz * along - w.dx * w.aside;
        const away = Math.hypot(x - comer.x, z - comer.z);
        if (away > SEEN_FROM) continue;
        if (away < GIVES_WAY && away > 0.01) {
          x += ((x - comer.x) / away) * (GIVES_WAY - away);
          z += ((z - comer.z) / away) * (GIVES_WAY - away);
        }
        const step = w.reach ? Math.sin(clock * 6 + w.aside * 3) : 0;
        this.seat.position.set(x, closedLandHeight(x, z) + Math.abs(step) * 0.07, z);
        this.seat.rotation.set(w.reach ? 0.05 : 0, Math.atan2(w.dx, w.dz) + (going ? 0 : Math.PI), step * 0.05);
        this.seat.updateMatrix();
        this.meshes[w.look].setMatrixAt(drawn[w.look], this.seat.matrix);
        drawn[w.look] += 1;
      }
    }
    this.meshes.forEach((mesh, n) => { mesh.count = drawn[n]; mesh.visible = drawn[n] > 0; mesh.instanceMatrix.needsUpdate = true; });
  }
}
