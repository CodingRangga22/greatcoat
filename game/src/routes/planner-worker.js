// The route planner at work on its own thread, so that thinking about three ways, and about which towns are joined,
// never drops a frame.
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';
import { openedPaths } from '../notice/noticing-opens-the-map.js';
import { coatWithSewn } from '../zips/sew-it-open-or-shut-for-good.js';
import { whoIsJoined } from '../towns/joined-or-cut-off.js';
import { sayWhatEachWayDoes } from './say-what-it-does-to-people.js';
import { threeWaysWithRealTimes } from './three-ways-with-real-times.js';
import { TravelGraph, timesFrom } from './travel-graph.js';

const graph = new TravelGraph();
const known = new Set();

addEventListener('message', ({ data }) => {
  const { ask, state, from, to, by, zip } = data;
  for (const { thing } of openedPaths(state)) {
    if (known.has(thing.id)) continue;
    known.add(thing.id);
    graph.addNoticedPath(thing.x, thing.z, landmarkById(thing.what));
  }
  const towns = whoIsJoined(graph, state);
  if (!to) {
    // No journey: only who is joined, and who would be if she sewed this zip open, or shut.
    const ifSewn = zip && Object.fromEntries(['open', 'shut'].map((fate) => [fate, whoIsJoined(graph, { ...state, coat: coatWithSewn(state.coat, zip, fate) }).joined]));
    postMessage({ ask, towns, ifSewn });
    return;
  }
  const ways = sayWhatEachWayDoes(graph, state, threeWaysWithRealTimes(graph, state, from, to, by), towns.joined);
  const crossable = graph.withVisitor(from.x, from.z, (start) => {
    const { best } = timesFrom(graph, start, state, { by, climbing: true });
    return LANDMARKS.filter((l, n) => best[n] < Infinity).length;
  });
  postMessage({ ask, ways, crossable, towns });
});
postMessage({ ready: true });
