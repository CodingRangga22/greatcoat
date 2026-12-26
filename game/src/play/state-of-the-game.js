// Everything that is true about one game, in one plain object. Saving writes it down; loading reads it.
import { allZipsShut } from '../zips/unzip-the-land-to-get-through.js';
import { buttonsOnTheFirstMorning } from '../zips/buttons-bridge-the-gap.js';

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
    coat: { openMetres: allZipsShut(), buttons: buttonsOnTheFirstMorning() },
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
    mender: { x: -214, y: 0, z: 1284, facing: -0.9, mode: 'foot', breath: 1 },
    cart: { x: -196, z: 1268, facing: 0.5, speed: 0 },
    metresTravelled: { foot: 0, cart: 0, pull: 0, glide: 0 },
  };
}
