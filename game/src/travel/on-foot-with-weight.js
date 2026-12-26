// Dorrie on her own two boots: she takes a moment to get going and a moment to stop, hills cost her speed
// and breath, walls are climbed hand over hand, water is waded, and a jump is a real jump.
import { SPEEDS } from '../routes/what-each-way-costs.js';
import { surfaceUnder, waterOver } from './what-is-underfoot.js';
import { clamp, settle, turnTowards } from '../coat/smooth-maths.js';
import { keepOutOfWalls, standingHeight } from '../play/solid-things.js';

const GRAVITY = 19;
const JUMP = 7.4;
const JOG = 0.62;
const CLIMB_SPEED = 2.1;
const TOO_STEEP = 1.15;
const TOO_DEEP = 1.35;

export function newWalker() {
  return { vx: 0, vz: 0, vy: 0, grounded: true, climbing: false, wading: 0, stride: 0, landedHard: 0, airSeconds: 0, surface: 'grass' };
}

/** Moves the mender for one frame. `heading` is the way the camera looks, in radians. */
export function walkWithWeight(state, walker, wish, heading, dt) {
  const m = state.mender;
  const hob = state.upgrades.includes('hobnails');
  const wishing = Math.hypot(wish.ahead, wish.side);
  const ground = standingHeight(state.coat, m.x, m.z, m.y);
  walker.surface = surfaceUnder(state, m.x, m.y, m.z);
  walker.wading = waterOver(state, m.x, m.z, ground);

  let wantX = 0;
  let wantZ = 0;
  if (wishing) {
    const a = heading + Math.atan2(-wish.side, wish.ahead);
    wantX = Math.sin(a);
    wantZ = Math.cos(a);
    if (walker.grounded || walker.climbing) m.facing = turnTowards(m.facing, a, walker.climbing ? 14 : 10, dt);
  }

  // Feel for the ground one short pace ahead: a hill slows her, a wall is climbed.
  const reach = 0.9;
  const ahead = standingHeight(state.coat, m.x + wantX * reach, m.z + wantZ * reach, m.y + 2.4);
  const rise = wishing ? (ahead - ground) / reach : 0;
  walker.climbing = walker.grounded && rise > TOO_STEEP;
  const full = SPEEDS.foot[walker.surface] * (wish.hurry && m.breath > 0.02 ? 1 : JOG);
  let speed = full / (1 + clamp(rise, -0.15, TOO_STEEP) * 1.1);
  if (walker.climbing) speed = (CLIMB_SPEED * (hob ? 2 : 1)) / rise;
  if (walker.wading > 0.35) speed *= clamp(1.25 - walker.wading, 0.25, 1);

  const straining = (wish.hurry && wishing ? 0.045 : 0) + (rise > 0.3 && wishing && !hob ? 0.06 : 0);
  m.breath = clamp(m.breath + (straining ? -straining : 0.16) * dt, 0, 1);

  if (walker.grounded) {
    const grip = walker.surface === 'lining' ? 4.5 : wishing ? 9 : 12;
    walker.vx = settle(walker.vx, wantX * speed, grip, dt);
    walker.vz = settle(walker.vz, wantZ * speed, grip, dt);
    if (wish.taps.includes('jump')) {
      walker.vy = JUMP;
      walker.grounded = false;
      walker.jumped = true;
    }
  } else {
    walker.vx = settle(walker.vx, wantX * speed, wishing ? 1.6 : 0.4, dt);
    walker.vz = settle(walker.vz, wantZ * speed, wishing ? 1.6 : 0.4, dt);
  }

  const oldX = m.x;
  const oldZ = m.z;
  m.x += walker.vx * dt;
  m.z += walker.vz * dt;
  if (keepOutOfWalls(m, 0.45)) {
    walker.vx = (m.x - oldX) / dt;
    walker.vz = (m.z - oldZ) / dt;
  }
  let now = standingHeight(state.coat, m.x, m.z, m.y + (walker.climbing ? 2 : 0));
  const deep = waterOver(state, m.x, m.z, now);
  if (deep > TOO_DEEP && deep >= waterOver(state, oldX, oldZ, standingHeight(state.coat, oldX, oldZ, m.y))) {
    // Too deep and far too cold: back to the shallows. Out of the deep she may always go.
    m.x = oldX;
    m.z = oldZ;
    walker.vx *= -0.3;
    walker.vz *= -0.3;
    now = standingHeight(state.coat, m.x, m.z, m.y);
  }

  walker.landedHard = Math.max(0, walker.landedHard - dt * 3);
  if (walker.grounded) {
    walker.airSeconds = 0;
    if (now < m.y - 0.55 - Math.hypot(walker.vx, walker.vz) * dt * 1.4) {
      walker.grounded = false;
      walker.vy = 0;
    } else m.y = now;
  }
  if (!walker.grounded) {
    walker.airSeconds += dt;
    walker.vy -= GRAVITY * dt;
    m.y += walker.vy * dt;
    if (m.y <= now) {
      m.y = now;
      walker.landedHard = clamp(-walker.vy / 14, 0, 1);
      walker.vy = 0;
      walker.grounded = true;
      walker.jumped = false;
    }
  }
  const went = Math.hypot(m.x - oldX, m.z - oldZ);
  walker.speed = went / dt;
  walker.stride += walker.climbing ? dt * 3.2 : went * 1.25;
  state.metresTravelled.foot += went;
}
