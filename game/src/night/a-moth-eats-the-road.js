// The other cost of an open zip at night: a moth eats a hole in a road near the opening. A hole wrecks a
// cart's speed, and the planner counts it, until somebody stitches it. A hemmed edge is no good to a moth.
import * as THREE from 'three';
import { ZIPS, nearestZip } from '../zips/12-zips.js';
import { ROADS, roadSwallowedAt } from '../routes/roads-cut-by-open-zips.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { seededDice } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';

const NEAR = 118;
const AT_MOST = 6;

/** Picks a stretch of road near an open zip and eats it. Returns the new hole, or null. */
export function aMothEatsTheRoad(state) {
  const open = ZIPS.filter((z) => state.coat.openMetres[z.id] > 80 && !state.coat.sewn[z.id]);
  if (!open.length || state.holes.filter((h) => !h.sewn).length >= AT_MOST) return null;
  const dice = seededDice(state.seed * 1009 + state.day * 31 + state.holes.length * 7);
  const tasty = [];
  for (const road of ROADS) {
    for (let n = 3; n < road.walk.length - 3; n += 3) {
      const [x, z] = road.walk[n];
      const near = nearestZip(x, z);
      const zip = near && open.find((o) => o.id === near.zip.id);
      if (!zip || near.s < 0 || near.s > state.coat.openMetres[zip.id] || Math.abs(near.across) < 44 || Math.abs(near.across) > NEAR) continue;
      if (roadSwallowedAt(state.coat, x, z) || state.holes.some((h) => !h.sewn && Math.hypot(h.x - x, h.z - z) < 60)) continue;
      tasty.push({ road: road.id, x, z });
    }
  }
  if (!tasty.length) return null;
  const hole = { ...tasty[Math.floor(dice() * tasty.length)], sewn: false, errand: null };
  state.holes.push(hole);
  return hole;
}

/** The unsewn hole within reach of a needle. */
export function holeInReach(state, x, z) {
  return state.holes.find((h) => !h.sewn && Math.hypot(h.x - x, h.z - z) < 7) ?? null;
}

/** Holes as they look: a gnawed edge round dark weave, or a red darn once they are mended. */
export class HolesInTheRoad {
  constructor(scene) {
    this.scene = scene;
    this.shown = '';
    this.group = new THREE.Group();
    scene.add(this.group);
  }

  show(holes) {
    const word = holes.map((h) => `${Math.round(h.x)}${h.sewn}`).join();
    if (word === this.shown) return;
    this.shown = word;
    this.group.traverse((o) => o.geometry?.dispose());
    this.group.clear();
    if (!holes.length) return;
    const b = new Workbench();
    for (const h of holes) {
      const y = closedLandHeight(h.x, h.z);
      if (h.sewn) {
        for (let n = -3; n <= 3; n += 1) {
          b.box(7.4 - Math.abs(n) * 0.7, 0.16, 0.36, 'satin', { at: [h.x, y + 0.24, h.z + n * 0.95] });
          b.box(0.36, 0.16, 7.4 - Math.abs(n) * 0.7, '#d9574f', { at: [h.x + n * 0.95, y + 0.27, h.z] });
        }
        continue;
      }
      b.post(3.9, 3.9, 0.14, '#2a1c14', { at: [h.x, y + 0.16, h.z], sides: 22 });
      b.post(2.7, 2.7, 0.14, '#120b08', { at: [h.x, y + 0.2, h.z], sides: 18 });
      for (let n = 0; n < 22; n += 1) {
        const a = (n / 22) * Math.PI * 2;
        const r = 4 + Math.sin(n * 2.7) * 0.35;
        b.rope([[h.x + Math.cos(a) * r, y + 0.1, h.z + Math.sin(a) * r], [h.x + Math.cos(a) * r * 0.9, y + 0.6 + (n % 3) * 0.2, h.z + Math.sin(a) * r * 0.9], [h.x + Math.cos(a + 0.12) * r * 0.72, y + 0.42, h.z + Math.sin(a + 0.12) * r * 0.72]], 0.17, ['#b99a6b', '#8a6a45', '#e6d9bd'][n % 3], { sides: 5, steps: 5 });
      }
    }
    this.group.add(b.finish());
  }
}
