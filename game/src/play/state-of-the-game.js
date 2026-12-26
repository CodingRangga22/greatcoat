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
    coat: { openMetres: { ...allZipsShut(), long: 110 }, buttons: buttonsOnTheFirstMorning() },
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
    leftOpenOn: 0,
    bodkin: null,
    ending: null,
    // At the foot of the Long Zip, looking up the whole length of him: the zip, the first button and his face.
    mender: { x: -40, y: 0, z: 1390, facing: 2.95, mode: 'foot', breath: 1 },
    cart: { x: -54, z: 1374, facing: 2.95, speed: 0 },
    metresTravelled: { foot: 0, cart: 0, pull: 0, glide: 0 },
  };
}
