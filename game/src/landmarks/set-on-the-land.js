// Sets a landmark on the land: finds its ground, turns it to face the right way, and registers the solid
// parts in the same local measurements that the model is built in.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { Workbench } from '../look/build-shapes.js';
import { addBlock, addPost } from '../play/solid-things.js';
import { landmarkById } from './24-landmarks.js';

/** `build(bench, solid, group)` models it. It may return a function to be called every frame. */
export function setOnTheLand(id, { turn = 0, dx = 0, dz = 0, y } = {}, build) {
  const l = landmarkById(id);
  const x = l.x + dx;
  const z = l.z + dz;
  const base = y ?? closedLandHeight(x, z);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const place = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const solid = {
    post: (lx, lz, r, from, to) => addPost(...place(lx, lz), r, base + from, base + to),
    block: (lx, lz, halfX, halfZ, from, to, extra = 0) => addBlock(...place(lx, lz), halfX, halfZ, turn + extra, base + from, base + to),
    /** A round hill of thin steps, low enough to walk up. */
    dome: (lx, lz, r, tall, from = 0) => {
      for (let y = 0; y < tall; y += 0.62) addPost(...place(lx, lz), r * Math.sqrt(Math.max(0, 1 - (y / tall) ** 2)), base + from - 6, base + from + y);
    },
    ground: (lx, lz) => closedLandHeight(...place(lx, lz)) - base,
    place,
    base,
  };
  const bench = new Workbench();
  const group = new THREE.Group();
  const update = build(bench, solid, group);
  group.add(bench.finish());
  group.position.set(x, base, z);
  group.rotation.y = turn;
  group.name = l.name;
  return { id, group, update };
}

/** A small house: plastered walls, a steep roof, a door, lit windows and a chimney. */
export function cottage(bench, x, y, z, turn, { wide = 6, deep = 5, tall = 3.4, wall = '#efe2c6', roof = '#a8683a', chimney = true } = {}) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const turned = [0, turn, 0];
  bench.box(wide, tall + 1.2, deep, wall, { at: at(0, tall / 2 - 0.6, 0), turned });
  const gable = new THREE.Shape();
  gable.moveTo(-deep / 2 - 0.45, 0);
  gable.lineTo(deep / 2 + 0.45, 0);
  gable.lineTo(0, deep * 0.72);
  gable.closePath();
  bench.slab(gable, wide + 0.9, roof, { at: at(0, tall, 0), turned: [0, turn + Math.PI / 2, 0] });
  if (chimney) bench.box(0.8, 2.6, 0.8, '#b89d7a', { at: at(wide * 0.28, tall + deep * 0.62, deep * 0.12), turned });
  bench.box(1.1, 2.1, 0.16, '#4c6b74', { at: at(-wide * 0.12, 1.05, deep / 2 + 0.03), turned });
  for (const wx of [-wide * 0.36, wide * 0.22]) bench.box(0.95, 1.05, 0.14, '#ffdf9a', { at: at(wx, 2.05, deep / 2 + 0.04), turned, finish: 'glow' });
  bench.box(0.14, 1, 1, '#ffdf9a', { at: at(wide / 2 + 0.03, 2.05, 0), turned, finish: 'glow' });
}
