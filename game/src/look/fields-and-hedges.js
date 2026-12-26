// How each region is farmed: the size and lie of its fields, what grows in them, where hedges run.
import { regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';

const FARMING = {
  chest: { angle: 0.32, long: 150, wide: 88, grows: ['grass', 'stubble', 'tweed', 'paleGrass', 'grass', 'russet', 'stubble', 'plough'], hedges: 1 },
  hip: { angle: -0.24, long: 210, wide: 128, grows: ['paleGrass', 'stubble', 'grass', 'stubble', 'paleGrass'], hedges: 0.55 },
  skirts: { angle: 0.12, long: 215, wide: 128, grows: ['stubble', 'grass', 'paleGrass', 'grass', 'deepGrass', 'stubble', 'tweed', 'paleGrass'], hedges: 0.62 },
  hem: { angle: 0.12, long: 190, wide: 116, grows: ['stubble', 'grass', 'paleGrass', 'grass', 'stubble', 'deepGrass', 'russet'], hedges: 0.62 },
  'left-sleeve': { angle: -0.93, long: 150, wide: 82, grows: ['grass', 'deepGrass', 'paleGrass', 'grass'], hedges: 0.6 },
};

/** The lie of a furrow as the ground's own painting keeps it: a half turn cut into 255 steps. */
export const furrowStep = (angle) => Math.round((((angle % Math.PI) + Math.PI) % Math.PI) / Math.PI * 255) % 255;
export const furrowTurn = (angle) => (furrowStep(angle) / 255) * Math.PI;

/** The field a place is in: its crop, the way its furrows run, and metres to the nearest hedge line. */
export function fieldAt(x, z, region = regionOfTheCoatAt(x, z)) {
  const farm = FARMING[region];
  if (!farm) return null;
  const c = Math.cos(farm.angle);
  const s = Math.sin(farm.angle);
  const u = (x * c + z * s) / farm.long;
  const v = (-x * s + z * c) / farm.wide;
  const row = Math.floor(v);
  const shifted = u + hashOf(row, 41) * 0.9;
  const column = Math.floor(shifted);
  const roll = hashOf(column * 7 + 3, row * 13 + 5);
  const toEdge = Math.min((v - row) * farm.wide, (row + 1 - v) * farm.wide, (shifted - column) * farm.long, (column + 1 - shifted) * farm.long);
  return { crop: farm.grows[Math.floor(roll * farm.grows.length)], furrows: roll > 0.5 ? farm.angle : farm.angle + Math.PI / 2, toEdge, shade: 0.93 + 0.14 * hashOf(column, row * 3) };
}

/** Every length of hedge in the farmed regions, 20 m each, laid end to end round the fields. */
export function hedgeStitches(allowed) {
  const stitches = [];
  for (const [region, farm] of Object.entries(FARMING)) {
    const c = Math.cos(farm.angle);
    const s = Math.sin(farm.angle);
    const reach = 2200;
    const place = (u, v, angle) => {
      const x = u * c - v * s;
      const z = u * s + v * c;
      if (regionOfTheCoatAt(x, z) === region && allowed(x, z)) stitches.push({ x, z, angle });
    };
    for (let row = Math.floor(-reach / farm.wide); row * farm.wide < reach; row += 1) {
      const keepRow = hashOf(row, 77) < farm.hedges;
      if (keepRow) for (let u = -reach; u < reach; u += 20) place(u, row * farm.wide, farm.angle);
      for (let column = Math.floor(-reach / farm.long); column * farm.long < reach; column += 1) {
        if (hashOf(column, row + 500) > farm.hedges * 0.8) continue;
        const u = (column - hashOf(row, 41) * 0.9) * farm.long;
        for (let v = 10; v < farm.wide - 8; v += 20) place(u, row * farm.wide + v, farm.angle + Math.PI / 2);
      }
    }
  }
  return stitches;
}
