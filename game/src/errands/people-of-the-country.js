// The people you meet: Hob Selvedge, Mrs Placket, Old Tuck, Bodkin, and a neighbour at every other stop.
// They turn to look at you, and wave when they have something that wants doing.
import * as THREE from 'three';
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';
import { ERRANDS } from './36-errands.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { turnTowards } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';

/** One person: a coat shaped like a bell, a head, arms and a hat. */
export function makePerson({ coat = '#4c6b74', trim = '#f1e8d6', hat = 'flat', hatColour = '#6b4a33', wide = 1, tall = 1, beard = null, extra = null }) {
  const body = new Workbench();
  body.turned([[0, 0.12], [0.42 * wide, 0.12], [0.44 * wide, 0.3], [0.33 * wide, 0.95], [0.27 * wide, 1.32], [0.12, 1.44], [0, 1.45]], coat, { sides: 18 });
  for (const s of [-1, 1]) body.ball(0.14, '#4a3425', { at: [s * 0.16, 0.08, 0.1], size: [0.9, 0.7, 1.6], sides: 8 });
  for (let n = 0; n < 3; n += 1) body.ball(0.035, trim, { at: [0, 0.6 + n * 0.25, (0.4 - n * 0.045) * wide], sides: 6 });
  body.ring(0.17, 0.06, trim, { at: [0, 1.43, 0], turned: [Math.PI / 2, 0, 0], sides: 16 });
  body.ball(0.23, 'skin', { at: [0, 1.68, 0.01], sides: 16 });
  body.ball(0.05, '#d8926c', { at: [0, 1.66, 0.24], sides: 6 });
  for (const s of [-1, 1]) body.ball(0.027, 'ink', { at: [s * 0.085, 1.72, 0.205], sides: 6 });
  if (beard) body.ball(0.2, beard, { at: [0, 1.53, 0.1], size: [1, 1.15, 0.8], sides: 12 });
  if (hat === 'tall') {
    body.post(0.2, 0.22, 0.42, hatColour, { at: [0, 2.05, -0.01] });
    body.post(0.36, 0.36, 0.045, hatColour, { at: [0, 1.85, -0.01] });
    body.post(0.225, 0.225, 0.08, 'tape', { at: [0, 1.91, -0.01] });
  } else if (hat === 'bun') {
    body.ball(0.25, hatColour, { at: [0, 1.76, -0.05], sides: 14 });
    body.ball(0.14, hatColour, { at: [0, 2.02, -0.06], sides: 10 });
  } else if (hat === 'sou') {
    body.turned([[0.4, -0.06], [0.24, 0.05], [0.2, 0.2], [0, 0.26]], hatColour, { at: [0, 1.79, -0.04], sides: 16 });
  } else {
    body.ball(0.26, hatColour, { at: [0, 1.82, 0], size: [1.05, 0.5, 1.2], sides: 14 });
    body.box(0.3, 0.035, 0.2, hatColour, { at: [0, 1.79, 0.27] });
  }
  extra?.(body);
  const person = new THREE.Group();
  person.add(body.finish());
  const arm = (s) => {
    const b = new Workbench();
    b.post(0.075, 0.09, 0.56, coat, { at: [0, -0.26, 0], sides: 8 });
    b.ball(0.085, 'skin', { at: [0, -0.58, 0], sides: 8 });
    const a = b.finish();
    a.position.set(s * 0.3 * wide, 1.3, 0);
    a.rotation.z = s * 0.24;
    person.add(a);
    return a;
  };
  person.userData.arms = [arm(-1), arm(1)];
  person.scale.setScalar(tall);
  return person;
}

const NAMED = {
  toll: { name: 'Hob Selvedge', coat: '#3f5f66', hat: 'tall', hatColour: '#33454c', extra: (b) => b.rope([[-0.24, 1.42, 0.16], [-0.2, 1.1, 0.34], [-0.17, 0.7, 0.4]], 0.045, 'tape', { sides: 5 }) },
  market: { name: 'Mrs Placket', coat: '#8a5a7a', wide: 1.4, hat: 'bun', hatColour: '#d9d2c6', extra: (b) => { b.box(0.62, 0.8, 0.05, '#f6eedb', { at: [0, 0.68, 0.52], turned: [-0.13, 0, 0] }); b.box(0.24, 0.16, 0.07, 'cobalt', { at: [0, 0.72, 0.56], turned: [-0.13, 0, 0] }); } },
  thimble: { name: 'Old Tuck', coat: '#d0a23a', wide: 1.1, hat: 'sou', hatColour: '#d0a23a', beard: '#f0ece2' },
};
const COATS = ['#5b7a4a', '#4c6b74', '#8a6a45', '#6f5f86', '#b07a3c', '#3f7f86'];

export class PeopleOfTheCountry {
  constructor(scene) {
    this.people = LANDMARKS.map((l, n) => {
      const look = NAMED[l.id] ?? { name: l.name, coat: COATS[n % COATS.length], wide: 0.92 + hashOf(n, 2) * 0.35, tall: 0.94 + hashOf(n, 3) * 0.12, hat: ['flat', 'bun', 'sou', 'flat'][n % 4], hatColour: ['#6b4a33', '#8a7a5c', '#4d7f7c', '#33454c'][(n >> 1) % 4], beard: n % 5 === 2 ? '#a8734a' : null };
      const model = makePerson(look);
      const x = l.stop[0] + (n % 2 ? 4.6 : -4.6);
      const z = l.stop[1] - 2.4;
      model.position.set(x, closedLandHeight(x, z), z);
      scene.add(model);
      return { landmark: l.id, name: look.name, model, x, z, facing: Math.PI * (n % 2), wave: 0 };
    });
  }

  /** The person who gives an errand, or who takes in what you have brought. */
  at(landmarkId) { return this.people.find((p) => p.landmark === landmarkId); }

  update(state, clock, dt) {
    const m = state.mender;
    for (const p of this.people) {
      const away = Math.hypot(p.x - m.x, p.z - m.z);
      p.model.visible = away < 260;
      if (away > 160) continue;
      if (away < 34) p.facing = turnTowards(p.facing, Math.atan2(m.x - p.x, m.z - p.z), 3, dt);
      p.model.rotation.y = p.facing;
      p.model.position.y = closedLandHeight(p.x, p.z) + Math.max(0, Math.sin(clock * 1.6 + p.x)) * 0.012;
      const wants = !state.errand && ERRANDS.some((e) => giverOf(e) === p.landmark && !state.errandsDone.includes(e.id));
      const waving = away < 30 && away > 5 && wants;
      p.wave += ((waving ? 1 : 0) - p.wave) * Math.min(1, dt * 5);
      p.model.userData.arms[1].rotation.z = 0.24 + p.wave * (2.4 + Math.sin(clock * 8) * 0.28);
      p.model.userData.arms[0].rotation.x = Math.sin(clock * 1.1 + p.z) * 0.06;
    }
  }
}

/** Where the person who wants an errand done is to be found. */
export function giverOf(errand) {
  const byName = { 'Hob Selvedge': 'toll', 'Mrs Placket': 'market', 'Old Tuck': 'thimble' };
  return byName[errand.who] ?? errand.at ?? errand.to ?? nearestLandmarkTo(errand);
}

function nearestLandmarkTo({ x, z }) {
  return LANDMARKS.reduce((best, l) => (Math.hypot(l.x - x, l.z - z) < Math.hypot(landmarkById(best).x - x, landmarkById(best).z - z) ? l.id : best), 'buckle');
}
