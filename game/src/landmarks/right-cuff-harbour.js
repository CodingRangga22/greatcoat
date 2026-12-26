// Right Cuff Harbour: three horn cuff buttons stood on edge for a breakwater, and a busy
// quay with nets, lamps, flags, stalls and painted houses for seven boats.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { TAU } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';

const BASIN = LAKES.find((l) => l.name === 'Cuff Basin');

function fishingBoat(hullColour, sail) {
  const b = new Workbench();
  b.ball(1, hullColour, { at: [0, 0.3, 0], size: [2.6, 1.7, 6.6], sides: 18 });
  b.ball(1, '#e9d7a8', { at: [0, 1.15, 0], size: [2.2, 1, 6], sides: 18 });
  b.box(2.4, 1.8, 2.4, '#fbf3df', { at: [0, 2.6, -2.4] });
  b.box(2.7, 0.3, 2.8, hullColour, { at: [0, 3.6, -2.4] });
  b.post(0.13, 0.2, 11, '#8a6238', { at: [0, 6.4, 0.8], sides: 7 });
  const cloth = new THREE.Shape();
  cloth.moveTo(0, 0);
  cloth.lineTo(0, 8.4);
  cloth.quadraticCurveTo(-2.6, 4, -5.8, 0.4);
  b.slab(cloth, 0.1, sail, { at: [0, 2.8, 0.6], turned: [0, Math.PI / 2, 0] });
  return b.finish();
}

/** The road comes in on this side, so this side carries the quay. */
const ASHORE = 4.15;
const PAVING = ['#d9c7a0', '#cdb88f', '#e4d4b0', '#c4ae86'];
const FLAGS = ['tape', '#fbf3df', 'cobalt', '#3f9f94', '#f09a4a'];
const round = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
const pavedAt = (solid, x, z) => Math.max(1.9, solid.ground(x, z) + 0.12);

/** A stone wall to the water, four rows of paving behind it, and a boardwalk up to the road. */
function layTheQuay(b, solid, r) {
  for (let n = 0; n < 24; n += 1) {
    const a = ASHORE - 0.98 + n * 0.085;
    const turned = [0, -a + Math.PI / 2, 0];
    const [x, z] = round(a, r - 1);
    b.box(6.1, 9, 5, n % 2 ? '#b7a27c' : '#c7b48d', { at: [x, -2.6, z], turned });
    b.box(6.2, 0.5, 1.1, '#f0e4c6', { at: [...round(a, r - 3.2)].toSpliced(1, 0, 2.05), turned });
    if (n % 3 === 0) b.post(0.42, 0.55, 1.3, 'horn', { at: [...round(a, r - 2)].toSpliced(1, 0, 2.5), sides: 10, finish: 'gloss' });
    solid.block(x, z, 3.1, 2.5, -8, 1.9, -a + Math.PI / 2);
    for (let row = 0; row < 4; row += 1) {
      const far = r + 3.6 + row * 4.2;
      const [px, pz] = round(a + (row % 2) * 0.04, far);
      const y = pavedAt(solid, px, pz);
      b.box(far * 0.083, 3, 4.1, PAVING[(n * 3 + row * 5) % 4], { at: [px, y - 1.5, pz], turned });
      solid.block(px, pz, far * 0.045, 2.1, -8, y, -a + Math.PI / 2);
    }
  }
  for (let far = r + 19; far < 121; far += 1.5) {
    const [x, z] = round(ASHORE, far);
    b.box(6.4, 0.3, 1.25, Math.round(far * 2) % 3 ? '#c79a5f' : '#b58550', { at: [x, solid.ground(x, z) + 0.22, z], turned: [0, -ASHORE + Math.PI / 2, 0] });
  }
}

