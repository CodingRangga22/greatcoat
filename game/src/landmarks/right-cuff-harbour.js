// Right Cuff Harbour: three horn cuff buttons stood on edge for a breakwater, a quay, houses and five boats.
import * as THREE from 'three';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { TAU } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';
import { cottage, setOnTheLand } from './set-on-the-land.js';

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
  // The quay runs along the landward side.
  for (let n = 0; n < 12; n += 1) {
    const a = 3.35 + n * 0.115;
    const [x, z] = [Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)];
    b.box(8.6, 9, 9, n % 2 ? '#a3937c' : '#b0a08a', { at: [x, -2.6, z], turned: [0, -a + Math.PI / 2, 0] });
    if (n % 2) b.post(0.4, 0.5, 1.4, 'horn', { at: [Math.cos(a) * (r - 6.4), 2.5, Math.sin(a) * (r - 6.4)], sides: 10 });
    solid.block(x, z, 4.3, 4.5, -8, 1.9, -a + Math.PI / 2);
  }
  const roofs = ['#3f7f86', '#c98a3c', '#4d7f7c', '#8a5a3a', '#5b7a4a', '#3f6a72'];
  for (let n = 0; n < 6; n += 1) {
    const a = 3.2 + n * 0.27;
    if (n === 3) continue;
    const [x, z] = [Math.cos(a) * (r + 19), Math.sin(a) * (r + 19)];
    const y = solid.ground(x, z);
    const turn = Math.atan2(-x, -z);
    cottage(b, x, y, z, turn, { wide: 6.6, tall: 4 + (n % 3), roof: roofs[n], wall: ['#f3e7cd', '#dfe6df', '#f0d8ae'][n % 3] });
    solid.block(x, z, 3.3, 2.5, y - 4, y + 7, turn);
  }
  const fleet = [['#3f6a72', '#fbf3df'], ['cobalt', '#f1d9a0'], ['#c98a3c', '#fbf3df'], ['#4c6b74', '#e9c46a'], ['#8f7596', '#fbf3df']].map(([hull, sail], n) => {
    const boat = fishingBoat(hull, sail);
    const a = 3.5 + n * 0.62;
    boat.position.set(Math.cos(a) * r * 0.56, 0, Math.sin(a) * r * 0.56);
    boat.rotation.y = a + 1.2 + n;
    group.add(boat);
    return boat;
  });
  return ({ seconds }) => fleet.forEach((boat, n) => {
    boat.position.y = 0.1 + Math.sin(seconds * 1.1 + n * 1.7) * 0.18;
    boat.rotation.z = Math.sin(seconds * 0.8 + n) * 0.05;
  });
});
