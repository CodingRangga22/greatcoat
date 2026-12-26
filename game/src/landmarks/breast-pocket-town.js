// Breast Pocket Town: thirty warm houses in a pocket, ringed round a bobbin steeple, under a flap of turf.
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';

export const raiseBreastPocketTown = () => setOnTheLand('town', {}, (b, solid) => {
  const roofs = ['#a8683a', '#c98a3c', '#4d7f7c', '#8a5a3a', '#6d7f4a', '#b87a45'];
  const walls = ['#f3e7cd', '#ead6b0', '#e8e6d8', '#f0dcc0'];
  let n = 0;
  for (const [ring, count] of [[27, 8], [47, 12], [68, 14]]) {
    for (let k = 0; k < count; k += 1) {
      const a = (k / count) * Math.PI * 2 + ring * 0.05;
      const x = Math.sin(a) * ring * (1 + 0.1 * (hashOf(k, ring) - 0.5));
      const z = Math.cos(a) * ring * 0.86;
      n += 1;
      // Leave the south gate and the lane in from the north clear.
      if ((Math.abs(x - 10) < 9 && z > 0) || (Math.abs(x + 40) < 10 && z < 0)) continue;
      const wide = 6 + hashOf(n, 3) * 3.4;
      const deep = 5.2 + hashOf(n, 4) * 1.6;
      const y = solid.ground(x, z);
      const turn = a + (hashOf(n, 6) - 0.5) * 0.3 + Math.PI;
      const tall = 3.4 + hashOf(n, 5) * 3.2;
      cottage(b, x, y, z, turn, { wide, deep, tall, roof: roofs[n % roofs.length], wall: walls[n % 4] });
      solid.block(x, z, wide / 2, deep / 2, y - 3, y + tall + deep * 0.35, turn);
    }
  }
  // The bobbin steeple.
  b.box(9, 11, 9, '#e8dcc2', { at: [0, 5, 0] });
  b.turned([[0, 0], [6.4, 0], [6.4, 1.4], [3.6, 2.2], [3.6, 11], [6.4, 11.8], [6.4, 13.2], [0, 13.2]], '#c98f4e', { at: [0, 10.4, 0], sides: 28 });
  b.post(4.5, 4.5, 8, 'cobalt', { at: [0, 17, 0], sides: 24 });
  b.turned([[5, 0], [0.3, 11], [0, 11]], '#4d7f7c', { at: [0, 23.6, 0], sides: 20 });
  b.ball(0.9, 'brass', { at: [0, 35, 0], finish: 'brass' });
  for (const s of [-1, 1]) b.box(1.6, 3, 0.3, '#ffdf9a', { at: [s * 2.2, 5.4, 4.6], finish: 'glow' });
  solid.block(0, 0, 4.7, 4.7, -3, 10.6);
  // A pump and a bench for anybody waiting.
  b.post(1.6, 1.8, 1, '#a89a80', { at: [13, 0.3, 13] });
  b.post(0.24, 0.3, 2.4, '#4c6b74', { at: [13, 1.8, 13], sides: 8 });
  solid.post(13, 13, 1.8, -2, 1);
});
