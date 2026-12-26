// What a joined country looks like: planks over every gap that is sewn open, bunting above them, stalls and a maypole
// on the green of every joined town. A town that is cut off has a bare pole, and shutters.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { FINISHES, Workbench } from '../look/build-shapes.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { CROSSINGS, DECK, deckRise } from '../zips/plank-bridges-where-roads-were-cut.js';
import { TOWNS } from './8-towns-one-in-each-region.js';
import { largerFrom } from './carters-on-the-roads.js';

const FLAG_COLOURS = ['#f5c22e', '#fff7e6', '#2f6fb5', '#3f9a5a', '#f08a3c'];
const STRIPES = ['#2f6fb5', '#3f9a5a', '#f08a3c', '#f5c22e', '#7a5aa8'];

/** A string of three-cornered flags between two places in the air, sagging a little in the middle. */
export function hangBunting(b, from, to, { sag = 1.6, tall = 1.7, every = 2.1 } = {}) {
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.rope([0, 0.25, 0.5, 0.75, 1].map(at), 0.07, '#f1e8d6', { sides: 4, steps: 10 });
  const turn = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  const n = Math.max(2, Math.floor(length / every));
  for (let k = 0; k < n; k += 1) {
    const [x, y, z] = at((k + 0.5) / n);
    // A cone with three sides and no depth: a flag that can be seen from both faces.
    b.post(0.62, 0.02, tall, FLAG_COLOURS[k % FLAG_COLOURS.length], { at: [x, y - tall / 2, z], turned: [0, turn, 0], size: [1.15, 1, 0.12], sides: 4 });
  }
}

/** Planks, rails, trestles and bunting for one crossing, laid along the road that it carries. */
function buildABridge(c) {
  const b = new Workbench();
  const half = DECK.halfWidth[c.kind];
  const span = c.points.filter((p) => Math.abs(p.across) <= DECK.halfLength + 2);
  let walked = 0;
  let post = 0;
  const heads = { left: [], right: [] };
  for (let n = 1; n < span.length; n += 1) {
    const p = span[n - 1];
    const q = span[n];
    const length = Math.hypot(q.x - p.x, q.z - p.z);
    const turn = Math.atan2(q.x - p.x, q.z - p.z);
    const [sx, sz] = [(q.z - p.z) / length, -(q.x - p.x) / length];
    const boards = Math.max(1, Math.round(length / 1.5));
    for (let k = 0; k < boards; k += 1) {
      const t = (k + 0.5) / boards;
      const x = p.x + (q.x - p.x) * t;
      const z = p.z + (q.z - p.z) * t;
      const across = p.across + (q.across - p.across) * t;
      if (Math.abs(across) > DECK.halfLength) continue;
      const y = closedLandHeight(x, z) + deckRise(across);
      const board = Math.round((walked + length * t) / 1.5);
      b.box(half * 2 + (board % 3) * 0.24, 0.3, (length / boards) * 0.9, ['#c89a62', '#b98850', '#d6ac74'][board % 3], { at: [x, y - 0.16, z], turned: [0, turn, 0] });
      if (board % 4 === 0) {
        post += 1;
        for (const [side, list] of [[-1, heads.left], [1, heads.right]]) {
          const [px, pz] = [x + sx * side * (half + 0.2), z + sz * side * (half + 0.2)];
          b.box(0.3, 1.5, 0.3, '#8a5a34', { at: [px, y + 0.6, pz], turned: [0, turn, 0] });
          list.push([px, y + 1.3, pz]);
        }
        // Trestles down to the Lining, wherever there is any depth under the boards.
        if (Math.abs(across) < 20) {
          for (const side of [-1, 1]) b.box(0.55, 26, 0.55, '#8a5a34', { at: [x + sx * side * (half - 0.7), y - 13.2, z + sz * side * (half - 0.7)], turned: [side * 0.02, turn, 0] });
          b.box(half * 2 - 1, 0.45, 0.4, '#7a4c2a', { at: [x, y - 9, z], turned: [0, turn, 0] });
        }
      }
    }
    walked += length;
  }
  for (const list of [heads.left, heads.right]) {
    if (list.length < 2) continue;
    b.rope(list, 0.13, '#e6d2a8', { sides: 5, steps: list.length * 2 });
    // A pole at each end of each side, and bunting from pole to pole.
    const [first, last] = [list[0], list.at(-1)];
    for (const p of [first, last]) {
      b.post(0.16, 0.24, 8.6, '#fff7e6', { at: [p[0], p[1] + 2.8, p[2]], sides: 8 });
      b.ball(0.5, 'brass', { at: [p[0], p[1] + 7.3, p[2]], finish: 'brass', sides: 8 });
      b.ball(0.42, '#ffd88a', { at: [p[0], p[1] + 5.4, p[2]], finish: 'glow', sides: 8 });
    }
    hangBunting(b, [first[0], first[1] + 6.6, first[2]], [last[0], last[1] + 6.6, last[2]]);
  }
  return b.finish({ name: `bridge on ${c.name}` });
}

