// A small label beside a brass Pull that one of your three ways would have you ride, until you are close enough
// for the key prompt to say it instead.
import * as THREE from 'three';
import { pullStands } from '../zips/ride-the-pull.js';
import { furthestPull } from '../zips/unzip-the-land-to-get-through.js';
import { zipById } from '../zips/12-zips.js';
import { nothingInTheWay } from '../camera/nothing-in-the-way.js';
import { label, show, write } from './label-maker.js';

const NEAREST = 24;
const FURTHEST = 170;
const HALF_AS_WIDE = 9;
const CLEAR = 8;
const spot = new THREE.Vector3();

export class WhatThePullIsFor {
  constructor(hud) {
    this.box = label(hud, 'paper pull-label');
    show(this.box, false);
  }

  /** The Pull that a way boards, if it boards one. */
  boarded(ways) {
    const ride = ways.flatMap((w) => w.legs).find((l) => l.kind === 'ride');
    return ride ? zipById(ride.zip) : null;
  }

  update(game, lens) {
    const { state, plan, pages, dilemma } = game;
    const onTheGround = state.mender.mode === 'foot' || state.mender.mode === 'cart';
    const zip = onTheGround && !pages.current && !dilemma && !game.reach?.deed?.includes('ride') ? this.boarded(plan.ways) : null;
    const at = zip && pullStands(state, zip);
    const away = at ? Math.hypot(at.x - lens.position.x, at.z - lens.position.z) : 0;
    let seen = away > NEAREST && away < FURTHEST && nothingInTheWay(state.coat, lens.position, at.x, at.y + 24, at.z);
    if (seen) {
      spot.set(at.x, at.y, at.z).project(lens);
      seen = spot.z < 1 && Math.abs(spot.x) < 0.8 && Math.abs(spot.y) < 0.75;
    }
    show(this.box, Boolean(seen));
    if (!seen) return;
    write(this.box, state.coat.openMetres[zip.id] >= furthestPull(zip) - 1 ? 'RIDE IT\nTO ZIP UP' : 'RIDE IT\nTO UNZIP');
    const wide = (HALF_AS_WIDE * innerHeight) / (2 * Math.tan((lens.fov * Math.PI) / 360)) / away;
    const x = (spot.x * 0.5 + 0.5) * innerWidth + wide + 6;
    // Low beside the brass, over the far wall of the gorge, and under any flag that is planted there.
    const { offsetWidth: across, offsetHeight: tall } = this.box;
    let y = (0.5 - spot.y * 0.5) * innerHeight;
    for (const { box } of [...(game.world.routes.flags ?? [])].sort((a, b) => a.box.top - b.box.top)) {
      if (box.left < x + across + CLEAR && box.right > x - CLEAR && box.top < y + tall / 2 + CLEAR && box.bottom > y - tall / 2 - CLEAR) y = box.bottom + tall / 2 + CLEAR;
    }
    this.box.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
  }
}
