// The one question that matters about a road: is it cut? An open zip cuts any road that crosses it, unless a
// fastened button or, over a zip sewn open, a plank bridge carries it across.
import { nearestZip } from '../zips/12-zips.js';
import { ROADS, piecesOf, roadById } from './every-road-and-lane.js';
import { howOpen, openZipBetween } from '../zips/unzip-the-land-to-get-through.js';

/** The zips that cut a road with the coat as it is, where neither a button nor a plank bridge carries it over. */
export function cutsAcross(coat, road) {
  const cuts = [];
  for (const p of piecesOf(road)) {
    const near = openZipBetween(coat, p.ax, p.az, p.bx, p.bz, road.id);
    if (near && !cuts.some((c) => c.zip === near.zip)) cuts.push(near);
  }
  return cuts;
}

/** Names of the roads that opening a zip further would cut, that are whole now. */
export function roadsNewlyCut(coat, zipId, openTo) {
  const then = { ...coat, openMetres: { ...coat.openMetres, [zipId]: openTo } };
  return ROADS.filter((road) => cutsAcross(then, road).length > cutsAcross(coat, road).length).map((road) => road.name);
}

export { ROADS, piecesOf, roadById };

/** True when the seam under a place is open enough to have swallowed the road surface there. */
export function roadSwallowedAt(coat, x, z) {
  const near = nearestZip(x, z);
  if (!near || near.s < 0 || near.s > near.zip.length || Math.abs(near.across) > 29) return false;
  return howOpen(coat.openMetres[near.zip.id], near.s) > 0.01;
}
