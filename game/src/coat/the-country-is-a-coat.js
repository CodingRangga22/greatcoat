// The whole country is one shape: a greatcoat seen from above, collar to the north, hem to the south.
// Metres. x runs east, z runs south, the origin is the Great Buckle. Everything else asks this file.
import { hashOf, smoothMin, valueNoise } from './the-grain-of-the-cloth.js';

/** A share of the way, held between 0 and 1. */
const share = (t) => Math.min(1, Math.max(0, t));

export const EDGES = { minX: -1840, maxX: 1760, minZ: -1600, maxZ: 1560 };
const HEM_Z = 1500;

/** Distance to a sleeve or body panel: a capsule whose radius tapers from one end to the other. */
function panelDistance(x, z, ax, az, ar, bx, bz, br) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = share(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) - (ar + (br - ar) * t);
}

const frayedHem = (x) => HEM_Z - 16 * valueNoise(x / 34, 7) - (hashOf(Math.floor(x / 23), 3) > 0.55 ? 20 : 0);

export function bodyDistance(x, z) {
  // The fraying belongs to the edge: 70 m inland the hem is straight again, so the land is smooth.
  const frayed = 1 - share((HEM_Z - 24 - z) / 46);
  const hem = HEM_Z - 20 + (frayedHem(x) - HEM_Z + 20) * frayed;
  return Math.max(panelDistance(x, z, 0, -900, 600, 0, 1050, 790), z - hem);
}

export function leftSleeveDistance(x, z) {
  return panelDistance(x, z, -480, -1020, 300, -1560, 420, 215);
}

export function rightSleeveDistance(x, z) {
  const upper = panelDistance(x, z, 480, -1020, 300, 1500, -420, 250);
  const lower = panelDistance(x, z, 1500, -420, 250, 1420, 640, 205);
  return smoothMin(upper, lower, 60);
}

/** Positive inside the coat, negative out at sea. */
export function metresInsideTheCoat(x, z) {
  const sleeves = Math.min(leftSleeveDistance(x, z), rightSleeveDistance(x, z));
  const coast = 9 * (valueNoise(x / 60, z / 60) - 0.5) + 4 * (valueNoise(x / 19, z / 19) - 0.5);
  return -smoothMin(bodyDistance(x, z), sleeves, 50) + coast;
}

export const REGIONS = [
  { id: 'collar', name: 'The Collar', known: 'snow and pines' },
  { id: 'chest', name: 'The Chest', known: 'tweed farmland' },
  { id: 'belt', name: 'The Belt', known: 'a leather road under a buckle' },
  { id: 'hip', name: 'The Hip', known: 'warm market bowls' },
  { id: 'skirts', name: 'The Skirts', known: 'meadow and lakes' },
  { id: 'hem', name: 'The Hem', known: 'a frayed coast' },
  { id: 'left-sleeve', name: 'The Left Sleeve', known: 'orchards' },
  { id: 'right-sleeve', name: 'The Right Sleeve', known: 'a windy moor' },
];

/** Which part of the garment a place belongs to. */
export function regionOfTheCoatAt(x, z) {
  const body = bodyDistance(x, z);
  if (body > -40) {
    if (x < 0 && leftSleeveDistance(x, z) < body) return 'left-sleeve';
    if (x > 0 && rightSleeveDistance(x, z) < body) return 'right-sleeve';
  }
  if (z < -1020) return 'collar';
  if (z < -10) return 'chest';
  if (z < 175) return 'belt';
  if (z < 700) return 'hip';
  if (z < 1130) return 'skirts';
  return 'hem';
}


/** The size of the coat, counted rather than claimed. */
export function squareKilometresOfCoat(step = 20) {
  let cells = 0;
  for (let x = EDGES.minX; x < EDGES.maxX; x += step) {
    for (let z = EDGES.minZ; z < EDGES.maxZ; z += step) if (metresInsideTheCoat(x, z) > 0) cells += 1;
  }
  return (cells * step * step) / 1e6;
}
