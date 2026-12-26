// Safety Pin Span: a steel safety pin 130 m long used as a footbridge. The lower wire is the deck; the
// upper wire has sprung open and points at the weather.
import { setOnTheLand } from './set-on-the-land.js';

export const openTheSafetyPin = () => setOnTheLand('safety-pin', { turn: 0.24 }, (b, solid) => {
  const steel = { finish: 'steel', sides: 14 };
  const deck = 7;
  b.rope([[-60, deck, 0], [-20, deck, 0], [20, deck, 0], [58, deck, 0]], 1.5, 'silver', { ...steel, steps: 24 });
  // The coil at one end.
  const coil = [];
  for (let n = 0; n <= 40; n += 1) {
    const a = (n / 40) * Math.PI * 4 - Math.PI / 2;
    coil.push([-61 + Math.cos(a) * -6.4, deck + 6.4 + Math.sin(a) * 6.4, -1.6 + (n / 40) * 3.6]);
  }
  b.rope(coil, 1.5, 'silver', { ...steel, steps: 120 });
  // The sprung arm, thinning to a point.
  const arm = [[-61, deck + 12.8, 2], [-30, deck + 21, 2], [6, deck + 30.5, 2], [36, deck + 38, 2]];
  b.rope(arm, 1.45, 'silver', { ...steel, steps: 30 });
  b.post(0.05, 1.45, 13, 'silver', { at: [42, deck + 39.5, 2], turned: [0, 0, -1.33], ...steel });
  // The clasp waits for it at the other end.
  b.turned([[0, -9], [5.6, -7.6], [7.6, -2], [7.6, 5], [6, 10], [0, 12]], 'silver', { at: [60, deck + 5.4, 0], turned: [0, 0, -Math.PI / 2], size: [1.35, 1, 0.55], finish: 'steel', sides: 30 });
  b.ring(5, 0.5, '#8b959b', { at: [60, deck + 5.4, 0], turned: [0, Math.PI / 2, 0], size: [0.5, 1.6, 1], finish: 'steel' });
  // Planks and rope rails, for people without much faith in it.
  for (let n = 0; n < 50; n += 1) b.box(1.7, 0.24, 5, n % 2 ? '#c79a5f' : '#b98b56', { at: [-49 + n * 2, deck + 1.7, 0] });
  for (const z of [-2.4, 2.4]) {
    for (let n = 0; n <= 10; n += 1) b.post(0.13, 0.13, 1.9, '#8a6238', { at: [-49 + n * 9.8, deck + 2.6, z], sides: 6 });
    b.rope(Array.from({ length: 21 }, (_, n) => [-49 + n * 4.9, deck + (n % 2 ? 2.9 : 3.4), z]), 0.09, '#efe2c6', { steps: 60, sides: 5 });
  }
  for (const x of [-40, 0, 40]) {
    b.box(5, 16, 7, '#9a8a74', { at: [x, -2.4, 0] });
    solid.block(x, 0, 2.5, 3.5, -10, deck - 1);
  }
  for (const s of [-1, 1]) for (let n = 0; n < 14; n += 1) {
    b.box(1.5, 0.4, 5, '#c79a5f', { at: [s * (50 + n * 1.3), deck + 1.4 - n * 0.66, s > 0 ? 6 : -6] });
    solid.block(s * (50 + n * 1.3), s > 0 ? 6 : -6, 0.76, 2.5, -10, deck + 1.6 - n * 0.66);
  }
  for (const s of [-1, 1]) {
    b.box(3, 0.4, 9, '#c79a5f', { at: [s * 48.4, deck + 1.6, s * 4] });
    solid.block(s * 48.4, s * 4, 1.5, 4.5, deck, deck + 1.82);
  }
  solid.block(0, 0, 50, 2.5, deck - 1.4, deck + 1.82);
  solid.block(-61, 0, 7, 2.4, -6, deck + 14);
  solid.block(62, 0, 10, 4, -6, deck + 14);
});
