// Left Cuff Orchard: apple trees in rings on low chalk terraces, with ladders left where they were wanted.
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { TAU } from '../coat/smooth-maths.js';

export const plantTheOrchard = () => setOnTheLand('orchard', {}, (b, solid) => {
  const leaves = ['#7f9a4e', '#6f8f46', '#93a855', '#cf8a3a'];
  let n = 0;
  for (const [ring, count] of [[18, 7], [36, 14], [55, 20]]) {
    // A dry wall of chalk stones round every terrace, with gaps to walk through.
    const stones = Math.round(ring * 1.1);
    for (let k = 0; k < stones; k += 1) {
      const a = (k / stones) * TAU;
      if (hashOf(Math.floor((a / TAU) * 6), ring) < 0.36 || Math.abs(a) < 0.35 || a > 5.9) continue;
      const [x, z] = [Math.cos(a) * (ring + 8), Math.sin(a) * (ring + 8)];
      b.box(5, 1.3, 1.1, k % 2 ? '#e4d9c2' : '#d5c8ac', { at: [x, solid.ground(x, z) + 0.45, z], turned: [0, -a + Math.PI / 2, 0] });
    }
    for (let k = 0; k < count; k += 1) {
      const a = (k / count) * TAU + ring;
      const [x, z] = [Math.cos(a) * ring, Math.sin(a) * ring];
      if (Math.hypot(x - 38, z - 12) < 10) continue;
      n += 1;
      const y = solid.ground(x, z);
      const s = 0.85 + hashOf(n, 3) * 0.4;
      b.post(0.34 * s, 0.5 * s, 4.6 * s, '#6b4a33', { at: [x, y + 2 * s, z], turned: [0, 0, (hashOf(n, 1) - 0.5) * 0.2], sides: 7 });
      for (let c = 0; c < 4; c += 1) {
        const t = c * 1.57 + n;
        b.ball(2.3 * s, leaves[(n + c) % 4 === 3 ? 3 : (n + c) % 3], { at: [x + Math.cos(t) * 1.5 * s, y + (5 + (c % 2) * 1.2) * s, z + Math.sin(t) * 1.5 * s], sides: 10 });
      }
      for (let c = 0; c < 9; c += 1) {
        const t = c * 2.4 + n;
        b.ball(0.3, c % 3 ? '#f0c040' : '#d7e06a', { at: [x + Math.cos(t) * 3.3 * s, y + (4 + (c % 4) * 0.8) * s, z + Math.sin(t) * 3.3 * s], sides: 6 });
      }
      solid.post(x, z, 0.6, y - 2, y + 4);
      if (n % 6 === 0) {
        for (const e of [-0.4, 0.4]) b.rope([[x + 3 + e, y, z + 1], [x + 1.4 + e, y + 5.4, z]], 0.09, '#c79a5f', { sides: 5, steps: 2 });
        for (let r = 0; r < 6; r += 1) b.box(0.9, 0.08, 0.1, '#c79a5f', { at: [x + 2.8 - r * 0.25, y + 0.7 + r * 0.8, z + 0.9 - r * 0.15] });
        b.post(0.8, 0.62, 0.8, '#b98b4f', { at: [x + 3.6, y + 0.4, z - 1.4], sides: 12 });
        for (let r = 0; r < 5; r += 1) b.ball(0.28, '#f0c040', { at: [x + 3.6 + Math.cos(r * 1.3) * 0.4, y + 0.9, z - 1.4 + Math.sin(r * 1.3) * 0.4], sides: 6 });
      }
    }
  }
  // The cider press.
  cottage(b, 0, 0, 0, 0.6, { wide: 9, deep: 7, tall: 4.2, roof: '#c98a3c' });
  b.post(2.4, 2.4, 3.4, '#b98b56', { at: [8, 1.6, 4], sides: 18 });
  for (const y of [0.6, 2.7]) b.ring(2.42, 0.14, 'iron', { at: [8, y, 4], turned: [Math.PI / 2, 0, 0], finish: 'steel' });
  solid.block(0, 0, 4.5, 3.5, -3, 8, 0.6);
  solid.post(8, 4, 2.5, -2, 3.3);
});
