// The week: five days, a line at each dawn, and a decision at the Sleeper's Chin before First Frost.
import { DAYS_TO_FIRST_FROST } from '../play/state-of-the-game.js';

const DAWNS = {
  1: ['FIVE DAYS TO FIRST FROST.', 'Old Tuck wants the Last Button done up.'],
  2: ['FOUR DAYS LEFT.', 'Bodkin is about. He opens zips and never shuts them.'],
  3: ['THREE DAYS LEFT.', 'Moths were seen by the Skirts. They like an open zip.'],
  4: ['TWO DAYS LEFT.', 'His breath is showing further out to sea.'],
  5: ['FROST COMES TONIGHT.', "Go to the Sleeper's Chin and decide how the week ends."],
};

export const dawnNews = (day) => DAWNS[day] ?? ['ANOTHER MORNING.', 'The country is still here. So are you.'];

export const daysLeft = (state) => Math.max(0, DAYS_TO_FIRST_FROST + 1 - state.day);

/** On the last day, and after it, the Chin is where it is settled. */
export const frostIsNear = (state) => state.day >= DAYS_TO_FIRST_FROST && !state.ending;
