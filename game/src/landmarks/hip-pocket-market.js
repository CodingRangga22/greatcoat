// Hip Pocket Market: a ring of striped awnings round Mrs Placket's big tent, with bunting to every pole.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { TAU } from '../coat/smooth-maths.js';

const STRIPES = [['cobalt', '#fbf3df'], ['tape', '#fbf3df'], ['#3f8f86', '#fbf3df'], ['#c98a3c', '#fbf3df']];

function stall(b, x, z, turn, n) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const [dark, pale] = STRIPES[n % STRIPES.length];
  for (let k = 0; k < 8; k += 1) {
    b.box(1.02, 0.14, 4.6, k % 2 ? pale : dark, { at: at(-3.57 + k * 1.02, 3.6, 0.5), turned: [0.34, turn, 0], finish: 'matt' });
    b.post(0.51, 0.51, 0.13, k % 2 ? pale : dark, { at: at(-3.57 + k * 1.02, 2.8, 2.72), turned: [Math.PI / 2, turn, 0], sides: 12 });
  }
  for (const [px, pz, h] of [[-3.8, -1.5, 4.4], [3.8, -1.5, 4.4], [-3.8, 2.5, 3], [3.8, 2.5, 3]]) b.post(0.11, 0.11, h, '#8a6238', { at: at(px, h / 2, pz), sides: 6 });
  b.box(7.4, 1, 1.7, '#b98b56', { at: at(0, 0.6, 1.1), turned: [0, turn, 0] });
  const goods = [['#e0a53c', '#7d9a4c'], ['#f3e6c8', '#7fa8a0'], ['#c98f4e', '#e9d7a8'], ['cobalt', 'tape']][n % 4];
  for (let k = 0; k < 7; k += 1) b.ball(0.36 + (k % 3) * 0.07, goods[k % 2], { at: at(-3 + k, 1.35, 1.1), sides: 8 });
}

export const pitchTheMarket = () => setOnTheLand('market', {}, (b, solid) => {
  const count = 16;
  for (let n = 0; n < count; n += 1) {
    const a = (n / count) * TAU + 0.12;
    const x = Math.sin(a) * 41;
    const z = Math.cos(a) * 34;
    if (Math.hypot(x + 12, z - 28) < 11 || Math.hypot(x - 30, z - 48) < 20) continue;
    const turn = a + Math.PI;
    stall(b, x, z, turn, n);
    solid.block(x, z, 3.8, 1.2, -2, 1.1, turn);
    solid.block(x, z, 4, 2.2, 3, 4, turn);
  }
  // The big tent.
  const canvas = new THREE.ConeGeometry(15, 10, 16, 1, true);
  b.add(canvas, '#f7ecd2', { at: [0, 14, 0] });
  for (let n = 0; n < 8; n += 1) {
    const a = ((n + 0.25) / 8) * TAU;
    b.rope([[Math.sin(a) * 1.2, 18.7, Math.cos(a) * 1.2], [Math.sin(a) * 8, 13.9, Math.cos(a) * 8], [Math.sin(a) * 15.1, 9.1, Math.cos(a) * 15.1]], 0.42, n % 2 ? 'cobalt' : 'tape', { sides: 6 });
    b.post(0.22, 0.26, 9.4, '#8a6238', { at: [Math.sin(a) * 14.4, 4.4, Math.cos(a) * 14.4], sides: 8 });
    solid.post(Math.sin(a) * 14.4, Math.cos(a) * 14.4, 0.4, -2, 9);
    const far = 40;
    const line = [];
    for (let k = 0; k <= 8; k += 1) line.push([Math.sin(a) * (15 + (far - 15) * (k / 8)), 9.4 - Math.sin((k / 8) * Math.PI) * 2 - (k / 8) * 3.4, Math.cos(a) * (15 + (far - 21) * (k / 8))]);
    b.rope(line, 0.06, '#efe2c6', { sides: 4 });
    line.slice(1, -1).forEach(([x, y, z], k) => b.add(new THREE.ConeGeometry(0.62, 1.3, 3), ['cobalt', 'tape', '#3f8f86', '#fbf3df'][k % 4], { at: [x, y - 0.7, z], turned: [Math.PI, a, 0], size: [1, 1, 0.2] }));
  }
  b.post(0.4, 0.5, 21, '#8a6238', { at: [0, 10.5, 0], sides: 10 });
  b.ball(1, 'brass', { at: [0, 21.4, 0], finish: 'brass' });
  b.post(4.4, 4.6, 1.2, '#c79a5f', { at: [0, 0.4, 0], sides: 24 });
  for (let n = 0; n < 5; n += 1) b.ball(0.6, '#ffe2a0', { at: [Math.sin(n * 1.257) * 6.5, 9.4, Math.cos(n * 1.257) * 6.5], finish: 'glow' });
  solid.post(0, 0, 4.6, -2, 1);
  solid.post(0, 0, 0.7, 0, 21);
});
