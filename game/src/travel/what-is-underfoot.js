// What you are travelling on: tape, lane, grass, a noticed path, satin or water. Speed and grip follow.
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { waterLevelAt } from '../coat/land-height-from-the-coat.js';
import { landRise } from '../coat/he-breathes-and-the-land-rises.js';
import { ROADS, piecesOf, roadSwallowedAt } from '../routes/roads-cut-by-open-zips.js';
import { inTheLining } from '../zips/unzip-the-land-to-get-through.js';
import { openedPaths } from '../notice/noticing-opens-the-map.js';

const BIN = 40;
const roadBins = new Map();
for (const road of ROADS) {
  for (const p of piecesOf({ line: road.walk }, 20)) {
    const key = `${Math.floor((p.ax + p.bx) / 2 / BIN)},${Math.floor((p.az + p.bz) / 2 / BIN)}`;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const [i, j] = key.split(',').map(Number);
        const k = `${i + dx},${j + dz}`;
        if (!roadBins.has(k)) roadBins.set(k, []);
        roadBins.get(k).push({ ...p, road });
      }
    }
  }
}

const offPiece = (p, x, z) => {
  const dx = p.bx - p.ax;
  const dz = p.bz - p.az;
  const t = Math.max(0, Math.min(1, ((x - p.ax) * dx + (z - p.az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p.ax - dx * t, z - p.az - dz * t);
};

/** The nearest road within reach and how far off its middle you are. */
export function roadUnder(x, z) {
  let best = null;
  for (const p of roadBins.get(`${Math.floor(x / BIN)},${Math.floor(z / BIN)}`) ?? []) {
    const away = offPiece(p, x, z);
    if (!best || away < best.away) best = { away, road: p.road, piece: p };
  }
  return best;
}

export function surfaceUnder(state, x, y, z) {
  if (inTheLining(state.coat, x, z, y)) return 'lining';
  const near = roadUnder(x, z);
  if (near && near.away < (near.road.kind === 'tape' ? 6.6 : 4.6) && !state.shutRoads.includes(near.road.id) && !roadSwallowedAt(state.coat, x, z)) return near.road.kind;
  for (const { thing, landmark } of openedPaths(state)) {
    if (offPiece({ ax: thing.x, az: thing.z, bx: landmark.stop[0], bz: landmark.stop[1] }, x, z) < 3.4) return 'path';
  }
  return 'grass';
}

/** Metres of water over the ground here. Inside the Lining it is dry, however low it lies. */
export function waterOver(state, x, z, ground) {
  if (metresInsideTheCoat(x, z) > 14 && ground < -0.5) return 0;
  return Math.max(0, waterLevelAt(x, z, landRise(state.breathClock)) - ground);
}
