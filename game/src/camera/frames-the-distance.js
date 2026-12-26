// The camera walks behind and always gives the horizon the top third, so a landmark is never out of sight.
// It widens with speed, keeps out of the ground, and drifts back behind you when you stop steering it.
import * as THREE from 'three';
import { nearestZip, placeAlongZip } from '../zips/12-zips.js';
import { GORGE, groundHeight, howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { clamp, lerp, settle, turnTowards } from '../coat/smooth-maths.js';
import { roofOver } from '../play/solid-things.js';

const FRAMING = {
  foot: { back: 8.2, up: 3.2, look: 1.9, pitch: 0.13, aside: 2 },
  cart: { back: 13.8, up: 4.6, look: 3.6, pitch: 0.15, aside: 2.6 },
  pull: { back: 25, up: 12, look: 6, pitch: 0.2, aside: 4 },
  glide: { back: 10.5, up: 3.8, look: 0.6, pitch: 0.24, aside: 3.8, tip: 0.74 },
};
const FIELD_OF_VIEW = 58;
const MAP_SHARE = 0.6;
/** Before play begins: a long lens on her back, the open zip, the yellow road and the whole of his face. */
const OPENING = { back: 26, aside: 11, up: 12, fov: 38, tip: -0.028 };

export class DistanceCamera {
  constructor(aspect) {
    this.lens = new THREE.PerspectiveCamera(FIELD_OF_VIEW, aspect, 0.4, 9500);
    this.heading = 0;
    this.pitch = 0.15;
    this.untouched = 9;
    this.back = 10;
    this.up = 4;
    this.zoom = 1;
    this.shake = 0;
    this.aim = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.settled = false;
    /** 1 while the opening page is up, then easing to 0 as the view draws back to where she is. */
    this.opening = 0;
    this.opened = true;
    this.aside = 0;
    this.mapOpen = 0;
    /** Which side the open zip is on, seen from behind her: 1 right, -1 left, 0 when there is none near. */
    this.lipSide = 0;
    /** A place to stand and look from, for a picture: { at, to, fov }. */
    this.tripod = null;
    this.width = aspect;
  }

  /** Puts the camera straight behind, with no easing. */
  jumpBehind(facing) {
    this.heading = facing;
    this.settled = false;
    this.untouched = 9;
  }

  /** `mapOut` slides the view over, so that Dorrie stays in the part that the map leaves free. */
  follow(state, wish, speed, dt, clock, mapOut = false) {
    const m = state.mender;
    const frame = FRAMING[m.mode];
    if (Math.abs(wish.lookX) + Math.abs(wish.lookY) > 0) {
      this.heading -= wish.lookX * 0.0042;
      this.pitch = clamp(this.pitch + wish.lookY * 0.0032, -0.5, 1.25);
      this.untouched = 0;
    } else this.untouched += dt;
    this.zoom = clamp(this.zoom * (1 + wish.zoom * 0.09), 0.55, 2.6);
    if (wish.taps.includes('lookAhead')) this.untouched = 9;

    if (this.untouched > 1.6 && (speed > 1.2 || this.untouched > 8.9)) {
      const eager = m.mode === 'foot' ? 1.1 : 2.3;
      this.heading = turnTowards(this.heading, m.facing, eager, dt);
      this.pitch = settle(this.pitch, frame.pitch, 1, dt);
    }
    const quick = clamp(speed / 26, 0, 1);
    const snap = this.settled ? 4 : 1e6;
    this.back = settle(this.back, frame.back * this.zoom * (1 + quick * 0.16), snap, dt);
    this.up = settle(this.up, frame.up, snap, dt);
    // She stands a little to the left, which leaves the way ahead open.
    this.aside = settle(this.aside, mapOut ? 0 : frame.aside + this.leanOverTheLip(state, frame), snap === 4 ? 1.4 : snap, dt);
    const sideX = -Math.cos(this.heading) * this.aside;
    const sideZ = Math.sin(this.heading) * this.aside;
    this.focus.set(m.x, this.settled ? settle(this.focus.y, m.y, 9, dt) : m.y, m.z);

    const flat = Math.cos(this.pitch) * this.back;
    const at = this.lens.position;
    at.set(this.focus.x + sideX - Math.sin(this.heading) * flat, this.focus.y + this.up * 0.62 + Math.sin(this.pitch) * this.back, this.focus.z + sideZ - Math.cos(this.heading) * flat);
    const floor = groundHeight(state.coat, at.x, at.z, m.y < -3 ? m.y + 6 : Infinity);
    const inGorge = m.y < floor - 6;
    if (!inGorge) at.y = Math.max(at.y, floor + 1.1, roofOver(at.x, at.z, at.y) + 0.8);
    else {
      // Down in the Lining the camera comes in close rather than going up through the wall.
      for (let t = 1; t > 0.2; t -= 0.1) {
        at.x = lerp(this.focus.x, this.focus.x + sideX - Math.sin(this.heading) * flat, t);
        at.z = lerp(this.focus.z, this.focus.z + sideZ - Math.cos(this.heading) * flat, t);
        if (groundHeight(state.coat, at.x, at.z, m.y + 6) < at.y - 1) break;
      }
    }
    if (this.shake > 0.001) {
      at.x += Math.sin(clock * 47) * this.shake * 0.5;
      at.y += Math.sin(clock * 61) * this.shake * 0.4;
      this.shake *= Math.exp(-1.6 * dt);
    }
    // Aim well past the mender: it keeps her low in the frame and the country high in it.
    const beyond = 26;
    this.aim.set(this.focus.x + sideX + Math.sin(this.heading) * beyond, this.focus.y + frame.look + (at.y - this.focus.y) * 0.52 - Math.sin(this.pitch) * beyond * (frame.tip ?? 0.55), this.focus.z + sideZ + Math.cos(this.heading) * beyond);
    const first = this.opening > 0.002 ? this.opening : 0;
    this.opening = this.opened ? settle(this.opening, 0, 1.3, dt) : 1;
    if (first) this.lookFromTheOpening(m, first);
    this.lens.lookAt(this.aim);
    // Wider with speed, and wider again from high up, where there is a whole coat to see.
    const wide = lerp(FIELD_OF_VIEW, OPENING.fov, first) + quick * 5 + (m.mode === 'glide' ? clamp((m.y - 140) / 300, 0, 1) * 10 : 0);
    this.lens.fov = settle(this.lens.fov, wide, snap === 4 && !first ? 3 : 1e6, dt);
    this.mapOpen = settle(this.mapOpen, mapOut ? 1 : 0, snap === 4 ? 6 : snap, dt);
    if (this.mapOpen > 0.002) this.lens.setViewOffset(this.width, 1, (MAP_SHARE / 2) * this.width * this.mapOpen, 0, this.width, 1);
    else this.lens.clearViewOffset();
    if (this.tripod) {
      const { at: stand, to, fov } = this.tripod;
      at.set(...stand);
      this.lens.lookAt(...to);
      this.lens.fov = fov;
    }
    this.lens.updateProjectionMatrix();
    this.settled = true;
  }

  lookFromTheOpening(m, much) {
    const [sin, cos] = [Math.sin(m.facing), Math.cos(m.facing)];
    const from = new THREE.Vector3(m.x - sin * OPENING.back - cos * OPENING.aside, m.y + OPENING.up, m.z - cos * OPENING.back + sin * OPENING.aside);
    this.lens.position.lerp(from, much);
    this.aim.lerp(from.set(from.x + sin * 100, from.y + 100 * OPENING.tip, from.z + cos * 100), much);
  }

  /** Beside an open zip the camera leans out over the lip, to look down into the red. */
  leanOverTheLip(state, frame) {
    const m = state.mender;
    this.lipSide = 0;
    if (m.mode !== 'cart' && m.mode !== 'foot') return 0;
    const near = nearestZip(m.x, m.z);
    if (!near || Math.abs(near.across) < GORGE.halfWidth || Math.abs(near.across) > 46) return 0;
    if (howOpen(state.coat.openMetres[near.zip.id], near.s) < 0.6) return 0;
    const p = placeAlongZip(near.zip, near.s);
    const right = (p.x - m.x) * -Math.cos(this.heading) + (p.z - m.z) * Math.sin(this.heading) > 0;
    this.lipSide = right ? 1 : -1;
    return right ? frame.back * 0.3 : -frame.back * 0.3 - frame.aside * 2;
  }

  resize(aspect) {
    this.width = aspect;
    this.lens.aspect = aspect;
    this.lens.updateProjectionMatrix();
  }
}
