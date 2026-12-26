// The Sleeper's Chin: a plank lookout under the moustache, with a brass telescope and a letterbox.
import { Workbench } from '../look/build-shapes.js';
import { setOnTheLand } from './set-on-the-land.js';

export const buildTheChinLookout = () => setOnTheLand('chin', {}, (b, solid) => {
  b.box(22, 1.2, 13, '#c79a5f', { at: [0, 5.4, 0] });
  for (let n = 0; n < 11; n += 1) b.box(1.7, 0.16, 13.2, n % 2 ? '#d6ab6d' : '#b98b56', { at: [-10 + n * 2, 6.06, 0] });
  for (const [x, z] of [[-10, -5.6], [10, -5.6], [-10, 5.6], [10, 5.6]]) {
    b.post(0.55, 0.7, 18, '#8a6238', { at: [x, -2.6, z], sides: 8 });
    b.post(0.3, 0.3, 3.2, '#8a6238', { at: [x, 7.4, z], sides: 8 });
  }
  for (const z of [-5.6]) b.rope([[-10, 8.6, z], [0, 8.3, z], [10, 8.6, z]], 0.13, '#f1e8d6');
  for (let n = 0; n < 9; n += 1) b.box(5, 0.5, 1.6, '#d6ab6d', { at: [0, 5.7 - n * 0.66, 7.2 + n * 1.5] });
  // Telescope, pointed up his nose.
  b.post(0.14, 0.3, 2, '#8a6238', { at: [-5, 7, -3.4], sides: 6 });
  b.post(0.34, 0.24, 3.4, 'brass', { at: [-5, 8.4, -4.2], turned: [-0.95, 0, 0], finish: 'brass' });
  // The letterbox is cobalt, because red is spoken for.
  b.post(0.85, 0.85, 2.5, 'cobalt', { at: [6, 7.2, -3.6], sides: 20 });
  b.ball(0.9, 'cobalt', { at: [6, 8.4, -3.6], size: [1, 0.5, 1] });
  b.box(0.9, 0.14, 0.1, 'ink', { at: [6, 7.9, -2.74] });
  solid.block(0, 0, 11, 6.6, 4.6, 6.1);
  for (let n = 0; n < 9; n += 1) solid.block(0, 7.2 + n * 1.5, 2.5, 0.8, -8, 5.95 - n * 0.66);
  solid.post(6, -3.6, 0.9, 6, 8.8);
});

/** Two long hairs of the moustache have come down this far. */
export function hairsHangingDown() {
  const b = new Workbench();
  b.rope([[-26, 44, -40], [-19, 26, -26], [-15, 13, -14], [-17, 6, -9]], 0.8, 'moustache', { sides: 9 });
  b.rope([[28, 40, -44], [21, 24, -28], [16, 13, -13], [18, 7, -8]], 0.7, '#e6dcc6', { sides: 9 });
  return b.finish({ name: 'two long hairs' });
}
