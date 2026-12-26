// Pincushion Hill: a plum velvet dome drawn in with cord, stuck with glass-headed pins as tall as steeples.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { TAU } from '../coat/smooth-maths.js';

const R = 47;
const TALL = 32;

export const stuffPincushionHill = () => setOnTheLand('pincushion', {}, (b, solid) => {
  const velvet = new THREE.SphereGeometry(1, 72, 24, 0, TAU, 0, Math.PI * 0.56);
  const p = velvet.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const drawnIn = 1 - 0.075 * (Math.abs(Math.cos(a * 4)) ** 10) * (1 - p.getY(i) * 0.4);
    p.setXYZ(i, p.getX(i) * R * drawnIn, p.getY(i) * TALL * (0.94 + 0.06 * drawnIn), p.getZ(i) * R * drawnIn);
  }
  velvet.computeVertexNormals();
  b.add(velvet, 'plum');
  for (let n = 0; n < 8; n += 1) {
    const a = (n / 8) * TAU;
    const line = [];
    for (let k = 0; k <= 8; k += 1) {
      const up = (k / 8) * Math.PI * 0.5;
      line.push([Math.cos(a) * Math.cos(up) * R * 0.93, Math.sin(up) * TALL * 0.985, Math.sin(a) * Math.cos(up) * R * 0.93]);
    }
    b.rope(line, 0.7, 'tape', { steps: 30, sides: 6 });
  }
  b.turned([[0, 0], [4.6, 0], [5.2, 1], [4.6, 2.2], [0, 2.8]], 'tape', { at: [0, TALL - 0.8, 0], sides: 24 });
  const heads = ['cobalt', 'amber', '#7fc4b8', '#f4efe4', '#8f7596', 'tape', '#4d7f7c'];
  for (let n = 0; n < 15; n += 1) {
    const a = n * 2.39996;
    const out = 9 + Math.sqrt(n) * 8.6;
    const x = Math.cos(a) * out;
    const z = Math.sin(a) * out;
    const foot = TALL * Math.sqrt(Math.max(0, 1 - (out / R) ** 2));
    const long = 17 + (n % 4) * 5;
    const lean = [Math.sin(a) * out * 0.006, 0, -Math.cos(a) * out * 0.006];
    const top = [x + Math.cos(a) * long * out * 0.006, foot + long - 3, z + Math.sin(a) * long * out * 0.006];
    b.post(0.36, 0.36, long + 4, 'silver', { at: [(x + top[0]) / 2, foot + long / 2 - 3, (z + top[2]) / 2], turned: lean, finish: 'steel', sides: 8 });
    b.ball(2.5 + (n % 3) * 0.5, heads[n % heads.length], { at: top, finish: 'gloss', sides: 20 });
    solid.post(x, z, 0.6, foot - 3, foot + long - 5);
  }
  solid.dome(0, 0, R, TALL);
});
