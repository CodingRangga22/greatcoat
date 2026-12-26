// The night's question. With a zip open after dark you can go and shut it, which costs time, or leave it, which costs
// him warmth by dawn, or go and sew it for good, which or-sew-it-for-good.js answers for. Both prices are worked out from the coat as it is.
import { ZIPS } from '../zips/12-zips.js';
import { isNight, warmthLostByDawn } from '../coat/leave-it-open-and-he-gets-cold.js';
import { PULL_SPEED, SPEEDS, STEP_ONTO_PULL_SECONDS } from '../routes/what-each-way-costs.js';
import { besideThePull } from '../routes/travel-graph.js';

const WORTH_ASKING = 60;

export function closeItOrLeaveIt(state) {
  if (!isNight(state.hour) || state.leftOpenOn === state.day || state.closing || state.offToSew || state.mender.mode === 'pull') return null;
  const open = ZIPS.filter((z) => state.coat.openMetres[z.id] > WORTH_ASKING && !state.jammedZips.includes(z.id) && !state.coat.sewn[z.id]);
  if (!open.length) return null;
  const { x, z } = state.mender;
  const priced = open.map((zip) => {
    const metres = state.coat.openMetres[zip.id];
    const pull = besideThePull(zip, metres);
    const walk = Math.hypot(pull.x - x, pull.z - z) / SPEEDS.foot.grass;
    return { zip: zip.id, name: zip.name, metres, seconds: walk + STEP_ONTO_PULL_SECONDS + metres / PULL_SPEED, warmth: warmthLostByDawn(state.coat, metres, state.hour, state.upgrades.includes('interlining') ? 0.75 : 1) };
  });
  // The one that costs him most is the one worth asking about.
  return priced.sort((a, b) => b.warmth - a.warmth)[0];
}
