// Cotton Reel Mill: a wooden reel stood on end, wound with cream thread, with four cloth sails and a belt of
// red thread that drives the little wheel beside it.
import * as THREE from 'three';
import { surface } from '../look/palette.js';
import { Workbench } from '../look/build-shapes.js';
import { cottage, setOnTheLand } from './set-on-the-land.js';

const WOOD = '#d8a765';
const HUB = [0, 45, 19];

function sails() {
  const b = new Workbench();
  b.post(1.5, 1.5, 7, '#9a6b3b', { turned: [Math.PI / 2, 0, 0] });
  b.ball(2.1, 'brass', { at: [0, 0, 3.8], finish: 'brass' });
  for (let n = 0; n < 4; n += 1) {
    const a = (n / 4) * Math.PI * 2 + 0.35;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    b.box(0.8, 27, 0.8, '#8a5d33', { at: [-s * 13.5, c * 13.5, 1], turned: [0, 0, a] });
    b.box(5.6, 20, 0.25, n % 2 ? '#fbf3df' : '#f0d9a4', { at: [-s * 15.4 + c * 3, c * 15.4 + s * 3, 1.3], turned: [0, 0.16, a] });
    for (let k = 0; k < 5; k += 1) b.box(6, 0.28, 0.4, '#8a5d33', { at: [-s * (7 + k * 4.4) + c * 3, c * (7 + k * 4.4) + s * 3, 1.5], turned: [0, 0.16, a] });
  }
  return b.finish();
}

export const raiseCottonReelMill = () => setOnTheLand('mill', { turn: -0.35 }, (b, solid, group) => {
  b.turned([[0, -3], [23, -3], [24, -1.6], [24, 2], [23, 3.4], [14, 5.5]], WOOD, { sides: 56 });
  b.turned([[14, 51], [21, 53], [22, 54.4], [22, 57], [21, 58.4], [0, 58.4]], WOOD, { sides: 56 });
  const thread = [];
  for (let n = 0; n <= 64; n += 1) thread.push([14.6 + 2.2 * Math.sin((n / 64) * Math.PI) + (n % 2 ? 0.7 : 0), 5 + (n / 64) * 46.4]);
  b.turned(thread, '#f1e2bd', { sides: 48 });
  b.post(5, 6.4, 4, '#b98245', { at: [0, 60.4, 0] });
  b.turned([[7.6, 0], [7.2, 0.8], [0.4, 8.4], [0, 8.5]], '#4d7f7c', { at: [0, 62, 0], sides: 24 });
  for (let n = 0; n < 14; n += 1) {
    const a = (n / 14) * Math.PI * 2;
    b.box(1.8, 2.6, 0.6, '#ffdf9a', { at: [Math.sin(a) * 17.1, 14 + (n % 3) * 9, Math.cos(a) * 17.1], turned: [0, a, 0], finish: 'glow' });
  }
  b.box(5, 7, 2, '#7a5230', { at: [0, 6, 16.4] });
  // The gallery that carries the sails.
  b.box(5, 5, 8, '#9a6b3b', { at: [HUB[0], HUB[1], 15] });

  const turning = sails();
  turning.position.set(...HUB);
  group.add(turning);

  // The thread belt runs down to a second, smaller reel that does the work.
  const wheel = new THREE.Group();
  const w = new Workbench();
  const lying = [Math.PI / 2, 0, 0];
  for (const z of [-2.2, 2.2]) w.post(7, 7, 0.9, WOOD, { at: [0, 0, z], turned: lying, sides: 30 });
  w.post(5, 5, 4, '#f1e2bd', { turned: lying, sides: 24 });
  for (let n = 0; n < 5; n += 1) w.post(0.8, 0.8, 1.2, '#8a5d33', { at: [Math.cos(n * 1.257) * 4.4, Math.sin(n * 1.257) * 4.4, 2.3], turned: lying, sides: 10 });
  wheel.add(w.finish());
  wheel.position.set(34, 9, 0);
  group.add(wheel);
  const belt = surface('satin', { rough: 0.5 });
  for (const side of [-1, 1]) {
    const line = new THREE.CatmullRomCurve3([new THREE.Vector3(34 + side * 3, 9 + side * 4.4, 0), new THREE.Vector3(24, 21 + side * 6, 0), new THREE.Vector3(12, 33 + side * 5, 0)]);
    const strand = new THREE.Mesh(new THREE.TubeGeometry(line, 16, 0.55, 7), belt);
    strand.castShadow = true;
    group.add(strand);
  }
  b.box(3, 10, 6, '#8a5d33', { at: [34, 4, 4.4] });
  b.box(3, 10, 1.4, '#8a5d33', { at: [34, 4, -4] });
  cottage(b, 30, solid.ground(30, 20), 20, 0.4, { roof: '#4d7f7c', wide: 8 });
  cottage(b, -31, solid.ground(-31, 14), 14, -0.5, { roof: '#c98a3c' });
  solid.post(0, 0, 23.5, -6, 3.2);
  solid.post(0, 0, 16.8, 3, 52);
  solid.post(0, 0, 21.5, 52, 58.4);
  solid.block(34, 0, 7, 5, -4, 16);
  solid.block(30, 20, 4, 2.6, -6, 6, 0.4);
  solid.block(-31, 14, 3, 2.6, -6, 6, -0.5);
  return ({ seconds }) => {
    turning.rotation.z = -seconds * 0.42;
    wheel.rotation.z = -seconds * 1.1;
  };
});
