// A thimble, as a thimble is made: a turned cup with a rolled rim and neat rows of dimples pressed INTO the
// metal. Dorrie wears one, and Old Tuck keeps a lamp on top of another.
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../coat/smooth-maths.js';
import { paint } from './palette.js';

const SILVER = paint('#d5d9dc');
const SHADE = paint('#59646c');

/** Radius of a turned outline at a height. Points are [radius, height], from the bottom up. */
function radiusAt(outline, y) {
  for (let n = 1; n < outline.length; n += 1) {
    const [r0, y0] = outline[n - 1];
    const [r1, y1] = outline[n];
    if (y <= y1) return lerp(r0, r1, clamp((y - y0) / (y1 - y0 || 1), 0, 1));
  }
  return outline.at(-1)[0];
}

/** The dimpled wall, from `from` to `to` up the outline. `across` dimples go round it, each row set between
 *  the last, and each is `deep` as a share of the radius. */
export function dimpledWall(outline, { from, to, across = 26, rows = 9, deep = 0.055, fine = 8 }) {
  const round = across * fine;
  const up = rows * fine;
  const wall = new THREE.CylinderGeometry(1, 1, 1, round, up, true);
  const p = wall.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const colour = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const share = p.getY(i) + 0.5;
    const turn = Math.atan2(p.getX(i), p.getZ(i)) / TAU;
    const row = Math.min(rows - 1, Math.floor(share * rows));
    const u = (((turn * across + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5;
    const v = share * rows - row - 0.5;
    const pressed = clamp(1 - Math.hypot(u, v) / 0.4, 0, 1);
    const bowl = Math.sqrt(pressed * (2 - pressed));
    const y = lerp(from, to, share);
    const r = radiusAt(outline, y) * (1 - deep * bowl);
    p.setXYZ(i, Math.sin(turn * TAU) * r, y, Math.cos(turn * TAU) * r);
    colour.copy(SILVER).lerp(SHADE, bowl * 0.85).toArray(colours, i * 3);
  }
  wall.computeVertexNormals();
  wall.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return wall;
}
