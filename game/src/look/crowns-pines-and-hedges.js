// The shapes of things that grow, each made three times over: a plain one for far hills, a clumped one for the
// middle distance, and one with leaves on it for when you are standing beside it.
import * as THREE from 'three';
import { mergeParts, tint } from './build-shapes.js';
import { seededDice } from '../coat/smooth-maths.js';

const between01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A round shape whose neighbouring triangles share their corners, so that light runs smoothly over it. */
function roundBall(detail) {
  const [across, down] = [[6, 4], [8, 5], [10, 7]][detail];
  return new THREE.SphereGeometry(1, across, down);
}

/** Clumps of wool set on a middle, lit as one crown, darker in the creases and underneath. */
function clumped(puffs, { detail, leaves, leaf, middle, tall, dice, spread = 0.5 }) {
  const parts = [];
  const inside = (x, y, z, but) => puffs.some((q, k) => k !== but && ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * 0.9)) ** 2 + ((z - q.z) / q.r) ** 2 < 0.8);
  const shadeAt = (x, y, z, out) => (0.5 + 0.42 * between01(middle.y - tall * 0.5, middle.y + tall * 0.5, y)) * (0.74 + 0.34 * out);
  const outwards = (x, y, z, q) => {
    const flat = middle.x === null ? [0, y - middle.y, z] : [x - middle.x, y - middle.y + 0.15, z - middle.z];
    const long = Math.hypot(...flat) || 1;
    const own = [(x - q.x) / q.r, (y - q.y) / q.r, (z - q.z) / q.r];
    const n = own.map((v, k) => v * (1 - spread) + (flat[k] / long) * spread);
    const l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  };
  puffs.forEach((q, k) => {
    const ball = roundBall(detail);
    ball.deleteAttribute('uv');
    const p = ball.attributes.position;
    const colour = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const [bx, by, bz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const lump = 1 + 0.09 * Math.sin(bx * 5 + k) * Math.sin(by * 6 + k * 2) + 0.07 * Math.sin(bz * 7 + k * 3);
      const [x, y, z] = [q.x + bx * q.r * lump, q.y + by * q.r * 0.9 * lump, q.z + bz * q.r * lump];
      ball.attributes.normal.setXYZ(i, ...outwards(x, y, z, q));
      p.setXYZ(i, x, y, z);
      const shade = shadeAt(x, y, z, inside(x, y, z, k) ? 0 : 0.35 + 0.65 * between01(-0.7, 0.8, by)) * 0.92;
      colour.set([shade, shade, shade], i * 3);
    }
    ball.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    parts.push(ball);
  });
  const position = [];
  const normal = [];
  const colour = [];
  for (let n = 0, tries = 0; n < leaves && tries < leaves * 5; tries += 1) {
    const k = Math.floor(dice() * puffs.length);
    const q = puffs[k];
    const a = dice() * Math.PI * 2;
    const up = dice() * 1.8 - 0.8;
    const flat = Math.sqrt(1 - up * up);
    const d = [Math.cos(a) * flat, up, Math.sin(a) * flat];
    const [x, y, z] = [q.x + d[0] * q.r * 1.03, q.y + d[1] * q.r * 0.93, q.z + d[2] * q.r * 1.03];
    if (inside(x, y, z, k)) continue;
    n += 1;
    const shape = outwards(x, y, z, q);
    // Each leaf hangs a little off the clump that it grows on, turned its own way.
    const s = leaf * (0.7 + dice() * 0.7);
    const spin = dice() * Math.PI * 2;
    const tip = new THREE.Vector3(...d);
    const u = new THREE.Vector3(-d[2], 0.01, d[0]).normalize();
    const v = new THREE.Vector3().crossVectors(tip, u);
    const long = u.clone().multiplyScalar(Math.cos(spin)).addScaledVector(v, Math.sin(spin)).addScaledVector(tip, 0.25 + dice() * 0.6).normalize().multiplyScalar(s);
    const wide = new THREE.Vector3().crossVectors(long, tip).normalize().multiplyScalar(s * 0.42);
    const root = [x - long.x * 0.3, y - long.y * 0.3, z - long.z * 0.3];
    const mid = [x + long.x * 0.25, y + long.y * 0.25, z + long.z * 0.25];
    const end = [x + long.x, y + long.y - s * 0.15, z + long.z];
    const l = [mid[0] + wide.x, mid[1] + wide.y, mid[2] + wide.z];
    const r = [mid[0] - wide.x, mid[1] - wide.y, mid[2] - wide.z];
    position.push(...root, ...l, ...r, ...r, ...l, ...end);
    const shade = shadeAt(x, y, z, 0.7 + dice() * 0.75);
    for (let i = 0; i < 6; i += 1) { normal.push(...shape); colour.push(shade * 1.04, shade, shade * 0.86); }
  }
  if (position.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    parts.push(g);
  }
  return parts;
}

