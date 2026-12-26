// What an errand puts into the world: the thing to be found, the parcel in the basket, and the animal that
// trots behind you all the way home.
import * as THREE from 'three';
import { settle, turnTowards } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';
import { standingHeight } from '../play/solid-things.js';
import { errandInHand } from './doing-an-errand.js';

const FOUR_LEGS = (b, colour, wide, long, high) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.post(0.08, 0.07, high, colour, { at: [x * wide, high / 2, z * long], sides: 6 });
};

const ANIMALS = {
  goat(b) {
    b.ball(0.5, '#f2eadb', { at: [0, 1, 0], size: [0.8, 0.8, 1.4] });
    b.ball(0.26, '#e4d8c2', { at: [0, 1.62, 0.82], size: [0.85, 0.9, 1.3] });
    b.rope([[0, 1.2, 0.5], [0, 1.6, 0.72]], 0.17, '#f2eadb');
    for (const s of [-1, 1]) b.rope([[s * 0.1, 1.82, 0.74], [s * 0.2, 2.14, 0.6], [s * 0.28, 2.2, 0.34]], 0.05, '#8a7a5c', { sides: 5 });
    b.post(0.08, 0.01, 0.34, '#d8ccb4', { at: [0, 1.3, 1.02], sides: 6 });
    FOUR_LEGS(b, '#cfc2a8', 0.24, 0.46, 0.72);
  },
  lamb(b) {
    for (const [x, y, z, r] of [[0, 0.7, 0, 0.42], [0, 0.78, 0.3, 0.34], [0, 0.76, -0.28, 0.35]]) b.ball(r, '#fbf4e4', { at: [x, y, z], sides: 9 });
    b.ball(0.2, '#4a4038', { at: [0, 1.02, 0.66], size: [0.85, 1, 1.25] });
    FOUR_LEGS(b, '#4a4038', 0.18, 0.26, 0.46);
  },
  owl(b) {
    b.ball(0.42, '#a3835a', { at: [0, 0.62, 0], size: [0.9, 1.25, 0.85] });
    b.ball(0.33, '#b99a6b', { at: [0, 1.2, 0.03], size: [1.15, 0.85, 0.95] });
    for (const s of [-1, 1]) {
      b.ball(0.13, '#fff3d0', { at: [s * 0.14, 1.24, 0.27], size: [1, 1, 0.4], sides: 12 });
      b.ball(0.06, 'ink', { at: [s * 0.14, 1.24, 0.33], sides: 8 });
      b.ball(0.3, '#8a6a45', { at: [s * 0.36, 0.7, -0.04], size: [0.35, 1.2, 0.9] });
    }
    b.post(0.05, 0.005, 0.12, 'tape', { at: [0, 1.15, 0.36], turned: [0.5, 0, 0], sides: 5 });
  },
  bees(b) {
    b.turned([[0, 0], [0.52, 0.02], [0.58, 0.3], [0.46, 0.7], [0.2, 0.95], [0, 1]], '#e0b04a', { at: [0, 0.15, 0], sides: 20 });
    for (let n = 0; n < 4; n += 1) b.ring(0.57 - n * 0.075, 0.07, '#c8932f', { at: [0, 0.32 + n * 0.22, 0], turned: [Math.PI / 2, 0, 0], sides: 24 });
    b.ball(0.12, 'ink', { at: [0, 0.42, 0.5], size: [1, 1, 0.4] });
    for (let n = 0; n < 9; n += 1) b.ball(0.07, n % 2 ? 'ink' : 'tape', { at: [Math.cos(n * 2.4) * 0.95, 0.7 + (n % 4) * 0.28, Math.sin(n * 2.4) * 0.95], sides: 5 });
  },
  seal(b) {
    b.ball(0.5, '#7d8794', { at: [0, 0.5, -0.1], size: [0.85, 0.8, 1.7] });
    b.ball(0.32, '#8b95a1', { at: [0, 0.98, 0.66], size: [0.9, 0.95, 1.1] });
    b.rope([[0, 0.55, 0.4], [0, 0.95, 0.6]], 0.3, '#838d9a');
    for (const s of [-1, 1]) {
      b.ball(0.3, '#6a737f', { at: [s * 0.5, 0.18, 0.2], size: [1.2, 0.25, 0.6] });
      b.ball(0.05, 'ink', { at: [s * 0.13, 1.08, 0.95], sides: 6 });
    }
    b.ball(0.07, 'ink', { at: [0, 0.98, 1.02], sides: 6 });
    b.box(0.7, 0.06, 0.3, '#6a737f', { at: [0, 0.35, -1.05] });
  },
  pig(b) {
    b.ball(0.5, '#e8b49a', { at: [0, 0.78, 0], size: [0.9, 0.85, 1.35] });
    b.ball(0.32, '#ecbda4', { at: [0, 0.96, 0.7] });
    b.post(0.14, 0.15, 0.16, '#d8967a', { at: [0, 0.92, 1.03], turned: [Math.PI / 2, 0, 0], sides: 12 });
    for (const s of [-1, 1]) b.ball(0.12, '#d8967a', { at: [s * 0.2, 1.24, 0.68], size: [1, 1, 0.4] });
    b.rope([[0, 0.95, -0.62], [0.1, 1.05, -0.74], [0, 1.12, -0.7], [-0.08, 1.02, -0.8]], 0.035, '#d8967a', { sides: 5 });
    FOUR_LEGS(b, '#d8967a', 0.26, 0.4, 0.4);
  },
};

