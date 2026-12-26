// Collar Stud Beacon: a brass stud on a crag. It has no lamp. It is only very well polished.
import { setOnTheLand } from './set-on-the-land.js';

export const raiseTheCollarStud = () => setOnTheLand('beacon', {}, (b, solid) => {
  for (const [x, z, r, h, c] of [[0, 0, 17, 14, '#9a8a74'], [-11, 6, 9, 9, '#8d7d68'], [10, 8, 8, 7, '#a59680'], [5, -11, 10, 10, '#94846e']]) {
    b.post(r * 0.72, r, h, c, { at: [x, h / 2 - 5, z], turned: [0.03, x, 0.04], sides: 9 });
    b.ball(r * 0.74, 'snow', { at: [x, h - 5.2, z], size: [1, 0.2, 1], sides: 12 });
    solid.post(x, z, r * 0.85, -12, h - 4.6);
  }
  b.turned([[0, 0], [13, 0], [14.4, 0.9], [14.4, 2.2], [13, 3], [5.4, 4], [4.4, 6], [4.4, 20], [5.2, 22], [0, 22]], 'brass', { at: [0, 8, 0], finish: 'brass', sides: 48 });
  b.ball(9.6, 'brass', { at: [0, 34, 0], size: [1, 0.86, 1], finish: 'brass', sides: 40 });
  b.ring(9.7, 0.45, '#f2cf7c', { at: [0, 34, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass', sides: 60 });
  b.ball(1.3, '#fff0c0', { at: [-4.8, 39, 5.4], finish: 'glow' });
  // The polisher's ladder and bucket. Nobody has ever seen the polisher.
  for (const x of [-1.2, 1.2]) b.rope([[x + 9, 9, 12], [x + 8, 30, 7]], 0.24, '#c79a5f', { sides: 6 });
  for (let n = 0; n < 10; n += 1) b.box(2.6, 0.24, 0.3, '#c79a5f', { at: [9 - n * 0.1, 10 + n * 2, 11.8 - n * 0.48] });
  b.post(1.1, 0.8, 1.7, 'cobalt', { at: [13, 3, 12], sides: 14 });
  solid.post(0, 0, 14.2, 6, 11);
  solid.post(0, 0, 4.6, 10, 30);
  solid.post(0, 0, 9, 28, 42);
});
