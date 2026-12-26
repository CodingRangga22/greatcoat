// Names on the horizon: at most three landmarks at once, each with its distance, never on top of each other,
// of Dorrie, of the Sleeper's face or of anything else written on the screen.
import * as THREE from 'three';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { TOWNS } from '../towns/8-towns-one-in-each-region.js';
import { nothingInTheWay } from '../camera/nothing-in-the-way.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { label, show, write } from './label-maker.js';

const AT_MOST = 3;
const AT_MOST_IN_THE_AIR = 3;
const AT_MOST_WHILE_CHOOSING = 1;
const AT_MOST_ON_THE_PULL = 2;
const TOO_NEAR = 70;
const TOO_FAR = 1900;
/** Metres of height for every metre away: less than this and there is nothing there to put a name to. */
const SMALLEST = 0.02;
/** How far ahead a landmark must be, for every metre away, before it can be on the screen. */
const BESIDE_THE_EYE = 0.1;
const spot = new THREE.Vector3();
const chest = new THREE.Vector3();

const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const nameable = (l, eye) => { const d = Math.hypot(l.x - eye.x, l.z - eye.z); return d > TOO_NEAR && d < TOO_FAR; };

/** Every order of a short list. */
const ordersOf = (list) => (list.length < 2 ? [list] : list.flatMap((one, n) => ordersOf(list.filter((_, k) => k !== n)).map((rest) => [one, ...rest])));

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

  /** Is most of a landmark behind a label, a flag or a nearer landmark? Then its name would point at nothing. */
  hiddenBehind(one, eye, camera) {
    const box = this.standsAt(one, eye, camera);
    const near = this.labels.filter((o) => o !== one && Math.hypot(o.l.x - eye.x, o.l.z - eye.z) < box.away && nameable(o.l, eye)).map((o) => this.standsAt(o, eye, camera));
    const share = (b) => (Math.max(0, Math.min(b.right, box.right) - Math.max(b.left, box.left)) * Math.max(0, Math.min(b.bottom, box.bottom) - Math.max(b.top, box.top))) / ((box.right - box.left) * (box.bottom - box.top));
    return [...this.taken, ...near].some((b) => share(b) > 0.4);
  }

  /** Roughly the part of the screen that a landmark takes up. */
  standsAt({ l, foot, y }, eye, camera) {
    const away = Math.hypot(l.x - eye.x, l.z - eye.z);
    // Something level with the eye, off to one side, is on no part of the screen, though the sums would say all of it.
    if (spot.set(l.x, y, l.z).applyMatrix4(camera.matrixWorldInverse).z > away * -BESIDE_THE_EYE) return { left: 0, right: -1, top: 0, bottom: -1, away };
    const at = (up) => (0.5 - spot.set(l.x, up, l.z).project(camera).y * 0.5) * innerHeight;
    const [top, bottom] = [at(y), at(foot)];
    const x = (spot.x * 0.5 + 0.5) * innerWidth;
    const half = (bottom - top) * 0.4;
    return spot.z > 1 ? { left: 0, right: -1, top: 0, bottom: -1, away } : { left: x - half, right: x + half, top, bottom, away };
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

  /** Only the place you are bound for says how far off it is. From the air, a town says how it stands with the rest. */
  writeOut(one, state) {
    show(one.node, true);
    const bound = Boolean(state.goal) && Math.hypot(state.goal.x - one.l.stop[0], state.goal.z - one.l.stop[1]) < 30;
    write(one.away, bound ? `${Math.round(Math.hypot(state.goal.x - state.mender.x, state.goal.z - state.mender.z)).toLocaleString('en-GB')} m` : '');
    const town = !bound && state.mender.mode === 'glide' && TOWNS.some((t) => t.id === one.l.id);
    if (town) write(one.away, state.joined.includes(one.l.id) ? 'JOINED' : 'CUT OFF');
    show(one.away, bound || town);
    if (one.town !== town) { one.town = town; one.width = one.node.offsetWidth; one.height = one.node.offsetHeight; }
    if (one.bound !== bound) { one.bound = bound; one.node.classList.toggle('goal', bound); one.width = one.node.offsetWidth; one.height = one.node.offsetHeight; }
  }

  /** Finds room for one label after another, and says where each would hang. */
  hang(list, camera, most) {
    const hung = [];
    for (const one of list) {
      if (hung.length >= most) break;
      spot.set(one.l.x, one.y, one.l.z).project(camera);
      if (spot.z > 1) continue;
      const thing = (spot.x * 0.5 + 0.5) * innerWidth;
      const bottom = (0.5 - spot.y * 0.5) * innerHeight - 6;
      const place = this.roomFor(one, thing, bottom, hung.map((h) => h.place.box));
      if (place) hung.push({ one, place, thing, bottom });
    }
    return hung;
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
        return d > TOO_NEAR && d < TOO_FAR && spot.z < 1 && Math.abs(spot.x) < 0.95 && spot.y < 0.9 && spot.y > (state.mender.mode === 'glide' ? -0.6 : -0.4) && (one.l.tall * innerHeight) / d > SMALLEST * innerHeight && inSight(state.coat, eye, one) && !this.hiddenBehind(one, eye, camera);
      }).sort((a, b) => a.score - b.score);
    }
    const most = choice ? AT_MOST_WHILE_CHOOSING : state.mender.mode === 'glide' ? AT_MOST_IN_THE_AIR : state.mender.mode === 'pull' ? AT_MOST_ON_THE_PULL : AT_MOST;
    if (choosing) {
      for (const one of this.chosen) this.writeOut(one, state);
      // Labels are hung one after another, and which goes first can decide whether there is room for them all.
      const first = this.hang(this.chosen, camera, most);
      const trying = [...first, ...this.chosen.map((one) => ({ one })).filter((c) => !first.some((f) => f.one === c.one))].slice(0, 4).map((c) => c.one);
      const worth = (hung) => hung.length * 1000 + (hung.some((h) => h.one.bound) ? 500 : 0) - hung.reduce((sum, h) => sum + h.place.up, 0);
      const best = ordersOf(trying).map((order) => ({ order, worth: worth(this.hang(order, camera, most)) })).sort((a, b) => b.worth - a.worth)[0];
      if (best && best.worth > worth(first)) this.chosen = [...best.order, ...this.chosen.filter((one) => !best.order.includes(one))];
    }
    for (const one of this.chosen ?? []) { this.writeOut(one, state); one.shown = false; }
    const placed = this.hang(this.chosen ?? [], camera, most);
    for (const { one, place, thing, bottom } of placed) {
      one.shown = true;
      one.node.style.setProperty('--string', `${place.up + 6}px`);
      one.node.style.setProperty('--at', `${(thing - place.left).toFixed(1)}px`);
      one.node.style.transform = `translate(${place.left.toFixed(1)}px, ${(bottom - place.up - one.height).toFixed(1)}px)`;
    }
    for (const one of this.labels) show(one.node, one.shown && !hidden && placed.length > 0 && (this.chosen ?? []).includes(one));
  }
}
