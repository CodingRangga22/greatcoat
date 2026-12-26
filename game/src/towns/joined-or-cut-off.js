// WHO IS JOINED? A town is joined when a carter can get to it from the Tape Measure Toll quickly and safely: along
// roads, over straps and planks, or down an open Lining, and never across a gap. Otherwise that town is cut off. The
// answer comes from the same web of roads that plans your own three ways, so one zip can join two towns or lose one.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { secondsNow, legsTo, timesFrom } from '../routes/travel-graph.js';
import { SPEEDS } from '../routes/what-each-way-costs.js';
import { TOWNS } from './8-towns-one-in-each-region.js';

/** Carters will not go to a place that is further than this, in seconds from the Toll: a warm loaf goes cold. */
export const A_WARM_LOAF = 205;
/** How far a carter will take a loaded cart over the turf, from a road to the edge of a Lining: hardly at all when it
 *  may be shut again behind him, but where it is sewn open there is soon a track, however far. */
const OVER_THE_TURF = { raw: 90, sewn: 330 };
/** Down into a Lining that is sewn open there is a proper ramp, and one of the townspeople to wave you on. */
const DOWN_A_RAMP = 3;

/** What a stretch costs a carter, who has eggs aboard: no climbing, no holes, no short cuts over the fields. */
function forACarter(graph, edge, state) {
  const { coat } = state;
  const a = graph.nodes[edge.a];
  const b = graph.nodes[edge.b];
  if (edge.kind === 'grass') {
    const lip = a.lipOf ? a : b;
    const sewn = coat.sewn[lip.lipOf] === 'open';
    if (!lip.lipOf || (a.lipOf && b.lipOf) || lip.s > coat.openMetres[lip.lipOf] || coat.openMetres[lip.lipOf] < 60 || edge.length > OVER_THE_TURF[sewn ? 'sewn' : 'raw']) return Infinity;
    return edge.length / (sewn ? SPEEDS.cart.lane : SPEEDS.cart.grass);
  }
  const seconds = secondsNow(graph, edge, state, { by: 'cart' });
  return edge.kind === 'wall' && seconds < Infinity && coat.sewn[edge.zip] === 'open' ? DOWN_A_RAMP : seconds;
}

/** Which towns are joined with the coat as it is, how long a carter takes to each, and the way that he goes. */
export function whoIsJoined(graph, state) {
  const toll = graph.node(...landmarkById('toll').stop);
  const costs = new Map(graph.edges.map((e) => [e, forACarter(graph, e, state)]));
  const search = timesFrom(graph, toll, state, { by: 'cart' }, costs);
  const joined = [];
  const seconds = {};
  const carters = {};
  for (const town of TOWNS) {
    const there = graph.node(...town.stop);
    seconds[town.id] = search.best[there];
    if (search.best[there] > A_WARM_LOAF) continue;
    joined.push(town.id);
    carters[town.id] = legsTo(graph, search, there);
  }
  return { joined, seconds, carters };
}

/** What changes for the towns if the coat changes: those that would be joined, and those that would be lost. */
export function townsWonAndLost(before, after) {
  return { won: after.filter((id) => !before.includes(id)), lost: before.filter((id) => !after.includes(id)) };
}
