// The clock of the country. An hour of day lasts 36 s and an hour of night 24 s; each dawn puts right what
// the cold did, and counts one day off the five that are left before First Frost.
import { breatheOn } from '../coat/he-breathes-and-the-land-rises.js';
import { chillOrWarmHim, isNight } from '../coat/leave-it-open-and-he-gets-cold.js';
import { dawnPutsItRight, feelTheCold } from '../coat/he-shivers-and-a-road-shuts.js';

export const SECONDS_IN_AN_HOUR = { day: 36, night: 24 };
const DAWN = 6;

export const clockFace = (hour) => `${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;

/** Runs the hours on. Returns whatever happened on the way: hours struck, a shiver, a dawn. */
export function letTheHoursGoBy(state, dt) {
  const happened = [];
  const hours = dt / (isNight(state.hour) ? SECONDS_IN_AN_HOUR.night : SECONDS_IN_AN_HOUR.day);
  const was = state.hour;
  state.seconds += dt;
  breatheOn(state, dt);
  const { before, after } = chillOrWarmHim(state, hours);
  const cold = feelTheCold(state, before, after);
  if (cold) happened.push(cold);
  state.hour += hours;
  if (Math.floor(state.hour) !== Math.floor(was)) happened.push({ kind: 'hour', hour: Math.floor(state.hour) % 24 });
  if (was < DAWN && state.hour >= DAWN) {
    state.day += 1;
    happened.push({ kind: 'dawn', day: state.day, opened: dawnPutsItRight(state) });
  }
  if (state.hour >= 24) state.hour -= 24;
  return happened;
}
