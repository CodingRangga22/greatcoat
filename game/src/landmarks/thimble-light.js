// The Thimble Light: Old Tuck's lighthouse in a silver thimble 44 m tall. Its wall is pressed with rows of
// dimples, its rim is rolled, and after dark the lamp on top sends a beam round the hem.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { dimpledWall } from '../look/thimble-with-dimples.js';

/** The outline of the cup, [radius, height]: a plain band, the dimpled wall, a rounded crown. */
const CUP = [[15.4, 2], [14.9, 7.4], [14.6, 8], [13.2, 20], [11.2, 31], [9.9, 34.4], [7.6, 36.8], [4, 38.4], [0, 38.9]];

export const raiseTheThimbleLight = () => setOnTheLand('thimble', { turn: 0.3 }, (b, solid, group) => {
  b.turned([...CUP.slice(0, 3)], '#e3e6e8', { finish: 'steel', sides: 72 });
  b.add(dimpledWall(CUP, { from: 8, to: 31, across: 24, rows: 9 }), null, { finish: 'steel' });
  b.add(dimpledWall(CUP, { from: 31, to: 36.8, across: 16, rows: 2, deep: 0.07 }), null, { finish: 'steel' });
  b.turned(CUP.slice(6), 'silver', { finish: 'steel', sides: 56 });
  // The rolled rim, and the engraved line that every good thimble has above it.
  b.ring(15.6, 1.7, '#eceff0', { at: [0, 1.5, 0], turned: [Math.PI / 2, 0, 0], finish: 'steel', sides: 84 });
  b.ring(14.75, 0.34, 'brass', { at: [0, 7.7, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass', sides: 72 });
  // A round-topped door in a timber porch, with steps and a round window over it.
  const door = new THREE.Shape();
  door.moveTo(-1.9, 0);
  door.lineTo(-1.9, 3.4);
  door.absarc(0, 3.4, 1.9, Math.PI, 0, true);
  door.lineTo(1.9, 0);
  b.slab(door, 1.4, '#8a6238', { at: [0, 0.4, 15.6], size: [1.28, 1.16, 1] });
  b.slab(door, 1.4, 'cobalt', { at: [0, 0.4, 16] });
  b.ball(0.24, 'brass', { at: [1.1, 2.6, 16.8], finish: 'brass', sides: 8 });
  for (let n = 0; n < 3; n += 1) b.box(6 - n, 0.5, 1.4, '#cbbd9f', { at: [0, 0.1 + n * 0.3, 19.4 - n * 1.2] });
  // The lamp room: a brass gallery, tall panes and a pointed roof.
  b.post(7.4, 6.4, 1, '#8a6238', { at: [0, 39.1, 0], sides: 28 });
  b.ring(7.3, 0.16, 'brass', { at: [0, 41.2, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass', sides: 40 });
  for (let n = 0; n < 16; n += 1) b.post(0.09, 0.09, 1.7, 'brass', { at: [Math.sin(n * 0.3927) * 7.3, 40.4, Math.cos(n * 0.3927) * 7.3], finish: 'brass', sides: 5 });
  b.post(3.4, 3.4, 5.6, '#ffe6a8', { at: [0, 42.4, 0], finish: 'glow', sides: 20 });
  for (let n = 0; n < 8; n += 1) b.box(0.4, 5.8, 0.4, '#fbf3df', { at: [Math.sin(n * 0.785) * 3.9, 42.5, Math.cos(n * 0.785) * 3.9], turned: [0, n * 0.785, 0] });
  b.turned([[5.4, 0], [5.6, 0.3], [2.2, 3.6], [0.5, 6.4], [0, 6.5]], '#2f7f86', { at: [0, 45.2, 0], sides: 24 });
  b.ball(0.7, 'brass', { at: [0, 52, 0], finish: 'brass', sides: 12 });
  cottage(b, 26, solid.ground(26, 6), 6, -0.4, { roof: '#2f7f86', wide: 8 });
  // A spare reel of thread by the door, and the end of it trailing off down the hill.
  b.post(2.2, 2.2, 0.5, '#d9b67c', { at: [-20, solid.ground(-20, 9) + 0.3, 9], sides: 20 });
  b.post(1.5, 1.5, 2.6, 'tape', { at: [-20, solid.ground(-20, 9) + 1.7, 9], sides: 20 });
  b.post(2.2, 2.2, 0.5, '#d9b67c', { at: [-20, solid.ground(-20, 9) + 3.2, 9], sides: 20 });
  solid.post(0, 0, 17, -5, 3.1);
  solid.post(0, 0, 14.8, 3, 9);
  solid.post(0, 0, 12.6, 8, 39.6);
  solid.post(-20, 9, 2.2, -4, 3.5);
  solid.block(26, 6, 4, 2.6, -5, 6, -0.4);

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
