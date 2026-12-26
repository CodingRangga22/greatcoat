// Can a place really be seen from here? Hills, trees and the great brass Pulls all get in the way. A name is only
// written over a landmark, and a flag only counts, when this says yes.
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';

const BIN = 24;
const crowns = new Map();
const key = (x, z) => Math.floor(x / BIN) * 4096 + Math.floor(z / BIN);

/** Remembers a tree: how wide its crown is and how high it reaches. */
export function rememberCrown(x, z, radius, base, top) {
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      const k = key(x + dx * BIN, z + dz * BIN);
      if (!crowns.has(k)) crowns.set(k, []);
      crowns.get(k).push({ x, z, radius, base, top });
    }
  }
}

/** True when a straight look from `eye` to a place meets nothing on the way. */
export function nothingInTheWay(coat, eye, x, y, z) {
  const dx = x - eye.x;
  const dy = y - eye.y;
  const dz = z - eye.z;
  const flat = Math.hypot(dx, dz) || 1;
  const steps = Math.ceil(flat / 7);
  for (let n = 1; n < steps; n += 1) {
    const t = n / steps;
    if ((1 - t) * flat < 26) break;
    const px = eye.x + dx * t;
    const py = eye.y + dy * t;
    const pz = eye.z + dz * t;
    if (n % 3 === 0 && closedLandHeight(px, pz) > py + 0.6) return false;
    for (const c of crowns.get(key(px, pz)) ?? []) if (py < c.top && py > c.base && Math.hypot(c.x - px, c.z - pz) < c.radius + 1.5) return false;
  }
  for (const zip of ZIPS) {
    const pull = placeAlongZip(zip, coat.openMetres[zip.id]);
    const t = ((pull.x - eye.x) * dx + (pull.z - eye.z) * dz) / (flat * flat);
    if (t <= 0 || t >= 1) continue;
    const ground = closedLandHeight(pull.x, pull.z);
    if (Math.hypot(eye.x + dx * t - pull.x, eye.z + dz * t - pull.z) < 8 && eye.y + dy * t < ground + 20) return false;
  }
  return true;
}
