// Three ways to wherever you are going, worked out from the coat as it is this minute:
// 1 OVER leaves the coat alone, 2 THROUGH rides a zip or uses one that is sewn open, 3 ROUND goes past something nobody has noticed yet.
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { furthestPull } from '../zips/unzip-the-land-to-get-through.js';
import { PULL_SPEED, STEP_ONTO_PULL_SECONDS, consequenceOfOpening, warmthOfOpening } from './what-each-way-costs.js';
import { besideThePull, dryWalk, legsTo, secondsNow, timesFrom } from './travel-graph.js';

export const WAYS = {
  over: { number: 1, name: 'OVER', colour: '#fff7e6' },
  through: { number: 2, name: 'THROUGH', colour: '#d42a42' },
  round: { number: 3, name: 'ROUND', colour: '#f5c22e' },
};

/** How much slower OVER's own road looks to ROUND. */
const SHUN = 2.4;

const withZipAt = (state, zip, openTo) => ({ ...state, coat: { ...state.coat, openMetres: { ...state.coat.openMetres, [zip.id]: openTo } } });
const sum = (legs) => legs.reduce((m, l) => m + Math.hypot(l.bx - l.ax, l.bz - l.az), 0);

/** 1 OVER: roads and grass only. If the coat is so open that nothing connects, it climbs down and up. */
function goOver(graph, state, from, goal, by) {
  for (const climbing of [false, true]) {
    const search = timesFrom(graph, from, state, { by, lining: false, climbing });
    if (search.best[goal] < Infinity) {
      const legs = legsTo(graph, search, goal);
      const shut = state.shutRoads.length ? 'goes round the shut road' : 'cuts nothing';
      return { way: 'over', seconds: search.best[goal], warmth: 0, legs, climbs: climbing, consequence: climbing ? 'climbs in and out of the gap' : shut, search };
    }
  }
  return null;
}

/** 2 THROUGH: the best of riding any Pull to any stop, or using a Lining that is open already. */
function goThrough(graph, state, from, goal, by) {
  const here = timesFrom(graph, from, state, { by, climbing: true });
  const home = timesFrom(graph, goal, state, { by, lining: true, climbing: true });
  let best = null;
  const offer = (o) => { if (!best || o.guess < best.guess) best = o; };

  for (const zip of ZIPS) {
    if (state.jammedZips.includes(zip.id) || state.coat.sewn[zip.id]) continue;
    const now = state.coat.openMetres[zip.id];
    const wait = besideThePull(zip, now);
    let boarding = Infinity;
    let boardAt = -1;
    graph.nodes.forEach((n, i) => {
      if (n.floor || here.best[i] === Infinity) return;
      const d = Math.hypot(n.x - wait.x, n.z - wait.z);
      if (d < 330 && here.best[i] + d / 8 < boarding && dryWalk(n.x, n.z, wait.x, wait.z)) { boarding = here.best[i] + d / 8; boardAt = i; }
    });
    if (boardAt < 0) continue;
    graph.nodes.forEach((n, i) => {
      if (n.lipOf !== zip.id || home.best[i] === Infinity) return;
      const to = Math.min(furthestPull(zip), Math.max(0, n.s));
      if (Math.abs(to - now) < 60) return;
      offer({ zip, to, boardAt, stop: i, now, guess: boarding + STEP_ONTO_PULL_SECONDS * 2 + Math.abs(to - now) / PULL_SPEED + home.best[i] });
    });
  }
  const usesLining = legsTo(graph, here, goal).some((l) => l.kind === 'lining');
  if (usesLining && (!best || here.best[goal] < best.guess)) {
    return { way: 'through', seconds: here.best[goal], warmth: 0, legs: legsTo(graph, here, goal), consequence: legsTo(graph, here, goal).some((l) => state.coat.sewn[l.zip] === 'open') ? 'a road that you sewed yourself' : 'the Lining is open already', ride: null };
  }
  if (!best) return null;

  // Price the last part again with the zip where the ride would leave it.
  const { zip, to, now } = best;
  const after = withZipAt(state, zip, to);
  const walkOn = timesFrom(graph, best.stop, after, { by, climbing: true });
  const pull = besideThePull(zip, now);
  const start = graph.nodes[best.boardAt];
  const off = graph.nodes[best.stop];
  const ride = [];
  const steps = Math.max(1, Math.round(Math.abs(to - now) / 40));
  for (let n = 0; n < steps; n += 1) {
    const p = placeAlongZip(zip, now + ((to - now) * n) / steps);
    const q = placeAlongZip(zip, now + ((to - now) * (n + 1)) / steps);
    ride.push({ kind: 'ride', zip: zip.id, ax: p.x, az: p.z, bx: q.x, bz: q.z });
  }
  const legs = [...legsTo(graph, here, best.boardAt), { kind: 'grass', ax: start.x, az: start.z, bx: pull.x, bz: pull.z }, ...ride, { kind: 'grass', ax: placeAlongZip(zip, to).x, az: placeAlongZip(zip, to).z, bx: off.x, bz: off.z }, ...legsTo(graph, walkOn, goal)];
  return {
    way: 'through', seconds: best.guess - home.best[best.stop] + walkOn.best[goal], warmth: warmthOfOpening(state, zip, to), legs,
    consequence: consequenceOfOpening(state, zip, to), ride: { zip: zip.id, from: now, to },
  };
}