/** A net hung out to dry between two poles, with cork floats along its foot. */
function dryingNet(b, solid, x, y, z, turn, colour) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u, v, w = 0) => [x + u * c + w * s, y + v, z - u * s + w * c];
  for (const u of [-3.6, 3.6]) b.post(0.17, 0.24, 6.4, '#8a6238', { at: at(u, 3), sides: 7 });
  b.rope([at(-4, 5.9), at(4, 5.9)], 0.13, '#8a6238', { sides: 6, steps: 2 });
  const sag = (u, t) => at(u * (1 - 0.12 * t), 5.8 - t * (4.1 - 0.06 * u * u), Math.sin(t * 2.4) * 0.9);
  for (let n = 0; n <= 12; n += 1) b.rope([0, 0.35, 0.7, 1].map((t) => sag(-3.6 + n * 0.6, t)), 0.05, colour, { sides: 4, steps: 6 });
  for (let k = 1; k <= 7; k += 1) b.rope([-3.6, -1.8, 0, 1.8, 3.6].map((u) => sag(u, k / 7)), 0.05, colour, { sides: 4, steps: 8 });
  for (let n = 0; n <= 6; n += 1) b.ball(0.26, n % 2 ? '#f09a4a' : 'tape', { at: sag(-3.6 + n * 1.2, 1), sides: 8 });
  solid.block(x, z, 3.8, 0.3, y - 2, y + 5.8, turn);
}

/** A stall under a striped awning. */
function stall(b, solid, x, y, z, turn, colour) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];
  b.box(5.4, 1.3, 2, '#a9773f', { at: at(0, 0.65, 0), turned: [0, turn, 0] });
  for (const u of [-2.7, 2.7]) for (const w of [-1.3, 1.5]) b.post(0.1, 0.1, 3.9, '#f1e8d6', { at: at(u, 1.95, w), sides: 6 });
  for (let n = 0; n < 7; n += 1) b.box(0.92, 0.14, 4.2, n % 2 ? '#fbf3df' : colour, { at: at(-2.76 + n * 0.92, 3.9, 0.3), turned: [0.22, turn, 0, 'YXZ'] });
  for (let n = 0; n < 6; n += 1) b.ball(0.42, ['#7fb0bd', '#f09a4a', '#cfd3d6'][n % 3], { at: at(-2.2 + n * 0.88, 1.5, 0.1), size: [1, 0.6, 1.6], turned: [0, turn, 0], sides: 8 });
  solid.block(x, z, 2.8, 1.2, y - 2, y + 4, turn);
}

/** Lamps, flags, nets, stalls, barrels and painted houses along the quay. */
function dressTheQuay(b, solid, r) {
  const lamps = [];
  for (let n = 0; n < 8; n += 1) {
    const a = ASHORE - 0.92 + n * 0.262;
    const [x, z] = round(a, r + 2.4);
    const y = pavedAt(solid, x, z);
    b.post(0.16, 0.3, 6.6, '#2f5f66', { at: [x, y + 3.3, z], sides: 8 });
    b.post(0.75, 0.5, 1.5, '#ffe2a0', { at: [x, y + 7.2, z], sides: 8, finish: 'glow' });
    b.post(0.1, 1, 0.8, 'brass', { at: [x, y + 8.3, z], sides: 8, finish: 'brass' });
    solid.post(x, z, 0.4, y - 2, y + 7);
    lamps.push([x, y + 6.4, z]);
  }
  for (let n = 1; n < lamps.length; n += 1) {
    const [p, q] = [lamps[n - 1], lamps[n]];
    const hang = (t) => p.map((v, i) => v + (q[i] - v) * t - (i === 1 ? 5.2 * t * (1 - t) : 0));
    b.rope([0, 0.25, 0.5, 0.75, 1].map(hang), 0.05, '#fbf3df', { sides: 4, steps: 8 });
    const turn = -Math.atan2(q[2] - p[2], q[0] - p[0]);
    for (let k = 1; k < 10; k += 1) {
      const [x, y, z] = hang(k / 10);
      b.post(0.72, 0.02, 1.35, FLAGS[(n * 9 + k) % 5], { at: [x, y - 0.68, z], turned: [0, turn, 0], size: [1, 1, 0.08], sides: 4 });
    }
  }
  [[-0.72, '#3f9f94'], [-0.45, '#d8b06a'], [0.4, '#2f7f92'], [0.68, '#d8b06a']].forEach(([off, colour]) => {
    const [x, z] = round(ASHORE + off, r + 8.4);
    dryingNet(b, solid, x, pavedAt(solid, x, z), z, -(ASHORE + off) + Math.PI / 2 + 0.25, colour);
  });
  [[-0.24, 'tape'], [0.2, '#3f9f94'], [0.94, 'cobalt']].forEach(([off, colour]) => {
    const [x, z] = round(ASHORE + off, r + 12.5);
    stall(b, solid, x, pavedAt(solid, x, z), z, -(ASHORE + off) - Math.PI / 2, colour);
  });
  for (let n = 0; n < 22; n += 1) {
    const a = ASHORE - 0.85 + ((n * 0.618) % 1) * 1.75;
    if (Math.abs(a - ASHORE) < 0.1) continue;
    const [x, z] = round(a, r + 4.8 + (n % 3) * 0.9);
    const y = pavedAt(solid, x, z);
    if (n % 2) {
      b.post(0.62, 0.62, 1.7, ['#a9773f', '#4d8fa0', '#c98a3c'][n % 3], { at: [x, y + 0.85, z], sides: 12 });
      for (const up of [0.4, 1.3]) b.ring(0.64, 0.06, 'brass', { at: [x, y + up, z], turned: [Math.PI / 2, 0, 0], sides: 14, finish: 'brass' });
    } else {
      b.box(1.7, 1.2, 1.4, '#c79a5f', { at: [x, y + 0.6, z], turned: [0, n, 0] });
      b.box(1.5, 0.3, 1.2, ['#7fb0bd', '#f0c25a', '#cfd3d6'][n % 3], { at: [x, y + 1.25, z], turned: [0, n, 0] });
    }
    solid.post(x, z, 0.8, y - 2, y + 1.4);
  }
  const walls = ['#f4c95d', '#8cc4cf', '#fbf3df', '#f2a978', '#a5d0ae', '#f4c95d', '#cfe2e8', '#f2a978'];
  const roofs = ['#2f7f86', '#a8683a', '#3f6fa8', '#4d7f7c', '#8a5a3a', '#3f6fa8', '#c98a3c', '#2f7f86'];
  for (let n = 0; n < 11; n += 1) {
    const a = ASHORE - 0.98 + n * 0.196;
    if (Math.abs(a - ASHORE) < 0.09) continue;
    const [x, z] = round(a, r + 24 + (n % 2) * 3.5);
    const y = solid.ground(x, z);
    const turn = Math.atan2(-x, -z);
    cottage(b, x, y, z, turn, { wide: 7.4, tall: 4.2 + (n % 3) * 1.3, roof: roofs[n % 8], wall: walls[n % 8] });
    solid.block(x, z, 3.7, 2.5, y - 4, y + 8, turn);
  }
}

