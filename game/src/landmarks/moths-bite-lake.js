// Moth's Bite Lake: a perfectly round hole with a gnawed, scalloped rim, a jetty, and one boat that goes round.
import * as THREE from 'three';
import { cottage, setOnTheLand } from './set-on-the-land.js';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { hashOf, valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { TAU, between, lerp } from '../coat/smooth-maths.js';
import { paint } from '../look/palette.js';
import { Workbench } from '../look/build-shapes.js';

const LAKE = LAKES.find((l) => l.name.startsWith('Moth'));

const BITES = 25;
const JETTY = Math.atan2(-34, 116);
const LAYERS = [[0.3, paint('#6d4d35')], [0.52, paint('#a98a5c')], [0.8, paint('#efe3c8')], [1.01, paint('#d8c79f')]];

/** One mouthful after another: each bite is a hollow arc, and a point of cloth is left between two of them. */
function edgeOfTheCloth(a) {
  const share = (((a / TAU) % 1) + 1) % 1 * BITES;
  const bite = Math.floor(share);
  const across = (share - bite) * 2 - 1;
  const deep = 6 + 6.5 * hashOf(bite, 5);
  return LAKE.radius - 1 + deep * Math.sqrt(Math.max(0, 1 - across * across));
}

/** How much of the rim stands here: none where the jetty comes ashore. */
const standing = (a) => between(0.09, 0.17, Math.abs(((a - JETTY + Math.PI * 3) % TAU) - Math.PI));

/** The cloth round the hole, thick and in layers, with its cut edge over the water and threads hanging out. */
function gnawTheEdge(b, solid) {
  const steps = BITES * 16;
  const rows = [0, 0.3, 0.52, 0.8, 1, 'lip', 'turf', 'land'];
  const position = [];
  const colours = [];
  const index = [];
  const c = new THREE.Color();
  const topAt = (a) => {
    const r = edgeOfTheCloth(a) + 7;
    return Math.max(0.2, solid.ground(Math.cos(a) * r, Math.sin(a) * r)) + 3.1 * standing(a);
  };
  rows.forEach((row, k) => {
    for (let n = 0; n <= steps; n += 1) {
      const a = (n / steps) * TAU;
      const edge = edgeOfTheCloth(a);
      const top = topAt(a);
      const fray = valueNoise(n * 0.9, k * 3.3) - 0.5;
      let r = edge + fray * 1.1;
      let y = top;
      if (typeof row === 'number') {
        r += 2.6 * (1 - row) - 0.9 * Math.sin(row * Math.PI * 3);
        y = lerp(-1.6, top - 0.35, row);
        c.copy(LAYERS.find(([upTo]) => row <= upTo)[1]).multiplyScalar(0.86 + 0.3 * valueNoise(n * 0.6, k * 7));
      } else if (row === 'lip') {
        r += 1.5;
        y = top + 0.15;
        c.set('#e6d6ae');
      } else if (row === 'turf') {
        r += 4.4;
        c.set('#93a852').multiplyScalar(0.92 + 0.16 * hashOf(n >> 2, 4));
      } else {
        r = LAKE.radius + 32;
        y = solid.ground(Math.cos(a) * r, Math.sin(a) * r) - 0.35;
        c.set('#8fae4f');
      }
      position.push(Math.cos(a) * r, y, Math.sin(a) * r);
      colours.push(c.r, c.g, c.b);
      if (k && n < steps) {
        const i = k * (steps + 1) + n;
        const below = i - steps - 1;
        index.push(below, below + 1, i, below + 1, i + 1, i);
      }
    }
  });
  const rim = new THREE.BufferGeometry();
  rim.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  rim.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  rim.setIndex(index);
  rim.computeVertexNormals();
  b.add(rim, null);
  // Loose fibres, thickest on the points that the moth left.
  for (let n = 0; n < BITES * 9; n += 1) {
    const bite = Math.floor(n / 9);
    const a = ((bite + (n % 9 < 6 ? (hashOf(n, 1) - 0.5) * 0.3 : hashOf(n, 8))) / BITES) * TAU;
    if (standing(a) < 0.9) continue;
    const r = edgeOfTheCloth(a);
    const y = lerp(0.8, topAt(a), 0.35 + 0.6 * hashOf(n, 6));
    const long = 2.6 + 5 * hashOf(n, 2);
    const swing = (hashOf(n, 3) - 0.5) * 0.07;
    const at = (out, up, k) => [Math.cos(a + swing * k) * (r - out), y + up, Math.sin(a + swing * k) * (r - out)];
    b.rope([at(-1.4, 0, 0), at(long * 0.45, 0.8, 0.4), at(long * 0.85, -0.3, 1), at(long, -1.7, 1.6), at(long * 0.8, -2.3, 2)], 0.1 + 0.1 * hashOf(n, 4), ['#f3e8cd', '#d8bf8c', '#a3835a', '#efe3c8'][n % 4], { sides: 5, steps: 9 });
  }
  for (let n = 0; n < 60; n += 1) {
    const a = ((n + 0.5) / 60) * TAU;
    if (standing(a) < 0.7) continue;
    solid.block(Math.cos(a) * (LAKE.radius + 13), Math.sin(a) * (LAKE.radius + 13), 5.5, 6.4, -6, topAt(a) - 0.1, -a);
  }
}

export const nibbleTheRim = () => setOnTheLand('moth-lake', { y: LAKE.level }, (b, solid, group) => {
  gnawTheEdge(b, solid);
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
