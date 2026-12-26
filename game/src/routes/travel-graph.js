// The country as a web of places and ways between them. Roads, grass, zip floors and paths found by
// noticing are all edges; the live state of the coat decides what each one costs, or whether it is cut.
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { SECTION, ZIPS, nearestZip, placeAlongZip } from '../zips/12-zips.js';
import { howOpen, openZipBetween } from '../zips/unzip-the-land-to-get-through.js';
import { DROP_IN_SECONDS, HOLE_SECONDS, WINCH_OUT_SECONDS, secondsAlong } from './what-each-way-costs.js';
import { ROADS, piecesOf } from './roads-cut-by-open-zips.js';
import { closedLandHeight, lakeAt, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { nearestOnLine } from '../coat/smooth-maths.js';

const ZIP_STOP = 100;

/** True when a straight walk stays on dry land that a cart can climb. */
export function dryWalk(ax, az, bx, bz) {
  const length = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(2, Math.ceil(length / 14));
  for (let n = 0; n <= steps; n += 1) {
    const x = ax + ((bx - ax) * n) / steps;
    const z = az + ((bz - az) * n) / steps;
    if (metresInsideTheCoat(x, z) < 7 || closedLandHeight(x, z) < 0.8) return false;
    if (lakeAt(x, z) && closedLandHeight(x, z) < lakeAt(x, z).level) return false;
    if (n > 1 && n < steps - 1 && slopeOfTheLand(x, z) > 1.15) return false;
  }
  return true;
}

export class TravelGraph {
  constructor() {
    this.nodes = [];
    this.edges = [];
    this.touching = [];
    this.byPlace = new Map();
    for (const l of LANDMARKS) this.node(l.stop[0], l.stop[1], { landmark: l.id });
    for (const road of ROADS) this.layRoad(road);
    this.groundCount = this.nodes.length;
    for (const zip of ZIPS) this.layZipFloor(zip);
    this.crossTheGrass();
  }

  node(x, z, extra = {}) {
    const key = `${Math.round(x)},${Math.round(z)},${extra.floor ?? ''}`;
    if (this.byPlace.has(key)) return this.byPlace.get(key);
    this.nodes.push({ x, z, ...extra });
    this.touching.push([]);
    this.byPlace.set(key, this.nodes.length - 1);
    return this.nodes.length - 1;
  }

  edge(a, b, kind, extra = {}) {
    if (a === b) return;
    const p = this.nodes[a];
    const q = this.nodes[b];
    const surface = { lane: 'lane', tape: 'tape', path: 'path', lining: 'lining' }[kind] ?? 'grass';
    const e = { a, b, kind, length: Math.hypot(q.x - p.x, q.z - p.z), ...extra };
    e.cart = extra.seconds ?? secondsAlong(p.x, p.z, q.x, q.z, surface, 'cart');
    e.foot = extra.seconds ?? secondsAlong(p.x, p.z, q.x, q.z, surface, 'foot');
    this.edges.push(e);
    this.touching[a].push(e);
    this.touching[b].push(e);
  }

  layRoad(road) {
    let before = -1;
    for (const p of piecesOf(road, 130)) {
      const a = before < 0 ? this.node(p.ax, p.az) : before;
      const b = this.node(p.bx, p.bz);
      this.edge(a, b, road.kind, { road: road.id });
      before = b;
    }
  }

  layZipFloor(zip) {
    let before = -1;
    const stops = Math.max(2, Math.round(zip.length / ZIP_STOP));
    for (let n = 0; n <= stops; n += 1) {
      const s = (zip.length * n) / stops;
      const p = placeAlongZip(zip, s);
      const floor = this.node(p.x, p.z, { floor: zip.id, s });
      if (before >= 0) this.edge(before, floor, 'lining', { zip: zip.id });
      before = floor;
      for (const side of [-1, 1]) {
        const lip = this.node(p.x - p.tz * side * 38, p.z + p.tx * side * 38, { lipOf: zip.id, s });
        this.edge(floor, lip, 'wall', { zip: zip.id, s, seconds: n === 0 ? 4 : (DROP_IN_SECONDS + WINCH_OUT_SECONDS) / 2 });
      }
    }
  }

  /** Straight ways over the turf from each place to its nearest neighbours. */
  crossTheGrass() {
    const ground = this.nodes.map((n, i) => i).filter((i) => !this.nodes[i].floor);
    for (const i of ground) {
      const p = this.nodes[i];
      const near = ground.filter((j) => j !== i).map((j) => [Math.hypot(this.nodes[j].x - p.x, this.nodes[j].z - p.z), j]).sort((m, n) => m[0] - n[0]);
      let laid = 0;
      for (const [d, j] of near) {
        if (d > 460 || laid >= 9) break;
        if (this.touching[i].some((e) => e.a === j || e.b === j)) { laid += 1; continue; }
        const q = this.nodes[j];
        if (dryWalk(p.x, p.z, q.x, q.z)) { this.edge(i, j, 'grass'); laid += 1; }
      }
    }
  }

  /** Adds a path that somebody has just noticed. */
  addNoticedPath(x, z, landmark) {
    const a = this.node(x, z);
    const b = this.node(landmark.stop[0], landmark.stop[1]);
    if (!this.touching[a].some((e) => e.kind === 'path' && (e.a === b || e.b === b))) this.edge(a, b, 'path');
    this.tieIn(a);
  }

  tieIn(i, reach = 420, most = 7) {
    const p = this.nodes[i];
    const near = this.nodes.map((q, j) => [Math.hypot(q.x - p.x, q.z - p.z), j]).filter(([d, j]) => j !== i && d < reach && !this.nodes[j].floor).sort((m, n) => m[0] - n[0]);
    let laid = 0;
    for (const [, j] of near) {
      if (laid >= most) break;
      if (dryWalk(p.x, p.z, this.nodes[j].x, this.nodes[j].z)) { this.edge(i, j, 'grass'); laid += 1; }
    }
    return laid;
  }

  nearestPlace(x, z) {
    let best = 0;
    for (let j = 0; j < this.groundCount; j += 1) if (Math.hypot(this.nodes[j].x - x, this.nodes[j].z - z) < Math.hypot(this.nodes[best].x - x, this.nodes[best].z - z)) best = j;
    return best;
  }

  /** Lets a route begin or end anywhere: joins a loose place to the web, runs the work, then unpicks it. */
  withVisitor(x, z, work) {
    const existing = this.byPlace.get(`${Math.round(x)},${Math.round(z)},`);
    if (existing !== undefined) return work(existing);
    const nodes = this.nodes.length;
    const edges = this.edges.length;
    const i = this.node(x, z, { visitor: true });
    let onRoad = null;
    for (const road of ROADS) {
      const near = nearestOnLine(road.line, x, z);
      if (near.away < 260 && (!onRoad || near.away < onRoad.away)) onRoad = { ...near, road };
    }
    let tied = this.tieIn(i) || this.tieIn(i, 900, 4);
    if (onRoad && onRoad.away > 2 && dryWalk(x, z, onRoad.x, onRoad.z)) {
      const j = this.node(onRoad.x, onRoad.z, { visitor: true });
      this.edge(i, j, 'grass');
      const ends = this.edges.slice(0, edges).filter((e) => e.road === onRoad.road.id)
        .map((e) => ({ e, gap: nearestOnLine([[this.nodes[e.a].x, this.nodes[e.a].z], [this.nodes[e.b].x, this.nodes[e.b].z]], onRoad.x, onRoad.z).away }))
        .sort((m, n) => m.gap - n.gap)[0].e;
      this.edge(j, ends.a, onRoad.road.kind, { road: onRoad.road.id });
      this.edge(j, ends.b, onRoad.road.kind, { road: onRoad.road.id });
      tied += 1;
    }
    // Out over the sea there is nothing to stand on, so the journey is reckoned from the nearest dry place.
    const result = work(tied ? i : this.nearestPlace(x, z));
    for (const e of this.edges.splice(edges)) {
      for (const end of [e.a, e.b]) this.touching[end] = this.touching[end].filter((k) => k !== e);
    }
    for (const gone of this.nodes.splice(nodes)) this.byPlace.delete(`${Math.round(gone.x)},${Math.round(gone.z)},${gone.floor ?? ''}`);
    this.touching.length = nodes;
    return result;
  }
}

/** Seconds that one edge takes with the coat as it is now, or Infinity when it cannot be used. */
export function secondsNow(graph, edge, state, { by = 'cart', lining = true, climbing = false, only = null } = {}) {
  if (only && !only(graph, edge, state)) return Infinity;
  const { coat } = state;
  if (edge.kind === 'lining' || edge.kind === 'wall') {
    if (!lining) return Infinity;
    const a = graph.nodes[edge.a];
    const b = graph.nodes[edge.b];
    const from = edge.kind === 'wall' ? edge.s : Math.min(a.s, b.s);
    const to = edge.kind === 'wall' ? edge.s : Math.max(a.s, b.s);
    if (coat.openMetres[edge.zip] < Math.max(to, 45) || (from > 0 && howOpen(coat.openMetres[edge.zip], from) < 0.3)) return Infinity;
    return edge[by] * (state.mist && edge.kind === 'lining' ? 1.6 : 1);
  }
  if (edge.road && state.shutRoads.includes(edge.road)) return Infinity;
  let seconds = edge[by];
  const p = graph.nodes[edge.a];
  const q = graph.nodes[edge.b];
  if (openZipBetween(coat, p.x, p.z, q.x, q.z, edge.road)) {
    if (!climbing) return Infinity;
    seconds += DROP_IN_SECONDS + WINCH_OUT_SECONDS;
  }
  if (edge.road && state.holes.some((h) => !h.sewn && h.road === edge.road && nearestOnLine([[p.x, p.z], [q.x, q.z]], h.x, h.z).away < 10)) seconds += HOLE_SECONDS;
  return seconds;
}

/** Shortest times from one place to every other. `cache` keeps edge costs between searches of one state. */
export function timesFrom(graph, start, state, options, cache = new Map()) {
  const best = new Float64Array(graph.nodes.length).fill(Infinity);
  const cameBy = new Array(graph.nodes.length).fill(null);
  const settled = new Uint8Array(graph.nodes.length);
  const heap = [[0, start]];
  best[start] = 0;
  const push = (item) => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= heap[i][0]) break;
      [heap[up], heap[i]] = [heap[i], heap[up]];
      i = up;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let low = i;
        if (l < heap.length && heap[l][0] < heap[low][0]) low = l;
        if (r < heap.length && heap[r][0] < heap[low][0]) low = r;
        if (low === i) break;
        [heap[low], heap[i]] = [heap[i], heap[low]];
        i = low;
      }
    }
    return top;
  };
  while (heap.length) {
    const [so, at] = pop();
    if (settled[at]) continue;
    settled[at] = 1;
    for (const e of graph.touching[at]) {
      const next = e.a === at ? e.b : e.a;
      if (settled[next]) continue;
      if (!cache.has(e)) cache.set(e, secondsNow(graph, e, state, options));
      const total = so + cache.get(e);
      if (total < best[next]) {
        best[next] = total;
        cameBy[next] = { edge: e, from: at };
        push([total, next]);
      }
    }
  }
  return { best, cameBy };
}

/** Reads a search backwards into the legs of a journey. */
export function legsTo(graph, search, goal) {
  const legs = [];
  let at = goal;
  while (search.cameBy[at]) {
    const { edge, from } = search.cameBy[at];
    const p = graph.nodes[from];
    const q = graph.nodes[at];
    legs.unshift({ kind: edge.kind, road: edge.road, zip: edge.zip, ax: p.x, az: p.z, bx: q.x, bz: q.z });
    at = from;
  }
  return legs;
}

/** Where on the ground a Pull is waiting: beside the seam, just ahead of the teeth it has opened. */
export function besideThePull(zip, openMetres) {
  const p = placeAlongZip(zip, Math.min(zip.length, openMetres + SECTION * 2));
  return { x: p.x - p.tz * 6, z: p.z + p.tx * 6 };
}

export { nearestZip };
