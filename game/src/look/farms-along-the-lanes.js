// Farms and haystacks: a cottage every so often along the lanes, with smoke, stacks and somebody's washing.
import * as THREE from 'three';
import { regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { ROADS } from '../routes/roads-cut-by-open-zips.js';
import { cottage } from '../landmarks/set-on-the-land.js';
import { closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { openGround } from './woods-orchards-and-hedges.js';
import { Workbench } from './build-shapes.js';
import { addBlock, addPost } from '../play/solid-things.js';

const ROOFS = ['#a8683a', '#4d7f7c', '#c98a3c', '#5b7a4a', '#8a5a3a'];
const WALLS = ['#f3e7cd', '#ead6b0', '#e8e6d8'];

export function buildTheFarms() {
  const group = new THREE.Group();
  const places = [];
  for (const [r, road] of ROADS.entries()) {
    for (let n = 14; n < road.walk.length - 8; n += 17) {
      const [ax, az] = road.walk[n];
      const [bx, bz] = road.walk[n + 1];
      const long = Math.hypot(bx - ax, bz - az) || 1;
      const side = hashOf(n, r) > 0.5 ? 1 : -1;
      const out = 21 + hashOf(r, n) * 9;
      const x = ax - ((bz - az) / long) * side * out;
      const z = az + ((bx - ax) / long) * side * out;
      if (!openGround(x, z, 7) || slopeOfTheLand(x, z) > 0.3 || places.some((p) => Math.hypot(p.x - x, p.z - z) < 150)) continue;
      places.push({ x, z, turn: Math.atan2(ax - x, az - z), n: places.length });
    }
  }
  // Farms are built in batches by district, so that those out of sight cost nothing.
  const benches = new Map();
  for (const f of places) {
    const district = regionOfTheCoatAt(f.x, f.z);
    if (!benches.has(district)) benches.set(district, new Workbench());
    const b = benches.get(district);
    const y = closedLandHeight(f.x, f.z);
    const wide = 7 + hashOf(f.n, 1) * 3;
    cottage(b, f.x, y, f.z, f.turn, { wide, deep: 5.6, tall: 3.5, roof: ROOFS[f.n % 5], wall: WALLS[f.n % 3] });
    addBlock(f.x, f.z, wide / 2, 2.8, f.turn, y - 3, y + 6);
    const c = Math.cos(f.turn);
    const s = Math.sin(f.turn);
    const beside = (lx, lz) => [f.x + lx * c + lz * s, f.z - lx * s + lz * c];
    for (let k = 0; k < 2 + (f.n % 2); k += 1) {
      const [hx, hz] = beside(10 + k * 4.6, -4 + (k % 2) * 4);
      const hy = closedLandHeight(hx, hz);
      b.turned([[1.9, 0], [2.2, 1.4], [1.9, 2.5], [0.2, 4.1], [0, 4.1]], '#dcb35c', { at: [hx, hy - 0.2, hz], sides: 14 });
      addPost(hx, hz, 2, hy - 2, hy + 2.6);
    }
    const [px, pz] = beside(-9, -2);
    const [qx, qz] = beside(-16, 1);
    const py = closedLandHeight(px, pz);
    const qy = closedLandHeight(qx, qz);
    b.post(0.09, 0.11, 3, '#8a6238', { at: [px, py + 1.4, pz], sides: 6 });
    b.post(0.09, 0.11, 3, '#8a6238', { at: [qx, qy + 1.4, qz], sides: 6 });
    b.rope([[px, py + 2.7, pz], [(px + qx) / 2, (py + qy) / 2 + 2.3, (pz + qz) / 2], [qx, qy + 2.7, qz]], 0.03, '#efe2c6', { sides: 4 });
    const along = Math.atan2(-(qz - pz), qx - px);
    for (let k = 0; k < 4; k += 1) {
      const t = 0.18 + k * 0.21;
      b.box(1, 1.25, 0.05, ['#fbf3df', 'cobalt', '#e9d7a8', '#7fa8a0'][(k + f.n) % 4], { at: [px + (qx - px) * t, py + (qy - py) * t + 1.75, pz + (qz - pz) * t], turned: [0, along, 0] });
    }
  }
  for (const b of benches.values()) group.add(b.finish());
  return { group, farms: places };
}
