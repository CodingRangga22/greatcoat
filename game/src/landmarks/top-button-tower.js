// Top Button Tower: a spare horn button 62 m across, stood on its edge, with a village living in its four
// holes. A basket goes up to the lookout on the rim.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';

const R = 30;
const HOLES = [[-10.5, 41], [10.5, 41], [-10.5, 20], [10.5, 20]];

export const raiseTopButtonTower = () => setOnTheLand('tower', { turn: 0.42 }, (b, solid) => {
  const disc = new THREE.Shape();
  disc.absarc(0, R, R, 0, Math.PI * 2, false);
  for (const [x, y] of HOLES) {
    const hole = new THREE.Path();
    hole.absarc(x, y, 7.4, 0, Math.PI * 2, true);
    disc.holes.push(hole);
  }
  b.slab(disc, 9, '#6b4a33', { finish: 'gloss', bevel: 1.4, curve: 40 });
  for (const face of [-1, 1]) {
    b.ring(R - 4.2, 1.5, '#8d6747', { at: [0, R, face * 5.4], finish: 'gloss', sides: 72 });
    b.ring(R - 1.4, 0.7, '#a37c58', { at: [0, R, face * 5.6], finish: 'gloss', sides: 72 });
    for (const [x, y] of HOLES) b.ring(7.6, 0.8, '#a37c58', { at: [x, y, face * 5.6], finish: 'gloss', sides: 40 });
  }
  const walls = ['#f1e4c8', '#e6cfa4', '#dfe3d6', '#efd7b8'];
  const roofs = ['#3f7f86', '#c98a3c', '#5b7a4a', '#8a5a3a'];
  HOLES.forEach(([x, y], n) => {
    b.box(12.6, 1.1, 11.5, '#b98b56', { at: [x, y - 5.2, 0] });
    cottage(b, x - 2.6, y - 4.6, 0.4, 0, { wide: 4.6, deep: 5, tall: 3.4, wall: walls[n], roof: roofs[n] });
    cottage(b, x + 2.9, y - 4.6, -0.6, 0, { wide: 3.6, deep: 4.4, tall: 2.6, wall: walls[(n + 1) % 4], roof: roofs[(n + 2) % 4], chimney: false });
    b.rope([[x - 5.8, y - 3.4, 5.6], [x, y - 3.8, 5.9], [x + 5.8, y - 3.4, 5.6]], 0.13, '#efe2c6');
  });
  // Washing strung between the holes, which is how the four streets keep in touch.
  for (const [x0, x1, y] of [[-6, 6, 45], [-6, 6, 24]]) {
    b.rope([[x0, y, 6.4], [0, y - 1.4, 6.8], [x1, y, 6.4]], 0.07, '#efe2c6');
    for (let n = 0; n < 5; n += 1) b.box(1.3, 1.6, 0.06, ['#f1e8d6', 'cobalt', '#f1e8d6', 'tape', '#7fa8a0'][n], { at: [-4 + n * 2, y - 1.9, 6.7] });
  }
  // The foot, two props, and the lookout.
  b.box(26, 7, 15, '#8f7c62', { at: [0, -0.6, 0] });
  for (const side of [-1, 1]) b.rope([[side * 9, 0, side * 15], [side * 5, 14, side * 5]], 1.1, '#8a6238', { sides: 8 });
  b.box(17, 0.7, 13, '#c79a5f', { at: [0, 60.6, 0] });
  for (const z of [-6.2, 6.2]) {
    b.rope([[-8.3, 62, z], [0, 62.1, z], [8.3, 62, z]], 0.12, 'brass', { finish: 'brass' });
    for (let n = 0; n <= 6; n += 1) b.post(0.09, 0.09, 1.2, 'brass', { at: [-8.3 + n * 2.77, 61.5, z], finish: 'brass', sides: 6 });
  }
  b.post(0.25, 0.3, 9, '#8a6238', { at: [-7.4, 65.4, -5.4], sides: 8 });
  b.add(new THREE.PlaneGeometry(6, 2.8).translate(3, 0, 0), 'tape', { at: [-7.4, 68, -5.4], turned: [0, 0.5, 0] });
  b.add(new THREE.PlaneGeometry(6, 2.8).translate(3, 0, 0), 'tape', { at: [-7.4, 68, -5.42], turned: [0, 0.5 + Math.PI, 0], size: [-1, 1, 1] });
  solid.block(0, 0, 13, 7.5, -8, 2.9);
  solid.block(0, 0, 27, 5.4, 2, 60);
  solid.block(0, 0, 8.5, 6.5, 59.5, 60.95);
});
