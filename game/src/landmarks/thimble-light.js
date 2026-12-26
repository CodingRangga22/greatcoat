// The Thimble Light: Old Tuck's lighthouse, a dimpled silver thimble 44 m tall with a lamp on top. After
// dark its beam goes round the hem.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';

export const raiseTheThimbleLight = () => setOnTheLand('thimble', { turn: 0.3 }, (b, solid, group) => {
  b.turned([[0, 0], [15, 0], [16, 1], [16, 3], [14.6, 4], [13.8, 4.6], [13.4, 9], [11.6, 30], [10.4, 35], [8, 38], [0, 39]], 'silver', { finish: 'steel', sides: 56 });
  for (let row = 0; row < 10; row += 1) {
    const y = 9 + row * 2.6;
    const r = 13.4 - ((y - 9) / 21) * 1.8;
    for (let n = 0; n < 26; n += 1) {
      const a = ((n + (row % 2) / 2) / 26) * Math.PI * 2;
      b.ball(0.72, '#8b959b', { at: [Math.sin(a) * r, y, Math.cos(a) * r], sides: 6, finish: 'steel' });
    }
  }
  b.box(4, 6.4, 2, '#3f6a72', { at: [0, 3, 14.6] });
  b.post(6.8, 7.4, 1, 'brass', { at: [0, 39.4, 0], finish: 'brass', sides: 28 });
  b.post(3.6, 3.6, 5.4, '#ffe6a8', { at: [0, 42.5, 0], finish: 'glow', sides: 20 });
  for (let n = 0; n < 8; n += 1) b.post(0.16, 0.16, 5.6, 'brass', { at: [Math.sin(n * 0.785) * 4.3, 42.5, Math.cos(n * 0.785) * 4.3], finish: 'brass', sides: 6 });
  b.turned([[5.6, 0], [5.2, 0.8], [0.4, 5], [0, 5.1]], '#3f6a72', { at: [0, 45.2, 0], sides: 24 });
  b.ring(6.8, 0.14, 'brass', { at: [0, 41, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass' });
  cottage(b, 24, solid.ground(24, 6), 6, -0.4, { roof: '#3f6a72', wide: 8 });
  b.rope([[27, 3, -8], [31, 2, -9], [36, 1.4, -7]], 0.16, '#c9a56b');
  solid.post(0, 0, 15.6, -5, 3.4);
  solid.post(0, 0, 12.6, 3, 39.4);
  solid.block(24, 6, 4, 2.6, -5, 6, -0.4);

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(26, 420, 24, 1, true).translate(0, -210, 0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  beam.position.y = 42.5;
  group.add(beam);
  return ({ seconds, night }) => {
    beam.visible = night > 0.2;
    beam.material.opacity = 0.07 * night;
    beam.rotation.y = seconds * 0.35;
  };
});
