// The Reel: 400 kilos of cart on two cotton reels. It gathers way slowly, runs down hills by itself, slides
// on wet grass, bites on tape, and winches itself out of a gorge on its own thread.
import { SPEEDS } from '../routes/what-each-way-costs.js';
import { surfaceUnder, waterAtItsHighest } from './what-is-underfoot.js';
import { clamp, settle } from '../coat/smooth-maths.js';
import { keepOutOfWalls, standingHeight } from '../play/solid-things.js';

const GRIP = { tape: 9, lane: 7, path: 6, grass: 2.7, lining: 3.4 };
const PUSH = 7.5;
const BRAKE = 15;
/** Metres of water that the Reel will go into, with the sea at its highest, so that it is never left in the deep. */
const TOO_DEEP = 1.4;
const WINCH_SPEED = 0.95;
const WINCH_SLOPE = 0.8;

export function newReel() {
  return { vx: 0, vz: 0, vy: 0, y: 0, steer: 0, roll: 0, pitch: 0, rollSpeed: 0, pitchSpeed: 0, slide: 0, spin: 0, winching: false, surface: 'grass', bump: 0, grounded: true };
}

/** Moves the cart for one frame. With nobody aboard it rolls to a stop on its brake. */
export function rollWithWeight(state, reel, wish, dt, aboard = true) {
  const c = state.cart;
  if (!reel.y) reel.y = standingHeight(state.coat, c.x, c.z, 1000);
  reel.surface = surfaceUnder(state, c.x, reel.y, c.z);
  const top = SPEEDS.cart[reel.surface];
  const fx = Math.sin(c.facing);
  const fz = Math.cos(c.facing);
  let along = reel.vx * fx + reel.vz * fz;
  let across = reel.vx * fz - reel.vz * fx;

  // The hill under the two axles, and the hill from side to side.
  const front = standingHeight(state.coat, c.x + fx * 1.7, c.z + fz * 1.7, reel.y + 2.6);
  const rear = standingHeight(state.coat, c.x - fx * 1.7, c.z - fz * 1.7, reel.y + 2.6);
  const left = standingHeight(state.coat, c.x + fz * 1.1, c.z - fx * 1.1, reel.y + 2.6);
  const right = standingHeight(state.coat, c.x - fz * 1.1, c.z + fx * 1.1, reel.y + 2.6);
  const climb = (front - rear) / 3.4;
  const tilt = (left - right) / 2.2;

  const throttle = aboard ? wish.ahead : 0;
  const before = along;
  reel.winching = false;
  if (throttle > 0) along += PUSH * clamp(1 - along / top, along > top ? -0.12 : 0, 1) * dt * (climb > 0 ? 1 + climb * 0.9 : 1);
  else if (throttle < 0) along -= (along > 0.5 ? BRAKE : PUSH * clamp(1 + along / 5, 0, 1)) * dt;
  else along = settle(along, 0, aboard ? 0.16 : 2.4, dt);
  if (reel.grounded) {
    const pullOfTheHill = 9.8 * (climb / Math.hypot(1, climb));
    if (aboard || Math.abs(climb) > 0.5) along -= pullOfTheHill * dt * (throttle > 0 && climb > 0 ? 0.42 : 0.8);
    along = clamp(along, -6, top * 1.42);
    if (climb > WINCH_SLOPE && throttle > 0) {
      reel.winching = true;
      along = Math.max(WINCH_SPEED / climb, 0.32) * Math.hypot(1, climb);
    }
  }

  // Steering bites in proportion to speed. On grass the tail lets go and she drifts.
  reel.steer = settle(reel.steer, aboard ? -wish.side : 0, 5.5, dt);
  const turning = reel.steer * clamp(Math.abs(along) / 5, 0, 1) * (1.75 - 0.75 * clamp(Math.abs(along) / 20, 0, 1)) * Math.sign(along || 1);
  if (reel.grounded) c.facing += turning * dt;
  const grip = GRIP[reel.surface] * (state.upgrades.includes('cork-grips') && reel.surface === 'grass' ? 2.4 : 1) * (aboard && wish.jumping ? 0.35 : 1);
  if (reel.grounded) {
    across -= turning * along * dt * 0.92;
    across = settle(across, 0, grip, dt);
  }
  reel.slide = across;
  const gx = Math.sin(c.facing);
  const gz = Math.cos(c.facing);
  reel.vx = gx * along + gz * across;
  reel.vz = gz * along - gx * across;

  for (const h of state.holes) {
    if (!h.sewn && Math.hypot(h.x - c.x, h.z - c.z) < 4.2 && Math.abs(along) > 3) {
      reel.vx *= 0.3;
      reel.vz *= 0.3;
      reel.bump = 1;
      reel.pitchSpeed -= 2.2;
    }
  }

  const oldX = c.x;
  const oldZ = c.z;
  c.x += reel.vx * dt;
  c.z += reel.vz * dt;
  const body = { x: c.x, z: c.z, y: reel.y };
  const met = keepOutOfWalls(body, 1.5, 2.6);
  if (met) {
    c.x = body.x;
    c.z = body.z;
    const into = reel.vx * met.nx + reel.vz * met.nz;
    if (into < 0) {
      reel.vx -= met.nx * into * 1.25;
      reel.vz -= met.nz * into * 1.25;
      reel.bump = Math.max(reel.bump, clamp(-into / 12, 0, 1));
    }
  }
  let ground = standingHeight(state.coat, c.x, c.z, reel.y + 1.6);
  const deep = waterAtItsHighest(state, c.x, c.z, ground);
  if (deep > TOO_DEEP && deep > waterAtItsHighest(state, oldX, oldZ, standingHeight(state.coat, oldX, oldZ, reel.y))) {
    c.x = oldX;
    c.z = oldZ;
    reel.vx *= -0.2;
    reel.vz *= -0.2;
    ground = standingHeight(state.coat, c.x, c.z, reel.y);
  }
  if (reel.grounded && ground < reel.y - 0.5 - Math.abs(along) * dt * 1.3) {
    reel.grounded = false;
    reel.vy = clamp(climb, -0.6, 0.6) * along * 0.5;
  }
  if (reel.grounded) reel.y = ground;
  else {
    reel.vy -= 19 * dt;
    reel.y += reel.vy * dt;
    if (reel.y <= ground) {
      reel.bump = clamp(-reel.vy / 16, 0.1, 1);
      reel.pitchSpeed -= reel.vy * 0.05;
      reel.y = ground;
      reel.grounded = true;
      reel.vy = 0;
    }
  }

  // The body sits on springs: it squats when it pulls, dives when it brakes and leans out of a corner.
  const surge = (along - before) / Math.max(dt, 1e-4);
  const spring = (value, speed, target) => speed + ((target - value) * 60 - speed * 8) * dt;
  reel.pitchSpeed = spring(reel.pitch, reel.pitchSpeed, -Math.atan(climb) - clamp(surge * 0.012, -0.12, 0.12));
  reel.rollSpeed = spring(reel.roll, reel.rollSpeed, Math.atan(tilt) + clamp(turning * along * 0.017, -0.2, 0.2));
  reel.pitch += reel.pitchSpeed * dt;
  reel.roll += reel.rollSpeed * dt;
  reel.bump = Math.max(0, reel.bump - dt * 2.6);
  reel.spin += along * dt;
  c.speed = Math.hypot(reel.vx, reel.vz);
  if (aboard) state.metresTravelled.cart += Math.hypot(c.x - oldX, c.z - oldZ);
}
