// What being joined is worth. A joined town pays more for its errands and has more of them to offer; a town that is
// cut off has only thanks to give, and says what it thinks about that.
import { regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { giverOf } from '../errands/people-of-the-country.js';
import { landmarkById } from '../landmarks/24-landmarks.js';
import { TOWNS } from './8-towns-one-in-each-region.js';

/** With at least so many towns joined, one more errand is on offer at a time, and with more towns another. */
const MORE_TO_DO_FROM = [6, 8];

const townOfPlace = (x, z) => TOWNS.find((t) => t.region === regionOfTheCoatAt(x, z));

/** The town that looks after a landmark, and the town that whoever wants an errand done belongs to. */
export const townOfLandmark = (id) => townOfPlace(...landmarkById(id).stop);
export const townOfErrand = (errand) => townOfLandmark(giverOf(errand));

/** How many errands more than usual are on offer, for every town that carts have brought into the talk. */
export const moreErrandsOnOffer = (state) => MORE_TO_DO_FROM.filter((n) => state.joined.length >= n).length;

/** What people here say about how they stand. */
export function wordFromTheTown(state, town) {
  const joined = state.joined.includes(town.id);
  return { joined, line: `${town.name} is ${joined ? 'joined' : 'cut off'}.`, says: joined ? town.joined : town.cutOff };
}
