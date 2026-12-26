// Fur Collar Pines: the tallest trees on the coat, standing so close that they lie like fur when it blows.
import { setOnTheLand } from './set-on-the-land.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';

export const growTheFurCollarPines = () => setOnTheLand('pines', {}, (b, solid) => {
  const greens = ['#3d5f4a', '#4b7056', '#355545'];
  for (let n = 0; n < 74; n += 1) {
    const a = n * 2.39996;
    const r = 9 + Math.sqrt(n) * 7.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = solid.ground(x, z);
    if (y < -28 || Math.hypot(x - 38, z - 28) < 17) continue;
    const tall = 24 + hashOf(n, 5) * 17;
    const lean = (hashOf(n, 9) - 0.5) * 0.14 + 0.05;
    b.post(0.5, 1.0, tall * 0.4, '#6b4a33', { at: [x, y + tall * 0.16, z], sides: 6 });
    for (let k = 0; k < 4; k += 1) {
      const up = 0.2 + k * 0.19;
      b.post(0.05, tall * (0.2 - k * 0.036), tall * 0.31, k === 3 ? '#e8eeea' : greens[(n + k) % 3], { at: [x + lean * tall * up, y + tall * (up + 0.13), z], turned: [0, n, -lean], sides: 8 });
    }
    solid.post(x, z, 1, y - 3, y + tall * 0.9);
  }
  // A comb left standing in the fur, big enough to walk between the teeth.
  b.box(26, 5, 1.6, '#c98a3c', { at: [38, 14, 6], finish: 'gloss' });
  for (let n = 0; n < 9; n += 1) b.box(1.1, 17, 1.2, '#c98a3c', { at: [26.5 + n * 2.9, 4.5, 6], finish: 'gloss' });
  for (let n = 0; n < 9; n += 1) solid.block(26.5 + n * 2.9, 6, 0.6, 0.6, -14, 16);
});
