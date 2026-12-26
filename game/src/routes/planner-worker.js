// The route planner at work on its own thread, so that thinking about three ways never drops a frame.
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';
import { openedPaths } from '../notice/noticing-opens-the-map.js';
import { threeWaysWithRealTimes } from './three-ways-with-real-times.js';
import { TravelGraph, timesFrom } from './travel-graph.js';

const graph = new TravelGraph();
const known = new Set();

addEventListener('message', ({ data }) => {
  const { ask, state, from, to, by } = data;
  for (const { thing } of openedPaths(state)) {
    if (known.has(thing.id)) continue;
    known.add(thing.id);
    graph.addNoticedPath(thing.x, thing.z, landmarkById(thing.what));
  }
  const ways = threeWaysWithRealTimes(graph, state, from, to, by);
  const crossable = graph.withVisitor(from.x, from.z, (start) => {
    const { best } = timesFrom(graph, start, state, { by, climbing: true });
    return LANDMARKS.filter((l, n) => best[n] < Infinity).length;
  });
  postMessage({ ask, ways, crossable });
});
postMessage({ ready: true });
