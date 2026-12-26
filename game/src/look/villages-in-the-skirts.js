// Villages. The wide southern half of the coat is lived in: a green, a pond pump, a ring of cottages and a bell
// tower with a button for a clock, big enough to be found again from under the handkerchief.
import * as THREE from 'three';
import { cottage } from '../landmarks/set-on-the-land.js';
import { closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { openGround } from './woods-orchards-and-hedges.js';
import { Workbench } from './build-shapes.js';
import { addBlock, addPost } from '../play/solid-things.js';

const GREENS = [[-150, 1180], [-470, 1130], [170, 900], [420, 1180], [-120, 640], [-600, 640], [250, 590], [650, 960], [-330, 760]];
const ROOFS = ['#c0503a', '#3f7f7c', '#d98f3a', '#b8432f', '#4f6fa8'];
const WALLS = ['#fbf0d8', '#f1dcb4', '#eef0e6'];

function bellTower(b, x, y, z) {
  b.box(6, 17, 6, '#efe0c0', { at: [x, y + 7.5, z] });
  b.box(7, 0.9, 7, '#a98d62', { at: [x, y + 16.2, z] });
  b.post(0.1, 5.4, 8.5, '#3f6f9a', { at: [x, y + 20.8, z], sides: 4, turned: [0, Math.PI / 4, 0] });
  b.ball(0.6, 'brass', { at: [x, y + 25.3, z], finish: 'brass', sides: 10 });
  for (const s of [-1, 1]) b.post(1.7, 1.7, 0.35, '#8a6242', { at: [x, y + 12.4, z + s * 3.1], turned: [Math.PI / 2, 0, 0], sides: 18 });
  addBlock(x, z, 3, 3, 0, y - 3, y + 17);
}

export function buildTheVillages() {
  const group = new THREE.Group();
  const villages = [];
  // Drawn as two pieces, west and east of the Long Zip, which is as finely as they need to be skipped.
  const benches = [new Workbench(), new Workbench()];
  for (const [n, [cx, cz]] of GREENS.entries()) {
    const b = benches[cx < 0 ? 0 : 1];
    let homes = 0;
    for (let k = 0; k < 13; k += 1) {
      const round = (k / 13) * Math.PI * 2 + hashOf(n, k) * 0.2;
      const out = k % 2 ? 24 : 40 + hashOf(k, n) * 8;
      const x = cx + Math.sin(round) * out;
      const z = cz + Math.cos(round) * out;
      if (!openGround(x, z, 6) || slopeOfTheLand(x, z) > 0.42) continue;
      const y = closedLandHeight(x, z);
      const wide = 8 + hashOf(k, n + 9) * 4;
      const turn = round + Math.PI;
      cottage(b, x, y, z, turn, { wide, deep: 7, tall: 4 + (k % 3) * 0.8, roof: ROOFS[(k + n) % 5], wall: WALLS[(k * 2 + n) % 3] });
      addBlock(x, z, wide / 2, 3.5, turn, y - 3, y + 8);
      homes += 1;
    }
    const y = closedLandHeight(cx, cz);
    if (openGround(cx, cz, 4)) bellTower(b, cx, y, cz);
    for (let k = 0; k < 3; k += 1) {
      const [px, pz] = [cx + 10 + k * 3, cz + 8];
      if (!openGround(px, pz)) continue;
      const py = closedLandHeight(px, pz);
      b.post(0.5, 0.6, 1.2, '#8a6238', { at: [px, py + 0.6, pz], sides: 10 });
      addPost(px, pz, 0.6, py - 1, py + 1.2);
    }
    villages.push({ x: cx, z: cz, homes });
  }
  for (const b of benches) group.add(b.finish());
  return { group, villages };
}
