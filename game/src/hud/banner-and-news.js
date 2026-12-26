// Top centre: the rule of the country while you are learning it, and after that only what has just happened.
import { squareKilometresOfCoat } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { groundHeight } from '../zips/unzip-the-land-to-get-through.js';
import { label, show, write } from './label-maker.js';

export const LEARNING_SECONDS = 150;
const HIGH_ENOUGH_TO_SEE = 170;
const wholeCoat = Math.round(squareKilometresOfCoat());

export class BannerAndNews {
  constructor(hud) {
    this.box = label(hud, 'paper banner');
    this.big = label(this.box, 'big');
    this.small = label(this.box, 'small');
    this.noticed = label(hud, 'paper noticed');
    this.noticedWord = label(this.noticed, 'kind');
    this.noticedWhat = label(this.noticed, 'name');
    this.noticedOpened = label(this.noticed, 'line');
    this.queue = [];
    this.now = null;
    this.noticeFor = 0;
  }

  /** Something has happened. Later news waits its turn; small news steps aside for large. */
  say(line, more = '', kind = 'good', seconds = 5.5) {
    const item = { line, more, kind, seconds };
    if (kind === 'cold') this.queue.unshift(item);
    else this.queue.push(item);
    if (this.queue.length > 4) this.queue.length = 4;
    if (kind === 'cold' && this.now?.kind !== 'cold') this.now = null;
  }

  notice(thing, opened) {
    write(this.noticedWord, `NOTICED: ${opened.toUpperCase()}`);
    write(this.noticedWhat, thing.truth);
    write(this.noticedOpened, '');
    show(this.noticedOpened, false);
    this.noticeFor = 7;
  }

  /** What is true all the time, when there is no news. */
  standing(state, plan) {
    const m = state.mender;
    if (m.mode === 'glide' && plan.crossable === LANDMARKS.length && m.y - groundHeight(state.coat, m.x, m.z) > HIGH_ENOUGH_TO_SEE) return { line: `${wholeCoat} KM², ALL OF IT CROSSABLE`, more: '', kind: 'wide' };
    // Half of the rule is enough for somebody who is in the middle of doing the other half.
    if (state.seconds < LEARNING_SECONDS && m.mode === 'pull') return { line: 'THE COUNTRY IS A COAT.', more: '', kind: 'rule' };
    if (state.seconds < LEARNING_SECONDS) return { line: 'THE COUNTRY IS A COAT.\nUNZIP IT TO GET THROUGH.', more: '', kind: 'rule' };
    return null;
  }

  update(state, plan, dt) {
    if (this.now && (this.now.seconds -= dt) <= 0) this.now = null;
    if (!this.now && this.queue.length) this.now = this.queue.shift();
    const says = this.now ?? this.standing(state, plan);
    show(this.box, Boolean(says));
    if (says) {
      write(this.big, says.line);
      write(this.small, says.more);
      show(this.small, Boolean(says.more));
      const name = `paper banner ${says.kind}`;
      if (this.box.className !== name) this.box.className = name;
    }
    this.noticeFor -= dt;
    show(this.noticed, this.noticeFor > 0);
    // From the air there is the whole coat to look at, so what she noticed is told in one line.
    this.noticed.classList.toggle('short', state.mender.mode === 'glide');
  }
}