const LOST_THINGS = {
  teaspoon(b) { b.ball(0.9, 'silver', { at: [0, 0.35, 1.4], size: [0.8, 0.28, 1.1], finish: 'steel' }); b.rope([[0, 0.4, 0.6], [0, 0.7, -0.6], [0, 0.35, -2.2]], 0.12, 'silver', { finish: 'steel' }); },
  'winding key'(b) { b.post(0.14, 0.14, 1.7, 'brass', { at: [0, 0.9, 0], finish: 'brass' }); for (const s of [-1, 1]) b.ring(0.42, 0.13, 'brass', { at: [s * 0.42, 2, 0], finish: 'brass' }); },
  sequin(b) { b.post(1, 1, 0.08, '#7fc4b8', { at: [0, 0.9, 0], turned: [1.2, 0, 0.3], finish: 'steel', sides: 24 }); b.ring(0.2, 0.06, 'brass', { at: [0, 0.94, 0.02], turned: [-0.37, 0, 0.3], finish: 'brass' }); },
  petal(b) { b.ball(1.3, '#f3b72b', { at: [0, 0.5, 0], size: [0.6, 0.12, 1.3], turned: [0.3, 0.4, 0.2] }); },
  'lock number'(b) { b.box(1.5, 0.9, 0.1, 'brass', { at: [0, 0.75, 0], turned: [-0.3, 0.3, 0], finish: 'brass' }); for (let n = 0; n < 4; n += 1) b.box(0.14, 0.4, 0.05, 'ink', { at: [-0.45 + n * 0.3, 0.78, 0.09], turned: [-0.3, 0.3, 0] }); },
  cufflink(b) { b.ball(0.5, 'cobalt', { at: [0, 0.95, 0], size: [1, 0.35, 1], finish: 'gloss' }); b.ring(0.5, 0.1, 'brass', { at: [0, 0.92, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass' }); b.post(0.1, 0.1, 0.7, 'brass', { at: [0, 0.5, 0], finish: 'brass' }); b.box(0.8, 0.12, 0.2, 'brass', { at: [0, 0.15, 0], finish: 'brass' }); },
};

const pick = (book, load) => Object.keys(book).find((word) => load.includes(word));
const build = (make) => { const b = new Workbench(); make(b); return b.finish(); };

function parcel() {
  const b = new Workbench();
  b.box(0.62, 0.46, 0.56, '#d9b98a', { at: [0, 0.23, 0] });
  b.box(0.64, 0.48, 0.07, 'cobalt', { at: [0, 0.23, 0] });
  b.box(0.07, 0.48, 0.58, 'cobalt', { at: [0, 0.23, 0] });
  b.ball(0.1, 'cobalt', { at: [0, 0.5, 0], size: [1.6, 0.7, 1] });
  return b.finish();
}

export class ThingsCarried {
  constructor(scene, reelBody) {
    this.scene = scene;
    this.parcel = parcel();
    this.parcel.position.set(0.45, 2.1, -1.75);
    reelBody.add(this.parcel);
    this.shown = null;
    this.animal = null;
    this.trail = { x: 0, z: 0, facing: 0 };
  }

  /** Puts out whatever the errand in hand calls for. */
  update(state, clock, dt) {
    const now = errandInHand(state);
    const word = now ? `${now.errand.id}:${now.stepNumber}` : '';
    if (word !== this.shown) this.change(now, state, word);
    if (!this.animal) return;
    const t = this.trail;
    if (now.stepNumber === 1) {
      // Follows a few paces behind, and hurries when it is left.
      const m = state.mender;
      const away = Math.hypot(m.x - t.x, m.z - t.z);
      if (away > 90) { t.x = m.x - Math.sin(m.facing) * 9; t.z = m.z - Math.cos(m.facing) * 9; }
      if (away > 4.4) {
        t.facing = turnTowards(t.facing, Math.atan2(m.x - t.x, m.z - t.z), 7, dt);
        const pace = Math.min(27, (away - 3.6) * 1.9);
        t.x += Math.sin(t.facing) * pace * dt;
        t.z += Math.cos(t.facing) * pace * dt;
        t.hop = (t.hop ?? 0) + pace * dt * 1.7;
      }
    }
    const y = standingHeight(state.coat, t.x, t.z, now.stepNumber === 1 ? state.mender.y + 1 : 1000);
    this.height = settle(this.height ?? y, y, 12, dt);
    this.animal.position.set(t.x, this.height + Math.abs(Math.sin(t.hop ?? 0)) * 0.3, t.z);
    this.animal.rotation.set(Math.sin((t.hop ?? 0) * 2) * 0.08, t.facing + (now.stepNumber ? 0 : Math.sin(clock * 0.5) * 0.7), 0);
  }

  change(now, state, word) {
    this.shown = word;
    if (this.animal) this.scene.remove(this.animal);
    if (this.lost) this.scene.remove(this.lost);
    this.animal = null;
    this.lost = null;
    this.parcel.visible = false;
    if (!now) return;
    const { errand, step, stepNumber } = now;
    if (errand.kind === 'fetch') {
      this.animal = build(ANIMALS[pick(ANIMALS, errand.load)]);
      this.scene.add(this.animal);
      this.height = undefined;
      if (stepNumber === 0 || !this.trail.x) Object.assign(this.trail, { x: step.x + 5, z: step.z + 3, facing: 0, hop: 0 });
    } else if (stepNumber === 1) this.parcel.visible = true;
    if (errand.kind === 'find' && stepNumber === 0) {
      this.lost = build(LOST_THINGS[pick(LOST_THINGS, errand.load)]);
      this.lost.position.set(step.x, standingHeight(state.coat, step.x, step.z, 1000), step.z);
      this.scene.add(this.lost);
    }
  }
}
