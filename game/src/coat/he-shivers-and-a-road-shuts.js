// Below 60 he shivers: stones roll and one named road shuts until dawn. Below 30 he turns over: mist fills
// the Lining and every zip more than half open jams until morning. What she has sewn for good neither jams nor gives way.
import { ZIPS } from '../zips/12-zips.js';
import { roadById } from '../routes/roads-cut-by-open-zips.js';
import { CROSSINGS } from '../zips/plank-bridges-where-roads-were-cut.js';

export const SHIVER_BELOW = 60;
export const TURN_OVER_BELOW = 30;

/** Lanes on loose ground, in the order that they give way. The Tape Measure Road never shuts. */
const LOOSE_LANES = ['hop', 'hand', 'collar-walk', 'mill', 'skirt', 'watch', 'pin', 'falls', 'apple', 'ticket'];

/** A zip sewn shut holds the ground on either side of it, so a lane across that never gives way again. */
const heldFirm = (state, lane) => CROSSINGS.some((c) => c.road === lane && state.coat.sewn[c.zip] === 'shut');

function shutTheNextRoad(state) {
  const id = LOOSE_LANES.find((lane) => !state.shutRoads.includes(lane) && !heldFirm(state, lane));
  if (!id) return null;
  state.shutRoads.push(id);
  return roadById(id);
}

function jamTheWideZips(state) {
  state.jammedZips = ZIPS.filter((z) => !state.coat.sewn[z.id] && state.coat.openMetres[z.id] > z.length / 2).map((z) => z.id);
  return state.jammedZips.length;
}

/** Looks at how cold he has just become and says what happened, or returns null. */
export function feelTheCold(state, before, after) {
  if (after < TURN_OVER_BELOW && before >= TURN_OVER_BELOW) {
    state.mist = true;
    return { kind: 'turned', road: shutTheNextRoad(state), jammed: jamTheWideZips(state) };
  }
  const crossed = after < SHIVER_BELOW && before >= SHIVER_BELOW;
  const lowerStill = after < SHIVER_BELOW && Math.floor(after / 10) < Math.floor(before / 10);
  if (!crossed && !lowerStill) return null;
  const road = shutTheNextRoad(state);
  return road ? { kind: 'shivered', road } : null;
}

/** Morning puts most things right: roads open, mist lifts, jammed zips run again. */
export function dawnPutsItRight(state) {
  const opened = state.shutRoads.map((id) => roadById(id).name);
  state.shutRoads = [];
  state.jammedZips = [];
  state.mist = false;
  return opened;
}
