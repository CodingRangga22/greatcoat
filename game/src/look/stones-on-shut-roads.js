// When he shivers, loose stones come down across a lane and stay there until dawn. They are really in the
// way: cart, boots and planner all go round.
import * as THREE from 'three';
import { roadById } from '../routes/roads-cut-by-open-zips.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { Workbench } from './build-shapes.js';
import { addPost } from '../play/solid-things.js';

const APART = 13;

export class StonesOnShutRoads {
  constructor(scene) {
    this.scene = scene;
    this.falls = new Map();
  }

  show(shutRoads) {
    for (const [id, fall] of this.falls) {
      if (shutRoads.includes(id)) continue;
      this.scene.remove(fall.group);
      fall.group.traverse((o) => o.geometry?.dispose());
      fall.solids.forEach((takeAway) => takeAway());
      this.falls.delete(id);
    }
    for (const id of shutRoads) if (!this.falls.has(id)) this.falls.set(id, this.bringDown(roadById(id)));
  }

  bringDown(road) {
    const b = new Workbench();
    const solids = [];
    for (let n = 6; n < road.walk.length - 3; n += APART) {
      const [x, z] = road.walk[n];
      const [qx, qz] = road.walk[n + 1];
      const long = Math.hypot(qx - x, qz - z) || 1;
      for (let k = 0; k < 7; k += 1) {
        const side = -5.4 + k * 1.8;
        const on = (hashOf(k, n) - 0.5) * 5;
        const sx = x - ((qz - z) / long) * side + ((qx - x) / long) * on;
        const sz = z + ((qx - x) / long) * side + ((qz - z) / long) * on;
        const r = 0.9 + hashOf(n, k) * 1.1;
        const y = closedLandHeight(sx, sz);
        b.ball(r, ['#8d7d68', '#a3937c', '#7d6f5c'][k % 3], { at: [sx, y + r * 0.55, sz], turned: [k, n, k * 2], size: [1.15, 0.86, 1], sides: 7 });
        solids.push(addPost(sx, sz, r * 0.95, y - 2, y + r * 1.4));
      }
      // One striped pole, because somebody is always quick with a pole.
      const y = closedLandHeight(x, z);
      b.post(0.1, 0.1, 2.6, '#8a6238', { at: [x, y + 1.3, z], sides: 6 });
      b.box(3, 0.44, 0.12, '#f1e8d6', { at: [x, y + 2.3, z], turned: [0, Math.atan2(qx - x, qz - z), 0.12] });
      b.box(0.9, 0.46, 0.14, 'cobalt', { at: [x, y + 2.3, z], turned: [0, Math.atan2(qx - x, qz - z), 0.12] });
    }
    const group = new THREE.Group();
    group.add(b.finish());
    this.scene.add(group);
    return { group, solids };
  }
}