function trunk(radius, tall, colour, sides = 7) {
  const post = new THREE.CylinderGeometry(radius * 0.62, radius, tall, sides, 1, true).translate(0, tall / 2 - 0.1, 0);
  post.deleteAttribute('uv');
  return tint(post, colour);
}

/** `near` is 0 for the far hills, 1 for the next field and 2 for arm's length. */
export function woollyTree(near) {
  const dice = seededDice(31);
  const many = [4, 7, 10][near];
  const puffs = [{ x: 0, y: 1.22, z: 0, r: [0.9, 0.72, 0.68][near] }];
  for (let n = 1; n < many; n += 1) {
    const up = 0.78 - (n / many) * 1.35;
    const a = n * 2.4;
    const out = Math.sqrt(1 - up * up) * 0.56;
    puffs.push({ x: Math.cos(a) * out, y: 1.24 + up * 0.62, z: Math.sin(a) * out, r: 0.4 + dice() * 0.13 });
  }
  const parts = clumped(puffs, { detail: [0, 1, 2][near], leaves: [0, 130, 850][near], leaf: [0, 0.22, 0.12][near], middle: { x: 0, y: 1.2, z: 0 }, tall: 1.9, dice });
  parts.push(trunk(0.15, 0.95, '#6b4c35', near ? 7 : 4));
  return mergeParts(parts);
}

/** Skirts of dark boughs, each with a ragged hem, one above the other. */
export function collarPine(near) {
  const dice = seededDice(7);
  const tiers = [4, 6, 8][near];
  const points = [5, 8, 12][near];
  const position = [];
  const normal = [];
  const colour = [];
  const corner = (x, y, z, shade) => {
    const l = Math.hypot(x, z) || 1;
    position.push(x, y, z);
    normal.push((x / l) * 0.82, 0.57, (z / l) * 0.82);
    colour.push(shade, shade, shade);
  };
  for (let n = 0; n < tiers; n += 1) {
    const t = n / (tiers - 0.2);
    const wide = 0.78 * (1 - t * 0.86);
    const foot = 0.42 + t * 2.35;
    const top = foot + 1.02 - t * 0.35;
    const rim = [];
    for (let k = 0; k < points * 2; k += 1) {
      const a = (k / (points * 2)) * Math.PI * 2 + n * 0.7;
      const out = k % 2 ? wide * 0.7 : wide * (0.92 + dice() * 0.2);
      rim.push([Math.cos(a) * out, foot + (k % 2 ? 0.14 : -0.08 + dice() * 0.07), Math.sin(a) * out, k % 2 ? 0.58 : 1.12]);
    }
    rim.forEach((p, k) => {
      const q = rim[(k + 1) % rim.length];
      corner(0, top, 0, 0.72);
      corner(q[0], q[1], q[2], q[3]);
      corner(p[0], p[1], p[2], p[3]);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  return mergeParts([g, trunk(0.11, 0.7, '#5c4231', near ? 6 : 4)]);
}

/** Twenty metres of hedge, bushy and never level. */
export function hedgerow(near) {
  const dice = seededDice(53);
  const many = [4, 8, 13][near];
  const puffs = [];
  for (let n = 0; n < many; n += 1) {
    const along = (n + 0.5) / many;
    const r = [2.15, 1.5, 1.2][near] * (0.82 + dice() * 0.42);
    puffs.push({ x: (along - 0.5) * 19, y: 0.75 + dice() * 0.75, z: (dice() - 0.5) * 0.7, r });
  }
  return mergeParts(clumped(puffs, { detail: [0, 1, 1][near], leaves: [0, 180, 950][near], leaf: [0, 0.46, 0.32][near], middle: { x: null, y: 0.6, z: 0 }, tall: 3.6, dice }));
}

/** A field gate with a stretch of post and rail on either side, twenty metres from hedge to hedge. */
export function gateInTheHedge() {
  const parts = [];
  const wood = (w, h, d, x, y, z, colour, turned = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).rotateZ(turned).translate(x, y, z);
    g.deleteAttribute('uv');
    parts.push(tint(g, colour));
  };
  for (const x of [-9.4, -6, -2.3, 2.3, 6, 9.4]) wood(0.24, 1.75, 0.24, x, 0.75, 0, Math.abs(x) < 3 ? '#8d6a46' : '#a5825a');
  for (const side of [-1, 1]) for (const y of [0.65, 1.2]) wood(7.1, 0.14, 0.1, side * 5.85, y, 0, '#b8946a');
  for (let n = 0; n < 5; n += 1) wood(4.2, 0.12, 0.09, 0, 0.34 + n * 0.27, 0.1, '#dcc39a');
  wood(4.3, 0.1, 0.08, 0, 0.88, 0.16, '#c9ab7d', 0.25);
  for (const x of [-2.05, 2.05]) wood(0.13, 1.35, 0.1, x, 0.86, 0.1, '#dcc39a');
  return mergeParts(parts);
}
