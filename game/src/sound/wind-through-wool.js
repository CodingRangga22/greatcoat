// Wind with a blanket over it. It rises with speed and height, and goes close and muffled in the Lining.
import { clamp } from '../coat/smooth-maths.js';
import { inTheLining } from '../zips/unzip-the-land-to-get-through.js';

export class WindThroughWool {
  constructor(c, noise, out) {
    this.c = c;
    this.source = c.createBufferSource();
    this.source.buffer = noise;
    this.source.loop = true;
    this.wool = c.createBiquadFilter();
    this.wool.type = 'lowpass';
    this.wool.frequency.value = 320;
    this.body = c.createBiquadFilter();
    this.body.type = 'peaking';
    this.body.frequency.value = 210;
    this.body.gain.value = 7;
    this.level = c.createGain();
    this.level.gain.value = 0.02;
    this.source.connect(this.wool).connect(this.body).connect(this.level).connect(out);
    this.source.start();
    this.gust = 0;
  }

  blow({ state, speed }, dt) {
    this.gust += dt;
    const m = state.mender;
    const below = inTheLining(state.coat, m.x, m.z, m.y);
    const gusty = 0.75 + 0.25 * Math.sin(this.gust * 0.6) + 0.12 * Math.sin(this.gust * 1.7);
    const loud = (0.035 + clamp(speed / 30, 0, 1) * 0.13 + clamp(m.y / 400, 0, 1) * 0.07) * gusty * (below ? 0.5 : 1);
    const now = this.c.currentTime;
    this.level.gain.setTargetAtTime(loud, now, 0.25);
    this.wool.frequency.setTargetAtTime(below ? 190 : 300 + speed * 26 + (m.mode === 'glide' ? 260 : 0), now, 0.3);
  }
}
