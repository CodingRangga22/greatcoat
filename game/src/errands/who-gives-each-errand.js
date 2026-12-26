// Where the person who wants an errand done is to be found: at their own post, where the errand begins or ends, or at
// whichever landmark is nearest to it.
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';

const AT_THEIR_POST = { 'Hob Selvedge': 'toll', 'Mrs Placket': 'market', 'Old Tuck': 'thimble' };

const away = (l, { x, z }) => Math.hypot(l.x - x, l.z - z);
const nearestLandmarkTo = (place) => LANDMARKS.reduce((best, l) => (away(l, place) < away(best, place) ? l : best), landmarkById('buckle')).id;

export const giverOf = (errand) => AT_THEIR_POST[errand.who] ?? errand.at ?? errand.to ?? nearestLandmarkTo(errand);
