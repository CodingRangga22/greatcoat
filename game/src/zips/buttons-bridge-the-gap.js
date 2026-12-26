// The 9 buttons down the front of the coat. A fastened button is a leather strap across the Long Zip:
// roads go over it while the land beneath is open, and it keeps some of the warmth in.
import { zipById } from './12-zips.js';

export const STRAP = { halfLength: 36, halfWidth: 9, rise: 1.3, buttonRadius: 13, buttonRise: 2.2 };

const BUTTON_ROW = [
  ['collar-stud', 'Collar Stud', -1000], ['first', 'First Button', -700], ['second', 'Second Button', -400],
  ['third', 'Third Button', -90], ['belt', 'Belt Button', 200], ['fourth', 'Fourth Button', 470],
  ['fifth', 'Fifth Button', 740], ['hem', 'Hem Button', 1010], ['last', 'Last Button', 1270],
];

const longZip = zipById('long');

export const BUTTONS = BUTTON_ROW.map(([id, name, z]) => {
  let best = 0;
  longZip.stations.forEach((p, n) => { if (Math.abs(p.z - z) < Math.abs(longZip.stations[best].z - z)) best = n; });
  const p = longZip.stations[best];
  return { id, name, s: best * 4, x: p.x, z: p.z, tx: p.tx, tz: p.tz };
});

export const buttonById = (id) => BUTTONS.find((b) => b.id === id);

/** On the first morning three of the nine are done up. Five are somebody's errand, and one is for whoever passes. */
export function buttonsOnTheFirstMorning() {
  const done = new Set(['collar-stud', 'belt', 'hem']);
  return Object.fromEntries(BUTTONS.map((b) => [b.id, done.has(b.id)]));
}

/** Top of the strap at a place on the Long Zip, or a very low number where there is none. */
export function strapHeightAt(coat, s, across, land) {
  if (Math.abs(across) > STRAP.halfLength) return -999;
  for (const b of BUTTONS) {
    const along = s - b.s;
    if (Math.abs(along) > STRAP.buttonRadius || !coat.buttons[b.id]) continue;
    if (Math.hypot(along, across) < STRAP.buttonRadius) return land + STRAP.buttonRise;
    if (Math.abs(along) < STRAP.halfWidth) return land + STRAP.rise;
  }
  return -999;
}

/** Each fastened button over an open stretch keeps 6 in every 100 of the cold out. */
export function buttonsHoldingTheColdBack(coat) {
  return coat.sewn.long ? 0 : BUTTONS.filter((b) => coat.buttons[b.id] && coat.openMetres.long > b.s).length;
}
