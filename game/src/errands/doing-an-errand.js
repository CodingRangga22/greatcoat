// Keeps the errand in hand: which one, which step, whether the deed is done, and what is offered next.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { ERRANDS, errandById } from './36-errands.js';
import { stepsOf } from './errand-kinds.js';
import { moreErrandsOnOffer } from '../towns/what-towns-give-and-say.js';
import { payFor } from './rewards-and-upgrades.js';

const OFFERED_AT_ONCE = 3;

/** The next few errands not yet done. A button that is done up already needs nobody. */
export function errandsOnOffer(state) {
  return ERRANDS.filter((e) => !state.errandsDone.includes(e.id)).slice(0, OFFERED_AT_ONCE + moreErrandsOnOffer(state));
}

export function takeErrand(state, id) {
  const errand = errandById(id);
  if (!errand || state.errandsDone.includes(id)) return null;
  state.errand = { id, step: 0, day: state.day, by: errand.by > state.hour + 1 ? errand.by : null };
  if (errand.kind === 'button') state.coat.buttons[errand.button] = false;
  if (errand.kind === 'mend' && !state.holes.some((h) => h.errand === id)) state.holes.push({ road: errand.road, x: errand.x, z: errand.z, sewn: false, errand: id });
  return errand;
}

export function errandInHand(state) {
  if (!state.errand) return null;
  const errand = errandById(state.errand.id);
  const steps = stepsOf(errand);
  return { errand, step: steps[state.errand.step], stepNumber: state.errand.step, steps: steps.length, by: state.errand.by };
}

export function isLate(state) {
  return Boolean(state.errand && (state.day > state.errand.day || (state.errand.by !== null && state.hour > state.errand.by)));
}

/** Can the deed of the present step be done from here? */
export function deedInReach(state, x, z) {
  const now = errandInHand(state);
  return now && Math.hypot(now.step.x - x, now.step.z - z) < now.step.reach ? now : null;
}

/** Marks a deed as done. Returns what was paid when that was the last step. */
export function deedDone(state) {
  const now = errandInHand(state);
  if (!now) return null;
  if (now.stepNumber + 1 < now.steps) {
    state.errand.step += 1;
    return { finished: false, errand: now.errand };
  }
  const paid = payFor(now.errand, state, isLate(state));
  state.errandsDone.push(now.errand.id);
  state.errand = null;
  return { finished: true, errand: now.errand, paid };
}

/** For looking out: is the camera pointing at the right landmark? */
export function facingTheRightWay(step, x, z, lookX, lookZ) {
  const l = landmarkById(step.towards);
  const dx = l.x - x;
  const dz = l.z - z;
  return (dx * lookX + dz * lookZ) / (Math.hypot(dx, dz) * Math.hypot(lookX, lookZ) || 1) > 0.94;
}
