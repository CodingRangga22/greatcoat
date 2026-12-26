// Pins are what the country pays in. Mrs Placket will turn them into six useful things.
import { warmestHeCanBe } from '../zips/sew-it-open-or-shut-for-good.js';
import { townOfErrand } from '../towns/what-towns-give-and-say.js';

/** What a joined town adds to every errand of its own. */
export const PINS_FROM_A_JOINED_TOWN = 2;

export const UPGRADES = [
  { id: 'interlining', name: 'Interlining', price: 14, does: 'Open zips cost him a quarter less warmth.' },
  { id: 'long-needle', name: 'Long Needle', price: 8, does: 'Holes are stitched in one go.' },
  { id: 'hobnails', name: 'Hobnails', price: 8, does: 'Climb twice as fast, and never run out of breath on a hill.' },
  { id: 'silk-hem', name: 'Silk Hem', price: 12, does: 'The handkerchief sinks a third more slowly.' },
  { id: 'cork-grips', name: 'Cork Grips', price: 10, does: 'The Reel holds the grass instead of sliding on it.' },
  { id: 'tin-whistle', name: 'Tin Whistle', price: 6, does: 'The Reel comes to you from anywhere, at once.' },
];

/** Pays for a finished errand. Late work warms him just the same, but earns no pins. A town with carts coming in
 *  has more to give than one that has been cut off. */
export function payFor(errand, state, late) {
  const joined = state.joined.includes(townOfErrand(errand).id);
  const pins = late ? 0 : errand.pins + (joined ? PINS_FROM_A_JOINED_TOWN : 0);
  state.pins += pins;
  const before = state.warmth;
  state.warmth = Math.max(before, Math.min(warmestHeCanBe(state.coat), before + errand.warmth));
  return { pins, warmth: errand.warmth };
}

export function buyUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade || state.upgrades.includes(id) || state.pins < upgrade.price) return false;
  state.pins -= upgrade.price;
  state.upgrades.push(id);
  return true;
}
