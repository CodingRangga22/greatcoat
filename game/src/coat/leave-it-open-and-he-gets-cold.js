// The price of an open zip. Every open metre lets the cold in, most of all at night. A buttoned gap is
// warmer than a bare one, and a coat shut by day warms him up again, as far as the coat she has sewn allows.
import { buttonsHoldingTheColdBack } from '../zips/buttons-bridge-the-gap.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';
import { warmestHeCanBe } from '../zips/sew-it-open-or-shut-for-good.js';
import { clamp } from './smooth-maths.js';

export const NIGHT_FROM = 20;
export const NIGHT_TO = 6;
const NIGHT_HOURS = 24 - NIGHT_FROM + NIGHT_TO;

/** One open metre left for a whole night. The Long Zip, all of it, comes to about 55. */
const WARMTH_PER_METRE_NIGHT = 0.0212;
const DAY_SHARE = 0.3;
const WARMING_PER_HOUR = 0.8;

export const isNight = (hour) => hour >= NIGHT_FROM || hour < NIGHT_TO;

/** Hours of darkness still to come before the next dawn, counted from this hour. */
export function nightHoursLeft(hour) {
  if (hour >= NIGHT_FROM) return 24 - hour + NIGHT_TO;
  if (hour < NIGHT_TO) return NIGHT_TO - hour;
  return NIGHT_HOURS;
}

export const buttonShare = (coat) => 1 - 0.06 * buttonsHoldingTheColdBack(coat);

/** Warmth he loses in one hour with the coat as it is. Below zero means he is warming up. */
export function warmthLostPerHour(coat, hour, lining = 1) {
  const metres = openMetresOfCoat(coat);
  const perHour = (WARMTH_PER_METRE_NIGHT / NIGHT_HOURS) * metres * buttonShare(coat) * lining;
  if (isNight(hour)) return perHour;
  return metres < 60 ? perHour * DAY_SHARE - WARMING_PER_HOUR : perHour * DAY_SHARE;
}

/** What leaving some metres open from now until dawn will cost him. */
export function warmthLostByDawn(coat, metres, hour, lining = 1) {
  const dayHours = isNight(hour) ? 0 : NIGHT_FROM - hour;
  return (WARMTH_PER_METRE_NIGHT / NIGHT_HOURS) * metres * buttonShare(coat) * lining * (nightHoursLeft(hour) + dayHours * DAY_SHARE);
}

export function chillOrWarmHim(state, hours) {
  const lining = state.upgrades.includes('interlining') ? 0.75 : 1;
  const before = state.warmth;
  state.warmth = clamp(before - warmthLostPerHour(state.coat, state.hour, lining) * hours, 0, warmestHeCanBe(state.coat));
  return { before, after: state.warmth };
}
