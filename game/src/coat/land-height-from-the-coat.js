// How high the closed land stands. Worked out once on an 8 m grid; the drawn terrain and the ground
// under Dorrie's boots read the same grid the same way, so what you see is what you stand on.
import { EDGES, bodyDistance, metresInsideTheCoat } from './the-country-is-a-coat.js';
import { rollingNoise, valueNoise } from './the-grain-of-the-cloth.js';
import { between, clamp, lerp, nearestOnLine } from './smooth-maths.js';

export const CELL = 8;
export const COLUMNS = (EDGES.maxX - EDGES.minX) / CELL + 1;
export const ROWS = (EDGES.maxZ - EDGES.minZ) / CELL + 1;

/** The turned-up collar: two snowy ridges with the open neck between them. */
const COLLAR_WEST = [[-590, -1010], [-560, -1180], [-440, -1390], [-270, -1470], [-150, -1430]];
const COLLAR_EAST = [[590, -1010], [570, -1160], [455, -1370], [290, -1470], [160, -1430]];

/** Pockets are warm bowls with a flap of turf standing over the northern edge. */
export const POCKETS = [
  { x: -330, z: -440, radius: 175, floor: 17 },
  { x: 440, z: 480, radius: 190, floor: 15 },
];

export const LAKES = [
  { name: "Moth's Bite Lake", x: -420, z: 520, radius: 112, level: 20 },
  { name: 'Teaspoon Water', x: 470, z: 880, radius: 74, level: 24 },
  { name: 'Lapel Pond', x: -250, z: 960, radius: 58, level: 22 },
  { name: 'The Falls Pool', x: 330, z: 1052, radius: 46, level: 11 },
  { name: 'Cuff Basin', x: 1462, z: 668, radius: 68, level: 4 },
];

/** Hills and shelves with a job: a flat top for something to stand on. */
const SHELVES = [
  { x: 470, z: -250, radius: 190, top: 56, flat: 60 },
  { x: 1470, z: -430, radius: 215, top: 72, flat: 135 },
  { x: -190, z: -1090, radius: 120, top: 62, flat: 34 },
  { x: 480, z: -1250, radius: 125, top: 128, flat: 24 },
  { x: 0, z: -1420, radius: 120, top: 74, flat: 30 },
  { x: 0, z: 60, radius: 170, top: 30, flat: 90 },
  { x: -260, z: 1330, radius: 100, top: 25, flat: 40 },
  { x: -560, z: 830, radius: 150, top: 30, flat: 85 },
  { x: 600, z: 700, radius: 110, top: 34, flat: 34 },
  { x: 180, z: -180, radius: 90, top: 34, flat: 30 },
  { x: 190, z: -960, radius: 110, top: 40, flat: 48 },
  { x: 1420, z: 600, radius: 110, top: 9, flat: 60 },
  { x: -1500, z: 360, radius: 130, top: 24, flat: 40 },
];

function shapeOfTheLand(x, z) {
  const inside = metresInsideTheCoat(x, z);
  if (inside < -6) return Math.max(-26, inside * 0.22);
  const sleeve = between(-30, 60, bodyDistance(x, z));
  const beach = between(-6, 105, inside);
  const cliff = 0.72 * between(3, 20, inside) + 0.28 * between(3, 130, inside);
  const shore = lerp(beach, cliff, sleeve);
  const roll = rollingNoise(x / 430 + 3.1, z / 430 - 1.7, 3);
  let height = shore * lerp(9 + 46 * roll, 20 + 38 * roll, sleeve) - 1.2 * (1 - between(-6, 8, inside));

  for (const [ridge, crest] of [[COLLAR_WEST, 116], [COLLAR_EAST, 124]]) {
    const { away, along } = nearestOnLine(ridge, x, z);
    if (away < 260) {
      const crags = 0.78 + 0.34 * valueNoise(along / 70, 5) + 0.12 * valueNoise(x / 22, z / 22);
      height += shore * crest * crags * Math.exp(-((away / 82) ** 2));
    }
  }

  // The belt: a broad leather strap lying in a shallow trough across the waist.
  const beltAcross = Math.abs(z - 80);
  if (beltAcross < 110 && sleeve < 0.5) height = lerp(height, 22 * shore + 0.22 * height, 1 - between(44, 110, beltAcross));

  for (const p of POCKETS) {
    const away = Math.hypot(x - p.x, z - p.z);
    if (away < p.radius * 1.7) {
      height = lerp(p.floor + 5 * (away / p.radius) ** 2, height, between(p.radius * 0.55, p.radius * 1.25, away));
      const north = clamp((p.z - z) / (away + 1), 0, 1);
      height += 30 * between(0.35, 0.85, north) * Math.exp(-(((away - p.radius * 1.02) / 34) ** 2));
    }
  }
  for (const s of SHELVES) {
    const away = Math.hypot(x - s.x, z - s.z);
    if (away < s.radius) height = lerp(s.top, height, between(s.flat, s.radius, away));
  }
  // Loose Thread Falls drop off a shelf of rock into their pool.
  const fall = Math.hypot((x - 330) / 1.5, z - 985);
  if (fall < 90) height = lerp(z < 1012 ? 41 : 13, height, between(38, 90, fall));
  for (const l of LAKES) {
    const away = Math.hypot(x - l.x, z - l.z);
    if (away < l.radius * 1.5) {
      const gnawed = l.radius + (l.radius > 100 ? 6 * valueNoise(Math.atan2(z - l.z, x - l.x) * 9, 2) : 0);
      const bed = l.level - 9 * (1 - (Math.min(away, gnawed) / gnawed) ** 2);
      height = away < gnawed ? bed : lerp(l.level + 0.4, height, between(gnawed, gnawed * 1.5, away));
    }
  }
  return height;
}

export const landGrid = new Float32Array(COLUMNS * ROWS);
for (let j = 0; j < ROWS; j += 1) {
  for (let i = 0; i < COLUMNS; i += 1) landGrid[j * COLUMNS + i] = shapeOfTheLand(EDGES.minX + i * CELL, EDGES.minZ + j * CELL);
}

/** Height of the closed land, read across the same two triangles per cell that are drawn. */
export function closedLandHeight(x, z) {
  const gx = clamp((x - EDGES.minX) / CELL, 0, COLUMNS - 1.001);
  const gz = clamp((z - EDGES.minZ) / CELL, 0, ROWS - 1.001);
  const i = Math.floor(gx);
  const j = Math.floor(gz);
  const u = gx - i;
  const v = gz - j;
  const at = j * COLUMNS + i;
  const b = landGrid[at + 1];
  const c = landGrid[at + COLUMNS];
  if (u + v < 1) {
    const a = landGrid[at];
    return a + u * (b - a) + v * (c - a);
  }
  const d = landGrid[at + COLUMNS + 1];
  return d + (1 - u) * (c - d) + (1 - v) * (b - d);
}

/** The lake a place is under, or null. */
export function lakeAt(x, z) {
  for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.radius * 1.08) return l;
  return null;
}

/** Water level at a place while the sea lies `breath` metres below its mean. */
export function waterLevelAt(x, z, breath = 0) {
  return lakeAt(x, z)?.level ?? -breath;
}

export function slopeOfTheLand(x, z, reach = 6) {
  return Math.hypot(
    closedLandHeight(x + reach, z) - closedLandHeight(x - reach, z),
    closedLandHeight(x, z + reach) - closedLandHeight(x, z - reach),
  ) / (2 * reach);
}
