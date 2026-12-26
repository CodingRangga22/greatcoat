// The Lost Key: an iron key 150 m long laid across stone arches, and used as an aqueduct until it was missed.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';

function archedPier(b, solid, x, top) {
  const foot = Math.min(solid.ground(x, -4), solid.ground(x, 4)) - 3;
  for (const z of [-5.6, 5.6]) b.box(6, top - foot, 3.4, '#a3937c', { at: [x, (top + foot) / 2, z] });
  b.ring(4.4, 1.3, '#b5a68e', { at: [x, top - 6.4, 0], turned: [0, Math.PI / 2, 0], arc: Math.PI, sides: 18 });
  b.box(7, 2.2, 14.6, '#b5a68e', { at: [x, top - 0.8, 0] });
  for (const z of [-5.6, 5.6]) solid.block(x, z, 3, 1.8, foot, top);
  solid.block(x, 0, 3.5, 7.3, top - 2, top + 0.3);
}

export const layDownTheLostKey = () => setOnTheLand('key', { turn: 1.15 }, (b, solid) => {
  const iron = { finish: 'steel' };
  const deck = 21;
  for (const x of [-38, -12, 14, 40, 64]) archedPier(b, solid, x, deck - 2.4);
  b.post(2.6, 2.6, 128, '#6a6664', { at: [12, deck, 0], turned: [0, 0, Math.PI / 2], ...iron, sides: 20 });
  for (const x of [-46, -40, 66]) b.ring(3, 1.1, '#7d7875', { at: [x, deck, 0], turned: [0, Math.PI / 2, 0], ...iron });
  // The bow: three loops standing up, like a clover leaf.
  for (const [x, y, r] of [[-66, deck, 9], [-58, deck + 12.5, 7.6], [-58, deck - 11.5, 7.2]]) b.ring(r, 2.5, '#6a6664', { at: [x, y, 0], ...iron, sides: 44 });
  b.ball(4.4, '#7d7875', { at: [-52, deck, 0], ...iron });
  // The bit: teeth cut for a lock that nobody has found.
  const bit = new THREE.Shape([[0, 0], [22, 0], [22, -15], [17, -15], [17, -7], [13, -7], [13, -17], [8, -17], [8, -9], [4, -9], [4, -14], [0, -14]].map(([x, y]) => new THREE.Vector2(x, y)));
  b.slab(bit, 3, '#6a6664', { at: [50, deck - 1.6, 0], ...iron, bevel: 0.3 });
  // What is left of the water channel, and the moss that did well out of it.
  for (const z of [-2.6, 2.6]) b.box(100, 1.1, 0.5, '#8f7c62', { at: [14, deck + 2.7, z] });
  b.box(100, 0.4, 5, '#7f9a4e', { at: [14, deck + 2.4, 0] });
  for (let n = 0; n < 12; n += 1) b.rope([[-30 + n * 8, deck + 2.6, n % 2 ? 2.8 : -2.8], [-29.4 + n * 8, deck - 1, n % 2 ? 3.6 : -3.6], [-29 + n * 8, deck - 4 - (n % 4) * 1.6, n % 2 ? 3.2 : -3.2]], 0.28, n % 3 ? '#5f7f42' : '#7f9a4e', { sides: 5, steps: 8 });
  // Steps up to the walk along the top.
  for (let n = 0; n < 38; n += 1) {
    const y = deck + 2.6 - n * 0.64;
    if (y < solid.ground(66 + n * 0.02, 10 + n * 1.1) - 1) break;
    b.box(5, 0.5, 1.3, '#b5a68e', { at: [66, y - 0.25, 4 + n * 1.1] });
    solid.block(66, 4 + n * 1.1, 2.5, 0.7, -20, y);
  }
  solid.block(14, 0, 52, 2.8, deck - 2.6, deck + 2.6);
  solid.block(-62, 0, 14, 2.4, -14, deck + 20);
  solid.block(61, 0, 11, 1.6, deck - 18, deck);
});
