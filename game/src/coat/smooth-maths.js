// Small numbers shared by everything: blends, repeatable noise and a seeded dice roll.
export const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease01 = (t) => {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
};
export const between = (from, to, v) => ease01((v - from) / (to - from));
export const TAU = Math.PI * 2;

/** Moves a value towards a target at a rate that does not depend on the frame rate. */
export const settle = (value, target, perSecond, dt) => target + (value - target) * Math.exp(-perSecond * dt);

export const turnTowards = (angle, target, perSecond, dt) => {
  let d = (target - angle) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return angle + d * (1 - Math.exp(-perSecond * dt));
};

export function smoothMin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
}

/** A repeatable number from 0 to 1 for a pair of whole numbers. */
export function hashOf(i, j) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x, z) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = ease01(x - i);
  const v = ease01(z - j);
  return lerp(lerp(hashOf(i, j), hashOf(i + 1, j), u), lerp(hashOf(i, j + 1), hashOf(i + 1, j + 1), u), v);
}

export function rollingNoise(x, z, octaves = 3) {
  let sum = 0;
  let size = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    sum += size * valueNoise(x + o * 17.3, z - o * 9.1);
    total += size;
    size *= 0.5;
    x *= 2.03;
    z *= 2.03;
  }
  return sum / total;
}

/** A dice roller that gives the same rolls for the same seed. */
export function seededDice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nearest place on a line of [x, z] points: how far away, and how far along. */
export function nearestOnLine(points, x, z) {
  let best = { away: Infinity, along: 0, x: 0, z: 0 };
  let walked = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, az] = points[i];
    const dx = points[i + 1][0] - ax;
    const dz = points[i + 1][1] - az;
    const length = Math.hypot(dx, dz);
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (length * length), 0, 1);
    const px = ax + dx * t;
    const pz = az + dz * t;
    const away = Math.hypot(x - px, z - pz);
    if (away < best.away) best = { away, along: walked + length * t, x: px, z: pz };
    walked += length;
  }
  return best;
}
