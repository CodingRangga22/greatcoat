// Eight small tunes, one for each region, written for this game and played on something between a music box
// and a harmonium. A tune plays now and then rather than all the time, and more slowly after dark.
import { regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { isNight } from '../coat/leave-it-open-and-he-gets-cold.js';

// Notes are steps of the scale from the home note; a dot holds, a dash rests.
const TUNES = {
  collar: { home: 293.7, scale: [0, 2, 3, 7, 9], beat: 0.62, line: '4 . 3 . 2 . 0 . 2 3 4 . 7 . . . 6 . 4 . 3 . 2 . 0 . . . - - - -', bass: '0 . . . 3 . . . 0 . . . 2 . . .' },
  chest: { home: 261.6, scale: [0, 2, 4, 7, 9], beat: 0.4, line: '0 2 3 . 4 . 3 2 3 . 0 . 2 . . . 0 2 3 . 4 . 5 4 3 2 0 . 0 . . .', bass: '0 . 2 . 3 . 2 . 0 . 2 . 3 . 0 .' },
  belt: { home: 220, scale: [0, 2, 3, 5, 7, 10], beat: 0.36, line: '0 . 4 3 2 . 0 . 0 2 3 4 3 . . . 4 . 5 4 3 . 2 . 0 2 1 0 0 . . .', bass: '0 0 . 4 0 0 . 4 3 3 . 5 0 0 . .' },
  hip: { home: 329.6, scale: [0, 2, 4, 5, 7, 9], beat: 0.32, line: '4 4 3 2 0 . 2 . 3 3 2 0 2 . . . 4 4 5 4 3 . 2 . 0 2 3 2 0 . . .', bass: '0 . 4 . 3 . 4 . 0 . 4 . 3 4 0 .' },
  skirts: { home: 246.9, scale: [0, 2, 4, 7, 9], beat: 0.5, line: '2 . 3 4 . . 3 . 2 . 0 . . . . . 2 . 3 4 . . 6 . 5 . 4 . . . . .', bass: '0 . . 2 . . 3 . 0 . . 2 . . . .' },
  hem: { home: 196, scale: [0, 2, 3, 5, 7, 8], beat: 0.56, line: '4 . . 3 2 . . 0 2 . . . . . - - 4 . . 5 4 . . 2 0 . . . . . - -', bass: '0 . . 4 . . 0 . 2 . . 4 . . . .' },
  'left-sleeve': { home: 277.2, scale: [0, 2, 4, 5, 7, 11], beat: 0.42, line: '0 . 2 . 4 3 2 . 3 . 5 4 . . . . 6 . 4 . 3 2 0 . 1 . 0 . . . . .', bass: '0 . 4 . 2 . 4 . 3 . 4 . 0 . . .' },
  'right-sleeve': { home: 233.1, scale: [0, 2, 3, 7, 10], beat: 0.66, line: '0 . . 3 . . 4 . 3 . . 2 . . . . 0 . . 4 . . 5 . 3 . . . . . - -', bass: '0 . . . 3 . . . 4 . . . 0 . . .' },
};
const REST_SECONDS = 26;

export class TuneForEveryRegion {
  constructor(c, out) {
    this.c = c;
    this.out = c.createGain();
    this.out.gain.value = 0.5;
    const room = c.createDelay(1);
    room.delayTime.value = 0.31;
    const back = c.createGain();
    back.gain.value = 0.3;
    this.out.connect(out);
    this.out.connect(room);
    room.connect(back).connect(room);
    back.connect(out);
    this.quietUntil = c.currentTime + 2;
    this.region = null;
  }

  pitch(tune, step, octave = 0) {
    const n = tune.scale.length;
    return tune.home * 2 ** ((tune.scale[((step % n) + n) % n] + 12 * (Math.floor(step / n) + octave)) / 12);
  }

  pluck(pitch, at, long, loud, soft) {
    const c = this.c;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(loud, at + (soft ? 0.09 : 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    for (const [times, share, type] of soft ? [[1, 1, 'triangle'], [2.003, 0.22, 'sine']] : [[1, 1, 'sine'], [3.01, 0.16, 'sine'], [2, 0.2, 'triangle']]) {
      const o = c.createOscillator();
      const s = c.createGain();
      s.gain.value = share;
      o.type = type;
      o.frequency.value = pitch * times;
      o.connect(s).connect(g);
      o.start(at);
      o.stop(at + long + 0.05);
    }
    g.connect(this.out);
  }

  /** Begins a tune when it is time for one, or when a new region has been walked into. */
  play(state, on) {
    const now = this.c.currentTime;
    const region = regionOfTheCoatAt(state.mender.x, state.mender.z);
    if (region !== this.region && now > this.quietUntil - REST_SECONDS + 4) this.quietUntil = Math.min(this.quietUntil, now + 1.5);
    this.region = region;
    if (!on || now < this.quietUntil || !TUNES[region]) return;
    const tune = TUNES[region];
    const beat = tune.beat * (isNight(state.hour) ? 1.5 : 1);
    const start = now + 0.15;
    const run = (notes, octave, loud, soft, each) => {
      const steps = notes.split(' ');
      steps.forEach((s, n) => {
        if (s === '.' || s === '-') return;
        let held = 1;
        while (steps[n + held] === '.') held += 1;
        this.pluck(this.pitch(tune, Number(s), octave), start + n * beat * each, Math.max(0.5, held * beat * each * 1.5), loud, soft);
      });
      return steps.length * beat * each;
    };
    const long = run(tune.line, 0, 0.13, false, 1);
    run(tune.bass, -1, 0.085, true, 2);
    this.quietUntil = start + long + REST_SECONDS;
  }
}
