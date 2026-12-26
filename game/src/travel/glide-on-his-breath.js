// The Handkerchief. Jump and hold it open: it sinks slowly, turns by leaning, and climbs on three winds.
// They are his out-breath, the warm air over an open zip, and the rising winds that you have noticed.
import { nearestZip } from '../zips/12-zips.js';
import { outBreath } from '../coat/he-breathes-and-the-land-rises.js';
import { windsThatRise } from '../notice/noticing-opens-the-map.js';
import { howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { clamp, settle } from '../coat/smooth-maths.js';
import { keepOutOfWalls, standingHeight } from '../play/solid-things.js';

const CRUISE = 15;
const SINK = 2.1;
const CEILING = 640;

export const newGlider = () => ({ speed: 0, vy: 0, bank: 0, pitch: 0, lift: 0, open: 0 });

/** Metres a second of rising air at a place. Low ground gets all of his breath, great heights little. */
export function risingAir(state, x, y, z) {
  const ground = standingHeight(state.coat, x, z, y);
  const high = y - ground;
  let lift = outBreath(state.breathClock) * 5.4 * clamp(1.15 - high / 260, 0.15, 1);
  const near = nearestZip(x, z);
  if (near && Math.abs(near.across) < 34 && near.s > 0) lift += 3.4 * howOpen(state.coat.openMetres[near.zip.id], near.s) * clamp(1.2 - high / 180, 0, 1);
  for (const w of windsThatRise(state)) {
    const away = Math.hypot(w.x - x, w.z - z);
    if (away < 60) lift += 9 * (1 - away / 60) * clamp(1.2 - high / 300, 0, 1);
  }
  return lift;
}

/** Can the handkerchief be opened now? It needs height, or a breath to stand on. */
export function canOpenHandkerchief(state, walker) {
  if (walker.grounded) return false;
  const m = state.mender;
  const high = m.y - standingHeight(state.coat, m.x, m.z, m.y);
  return high > 3.2 || (walker.airSeconds > 0.18 && risingAir(state, m.x, m.y, m.z) > 2.6);
}

export function openHandkerchief(state, walker, glider) {
  state.mender.mode = 'glide';
  glider.speed = Math.max(9, Math.hypot(walker.vx, walker.vz));
  // The air is already moving when the cloth fills, so it takes your weight at once.
  const m = state.mender;
  glider.lift = risingAir(state, m.x, m.y, m.z);
  glider.vy = Math.max(walker.vy * 0.5, glider.lift * 1.5 - SINK, 0);
  glider.open = 0;
}

/** Moves the mender through the air for one frame. Returns true when she has landed. */
export function glideOnHisBreath(state, glider, wish, dt) {
  const m = state.mender;
  const sink = SINK * (state.upgrades.includes('silk-hem') ? 0.66 : 1);
  glider.open = settle(glider.open, 1, 7, dt);
  glider.bank = settle(glider.bank, -wish.side * 0.62, 3.2, dt);
  m.facing += glider.bank * 1.25 * dt;
  glider.pitch = settle(glider.pitch, wish.ahead, 2.4, dt);
  glider.speed = settle(glider.speed, CRUISE + glider.pitch * 6.5, 0.9, dt);
  glider.lift = settle(glider.lift, risingAir(state, m.x, m.y, m.z), 2, dt);
  const fall = -sink - Math.max(0, glider.pitch) * 3.4 - Math.abs(glider.bank) * 1.4 + Math.max(0, -glider.pitch) * 0.7;
  glider.vy = settle(glider.vy, fall + glider.lift * (m.y > CEILING ? 0 : 1), 1.8, dt);
  const oldX = m.x;
  const oldZ = m.z;
  m.x += Math.sin(m.facing) * glider.speed * dt;
  m.z += Math.cos(m.facing) * glider.speed * dt;
  m.y += glider.vy * dt;
  if (keepOutOfWalls(m, 0.6, 2.5)) glider.speed *= 0.6;
  state.metresTravelled.glide += Math.hypot(m.x - oldX, m.z - oldZ);
  const ground = standingHeight(state.coat, m.x, m.z, m.y);
  if (m.y <= ground + 0.05) {
    m.y = ground;
    return true;
  }
  return false;
}
