// What you are travelling on: tape, lane, grass, a noticed path, satin or water. Speed and grip follow.
import { planksCarry } from '../zips/plank-bridges-where-roads-were-cut.js';
import { RISE, landRise } from '../coat/he-breathes-and-the-land-rises.js';
import { openedPaths } from '../notice/noticing-opens-the-map.js';
import { nearestZip } from '../zips/12-zips.js';
import { GORGE, howOpen, inTheLining } from '../zips/unzip-the-land-to-get-through.js';
import { ROADS, piecesOf, roadSwallowedAt } from '../routes/roads-cut-by-open-zips.js';
import { closedLandHeight, waterLevelAt } from '../coat/land-height-from-the-coat.js';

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

/** A road that an open zip has swallowed is gone, unless the towns have laid planks for it. */
function roadIsGone(coat, road, x, z) {
  return roadSwallowedAt(coat, x, z) && !planksCarry(coat, road.id, nearestZip(x, z).zip.id);
}

export function surfaceUnder(state, x, y, z) {
  if (inTheLining(state.coat, x, z, y)) return 'lining';
  const near = roadUnder(x, z);
  if (near && near.away < (near.road.kind === 'tape' ? 6.6 : 4.6) && !state.shutRoads.includes(near.road.id) && !roadIsGone(state.coat, near.road, x, z)) return near.road.kind;
  for (const { thing, landmark } of openedPaths(state)) {
    if (offPiece({ ax: thing.x, az: thing.z, bx: landmark.stop[0], bz: landmark.stop[1] }, x, z) < 3.4) return 'path';
  }
  return 'grass';
}

/** The same when he has breathed right out and the sea stands highest. */
export const waterAtItsHighest = (state, x, z, ground) => waterOver(state, x, z, ground, -RISE);

/** Metres of water over the ground here. In an open zip it is dry, however low that lies. With `rise` the sea is
 *  taken to stand where it would at that point of his breath, rather than where it is now. */
export function waterOver(state, x, z, ground, rise = landRise(state.breathClock)) {
  const near = nearestZip(x, z);
  if (near && Math.abs(near.across) < GORGE.halfWidth + 4 && howOpen(state.coat.openMetres[near.zip.id], near.s) > 0 && ground < closedLandHeight(x, z) - 0.5) return 0;
  return Math.max(0, waterLevelAt(x, z, rise) - ground);
}
