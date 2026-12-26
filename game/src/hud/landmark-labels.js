// Names on the horizon: at most four landmarks at once, each with its distance, never on top of each other,
// of Dorrie, of the Sleeper's face or of anything else written on the screen.
import * as THREE from 'three';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { label, show, write } from './label-maker.js';

const AT_MOST = 4;
const AT_MOST_IN_THE_AIR = 2;
const TOO_NEAR = 70;
const TOO_FAR = 1900;
const spot = new THREE.Vector3();
const chest = new THREE.Vector3();

const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Can the top of a landmark be seen from the camera, or is there a hill in the way? */
function inSight(eye, x, y, z) {
  for (let n = 1; n < 12; n += 1) {
    const t = n / 12;
    if (closedLandHeight(eye.x + (x - eye.x) * t, eye.z + (z - eye.z) * t) > eye.y + (y - eye.y) * t + 1) return false;
  }
  return true;
}

export class LandmarkLabels {
  constructor(hud) {
    this.hud = hud;
    this.labels = LANDMARKS.map((l) => {
      const node = label(hud, 'landmark');
      const name = label(node, 'name');
      write(name, l.name);
      const away = label(node, 'away');
      show(node, false);
      return { l, node, away, y: closedLandHeight(l.x, l.z) + l.tall, width: 0, height: 0, shown: false };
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
    if (face) boxes.push(pad(...face, (HEAD.scale * 0.95 * size) / faceAway, (HEAD.scale * 0.85 * size) / faceAway));
    this.taken = boxes;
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
        return d > TOO_NEAR && d < TOO_FAR && spot.z < 1 && Math.abs(spot.x) < 0.95 && spot.y < 0.9 && spot.y > -0.4 && inSight(eye, one.l.x, one.y, one.l.z);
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
      if (one.bound !== bound) { one.bound = bound; one.width = one.node.offsetWidth; one.height = one.node.offsetHeight; }
      const x = Math.min(innerWidth - one.width / 2 - 8, Math.max(one.width / 2 + 8, (spot.x * 0.5 + 0.5) * innerWidth));
      const bottom = (0.5 - spot.y * 0.5) * innerHeight - 6;
      // Try just above the thing, then a little higher each time, on a longer string.
      for (const up of [0, 34, 68, 102]) {
        const box = { left: x - one.width / 2 - 6, right: x + one.width / 2 + 6, top: bottom - up - one.height - 4, bottom: bottom - up + 4 };
        if (box.top < 6 || this.taken.some((t) => meets(t, box)) || placed.some((t) => meets(t, box))) continue;
        placed.push(box);
        one.shown = true;
        one.node.style.setProperty('--string', `${up + 6}px`);
        one.node.style.transform = `translate(${(x - one.width / 2).toFixed(1)}px, ${(bottom - up - one.height).toFixed(1)}px)`;
        break;
      }
    }
    for (const one of this.labels) show(one.node, one.shown && !hidden && placed.length > 0 && (this.chosen ?? []).includes(one));
  }
}
