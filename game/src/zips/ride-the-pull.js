// Riding the Pull. Lean forward and the zip opens behind you; lean back and it closes again. Forty tons of
// brass takes a while to gather speed and a while to stop. Every tooth that goes by is a click.
import { TOOTH_PITCH, ZIPS, placeAlongZip, zipById } from './12-zips.js';
import { BUTTONS } from './buttons-bridge-the-gap.js';
import { furthestPull } from './unzip-the-land-to-get-through.js';
import { PULL_SPEED } from '../routes/what-each-way-costs.js';
import { besideThePull } from '../routes/travel-graph.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { clamp } from '../coat/smooth-maths.js';
import { standingHeight } from '../play/solid-things.js';

const LEAN = 20;
const REACH = 17;

export const newRide = () => ({ zip: null, speed: 0, teethPassed: 0, blocked: false, startedAt: 0 });

/** Where a Pull stands and which way it points. */
export function pullStands(state, zip) {
  const p = placeAlongZip(zip, state.coat.openMetres[zip.id] + 4);
  return { ...p, y: closedLandHeight(p.x, p.z) };
}

/** The Pull close enough to climb on to, if there is one. */
export function pullInReach(state, x, z) {
  let best = null;
  for (const zip of ZIPS) {
    const p = pullStands(state, zip);
    const away = Math.hypot(p.x - x, p.z - z);
    if (away < REACH && (!best || away < best.away)) best = { zip, away, jammed: state.jammedZips.includes(zip.id), sewn: state.coat.sewn[zip.id] ?? null };
  }
  return best;
}

export function climbOntoThePull(state, ride, zip) {
  ride.zip = zip.id;
  ride.speed = 0;
  ride.startedAt = state.coat.openMetres[zip.id];
  state.mender.mode = 'pull';
  ride.towsCart = Math.hypot(state.cart.x - state.mender.x, state.cart.z - state.mender.z) < 60;
}

/** Moves the Pull for one frame. Returns the number of teeth that went by. */
export function rideThePull(state, ride, wish, dt) {
  const zip = zipById(ride.zip);
  const { coat, mender } = state;
  const lean = wish.ahead;
  const weight = lean ? LEAN * lean * (1 - clamp((ride.speed * lean) / PULL_SPEED, 0, 1)) : 0;
  ride.speed += weight * dt;
  if (!lean) ride.speed *= Math.exp(-0.55 * dt);
  if (lean * ride.speed < 0) ride.speed *= Math.exp(-1.7 * dt);
  if (state.jammedZips.includes(zip.id)) ride.speed = 0;
  if (Math.abs(ride.speed) < 0.05 && !lean) ride.speed = 0;

  const before = coat.openMetres[zip.id];
  const after = clamp(before + ride.speed * dt, 0, furthestPull(zip));
  ride.blocked = after === before && lean !== 0;
  if (after === 0 || after === furthestPull(zip)) ride.speed *= 0.2;
  coat.openMetres[zip.id] = after;
  state.metresTravelled.pull += Math.abs(after - before);

  const p = pullStands(state, zip);
  // The rider's step hangs off the heel of the slider.
  mender.x = p.x - p.tx * 7.4;
  mender.z = p.z - p.tz * 7.4;
  mender.y = p.y + 7.7 + strapHop(state, zip);
  mender.facing = Math.atan2(p.tx, p.tz);
  if (ride.towsCart) {
    // The Reel runs along the western lip on its own thread.
    const tow = placeAlongZip(zip, after + 9);
    state.cart.x = tow.x + tow.tz * 15;
    state.cart.z = tow.z - tow.tx * 15;
    state.cart.facing = mender.facing;
    state.cart.speed = Math.abs(ride.speed);
  }
  return Math.abs(Math.floor(after / TOOTH_PITCH) - Math.floor(before / TOOTH_PITCH));
}

/** A fastened strap lifts to let the Pull go under it, and the Pull dips its head. */
export function strapHop(state, zip) {
  if (zip.id !== 'long') return 0;
  const at = state.coat.openMetres.long;
  const near = BUTTONS.find((b) => state.coat.buttons[b.id] && Math.abs(b.s - at) < 26);
  return near ? 0.6 * (1 - Math.abs(near.s - at) / 26) : 0;
}

export function stepOffThePull(state, ride, walker) {
  const zip = zipById(ride.zip);
  const at = besideThePull(zip, state.coat.openMetres[zip.id]);
  const m = state.mender;
  m.x = at.x;
  m.z = at.z;
  m.y = standingHeight(state.coat, m.x, m.z, 1000);
  m.mode = 'foot';
  Object.assign(walker, { vx: 0, vz: 0, vy: 0, grounded: true });
  const opened = state.coat.openMetres[zip.id] - ride.startedAt;
  ride.zip = null;
  ride.speed = 0;
  return opened;
}
