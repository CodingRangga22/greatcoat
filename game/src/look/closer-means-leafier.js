// Everything that grows is planted once, plainly. Whatever stands near you is drawn again with clumps, and
// then with leaves, and only that which you are facing. The plain ones still cast all the shadows.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { closeBy } from './leaves-that-let-light-through.js';

const BIN = 130;
export const REACH = { leaves: 62, clumps: 200 };
/** Look again after moving so far, or turning so much. */
const MOVED = 7;
const TURNED = 0.14;
/** Half of what the widest lens sees, and a little over. */
const FACING = 0.95;

const spot = new THREE.Object3D();

/** Where a plant stands, and how it is turned and sized, as twelve numbers and four. */
export function placeOf(t) {
  spot.position.set(t.x, closedLandHeight(t.x, t.z) - 0.25, t.z);
  spot.rotation.set(0, t.turn, t.tip ?? 0);
  spot.scale.set(t.size, t.size * (t.tall ?? 1), t.size * (t.thick ?? 1));
  spot.updateMatrix();
  return spot.matrix;
}

export class CloserMeansLeafier {
  /** `kinds` are { plants, clumps, leaves }: a list, and the geometry for the middle distance and for up close. */
  constructor(group, material, kinds) {
    this.kinds = kinds.map(({ plants, clumps, leaves }) => {
      const bins = new Map();
      for (const t of plants) {
        t.matrix = placeOf(t).toArray();
        const k = `${Math.floor(t.x / BIN)},${Math.floor(t.z / BIN)}`;
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(t);
      }
      const drawn = [leaves, clumps].map((geometry, n) => {
        const mesh = new THREE.InstancedMesh(geometry, material, n ? 900 : 160);
        mesh.setColorAt(0, new THREE.Color(1, 1, 1));
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        group.add(mesh);
        return mesh;
      });
      return { bins, drawn };
    });
    this.eye = new THREE.Vector3(0, 1e6, 0);
    this.heading = 0;
    this.front = new THREE.Vector3();
  }

  look(lens) {
    const eye = lens.position;
    lens.getWorldDirection(this.front);
    const heading = Math.atan2(this.front.x, this.front.z);
    const turned = Math.abs(Math.atan2(Math.sin(heading - this.heading), Math.cos(heading - this.heading)));
    if (eye.distanceTo(this.eye) < MOVED && turned < TURNED) return;
    this.eye.copy(eye);
    this.heading = heading;
    closeBy.at.value.copy(eye);
    closeBy.reach.value = REACH.clumps;
    for (const { bins, drawn } of this.kinds) {
      const count = [0, 0];
      for (let i = Math.floor((eye.x - REACH.clumps) / BIN); i <= Math.floor((eye.x + REACH.clumps) / BIN); i += 1) {
        for (let j = Math.floor((eye.z - REACH.clumps) / BIN); j <= Math.floor((eye.z + REACH.clumps) / BIN); j += 1) {
          for (const t of bins.get(`${i},${j}`) ?? []) {
            const [dx, dy, dz] = [t.matrix[12] - eye.x, t.matrix[13] - eye.y, t.matrix[14] - eye.z];
            const away = Math.hypot(dx, dy, dz);
            if (away >= REACH.clumps) continue;
            const off = Math.atan2(dx, dz) - heading;
            if (away > 26 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > FACING + 9 / away) continue;
            const which = away < REACH.leaves && count[0] < 160 ? 0 : 1;
            if (count[which] >= drawn[which].instanceMatrix.count) continue;
            drawn[which].instanceMatrix.array.set(t.matrix, count[which] * 16);
            t.colour.toArray(drawn[which].instanceColor.array, count[which] * 3);
            count[which] += 1;
          }
        }
      }
      drawn.forEach((mesh, n) => {
        mesh.count = count[n];
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      });
    }
  }
}
