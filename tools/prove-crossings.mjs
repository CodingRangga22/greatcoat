// Proves that the whole country can be crossed: every pair of landmarks, in five states of the coat, each
// solved by the game's own planner and then walked step by step to check that no leg is wet or cut.
import { LANDMARKS, landmarkById } from '../game/src/landmarks/24-landmarks.js';
import { ZIPS } from '../game/src/zips/12-zips.js';
import { allZipsShut, furthestPull, openZipBetween } from '../game/src/zips/unzip-the-land-to-get-through.js';
import { TravelGraph, dryWalk, legsTo, timesFrom } from '../game/src/routes/travel-graph.js';
import { newGame } from '../game/src/play/state-of-the-game.js';
import { sewForGood, sewnPullsRunHome } from '../game/src/zips/sew-it-open-or-shut-for-good.js';
import { townsLayPlanks } from '../game/src/zips/plank-bridges-where-roads-were-cut.js';
import { metresInsideTheCoat } from '../game/src/coat/the-country-is-a-coat.js';

const graph = new TravelGraph();
const allFastened = (state) => { for (const id of Object.keys(state.coat.buttons)) state.coat.buttons[id] = true; };

/** Sews all twelve one way by the game's own rules, lets the Pulls run home, and waits for the morning. */
function sewEveryZip(fate) {
  const state = newGame();
  for (const zip of ZIPS) if (!sewForGood(state, zip.id, fate)) throw new Error(`${zip.name} would not be sewn ${fate}`);
  while (sewnPullsRunHome(state.coat, 1).length);
  townsLayPlanks(state.coat);
  return state;
}

export const COAT_STATES = {
  'all shut': () => {
    const state = newGame();
    state.coat.openMetres = allZipsShut();
    return state;
  },
  'Long Zip open, buttons fastened': () => {
    const state = newGame();
    allFastened(state);
    state.coat.openMetres.long = furthestPull(ZIPS[0]);
    return state;
  },
  'every zip open': () => {
    const state = newGame();
    for (const zip of ZIPS) state.coat.openMetres[zip.id] = furthestPull(zip);
    return state;
  },
  'all twelve sewn open': () => sewEveryZip('open'),
  'all twelve sewn shut': () => sewEveryZip('shut'),
};

/** Walks a solved journey and returns what is wrong with it, or null. */
function faultIn(legs, state, a, b) {
  let at = a.stop;
  for (const l of legs) {
    if (Math.hypot(l.ax - at[0], l.az - at[1]) > 1) return 'the legs do not join';
    at = [l.bx, l.bz];
    if (l.kind === 'lining' || l.kind === 'wall') {
      if (state.coat.openMetres[l.zip] <= 0) return `${l.zip} is shut`;
      continue;
    }
    if (l.kind === 'grass' && !dryWalk(l.ax, l.az, l.bx, l.bz)) return 'a leg is wet or too steep';
    if (metresInsideTheCoat(l.bx, l.bz) < 0) return 'a leg leaves the coat';
    if (!state.climbed && openZipBetween(state.coat, l.ax, l.az, l.bx, l.bz, l.road)) return 'a leg crosses an open zip';
  }
  return Math.hypot(at[0] - b.stop[0], at[1] - b.stop[1]) < 1 ? null : 'it stops short';
}

let solved = 0;
let asked = 0;
const failures = [];
for (const [name, make] of Object.entries(COAT_STATES)) {
  const state = make();
  const cache = new Map();
  let longest = 0;
  for (let i = 0; i < LANDMARKS.length; i += 1) {
    const from = LANDMARKS[i];
    const start = graph.node(from.stop[0], from.stop[1]);
    const search = timesFrom(graph, start, state, { by: 'cart' }, cache);
    for (let j = i + 1; j < LANDMARKS.length; j += 1) {
      const to = landmarkById(LANDMARKS[j].id);
      const goal = graph.node(to.stop[0], to.stop[1]);
      asked += 1;
      const fault = search.best[goal] === Infinity ? 'no way found' : faultIn(legsTo(graph, search, goal), state, from, to);
      if (fault) failures.push(`${name}: ${from.name} to ${to.name}: ${fault}`);
      else {
        solved += 1;
        longest = Math.max(longest, search.best[goal]);
      }
    }
  }
  console.log(`${name}: longest crossing ${Math.floor(longest / 60)}:${String(Math.floor(longest % 60)).padStart(2, '0')} by cart`);
}
console.log(`${graph.nodes.length} places, ${graph.edges.length} ways between them`);
for (const f of failures.slice(0, 20)) console.log('FAIL', f);
console.log(`${solved} of ${asked} crossings proven`);
if (failures.length) process.exitCode = 1;
