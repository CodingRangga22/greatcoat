// Traffic. Carts go to and fro between the Toll and every town that is joined, by the very way that the planner found
// for them: over the straps, over the planks, along the red Lining. Where a lane is cut, or is just about to be, a
// carter pulls up short of the gap, stands on his seat and says so.
import * as THREE from 'three';
import { FINISHES, Workbench, mergeParts } from '../look/build-shapes.js';
import { howOpen, groundHeight } from '../zips/unzip-the-land-to-get-through.js';
import { CROSSINGS, planksCarry } from '../zips/plank-bridges-where-roads-were-cut.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { makePerson } from '../errands/people-of-the-country.js';

const AT_MOST = 150;
const TROT = 7.5;
const FROM_CART_TO_CART = 210;
/** He stops this far from the seam, when the Pull is this near to cutting his lane. */
const PULLS_UP = 56;
const SEES_IT_COMING = 330;
const KEEPS_LEFT = 1.7;
/** From further off a cart is drawn a little larger than it is, or nobody would ever see that the roads are used. */
export const largerFrom = (away, most = 4.6) => Math.min(most, 1 + Math.max(0, away - 50) / 130);
const HOODS = ['#fff7e6', '#f5c22e', '#2f6fb5', '#3f9a5a', '#f08a3c'];

/** A two-wheeled cart, a hood on hoops, a pony and a carter: one shape, facing along z. */
function cartShape(standing) {
  const b = new Workbench();
  b.box(1.7, 0.7, 2.8, '#9a6238', { at: [0, 1.05, -0.6] });
  for (const s of [-1, 1]) {
    b.ring(0.62, 0.1, '#5b3d28', { at: [s * 0.98, 0.7, -0.6], turned: [0, Math.PI / 2, 0], sides: 14 });
    for (let k = 0; k < 3; k += 1) b.box(0.06, 1.2, 0.09, '#8a5a34', { at: [s * 0.98, 0.7, -0.6], turned: [(k * Math.PI) / 3, 0, 0] });
    b.box(0.1, 0.1, 2.6, '#8a5a34', { at: [s * 0.5, 1.05, 1.6] });
  }
  b.post(0.95, 0.95, 2.3, '#ffffff', { at: [0, 1.75, -0.85], turned: [Math.PI / 2, 0, 0], sides: 14 });
  // The pony.
  b.ball(0.5, '#8a5a34', { at: [0, 1.15, 2.4], size: [0.86, 0.95, 1.7], sides: 12 });
  b.ball(0.27, '#8a5a34', { at: [0, 1.75, 3.35], size: [0.8, 1, 1.5], sides: 10 });
  b.box(0.24, 0.8, 0.3, '#6b4327', { at: [0, 1.6, 2.95], turned: [0.6, 0, 0] });
  for (const [x, z] of [[-0.25, 1.9], [0.25, 1.9], [-0.25, 2.95], [0.25, 2.95]]) b.post(0.09, 0.07, 0.9, '#6b4327', { at: [x, 0.45, z], sides: 6 });
  const parts = b.piles.matt;
  const who = makePerson({ coat: '#3f7f86', hat: 'flat', hatColour: '#6b4a33', wide: 1, tall: 1 });
  if (standing) for (const arm of who.userData.arms) arm.rotation.x = -2.7;
  who.position.set(0, standing ? 1.4 : 1, 0.55);
  who.updateMatrixWorld(true);
  who.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return mergeParts(parts);
}

/** A way as places with the metres gone by at each, so that a cart can be put anywhere along it. */
function measured(legs) {
  const places = [];
  let gone = 0;
  for (const l of legs) {
    places.push({ x: l.ax, z: l.az, gone, under: l.kind === 'lining' });
    gone += Math.hypot(l.bx - l.ax, l.bz - l.az);
  }
  if (legs.length) places.push({ x: legs.at(-1).bx, z: legs.at(-1).bz, gone, under: false });
  return { places, length: gone };
}

function placeOn(way, gone) {
  let i = 1;
  while (i < way.places.length - 1 && way.places[i].gone < gone) i += 1;
  const a = way.places[i - 1];
  const b = way.places[i];
  const t = Math.min(1, Math.max(0, (gone - a.gone) / (b.gone - a.gone || 1)));
  const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / length, dz: (b.z - a.z) / length, under: a.under };
}

