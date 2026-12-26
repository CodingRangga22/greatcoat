// Moth's Bite Lake: a perfectly round hole with a gnawed, felted rim, a jetty, and one boat that goes round.
import * as THREE from 'three';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { TAU, hashOf } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';
import { cottage, setOnTheLand } from './set-on-the-land.js';

const LAKE = LAKES.find((l) => l.name.startsWith('Moth'));

export const nibbleTheRim = () => setOnTheLand('moth-lake', { y: LAKE.level }, (b, solid, group) => {
  // Frayed ends of the weave, sticking up all the way round.
  for (let n = 0; n < 76; n += 1) {
    const a = (n / 76) * TAU;
    const r = LAKE.radius + 5 + hashOf(n, 2) * 5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - 116, z + 34) < 18) continue;
    const y = solid.ground(x, z);
    const h = 2.4 + hashOf(n, 7) * 4.6;
    const inwards = 0.4 + hashOf(n, 3) * 0.7;
    b.rope([[x, y - 1, z], [x * 0.99, y + h * 0.7, z * 0.99], [x - Math.cos(a) * h * inwards, y + h, z - Math.sin(a) * h * inwards]], 0.55 + hashOf(n, 4) * 0.4, ['#8a6a45', '#a3835a', '#74563c', '#b99a6b'][n % 4], { sides: 6, steps: 6 });
    solid.post(x, z, 0.9, y - 2, y + h * 0.7);
  }
  // The jetty points at the middle.
  for (let n = 0; n < 15; n += 1) {
    const x = 118 - n * 2;
    b.box(1.8, 0.3, 4, n % 2 ? '#c79a5f' : '#b98b56', { at: [x, 1.5, -34] });
    if (n % 4 === 0) for (const z of [-35.8, -32.2]) b.post(0.24, 0.24, 7, '#8a6238', { at: [x, -0.6, z], sides: 7 });
  }
  solid.block(104, -34, 15, 2, -8, 1.65);
  cottage(b, 128, solid.ground(128, -58), -58, 2.4, { roof: '#4d7f7c' });
  solid.block(128, -58, 3, 2.5, -8, solid.ground(128, -58) + 5, 2.4);

  const hull = new Workbench();
  hull.ball(1, '#4c6b74', { at: [0, 0.2, 0], size: [1.7, 1, 4.4], sides: 16 });
  hull.ball(1, '#e9d7a8', { at: [0, 0.62, 0], size: [1.45, 0.72, 4], sides: 16 });
  hull.post(0.1, 0.14, 7, '#8a6238', { at: [0, 4, 0.4], sides: 6 });
  const cloth = new THREE.Shape();
  cloth.moveTo(0, 0);
  cloth.lineTo(0, 5.6);
  cloth.lineTo(-4, 0.2);
  hull.slab(cloth, 0.08, '#fbf3df', { at: [0, 1.6, 0.2], turned: [0, Math.PI / 2 + 0.2, 0] });
  const boat = hull.finish();
  group.add(boat);
  return ({ seconds }) => {
    const a = seconds * 0.035;
    boat.position.set(Math.cos(a) * 62, 0.1 + Math.sin(seconds * 1.3) * 0.08, Math.sin(a) * 62);
    boat.rotation.set(Math.sin(seconds * 1.1) * 0.04, -a, Math.cos(seconds * 0.9) * 0.05);
  };
});
