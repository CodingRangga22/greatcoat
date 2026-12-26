// The Sleeper's breathing, very low and a long way off, in step with the land. Louder near the collar.
import { landRise, outBreath } from '../coat/he-breathes-and-the-land-rises.js';
import { NOSTRILS } from '../landmarks/sleeping-face-on-the-horizon.js';
import { clamp } from '../coat/smooth-maths.js';

export class HisBreathing {
  constructor(c, noise, out) {
    this.c = c;
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = 0.5;
    this.throat = c.createBiquadFilter();
    this.throat.type = 'bandpass';
    this.throat.frequency.value = 140;
    this.throat.Q.value = 1.4;
    this.level = c.createGain();
    this.level.gain.value = 0;
    source.connect(this.throat).connect(this.level).connect(out);
    source.start();
  }

  follow(state) {
    const m = state.mender;
    const near = clamp(1.25 - Math.hypot(m.x - NOSTRILS.x, m.z - NOSTRILS.z) / 2900, 0.28, 1);
    const out = outBreath(state.breathClock);
    const drawingIn = Math.max(0, landRise(state.breathClock + 6)) * (out > 0 ? 0 : 0.5);
    const now = this.c.currentTime;
    this.level.gain.setTargetAtTime((out * 0.5 + drawingIn * 0.3) * near * 0.6, now, 0.4);
    this.throat.frequency.setTargetAtTime(out > 0 ? 118 : 210, now, 0.8);
  }
}
