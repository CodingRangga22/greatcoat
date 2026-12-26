// Leather Elbow: a bald oval of leather, stitched round the edge, where the wind never stops.
import * as THREE from 'three';
import { TAU } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';
import { setOnTheLand } from './set-on-the-land.js';

const LONG = 88;
const WIDE = 64;
const TALL = 9;

export const patchTheElbow = () => setOnTheLand('elbow', { turn: 0.5 }, (b, solid, group) => {
  const pad = new THREE.SphereGeometry(1, 64, 20, 0, TAU, 0, Math.PI / 2);
  const p = pad.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const [x, z] = [p.getX(i) * LONG, p.getZ(i) * WIDE];
    const crease = 0.35 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2) * p.getY(i);
    p.setXYZ(i, x, Math.pow(p.getY(i), 0.55) * TALL + crease - 1, z);
  }
  pad.computeVertexNormals();
  b.add(pad, '#8d5a34', { finish: 'gloss' });
  for (let n = 0; n < 64; n += 1) {
    const a = (n / 64) * TAU;
    const [x, z] = [Math.cos(a) * LONG * 0.965, Math.sin(a) * WIDE * 0.955];
    b.box(1, 0.7, 4.4, '#efe2c6', { at: [x, 2.6, z], turned: [0, -Math.atan2(Math.cos(a) * WIDE, -Math.sin(a) * LONG) + Math.PI / 2, 0] });
  }
  // The pad in thin steps, so that a cart can run up on to it.
  for (let y = 0.4; y < TALL - 1; y += 0.55) {
    const s = Math.sqrt(Math.max(0, 1 - ((y + 1) / TALL) ** (2 / 0.55)));
    solid.block(0, 0, LONG * s * 0.72, WIDE * s * 0.72, -8, y);
    solid.block(0, 0, LONG * s * 0.92, WIDE * s * 0.4, -8, y);
    solid.block(0, 0, LONG * s * 0.4, WIDE * s * 0.92, -8, y);
  }
  // Three socks on poles, to show which way to jump.
  const socks = [];
  for (const [x, z, c] of [[-40, 24, 'cobalt'], [44, 18, 'tape'], [6, -42, '#3f8f86']]) {
    b.post(0.22, 0.34, 15, '#f1e8d6', { at: [x, 13, z], sides: 8 });
    b.ball(0.5, 'brass', { at: [x, 20.6, z], finish: 'brass', sides: 10 });
    solid.post(x, z, 0.4, 0, 20);
    const w = new Workbench();
    for (let n = 0; n < 6; n += 1) w.post(1.25 - n * 0.14, 1.12 - n * 0.14, 1.5, n % 2 ? '#fbf3df' : c, { at: [0, 0, 1 + n * 1.45], turned: [-Math.PI / 2, 0, 0], sides: 14 });
    const sock = w.finish();
    sock.position.set(x, 19.4, z);
    group.add(sock);
    socks.push(sock);
  }
  return ({ seconds, wind }) => socks.forEach((sock, n) => {
    sock.rotation.set(0.7 - wind * 0.62 + Math.sin(seconds * 3 + n) * 0.07, 0.4 + Math.sin(seconds * 0.7 + n * 2) * 0.22, 0);
  });
});
