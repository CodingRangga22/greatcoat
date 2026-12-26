// Leather Elbow: a great oval patch, rolled and stitched at the hem, creased and worn pale in the middle, where the wind never stops.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { TAU, between, clamp } from '../coat/smooth-maths.js';
import { paint } from '../look/palette.js';
import { Workbench } from '../look/build-shapes.js';

const LONG = 88;
const WIDE = 64;
const TALL = 14;
const HEM = 0.9;

/** Height of the leather at a share of the way out from the middle: worn dome, stitched dip, rolled hem. */
function rise(out) {
  if (out >= HEM) return 1.9 + 2.1 * Math.sin(clamp((out - HEM) / (1 - HEM), 0, 1) * Math.PI) - 4 * between(0.985, 1, out);
  return 1.9 + (TALL - 1.9) * (1 - (out / HEM) ** 2) ** 0.8;
}

/** The creases that a bending elbow leaves: long folds across the arm, fanning out at both ends. */
function crease(x, z, out) {
  const fold = Math.abs(Math.sin(x * 0.085 + Math.sin(z * 0.06) * 1.3 + x * z * 0.00055));
  const fine = Math.abs(Math.sin(x * 0.21 + z * 0.09 + Math.sin(z * 0.12) * 2));
  return (Math.max(0, 1 - fold * 4.2) + 0.45 * Math.max(0, 1 - fine * 5)) * between(0.05, 0.3, out) * between(HEM, HEM - 0.16, out);
}

function sheetOfLeather() {
  const around = 168;
  const rings = 58;
  const sheet = new THREE.RingGeometry(0, 1, around, rings);
  sheet.rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const [worn, brown, dark, hem] = ['#dcae72', '#a06a32', '#40260f', '#6b431f'].map(paint);
  for (let i = 0; i < p.count; i += 1) {
    const out = Math.min(1, Math.hypot(p.getX(i), p.getZ(i)));
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const [x, z] = [p.getX(i) * LONG, p.getZ(i) * WIDE];
    const fold = crease(x, z, out);
    const pucker = Math.max(0, Math.cos(a * STITCHES)) * between(0.72, HEM, out) * between(1, HEM, out);
    p.setXYZ(i, x, rise(out) - fold * 2.6 - pucker * 1.1, z);
    const patchy = valueNoise(x * 0.06 + 9, z * 0.06) * 0.45;
    c.copy(worn).lerp(brown, between(0.12, 0.66, out + patchy - 0.2)).lerp(hem, between(HEM - 0.05, HEM + 0.03, out)).lerp(dark, clamp(fold * 1.1 + pucker * 0.5, 0, 0.92));
    c.toArray(colours, i * 3);
  }
  sheet.computeVertexNormals();
  sheet.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return sheet;
}

const STITCHES = 56;

export const patchTheElbow = () => setOnTheLand('elbow', { turn: 0.5 }, (b, solid, group) => {
  b.add(sheetOfLeather(), null, { finish: 'gloss' });
  // Waxed thread as thick as a leg, over the hem and down into the tweed.
  for (let n = 0; n < STITCHES; n += 1) {
    const a = (n / STITCHES) * TAU;
    const along = (out, y) => [Math.cos(a) * LONG * out, y, Math.sin(a) * WIDE * out];
    b.rope([along(0.885, 1), along(0.905, 2.9), along(0.955, 4.9), along(1.01, 3), along(1.035, -0.8)], 0.62, n % 2 ? '#fbf0d2' : '#efdcae', { sides: 7, steps: 12 });
  }
  // The pad in thin steps, so that a cart can run up on to it.
  for (let y = 0.4; y < TALL - 0.3; y += 0.55) {
    const s = y < 2 ? 0.97 : HEM * Math.sqrt(Math.max(0, 1 - ((y - 1.9) / (TALL - 1.9)) ** 1.25));
    for (const [w, d] of [[0.97, 0.22], [0.88, 0.46], [0.7, 0.7], [0.46, 0.88], [0.22, 0.97]]) solid.block(0, 0, LONG * s * w, WIDE * s * d, -8, y);
  }
  // Three socks on poles, to show which way to jump.
  const socks = [];
  for (const [x, z, c] of [[-40, 24, 'cobalt'], [44, 18, 'tape'], [6, -42, '#3f8f86']]) {
    const foot = rise(Math.hypot(x / LONG, z / WIDE));
    b.post(0.22, 0.34, 15, '#f1e8d6', { at: [x, foot + 7, z], sides: 8 });
    b.ball(0.5, 'brass', { at: [x, foot + 14.7, z], finish: 'brass', sides: 10 });
    solid.post(x, z, 0.4, 0, foot + 14);
    const w = new Workbench();
    for (let n = 0; n < 6; n += 1) w.post(1.25 - n * 0.14, 1.12 - n * 0.14, 1.5, n % 2 ? '#fbf3df' : c, { at: [0, 0, 1 + n * 1.45], turned: [-Math.PI / 2, 0, 0], sides: 14 });
    const sock = w.finish();
    sock.position.set(x, foot + 13.5, z);
    group.add(sock);
    socks.push(sock);
  }
  return ({ seconds, wind }) => socks.forEach((sock, n) => {
    sock.rotation.set(0.7 - wind * 0.62 + Math.sin(seconds * 3 + n) * 0.07, 0.4 + Math.sin(seconds * 0.7 + n * 2) * 0.22, 0);
  });
});
