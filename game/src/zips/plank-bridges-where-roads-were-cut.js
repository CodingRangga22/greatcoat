// The morning after a zip is sewn open, the towns lay planks across it wherever a road was cut. This knows where
// every road crosses every zip, which of those places have a bridge, and how high its deck lies under your feet.
import { nearestZip } from './12-zips.js';
import { ROADS } from '../routes/every-road-and-lane.js';

/** A deck reaches this far on each side of the seam, and is as wide as the road that it carries. */
export const DECK = { halfLength: 31, rise: 0.75, halfWidth: { tape: 5.4, lane: 3.8 } };

/** Every place where a road crosses a zip: which road, how far along the zip, and the points of the road over it. */
export const CROSSINGS = ROADS.flatMap((road) => {
  const found = [];
  let run = [];
  const close = () => {
    const seam = run.findIndex((p, n) => n && Math.sign(p.across) !== Math.sign(run[n - 1].across));
    if (seam > 0) {
      const p = run[seam];
      found.push({ road: road.id, name: road.name, kind: road.kind, zip: p.zip, s: p.s, x: p.x, z: p.z, points: run.map(({ x, z, across }) => ({ x, z, across })) });
    }
    run = [];
  };
  for (const [x, z] of road.walk) {
    const near = nearestZip(x, z);
    const over = near && near.s > 0 && near.s < near.zip.length && Math.abs(near.across) < DECK.halfLength + 6;
    if (run.length && (!over || near.zip.id !== run[0].zip)) close();
    if (over) run.push({ x, z, across: near.across, s: near.s, zip: near.zip.id });
  }
  close();
  return found;
});

export const crossingsOf = (zipId) => CROSSINGS.filter((c) => c.zip === zipId);

/** True when planks carry this road over this zip. */
export const planksCarry = (coat, roadId, zipId) => coat.bridged.includes(zipId) && CROSSINGS.some((c) => c.zip === zipId && c.road === roadId);

/** Height above the land of a deck, `across` metres from the seam: it is a little humped, so that rain runs off. */
export const deckRise = (across) => DECK.rise * Math.max(0, 1 - (across / DECK.halfLength) ** 2);

/** Top of the planks at a place on a zip, or a very low number where there are none. */
export function deckHeightAt(coat, near, x, z, land) {
  if (!coat.bridged.includes(near.zip.id) || Math.abs(near.across) > DECK.halfLength) return -999;
  for (const c of CROSSINGS) {
    if (c.zip !== near.zip.id || Math.abs(c.s - near.s) > 60) continue;
    const half = DECK.halfWidth[c.kind];
    for (let n = 1; n < c.points.length; n += 1) {
      const p = c.points[n - 1];
      const q = c.points[n];
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - p.x - dx * t, z - p.z - dz * t) < half) return land + deckRise(near.across);
    }
  }
  return -999;
}

/** The morning after: every zip sewn open since the last one gets its bridges. Returns those just laid. */
export function townsLayPlanks(coat) {
  const laid = Object.keys(coat.sewn).filter((id) => coat.sewn[id] === 'open' && !coat.bridged.includes(id));
  coat.bridged.push(...laid);
  return laid.flatMap(crossingsOf);
}
