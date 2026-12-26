// He breathes once every 40 s. The whole country rises and sinks 2 m against the sea, and his out-breath
// is a wind that a handkerchief can climb on.
import { TAU } from './smooth-maths.js';

export const BREATH_SECONDS = 40;
const RISE = 1;

/** Metres the land stands above its middle height: up as he breathes in, down as he breathes out. */
export const landRise = (seconds) => RISE * Math.sin((seconds / BREATH_SECONDS) * TAU);

/** 0 while he breathes in, up to 1 in the middle of the out-breath. */
export function outBreath(seconds) {
  const phase = (seconds / BREATH_SECONDS) % 1;
  return phase > 0.25 && phase < 0.75 ? Math.sin(((phase - 0.25) / 0.5) * Math.PI) : 0;
}

/** Shivering makes him breathe faster; the clock he breathes by runs on. */
export function breatheOn(state, dt) {
  state.breathClock += dt * (state.warmth < 60 ? 1.45 : 1);
}
