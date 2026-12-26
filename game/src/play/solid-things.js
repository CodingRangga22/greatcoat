// Things that you bump into and can stand on: round posts and turned blocks. Every landmark registers the
// shapes it is really made of, so nothing solid can be walked through and every roof can be landed on.
import { groundHeight } from '../zips/unzip-the-land-to-get-through.js';

const BIN = 48;
const STEP_UP = 0.75;
const bins = new Map();
const key = (i, j) => i * 8192 + j;

function register(thing, reach) {
  for (let i = Math.floor((thing.x - reach) / BIN); i <= Math.floor((thing.x + reach) / BIN); i += 1) {
    for (let j = Math.floor((thing.z - reach) / BIN); j <= Math.floor((thing.z + reach) / BIN); j += 1) {
      if (!bins.has(key(i, j))) bins.set(key(i, j), new Set());
      bins.get(key(i, j)).add(thing);
    }
  }
  return () => { for (const list of bins.values()) list.delete(thing); };
}

/** A round solid. `base` and `top` are heights in the world. Returns a function that takes it away. */
export const addPost = (x, z, r, base, top) => register({ x, z, r, base, top }, r + 2);

/** A block turned by `turn` about its middle. */
export const addBlock = (x, z, halfX, halfZ, turn, base, top) => register({ x, z, halfX, halfZ, c: Math.cos(turn), s: Math.sin(turn), base, top }, Math.hypot(halfX, halfZ) + 2);

const near = (x, z) => bins.get(key(Math.floor(x / BIN), Math.floor(z / BIN))) ?? [];

/** How deep a place is inside a solid seen from above, and the way out. Negative when outside. */
function depthInside(t, x, z) {
  const dx = x - t.x;
  const dz = z - t.z;
  if (t.r !== undefined) {
    const d = Math.hypot(dx, dz) || 0.001;
    return { depth: t.r - d, nx: dx / d, nz: dz / d };
  }
  const u = dx * t.c - dz * t.s;
  const v = dx * t.s + dz * t.c;
  const du = t.halfX - Math.abs(u);
  const dv = t.halfZ - Math.abs(v);
  const alongU = du < dv;
  const nu = alongU ? Math.sign(u) || 1 : 0;
  const nv = alongU ? 0 : Math.sign(v) || 1;
  return { depth: Math.min(du, dv), nx: nu * t.c + nv * t.s, nz: -nu * t.s + nv * t.c };
}

/** The highest thing that somebody at height y could be standing on here. */
export function standingHeight(coat, x, z, y) {
  let best = groundHeight(coat, x, z, y + STEP_UP);
  for (const t of near(x, z)) {
    if (t.top > best && t.top <= y + STEP_UP && depthInside(t, x, z).depth > 0) best = t.top;
  }
  return best;
}

/** Moves a body out of anything solid at its height. Returns the direction of the last wall met, or null. */
export function keepOutOfWalls(body, radius, tall = 1.7) {
  let met = null;
  for (const t of near(body.x, body.z)) {
    if (body.y >= t.top - STEP_UP || body.y + tall <= t.base) continue;
    const { depth, nx, nz } = depthInside(t, body.x, body.z);
    if (depth > -radius) {
      body.x += nx * (depth + radius);
      body.z += nz * (depth + radius);
      met = { nx, nz };
    }
  }
  return met;
}

/** Height of the solid above or below a camera, so that it can keep clear. */
export function roofOver(x, z, y) {
  let top = -Infinity;
  for (const t of near(x, z)) if (y > t.base - 0.5 && y < t.top + 0.5 && depthInside(t, x, z).depth > -0.4) top = Math.max(top, t.top);
  return top;
}
