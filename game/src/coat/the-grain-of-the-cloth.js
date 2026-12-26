// The grain of the cloth: the same lumps, frays and patches every time, worked out from a place alone. The
// coastline, the hills, the fields and the woods all come from here, so the country never needs to be stored.

/** Two pieces of cloth joined with a seam `k` wide, so that the join has no corner. */
export function smoothMin(a, b, k) {
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
}

/** A repeatable number from 0 to 1 for a pair of whole numbers. */
export function hashOf(i, j) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Soft lumps, one to a square metre of whatever scale it is given. */
export function valueNoise(x, z) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = (x - i) * (x - i) * (3 - 2 * (x - i));
  const v = (z - j) * (z - j) * (3 - 2 * (z - j));
  const north = hashOf(i, j) + (hashOf(i + 1, j) - hashOf(i, j)) * u;
  const south = hashOf(i, j + 1) + (hashOf(i + 1, j + 1) - hashOf(i, j + 1)) * u;
  return north + (south - north) * v;
}

/** Lumps upon lumps: the roll of the country. */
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
