// Names on the horizon: at most three landmarks at once, each with its distance, never on top of each other,
// of Dorrie, of the Sleeper's face or of anything else written on the screen.
import * as THREE from 'three';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { nothingInTheWay } from '../camera/nothing-in-the-way.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { label, show, write } from './label-maker.js';

const AT_MOST = 3;
const AT_MOST_IN_THE_AIR = 2;
const TOO_NEAR = 70;
const TOO_FAR = 1900;
/** Metres of height for every metre away: less than this and there is nothing there to put a name to. */
const SMALLEST = 0.02;
const spot = new THREE.Vector3();
const chest = new THREE.Vector3();

const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Only a landmark that can be seen from half way up is named: a hill, a tree or a Pull in front will not do. */
const inSight = (coat, eye, one) => [0.95, 0.55].every((up) => nothingInTheWay(coat, eye, one.l.x, one.foot + one.l.tall * up, one.l.z));

export class LandmarkLabels {
  constructor(hud) {
    this.hud = hud;
    this.labels = LANDMARKS.map((l) => {
      const node = label(hud, 'landmark');
      const name = label(node, 'name');
      write(name, l.name);
      const away = label(node, 'away');
      show(node, false);
      return { l, node, away, foot: closedLandHeight(l.x, l.z), y: closedLandHeight(l.x, l.z) + l.tall, width: 0, height: 0, shown: false };
    });
    this.since = 9;
    this.taken = [];
  }

  /** The parts of the screen that are spoken for. */
  findRoom(camera, state) {
    const boxes = [];
    for (const node of this.hud.children) {
      if (node.classList.contains('landmark') || node.style.display === 'none') continue;
      const nodes = node.classList.contains('paper') ? [node] : [...node.children];
      for (const n of nodes) { const r = n.getBoundingClientRect(); if (r.width) boxes.push(r); }
    }
    const pad = (x, y, w, h) => ({ left: x - w, right: x + w, top: y - h, bottom: y + h });
    const onScreen = (v) => { v.project(camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight] : null; };
    const m = state.mender;
    const away = Math.max(3, camera.position.distanceTo(chest.set(m.x, m.y + 1.6, m.z)));
    const size = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const dorrie = onScreen(chest);
    if (dorrie) boxes.push(pad(...dorrie, (2 * size) / away, (2.4 * size) / away));
    const faceAway = camera.position.distanceTo(chest.set(HEAD.x, HEAD.y, HEAD.z));
    const face = onScreen(chest);
    const his = face ? pad(face[0], face[1] - (HEAD.scale * 0.1 * size) / faceAway, (HEAD.scale * 1.1 * size) / faceAway, (HEAD.scale * 1.1 * size) / faceAway) : null;
    if (his) boxes.push(his);
    this.taken = boxes;
  }

  /** Is the place that you are bound for named on the horizon, with its distance? */
  get goalNamed() { return this.labels.some((one) => one.shown && one.bound); }

  /** Just above the thing, or a little to one side of it, or higher up on a longer string. */
  roomFor(one, thing, bottom, placed) {
    for (const up of [0, 34, 68, 102]) {
      for (const aside of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) {
        const left = Math.min(innerWidth - one.width - 8, Math.max(8, thing + (aside - 0.5) * one.width));
        if (thing < left + 6 || thing > left + one.width - 6) continue;
        const box = { left: left - 6, right: left + one.width + 6, top: bottom - up - one.height - 4, bottom: bottom - up + 4 };
        if (box.top < 6 || this.taken.some((t) => meets(t, box)) || placed.some((t) => meets(t, box))) continue;
        // Nor may the string that it hangs on be drawn down his face, or across anything written.
        const string = { left: thing - 2, right: thing + 2, top: box.top, bottom: bottom + 4 };
        if (this.taken.some((t) => meets(t, string)) || placed.some((t) => meets(t, string))) continue;
        return { up, left, box };
      }
    }
    return null;
  }

  update(state, camera, hidden, choice, dt) {
    this.since += dt;
    const choosing = this.since > 0.4 || dt === 0;
    if (choosing) {
      this.since = 0;
      this.findRoom(camera, state);
      const eye = camera.position;
      const goal = state.goal;
      this.chosen = hidden ? [] : this.labels.filter((one) => {
        const d = Math.hypot(one.l.x - eye.x, one.l.z - eye.z);
        spot.set(one.l.x, one.y, one.l.z).project(camera);
        one.score = d * (goal && Math.hypot(goal.x - one.l.stop[0], goal.z - one.l.stop[1]) < 30 ? 0.05 : 1) * (one.shown ? 0.8 : 1) / one.l.tall;
        return d > TOO_NEAR && d < TOO_FAR && spot.z < 1 && Math.abs(spot.x) < 0.95 && spot.y < 0.9 && spot.y > -0.4 && (one.l.tall * innerHeight) / d > SMALLEST * innerHeight && inSight(state.coat, eye, one);
      }).sort((a, b) => a.score - b.score);
    }
    const placed = [];
    for (const one of this.chosen ?? []) {
      one.shown = false;
      if (placed.length >= (state.mender.mode === 'glide' || choice ? AT_MOST_IN_THE_AIR - choice : AT_MOST)) continue;
      spot.set(one.l.x, one.y, one.l.z).project(camera);
      if (spot.z > 1) continue;
      show(one.node, true);
      // Only the place you are bound for says how far off it is.
      const bound = Boolean(state.goal) && Math.hypot(state.goal.x - one.l.stop[0], state.goal.z - one.l.stop[1]) < 30;
      write(one.away, bound ? `${Math.round(Math.hypot(state.goal.x - state.mender.x, state.goal.z - state.mender.z)).toLocaleString('en-GB')} m` : '');
      show(one.away, bound);
      if (one.bound !== bound) { one.bound = bound; one.node.classList.toggle('goal', bound); one.width = one.node.offsetWidth; one.height = one.node.offsetHeight; }
      const thing = (spot.x * 0.5 + 0.5) * innerWidth;
      const bottom = (0.5 - spot.y * 0.5) * innerHeight - 6;
      const place = this.roomFor(one, thing, bottom, placed);
      if (!place) continue;
      placed.push(place.box);
      one.shown = true;
      one.node.style.setProperty('--string', `${place.up + 6}px`);
      one.node.style.setProperty('--at', `${(thing - place.left).toFixed(1)}px`);
      one.node.style.transform = `translate(${place.left.toFixed(1)}px, ${(bottom - place.up - one.height).toFixed(1)}px)`;
    }
    for (const one of this.labels) show(one.node, one.shown && !hidden && placed.length > 0 && (this.chosen ?? []).includes(one));
  }
}
