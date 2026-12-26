// The strongest thing that a way does to anybody, in a few words for its flag: the towns that it joins or loses, the
// lane that it cuts, what it costs him, or what is waiting along it. All of it comes from the coat as it would be.
import { townsWonAndLost, whoIsJoined } from '../towns/joined-or-cut-off.js';
import { roadsNewlyCut } from './roads-cut-by-open-zips.js';
import { warmthWord } from './what-each-way-costs.js';

/** What can be seen from the road, in one word. */
const SEEN_AS = { steam: 'SMOKE', birds: 'BIRDS', glint: 'A GLINT', thread: 'A THREAD', stone: 'A STONE' };

export const howMany = (n, word) => `${n} ${word}${n === 1 ? '' : 'S'}`;

const strongest = (won, lost, cut, warmth) => {
  if (lost.length) return `LOSES ${howMany(lost.length, 'TOWN')}`;
  if (won.length) return `JOINS ${howMany(won.length, 'TOWN')}`;
  if (cut.length === 1 && cut[0].split(' ').length === 2) return `CUTS ${cut[0].toUpperCase()}`;
  if (cut.length) return `CUTS ${howMany(cut.length, 'ROAD')}`;
  return warmthWord(warmth);
};

/** What riding a zip to some place on it would do, to roads, to towns and to him. */
export function whatOpeningDoes(graph, state, zipId, openTo, warmth, joinedNow) {
  const after = { ...state, coat: { ...state.coat, openMetres: { ...state.coat.openMetres, [zipId]: openTo } } };
  const { won, lost } = townsWonAndLost(joinedNow, whoIsJoined(graph, after).joined);
  const cut = roadsNewlyCut(state.coat, zipId, openTo);
  return { won, lost, cut, effect: strongest(won, lost, cut, warmth) };
}

/** Adds to each of the three ways what it does to people. */
export function sayWhatEachWayDoes(graph, state, ways, joinedNow) {
  return ways.map((way) => {
    if (way.ride) return { ...way, ...whatOpeningDoes(graph, state, way.ride.zip, way.ride.to, way.warmth, joinedNow) };
    const nobody = { won: [], lost: [], cut: [] };
    if (way.way === 'round') return { ...way, ...nobody, effect: `${SEEN_AS[way.sign] ?? 'NEWS'} ON THE WAY` };
    if (way.way === 'through') return { ...way, ...nobody, effect: 'CUTS NOTHING NEW' };
    return { ...way, ...nobody, effect: way.climbs ? 'CLIMBS THE GAP' : 'CUTS NO LANE' };
  });
}
