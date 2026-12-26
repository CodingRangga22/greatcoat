// THE LASTING CHOICE. Dorrie has a needle and red thread, and standing at any Pull she can finish its zip for good.
// Sewn open, the Lining there is a road for ever; sewn shut, no road across it can ever be cut again. Or she leaves
// it as it is. Three fates for each of twelve zips, and none of them can be unpicked.
import { ZIPS, zipById } from './12-zips.js';
import { furthestPull } from './unzip-the-land-to-get-through.js';

/** What each fate does to the highest warmth that he can ever reach. */
export const CEILING = { whole: 100, open: -6, shut: 4 };
/** Every coat that can be made: left, sewn open or sewn shut, for each zip. */
export const COATS_THAT_CAN_BE_MADE = 3 ** ZIPS.length;
/** Metres a second at which a Pull runs home by itself once its seam has been sewn. */
const RUNS_HOME = 62;

export const fateOf = (coat, zipId) => coat.sewn[zipId] ?? null;

export const zipsSewn = (coat, fate) => ZIPS.filter((z) => coat.sewn[z.id] === fate);

/** The highest warmth he can reach in the coat as she has made it. */
export const warmestHeCanBe = (coat) => Math.min(CEILING.whole, CEILING.whole + CEILING.open * zipsSewn(coat, 'open').length + CEILING.shut * zipsSewn(coat, 'shut').length);

/** Where a Pull comes to rest once its zip is sewn. */
const homeOf = (zipId, fate) => (fate === 'open' ? furthestPull(zipById(zipId)) : 0);

/** The coat as it would be with one more zip sewn, for asking "what if?": every Pull home, and the bridges down. */
export function coatWithSewn(coat, zipId, fate) {
  const sewn = { ...coat.sewn, [zipId]: fate };
  return {
    ...coat,
    sewn,
    openMetres: { ...coat.openMetres, ...Object.fromEntries(Object.entries(sewn).map(([id, f]) => [id, homeOf(id, f)])) },
    bridged: Object.keys(sewn).filter((id) => sewn[id] === 'open'),
  };
}

/** Why a zip cannot be sewn just now, or null when it can. */
export function whyNotSewn(state, zipId) {
  if (fateOf(state.coat, zipId)) return 'it is sewn already';
  if (state.jammedZips.includes(zipId)) return 'it is jammed until dawn';
  return null;
}

/** Sews it, for good. Returns his warmth before and after, since a lower ceiling may make him shiver. */
export function sewForGood(state, zipId, fate) {
  if (whyNotSewn(state, zipId) || !(fate === 'open' || fate === 'shut')) return null;
  const { coat } = state;
  coat.sewn[zipId] = fate;
  if (state.closing === zipId) state.closing = null;
  const before = state.warmth;
  state.warmth = Math.min(state.warmth, warmestHeCanBe(coat));
  return { zip: zipById(zipId), fate, before, after: state.warmth };
}

/** Once its seam is sewn a Pull runs home by itself: to the far end, or back to the first tooth. Returns the zips
 *  whose Pulls are still on their way. One Pull may have to wait, until everybody is off its seam. */
export function sewnPullsRunHome(coat, dt, waiting = null) {
  const running = [];
  for (const zip of ZIPS) {
    const fate = coat.sewn[zip.id];
    if (!fate) continue;
    const home = homeOf(zip.id, fate);
    const now = coat.openMetres[zip.id];
    if (now === home) continue;
    const step = zip.id === waiting ? 0 : RUNS_HOME * dt;
    coat.openMetres[zip.id] = Math.abs(home - now) <= step ? home : now + Math.sign(home - now) * step;
    running.push(zip);
  }
  return running;
}
