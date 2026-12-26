// Decides what the three ways lead to: the landmark pinned on the map, or else the next step of the errand.
import { errandInHand, errandsOnOffer } from '../errands/doing-an-errand.js';
import { giverOf } from '../errands/people-of-the-country.js';
import { landmarkById } from '../landmarks/24-landmarks.js';
import { besideThePull } from '../routes/travel-graph.js';
import { zipById } from '../zips/12-zips.js';

const ARRIVED = 24;

export function whereToNext(state) {
  const { x, z } = state.mender;
  if (state.closing) {
    const zip = zipById(state.closing);
    const at = besideThePull(zip, state.coat.openMetres[zip.id]);
    if (state.coat.openMetres[zip.id] < 30) state.closing = null;
    else return { id: `close-${zip.id}`, x: at.x, z: at.z, name: zip.name };
  }
  if (state.pinned) {
    const l = landmarkById(state.pinned);
    if (Math.hypot(l.stop[0] - x, l.stop[1] - z) < ARRIVED) state.pinned = null;
    else return { id: `pin-${l.id}`, x: l.stop[0], z: l.stop[1], name: l.name };
  }
  const now = errandInHand(state);
  if (now) return { id: `${now.errand.id}-${now.stepNumber}`, x: now.step.x, z: now.step.z, name: now.step.place };
  const next = errandsOnOffer(state)[0];
  if (!next) return null;
  const l = landmarkById(giverOf(next));
  if (Math.hypot(l.stop[0] - x, l.stop[1] - z) < ARRIVED) return null;
  return { id: `ask-${l.id}`, x: l.stop[0], z: l.stop[1], name: l.name };
}
