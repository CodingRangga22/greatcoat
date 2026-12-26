// Top right: how warm he is, as a zip. It does itself up as he warms and comes undone as he gets cold, with
// the two marks that matter: 60, where he shivers, and 30, where he turns over.
import { SHIVER_BELOW, TURN_OVER_BELOW } from '../coat/he-shivers-and-a-road-shuts.js';
import { settle } from '../coat/smooth-maths.js';
import { label, sharpCanvas, write } from './label-maker.js';

const WIDTH = 60;
const HEIGHT = 164;
const TEETH = 21;

export class WarmthAsAZip {
  constructor(hud) {
    this.card = label(hud, 'paper warmth');
    this.number = label(this.card, 'number');
    this.word = label(this.card, 'word');
    this.picture = sharpCanvas(this.card, 'zip', WIDTH, HEIGHT);
    this.shown = null;
    this.drawnAt = -1;
  }

  update(state, dt) {
    this.shown = this.shown === null ? state.warmth : settle(this.shown, state.warmth, 3, dt || 9);
    write(this.number, Math.round(state.warmth));
    write(this.word, state.warmth < TURN_OVER_BELOW ? 'TURNING' : state.warmth < SHIVER_BELOW ? 'COLD' : 'WARM');
    if (Math.abs(this.shown - this.drawnAt) > 0.15) this.draw(this.shown);
  }

  draw(warmth) {
    this.drawnAt = warmth;
    const b = this.picture.brush;
    const middle = WIDTH / 2 - 3;
    const top = 6;
    const run = HEIGHT - 18;
    // The Pull has climbed as far up as he is warm. Above it the zip gapes and the lining shows.
    const pullAt = top + run * (1 - warmth / 100);
    const gap = (y) => (y >= pullAt ? 0 : Math.min(13, (pullAt - y) * 0.36));
    b.clearRect(0, 0, WIDTH, HEIGHT);
    b.fillStyle = '#c3283a';
    b.beginPath();
    b.moveTo(middle - gap(top), top);
    b.lineTo(middle, pullAt);
    b.lineTo(middle + gap(top), top);
    b.fill();
    for (let n = 0; n < TEETH; n += 1) {
      const y = top + (n / (TEETH - 1)) * run;
      for (const side of [-1, 1]) {
        b.fillStyle = '#b07a1f';
        b.fillRect(middle + side * gap(y) + (side < 0 ? -8 : 0), y - 2.4 + (side > 0 ? 2 : 0), 8, 4.6);
        b.fillStyle = '#edc263';
        b.fillRect(middle + side * gap(y) + (side < 0 ? -8 : 0), y - 2.4 + (side > 0 ? 2 : 0), 8, 1.8);
      }
    }
    b.strokeStyle = '#2c211a';
    b.lineWidth = 2;
    for (const mark of [SHIVER_BELOW, TURN_OVER_BELOW]) {
      const y = top + run * (1 - mark / 100);
      b.beginPath();
      b.moveTo(middle + 16, y);
      b.lineTo(WIDTH, y);
      b.stroke();
    }
    b.fillStyle = '#2c211a';
    b.fillRect(middle - 10, pullAt - 6, 20, 15);
    b.fillStyle = '#d9a441';
    b.fillRect(middle - 8, pullAt - 4, 16, 11);
    b.fillRect(middle - 3.5, pullAt + 5, 7, 13);
  }
}