/** The maypole, its bunting and five stalls. All of it is taken in again when the town is cut off. */
function buildTheGreen(town) {
  const [cx, cz] = town.green;
  const y = closedLandHeight(cx, cz);
  const bare = new Workbench();
  bare.post(0.24, 0.46, 19, '#e6d2a8', { at: [cx, y + 9, cz], sides: 10 });
  bare.ball(0.95, 'brass', { at: [cx, y + 19, cz], finish: 'brass', sides: 12 });
  const gay = new Workbench();
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const [px, pz] = [cx + Math.sin(a) * 19, cz + Math.cos(a) * 19];
    const py = closedLandHeight(px, pz);
    if (py < 0.6) continue;
    gay.post(0.14, 0.2, 5.4, '#fff7e6', { at: [px, py + 2.6, pz], sides: 6 });
    gay.ball(0.44, '#ffd88a', { at: [px, py + 5.5, pz], finish: 'glow', sides: 8 });
    hangBunting(gay, [cx, y + 18.4, cz], [px, py + 5.2, pz], { sag: 2.4, tall: 2.2, every: 2.6 });
  }
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 + 0.5;
    const [sx, sz] = [cx + Math.sin(a) * 11, cz + Math.cos(a) * 11];
    const sy = closedLandHeight(sx, sz);
    if (sy < 0.6) continue;
    const place = (x, h, z) => [sx + Math.cos(a) * x + Math.sin(a) * z, sy + h, sz - Math.sin(a) * x + Math.cos(a) * z];
    for (const [px, pz] of [[-2, -1.3], [2, -1.3], [-2, 1.3], [2, 1.3]]) gay.box(0.2, 3.4, 0.2, '#8a5a34', { at: place(px, 1.7, pz), turned: [0, a, 0] });
    gay.box(4.2, 0.24, 2, '#c89a62', { at: place(0, 1.2, 0), turned: [0, a, 0] });
    for (let n = 0; n < 6; n += 1) gay.box(0.82, 0.16, 3.7, n % 2 ? '#fff7e6' : STRIPES[k], { at: place(-2.05 + n * 0.82, 3.5, 0.2), turned: [0.2, a, 0, 'YXZ'] });
    for (let n = 0; n < 6; n += 1) gay.ball(0.27, ['#e8b04a', '#7fae4a', '#f08a3c'][(n + k) % 3], { at: place(-1.5 + (n % 3) * 1.4, 1.55, n < 3 ? -0.4 : 0.4), sides: 7 });
    gay.ball(0.26, '#ffd88a', { at: place(0, 2.7, 1.4), finish: 'glow', sides: 8 });
  }
  return { town, bare: bare.finish(), gay: gay.finish() };
}

/** True where a fastened button already carries this road, so that planks would only get in its way. */
const strappedOver = (coat, c) => c.zip === 'long' && BUTTONS.some((b) => coat.buttons[b.id] && Math.abs(b.s - c.s) < 24);

/** Which towns have their lamps lit, for the shader that draws every window: x, z and 1 for lit, 0 for dark. */
const lampsLit = { value: TOWNS.map((t) => new THREE.Vector3(t.stop[0], t.stop[1], 1)) };
FINISHES.glow.onBeforeCompile = (shader) => {
  shader.uniforms.lampsLit = lampsLit;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vStands;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n vStands = (modelMatrix * vec4(transformed, 1.0)).xz;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vStands; uniform vec3 lampsLit[${TOWNS.length}];`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      for (int n = 0; n < ${TOWNS.length}; n++) if (lampsLit[n].z < 0.5 && distance(lampsLit[n].xy, vStands) < 150.0) { totalEmissiveRadiance *= 0.02; diffuseColor.rgb *= 0.35; }`);
};

export class BuntingAndBridges {
  constructor(scene) {
    this.scene = scene;
    this.bridges = CROSSINGS.map((c) => ({ c, model: null }));
    this.greens = TOWNS.map(buildTheGreen);
    for (const { bare, gay } of this.greens) scene.add(bare, gay);
    this.word = '';
  }

  /** Like the carts, a green is drawn larger from far off, so that a joined town can be told from the air. */
  show(state, eye) {
    for (const { town, bare, gay } of this.greens) {
      const [x, z] = town.green;
      const size = Math.max(1, largerFrom(Math.hypot(x - eye.x, z - eye.z) - 350, 5));
      if (size === gay.scale.x) continue;
      for (const thing of [bare, gay]) {
        thing.scale.setScalar(size);
        thing.position.set(x * (1 - size), closedLandHeight(x, z) * (1 - size), z * (1 - size));
      }
    }
    const word = `${state.coat.bridged.join()}|${state.joined.join()}|${Object.values(state.coat.buttons).map(Number).join('')}`;
    if (word === this.word) return;
    this.word = word;
    for (const one of this.bridges) {
      const laid = state.coat.bridged.includes(one.c.zip) && !strappedOver(state.coat, one.c);
      if (laid && !one.model) this.scene.add(one.model = buildABridge(one.c));
      if (one.model) one.model.visible = laid;
    }
    this.greens.forEach(({ town, gay }, n) => {
      gay.visible = state.joined.includes(town.id);
      lampsLit.value[n].z = gay.visible ? 1 : 0;
    });
  }
}