/** Lanes that no longer go over, or will not in a moment: where, how open, and how far off the Pull still is. */
export function lanesCutOrAboutToBe(state, ride) {
  return CROSSINGS.map((c) => {
    const { coat } = state;
    if (coat.sewn[c.zip] === 'shut' || planksCarry(coat, c.road, c.zip)) return null;
    if (c.zip === 'long' && BUTTONS.some((b) => coat.buttons[b.id] && Math.abs(b.s - c.s) < 24)) return null;
    const cut = howOpen(coat.openMetres[c.zip], c.s) > 0.05;
    const metres = c.s - coat.openMetres[c.zip];
    const soon = !cut && ride.zip === c.zip && ride.speed > 3 && metres > 0 && metres < SEES_IT_COMING;
    return cut || soon ? { c, cut, metres, seconds: soon ? metres / ride.speed : 0 } : null;
  }).filter(Boolean);
}

export class CartersOnTheRoads {
  constructor(scene) {
    const make = (standing, count) => {
      const mesh = new THREE.InstancedMesh(cartShape(standing), FINISHES.matt, count);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const white = new THREE.Color(1, 1, 1);
      for (let n = 0; n < count; n += 1) mesh.setColorAt(n, white);
      scene.add(mesh);
      return mesh;
    };
    this.trotting = make(false, AT_MOST);
    this.waiting = make(true, CROSSINGS.length);
    this.ways = [];
    this.carters = null;
    this.seat = new THREE.Object3D();
    this.colour = new THREE.Color();
  }

  put(mesh, n, x, y, z, dx, dz, size, hood) {
    this.seat.position.set(x, y, z);
    this.seat.rotation.set(0, Math.atan2(dx, dz), 0);
    this.seat.scale.setScalar(size);
    this.seat.updateMatrix();
    mesh.setMatrixAt(n, this.seat.matrix);
    mesh.setColorAt(n, this.colour.set(hood).lerp(new THREE.Color(1, 1, 1), 0.35));
  }

  update(game, clock, eye, night) {
    const { state, plan, ride } = game;
    if (plan.towns.carters !== this.carters) {
      this.carters = plan.towns.carters;
      this.ways = Object.values(this.carters).map(measured).filter((w) => w.length > 60);
    }
    const m = state.mender;
    let n = 0;
    for (const [k, way] of this.ways.entries()) {
      const count = Math.max(2, Math.round(way.length / FROM_CART_TO_CART));
      for (let i = 0; i < count && n < AT_MOST; i += 1) {
        // There and back again. Fewer of them are out after dark.
        if (night > 0.5 && i % 2) continue;
        const round = (clock * TROT + (i * way.length * 2) / count + k * 57) % (way.length * 2);
        const out = round < way.length;
        const p = placeOn(way, out ? round : way.length * 2 - round);
        const [dx, dz] = out ? [p.dx, p.dz] : [-p.dx, -p.dz];
        const away = Math.hypot(p.x - eye.x, p.z - eye.z, eye.y);
        const size = largerFrom(away);
        // Room is made for anybody coming the other way, and more of it for a Reel.
        const passing = Math.hypot(p.x - m.x, p.z - m.z) < 9 ? 4.4 : KEEPS_LEFT * Math.min(2.4, size);
        const [x, z] = [p.x + dz * passing, p.z - dx * passing];
        this.put(this.trotting, n, x, groundHeight(state.coat, x, z, p.under ? -30 : Infinity) + Math.abs(Math.sin(clock * 9 + i)) * 0.05, z, dx, dz, size, HOODS[(i + k) % HOODS.length]);
        n += 1;
      }
    }
    this.finish(this.trotting, n);

    let w = 0;
    for (const { c } of lanesCutOrAboutToBe(state, ride)) {
      // On the side that he was coming from: the eastern one, as every carter sets out from the Toll.
      const side = c.points[0].x > c.points.at(-1).x ? 1 : -1;
      const line = side > 0 ? c.points : [...c.points].reverse();
      const from = line[0];
      const to = line[1];
      const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
      const [dx, dz] = [(to.x - from.x) / length, (to.z - from.z) / length];
      const back = PULLS_UP - Math.abs(from.across);
      const [x, z] = [from.x - dx * back, from.z - dz * back];
      this.put(this.waiting, w, x, groundHeight(state.coat, x, z) + Math.abs(Math.sin(clock * 5 + w)) * 0.06, z, dx, dz, largerFrom(Math.hypot(x - eye.x, z - eye.z, eye.y)), HOODS[w % HOODS.length]);
      w += 1;
    }
    this.finish(this.waiting, w);
  }

  finish(mesh, count) {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
}
