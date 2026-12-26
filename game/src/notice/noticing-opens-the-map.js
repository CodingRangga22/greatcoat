// Noticing is a skill. Look at an odd thing from close by and it opens something: a new path that the
// route planner uses at once, a wind to climb on, warmth, or pins.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { warmestHeCanBe } from '../zips/sew-it-open-or-shut-for-good.js';
import { THINGS_TO_NOTICE, thingById } from './72-things-to-notice.js';

const NEAR_ENOUGH = 62;
const VERY_NEAR = 15;
const LOOKING_SECONDS = 0.7;

let watched = null;
let watchedFor = 0;

/** Call every frame. Returns the thing that has just been noticed, or null. */
export function lookForSomethingOdd(state, x, z, lookX, lookZ, dt) {
  let best = null;
  let bestScore = 0;
  for (const thing of THINGS_TO_NOTICE) {
    const dx = thing.x - x;
    const dz = thing.z - z;
    const away = Math.hypot(dx, dz);
    if (away > NEAR_ENOUGH || state.noticed.includes(thing.id)) continue;
    const facing = (dx * lookX + dz * lookZ) / (away * Math.hypot(lookX, lookZ) || 1);
    const score = away < VERY_NEAR ? 2 : facing;
    if (score > 0.86 && score > bestScore) {
      best = thing;
      bestScore = score;
    }
  }
  if (best !== watched) {
    watched = best;
    watchedFor = 0;
    return null;
  }
  if (!best) return null;
  watchedFor += dt;
  if (watchedFor < LOOKING_SECONDS) return null;
  watched = null;
  return best;
}

/** Opens what the thing opens, and says so in a few words. The planner reads new paths from the state. */
export function openWhatItOpens(state, thing) {
  state.noticed.push(thing.id);
  if (thing.opens === 'path') {
    const landmark = landmarkById(thing.what);
    return `path to ${landmark.name}`;
  }
  if (thing.opens === 'lift') return 'a rising wind';
  if (thing.opens === 'warm') {
    state.warmth = Math.max(state.warmth, Math.min(warmestHeCanBe(state.coat), state.warmth + thing.what));
    return `he is ${thing.what} warmer`;
  }
  state.pins += thing.what;
  return `${thing.what} pins`;
}

/** Paths and winds opened so far, for the map, the planner and the handkerchief. */
export function openedPaths(state) {
  return state.noticed.map(thingById).filter((t) => t.opens === 'path').map((t) => ({ thing: t, landmark: landmarkById(t.what) }));
}

export function windsThatRise(state) {
  return state.noticed.map(thingById).filter((t) => t.opens === 'lift');
}
