// THE RULE. A zip is a closed seam in the land. Ride its Pull and the land behind it opens into a gorge
// 44 m wide and 26 m deep. The same function shapes the drawn gorge and the ground you stand on.
import { CORRIDOR, ZIPS, nearestZip } from './12-zips.js';
import { strapHeightAt } from './buttons-bridge-the-gap.js';
import { deckHeightAt, planksCarry } from './plank-bridges-where-roads-were-cut.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { between, clamp, ease01 } from '../coat/smooth-maths.js';

/** A Pull stops short of the last teeth, or it would come off in your hand. */
export const furthestPull = (zip) => zip.length - 14;

export const GORGE = { halfWidth: 22, depth: 26, wall: 8, foldBehindPull: 30, rampAtTheEnd: 78 };

const LIFTED = 9;

/** Every zip starts shut: `openMetres[id]` is how far its Pull has been ridden. */
export function allZipsShut() {
  return Object.fromEntries(ZIPS.map((z) => [z.id, 0]));
}

/** 0 where the seam is shut, 1 where the gorge is fully open. It folds open over the 30 m behind the Pull. */
export function howOpen(openMetres, s) {
  if (openMetres <= 0 || s <= 0) return 0;
  return ease01((openMetres - s) / GORGE.foldBehindPull) * ease01(s / GORGE.rampAtTheEnd);
}

/** How far the ground drops, `across` metres from the seam, where the zip is `open` from 0 to 1. */
export function dropIntoTheLining(across, open) {
  const u = Math.abs(across);
  const lip = GORGE.halfWidth * open;
  // Where the fold is half way open the turf is lifted clean off the land, like the corner of a page.
  if (u >= lip) return -(0.35 + 0.75 * open + LIFTED * open * (1 - open)) * Math.exp(-(((u - lip - 1.4) / 2.2) ** 2));
  return GORGE.depth * open * clamp((lip - u) / (GORGE.wall * open), 0, 1);
}

/** Height of the ground at a place, with every open zip, fastened button and plank bridge taken into account.
 *  Someone standing well below a strap or a deck, at height `from`, passes under it. */
export function groundHeight(coat, x, z, from = Infinity) {
  const land = closedLandHeight(x, z);
  const near = nearestZip(x, z);
  if (!near || Math.abs(near.across) > CORRIDOR || near.s < 0 || near.s > near.zip.length) return land;
  const open = howOpen(coat.openMetres[near.zip.id], near.s);
  const ground = land - dropIntoTheLining(near.across, open);
  const deck = deckHeightAt(coat, near, x, z, land);
  const strap = Math.max(deck, near.zip.id === 'long' ? strapHeightAt(coat, near.s, near.across, land) : -999);
  return from < strap - 3 ? ground : Math.max(ground, strap);
}

/** True when a place is down on the satin floor of an open zip. */
export function inTheLining(coat, x, z, y) {
  const near = nearestZip(x, z);
  if (!near || near.s < 0 || near.s > near.zip.length) return null;
  const open = howOpen(coat.openMetres[near.zip.id], near.s);
  if (open < 0.5 || Math.abs(near.across) > GORGE.halfWidth * open) return null;
  return y < closedLandHeight(x, z) - GORGE.depth * open * 0.6 ? near : null;
}

/** Metres of gorge open to the sky. Every one of them lets the cold in, but for those whose edges she has hemmed. */
export function openMetresOfCoat(coat) {
  return ZIPS.reduce((sum, z) => sum + (coat.sewn[z.id] ? 0 : coat.openMetres[z.id]), 0);
}

/** The open zip that the straight walk between two places drops into, unless a strap goes over it or, for somebody
 *  who keeps to `road`, a plank bridge. */
export function openZipBetween(coat, ax, az, bx, bz, road = null) {
  const length = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(length / 7));
  for (let n = 0; n <= steps; n += 1) {
    const x = ax + ((bx - ax) * n) / steps;
    const z = az + ((bz - az) * n) / steps;
    const near = nearestZip(x, z);
    if (!near || near.s < 0 || near.s > near.zip.length) continue;
    const open = howOpen(coat.openMetres[near.zip.id], near.s);
    if (open < 0.12 || Math.abs(near.across) > GORGE.halfWidth * open - 1) continue;
    if (road && planksCarry(coat, road, near.zip.id)) continue;
    if (near.zip.id === 'long' && strapHeightAt(coat, near.s, near.across, 0) > -100) continue;
    return near;
  }
  return null;
}

/** Closed teeth lie flat; near a wide mouth they lean outwards. Used to seat the brass. */
export const toothSpread = (open) => GORGE.halfWidth * open + 0.9 * (1 - between(0, 0.05, open));
