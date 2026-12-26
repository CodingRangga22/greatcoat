// Everything that is true about one game, in one plain object. Saving writes it down; loading reads it.
import { buttonsOnTheFirstMorning } from '../zips/buttons-bridge-the-gap.js';
import { allZipsShut } from '../zips/unzip-the-land-to-get-through.js';

export const DAYS_TO_FIRST_FROST = 5;

export function newGame(seed = 1) {
  return {
    version: 1,
    seed,
    day: 1,
    hour: 8.5,
    seconds: 0,
    breathClock: 0,
    warmth: 84,
    pins: 0,
    // Somebody has left the bottom of the Long Zip open, so the first morning shows what a zip is.
    // `sewn` holds what she has finished for good, and `bridged` the zips that the towns have since laid planks over.
    coat: { openMetres: { ...allZipsShut(), long: 300 }, buttons: buttonsOnTheFirstMorning(), sewn: {}, bridged: [] },
    /** Which of the 8 towns a cart can reach quickly and safely: worked out afresh whenever the coat changes. */
    joined: [],
    shutRoads: [],
    jammedZips: [],
    mist: false,
    holes: [],
    errand: null,
    errandsDone: [],
    noticed: [],
    visited: [],
    upgrades: [],
    chosenWay: 'over',
    goal: null,
    pinned: null,
    closing: null,
    /** The zip that she has set out to sew, when she gave the night's third answer. */
    offToSew: null,
    leftOpenOn: 0,
    bodkin: null,
    ending: null,
    /** Seconds since the Sleeper woke, if she has told him to. */
    awakeFor: 0,
    // On the loose end of the tape, beside the open foot of the Long Zip, with the whole length of him ahead.
    mender: { x: -44, y: 0, z: 1343, facing: 3.02, mode: 'foot', breath: 1 },
    cart: { x: -61, z: 1326, facing: 3.02, speed: 0 },
    metresTravelled: { foot: 0, cart: 0, pull: 0, glide: 0 },
  };
}