export const openTheHarbour = () => setOnTheLand('harbour', { dx: BASIN.x - 1420, dz: BASIN.z - 600, y: BASIN.level }, (b, solid, group) => {
  const r = BASIN.radius;
  // The buttons that ought to be doing up the cuff.
  [[0.25, 11], [0.72, 13], [1.2, 11]].forEach(([a, size]) => {
    const x = Math.cos(a) * (r + 4);
    const z = Math.sin(a) * (r + 4);
    const y = solid.ground(x, z) + size * 0.72;
    const turn = -a + Math.PI / 2;
    const disc = new THREE.Shape().absarc(0, 0, size, 0, TAU);
    for (const [hx, hy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) disc.holes.push(new THREE.Path().absarc(hx * size * 0.24, hy * size * 0.24, size * 0.13, 0, TAU, true));
    b.slab(disc, 3, 'horn', { at: [x, y, z], turned: [0, turn, 0], finish: 'gloss', bevel: 0.6, curve: 30 });
    b.ring(size * 0.86, 0.55, '#8d6747', { at: [x, y, z], turned: [0, turn, 0], size: [1, 1, 5.4], finish: 'gloss', sides: 48 });
    solid.block(x, z, size * 0.9, 2, -8, y + size * 0.8, turn);
  });
  layTheQuay(b, solid, r);
  dressTheQuay(b, solid, r);
  const fleet = [['#3f6a72', '#fbf3df'], ['cobalt', '#f1d9a0'], ['#c98a3c', '#fbf3df'], ['#4c6b74', '#e9c46a'], ['#e08a3c', '#cfe2e8'], ['#3f9f94', '#f5d56a']].map(([hull, sail], n) => {
    const boat = fishingBoat(hull, sail);
    const a = 3.25 + n * 0.3;
    const out = r * (n % 2 ? 0.6 : 0.82);
    boat.position.set(Math.cos(a) * out, 0, Math.sin(a) * out);
    boat.rotation.y = -a + (n % 2 ? 0.6 : 0.12);
    group.add(boat);
    return boat;
  });
  return ({ seconds }) => fleet.forEach((boat, n) => {
    boat.position.y = 0.1 + Math.sin(seconds * 1.1 + n * 1.7) * 0.18;
    boat.rotation.z = Math.sin(seconds * 0.8 + n) * 0.05;
  });
});
