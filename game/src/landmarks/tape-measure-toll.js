// Tape Measure Toll: the round steel case that the yellow road is pulled out of, and Hob Selvedge's booth.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { BOLD, paintedSurface, writeLines } from '../look/painted-signs.js';

export const setUpTheToll = () => setOnTheLand('toll', { turn: -0.18 }, (b, solid, group) => {
  const lying = [0, 0, Math.PI / 2];
  // The case stands on its rim, the tape comes out at the foot and becomes the road.
  b.turned([[0, -6.4], [11.4, -6.4], [12.8, -5], [13, -4], [13, 4], [12.8, 5], [11.4, 6.4], [0, 6.4]], '#3f6a72', { at: [0, 12, -8], turned: lying, finish: 'gloss', sides: 56 });
  for (const s of [-1, 1]) {
    b.ring(9.4, 0.7, 'brass', { at: [s * 6.5, 12, -8], turned: [0, Math.PI / 2, 0], finish: 'brass', sides: 48 });
    b.post(3.2, 3.2, 1.6, 'brass', { at: [s * 6.6, 12, -8], turned: lying, finish: 'brass', sides: 28 });
    b.rope([[s * 7.2, 12, -8], [s * 8, 15, -6], [s * 8, 18.4, -5]], 0.7, 'brass', { finish: 'brass' });
  }
  b.box(11.4, 0.35, 15, 'tape', { at: [1, 0.35, 9] });
  b.box(12.4, 1.6, 1.4, 'silver', { at: [1, 0.9, 16], finish: 'steel' });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 0.5), paintedSurface(704, 216, (c, w, h) => {
    c.fillStyle = '#f1e8d6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2c211a';
    c.setLineDash([20, 11]);
    c.lineWidth = 6;
    c.strokeRect(14, 14, w - 28, h - 28);
    writeLines(c, ['TOLL: ONE PIN', 'PER INCH'], w / 2, 74, 74, BOLD(72), '#2c211a');
  }));
  sign.position.set(-13, 7.4, 9);
  sign.castShadow = true;
  group.add(sign);
  for (const x of [-17.6, -8.4]) b.post(0.28, 0.28, 11, '#8a6238', { at: [x, 3.6, 9], sides: 8 });
  cottage(b, -14, 0, 1, 0.3, { wide: 7, deep: 5.4, roof: '#3f6a72' });
  // The bar is up. It has been up since the hinge went.
  b.post(0.6, 0.7, 4, 'ink', { at: [9, 2, 13] });
  for (let n = 0; n < 6; n += 1) b.post(0.28, 0.28, 2, n % 2 ? '#f1e8d6' : 'cobalt', { at: [9 - n * 0.7, 4.6 + n * 1.86, 13], turned: [0, 0, 0.36], sides: 8 });
  solid.block(0, -8, 6.6, 9, -3, 21);
  solid.block(0, -8, 6.6, 12.6, 4, 22);
  solid.block(-14, 1, 3.5, 2.7, -3, 6, 0.3);
});
