// Every sound in the game is made here from oscillators and noise. There are no recordings.
import { HisBreathing } from './he-breathes-in-his-sleep.js';
import { TuneForEveryRegion } from './a-small-tune-for-every-region.js';
import { WindThroughWool } from './wind-through-wool.js';

export class SoundsMadeByHand {
  constructor() {
    this.on = true;
    this.context = null;
  }

  /** Browsers only allow sound after a key or a click, so it all begins here. */
  wake() {
    if (this.context) { this.context.resume?.(); return; }
    const Context = window.AudioContext;
    if (!Context) return;
    const c = new Context();
    this.context = c;
    this.master = c.createGain();
    this.master.gain.value = this.on ? 0.8 : 0;
    const soft = c.createDynamicsCompressor();
    this.master.connect(soft).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let n = 0; n < data.length; n += 1) data[n] = Math.random() * 2 - 1;
    this.wind = new WindThroughWool(c, this.noise, this.master);
    this.breath = new HisBreathing(c, this.noise, this.master);
    this.tune = new TuneForEveryRegion(c, this.master);
    this.nextTooth = 0;
  }

  toggle() {
    this.on = !this.on;
    if (this.master) this.master.gain.setTargetAtTime(this.on ? 0.8 : 0, this.context.currentTime, 0.1);
  }

  tone(pitch, start, long, loud, { type = 'triangle', slide = 1, attack = 0.006 } = {}) {
    const c = this.context;
    const at = c.currentTime + start;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(pitch, at);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(pitch * slide, at + long);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(loud, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(this.master);
    o.start(at);
    o.stop(at + long + 0.05);
  }

  rustle(start, long, loud, pitch, narrow = 1.2, type = 'bandpass') {
    const c = this.context;
    const at = c.currentTime + start;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = pitch;
    f.Q.value = narrow;
    const g = c.createGain();
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(g).connect(this.master);
    s.start(at, Math.random());
    s.stop(at + long + 0.02);
  }

  /** Teeth going by under the Pull: a click each, lower and closer together as it gathers speed. */
  teeth(count, speed) {
    if (!this.context) return;
    const now = this.context.currentTime;
    if (now < this.nextTooth) return;
    this.nextTooth = now + 0.045;
    for (let n = 0; n < Math.min(2, count); n += 1) {
      this.rustle(n * 0.022, 0.05, 0.34, 2500 - speed * 26 + (n % 2) * 500, 7);
      this.tone(290 - speed * 2, n * 0.022, 0.07, 0.14, { type: 'square', slide: 0.5 });
    }
  }

  play(name) {
    if (!this.context || !this.on) return;
    const t = (...a) => this.tone(...a);
    const r = (...a) => this.rustle(...a);
    switch (name) {
      case 'button': r(0, 0.09, 0.4, 900, 2); t(150, 0.02, 0.22, 0.4, { slide: 0.6 }); t(98, 0.16, 0.3, 0.35, { slide: 0.7 }); break;
      case 'stitch': for (let n = 0; n < 4; n += 1) r(n * 0.17, 0.09, 0.2, 3400 + n * 260, 5); break;
      case 'pick': t(520, 0, 0.12, 0.16); t(780, 0.08, 0.16, 0.14); break;
      case 'paid': [523, 659, 784, 1047].forEach((p, n) => t(p, n * 0.085, 0.34, 0.15)); break;
      case 'notice': [784, 988, 1175].forEach((p, n) => t(p, n * 0.12, 0.6, 0.11, { type: 'sine' })); break;
      case 'arrive': [392, 523, 659].forEach((p, n) => t(p, n * 0.16, 0.7, 0.12)); break;
      case 'choose': t(640, 0, 0.06, 0.12, { type: 'square' }); break;
      case 'climb': t(180, 0, 0.12, 0.24, { slide: 0.7 }); r(0.02, 0.12, 0.14, 1300, 2); break;
      case 'whistle': t(1480, 0, 0.18, 0.12, { type: 'sine', slide: 1.35 }); t(1980, 0.2, 0.32, 0.13, { type: 'sine', slide: 0.74 }); break;
      case 'handkerchief': r(0, 0.32, 0.42, 700, 0.7); r(0.05, 0.12, 0.3, 2200, 1); break;
      case 'land': t(86, 0, 0.16, 0.42, { slide: 0.6 }); r(0, 0.12, 0.2, 500, 0.8); break;
      case 'shiver': for (let n = 0; n < 9; n += 1) t(48 + (n % 2) * 9, n * 0.1, 0.16, 0.42, { type: 'sine' }); for (let n = 0; n < 12; n += 1) r(0.25 + n * 0.12, 0.2, 0.22, 300 + Math.random() * 500, 1.5); break;
      case 'dawn': [262, 330, 392, 523, 659].forEach((p, n) => t(p, n * 0.2, 1.4, 0.1, { type: 'sine', attack: 0.1 })); break;
      case 'page': r(0, 0.18, 0.2, 2600, 0.7); break;
      case 'no': t(170, 0, 0.14, 0.18, { type: 'square', slide: 0.8 }); break;
      default: throw new Error(`no such sound: ${name}`);
    }
  }

  /** Called every frame with what there is to hear. */
  listen(game, dt) {
    if (!this.context) return;
    this.wind.blow(game, dt);
    this.breath.follow(game.state);
    this.tune.play(game.state, this.on);
    this.steps(game);
  }

  steps({ state, walker, reel }) {
    const beat = Math.floor(walker.stride / Math.PI);
    if (state.mender.mode === 'foot' && walker.grounded && walker.speed > 0.6 && beat !== this.lastStep) {
      const hard = walker.surface === 'tape' || walker.surface === 'lane';
      this.rustle(0, 0.07, 0.09, walker.wading > 0.1 ? 900 : hard ? 1500 : 480, 1.1);
    }
    this.lastStep = beat;
    const turn = Math.floor(reel.spin / 0.9);
    if (state.cart.speed > 1.5 && reel.grounded && turn !== this.lastTurn) this.rustle(0, 0.06, Math.min(0.11, state.cart.speed * 0.007), reel.surface === 'grass' ? 240 : 420, 1.6);
    if (reel.bump > 0.5 && !this.bumped) this.tone(74, 0, 0.18, 0.4, { slide: 0.6 });
    this.bumped = reel.bump > 0.5;
    this.lastTurn = turn;
  }
}
