// One Pull for each of the 12 zips, standing wherever its zip has been left. The one being ridden leans
// and swings its tab; a jammed one hangs its head.
import * as THREE from 'three';
import { settle } from '../coat/smooth-maths.js';
import { ZIPS } from './12-zips.js';
import { buildThePull } from './brass-pull-model.js';
import { pullStands, strapHop } from './ride-the-pull.js';

export function standTwelvePulls() {
  const group = new THREE.Group();
  const first = buildThePull();
  const pulls = ZIPS.map((zip, n) => {
    const model = n ? first.clone(true) : first;
    group.add(model);
    return { zip, model, tab: model.children[model.children.length - 1], swing: 0 };
  });
  return {
    group,
    show(state, ride, dt, clock) {
      for (const one of pulls) {
        const at = pullStands(state, one.zip);
        const ridden = ride.zip === one.zip.id;
        const jammed = state.jammedZips.includes(one.zip.id);
        one.model.position.set(at.x, at.y + strapHop(state, one.zip), at.z);
        one.model.rotation.set(0, Math.atan2(at.tx, at.tz), 0);
        const lean = ridden ? -ride.speed * 0.011 + Math.sin(clock * 7) * 0.012 * Math.min(1, Math.abs(ride.speed) / 8) : 0;
        one.swing = settle(one.swing, jammed ? 1.35 : lean, 4, dt);
        one.tab.rotation.x = Math.PI - 0.2 + one.swing;
      }
    },
  };
}
