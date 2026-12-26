// One live line beside the Pull while it is being ridden: which lane it is about to cut, and in how many seconds at
// this speed. With no lane ahead it says which towns can be reached already, or how much of the zip is open.
import * as THREE from 'three';
import { zipById } from '../zips/12-zips.js';
import { pullStands } from '../zips/ride-the-pull.js';
import { lanesCutOrAboutToBe } from '../towns/carters-on-the-roads.js';
import { label, show, write } from './label-maker.js';

const HALF_AS_WIDE = 15;
const spot = new THREE.Vector3();

/** The line itself, from the state and the speed of the ride. */
export function aboutToDo(state, ride) {
  if (!ride.zip) return null;
  const next = lanesCutOrAboutToBe(state, ride).filter((l) => !l.cut && l.c.zip === ride.zip).sort((a, b) => a.metres - b.metres)[0];
  if (next) return { line: `${next.c.name.toUpperCase()}\nCUT IN ${Math.max(1, Math.round(next.seconds))} S`, cutting: true };
  return { line: `${Math.round(state.coat.openMetres[ride.zip])} M OPEN`, cutting: false };
}

export class WhatThePullIsAboutToDo {
  constructor(hud) {
    this.box = label(hud, 'paper about-to');
    show(this.box, false);
  }

  update(game, lens) {
    const says = game.pages.current ? null : aboutToDo(game.state, game.ride);
    let seen = Boolean(says);
    if (seen) {
      const at = pullStands(game.state, zipById(game.ride.zip));
      spot.set(at.x, at.y + 12, at.z).project(lens);
      seen = spot.z < 1 && Math.abs(spot.x) < 0.8 && Math.abs(spot.y) < 0.9;
      if (seen) {
        const away = Math.hypot(at.x - lens.position.x, at.z - lens.position.z);
        const wide = (HALF_AS_WIDE * innerHeight) / (2 * Math.tan((lens.fov * Math.PI) / 360)) / away;
        this.box.style.transform = `translate(${((spot.x * 0.5 + 0.5) * innerWidth + wide).toFixed(1)}px, ${((0.5 - spot.y * 0.5) * innerHeight).toFixed(1)}px) translateY(-50%)`;
        write(this.box, says.line);
        this.box.classList.toggle('cutting', says.cutting);
      }
    }
    show(this.box, seen);
  }
}