/** The stretches of road and grass that a search used to reach a place. */
function stretchesTo(search, place) {
  const used = [];
  for (let at = place; search.cameBy[at]; at = search.cameBy[at].from) used.push(search.cameBy[at].edge);
  return used;
}

/** 3 ROUND: another road for another reason. Every stretch that OVER uses is made to look slow, so that this
 *  really parts from it, and then it goes past the handiest thing that nobody has noticed. */
function goRound(graph, state, from, goal, over, by) {
  const how = { by, lining: false, climbing: over.climbs };
  const looksSlow = new Map(stretchesTo(over.search, goal).map((e) => [e, secondsNow(graph, e, state, how) * SHUN]));
  const out = timesFrom(graph, from, state, how, looksSlow);
  const home = timesFrom(graph, goal, state, how, looksSlow);
  let best = null;
  for (const thing of THINGS_TO_NOTICE) {
    if (state.noticed.includes(thing.id)) continue;
    graph.nodes.forEach((n, i) => {
      if (n.floor || Math.hypot(n.x - thing.x, n.z - thing.z) > 75) return;
      const looks = out.best[i] + home.best[i];
      if (looks < Infinity && (!best || looks < best.looks)) best = { looks, i, thing };
    });
  }
  if (!best) return null;
  const stretches = [...stretchesTo(out, best.i), ...stretchesTo(home, best.i)];
  const seconds = stretches.reduce((sum, e) => sum + secondsNow(graph, e, state, how), 0);
  if (seconds < over.seconds + 1) return null;
  const back = legsTo(graph, home, best.i).reverse().map((l) => ({ ...l, ax: l.bx, az: l.bz, bx: l.ax, bz: l.az }));
  return { way: 'round', seconds, warmth: 0, legs: [...legsTo(graph, out, best.i), ...back], consequence: `passes ${best.thing.seen}`, thing: best.thing.id, sign: best.thing.sign };
}

/** The answer to "how do I get there?" for one goal, or for a goal somewhere loose on the land. */
export function threeWaysWithRealTimes(graph, state, from, to, by = 'cart') {
  return graph.withVisitor(to.x, to.z, (goal) => graph.withVisitor(from.x, from.z, (start) => {
    if (start === goal) return [];
    const over = goOver(graph, state, start, goal, by);
    if (!over) return [];
    const ways = [over, goThrough(graph, state, start, goal, by), goRound(graph, state, start, goal, over, by)].filter(Boolean);
    return ways.map(({ search, ...way }) => ({ ...way, ...WAYS[way.way], metres: sum(way.legs) }));
  }));
}
