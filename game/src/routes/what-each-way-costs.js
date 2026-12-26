// How fast each surface lets you go. The cart, the boots and the route planner all use these numbers, so a
// time shown on a route is a time that can really be driven.
import { warmthLostByDawn } from '../coat/leave-it-open-and-he-gets-cold.js';
import { roadsNewlyCut } from './roads-cut-by-open-zips.js';
import { slopeOfTheLand } from '../coat/land-height-from-the-coat.js';

/** Metres each second at full pelt. The Lining is over twice as fast as a lane,
 * which is why anybody would ever unzip anything. */
export const SPEEDS = {
  cart: { tape: 14, lane: 11, grass: 8.5, lining: 24, path: 11 },
  foot: { tape: 8.4, lane: 7.8, grass: 6.8, lining: 13.2, path: 7.6 },
};
export const PULL_SPEED = 50;
export const DROP_IN_SECONDS = 6;
export const WINCH_OUT_SECONDS = 14;
export const STEP_ONTO_PULL_SECONDS = 3;
export const HOLE_SECONDS = 9;

/** Hills take their share: a long climb slows the average, a descent gives only some of it back. */
export function secondsAlong(ax, az, bx, bz, surface, by = 'cart') {
  const length = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.round(length / 60));
  let slope = 0;
  for (let n = 0; n < steps; n += 1) slope += slopeOfTheLand(ax + ((bx - ax) * (n + 0.5)) / steps, az + ((bz - az) * (n + 0.5)) / steps, 10);
  slope /= steps;
  return (length / SPEEDS[by][surface]) * (1.06 + Math.min(1.6, slope * 1.1));
}

export const clockTime = (seconds) => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`;

/** What a way does to him, in plain words. */
export function warmthWord(warmth) {
  const much = Math.round(Math.abs(warmth));
  if (!much) return 'STAYS WARM';
  return warmth > 0 ? `WARMS HIM ${much}` : `COSTS ${much} WARMTH`;
}

/** One plain consequence for a way through: the roads that it cuts, or how the night will feel. */
export function consequenceOfOpening(state, zip, openTo) {
  const now = state.coat.openMetres[zip.id];
  if (openTo < now - 5) return 'shuts the zip behind you';
  const cut = roadsNewlyCut(state.coat, zip.id, openTo);
  if (cut.length) return cut.length > 1 ? `cuts ${cut.length} roads` : `cuts ${cut[0]}`;
  return openTo > now + 5 ? 'opens no road, cuts no road' : 'the zip is open already';
}

export const warmthOfOpening = (state, zip, openTo) => {
  const extra = openTo - state.coat.openMetres[zip.id];
  const cost = warmthLostByDawn(state.coat, Math.abs(extra), state.hour);
  return extra >= 0 ? -cost : cost;
};
