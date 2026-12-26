// The few pages in the game: the map, the errands and Mrs Placket's shelf, help, a rest, the choice at a
// Pull, and the end of the week. One at a time, each worked by keys or by mouse, and Esc always closes it.
import { WholePattern } from '../map/unfold-the-whole-pattern.js';
import { errandsPage } from './errands-and-upgrades-page.js';
import { sewItPage } from './sew-it-page.js';
import { endingPage } from './how-it-ends-page.js';
import { helpPage, restPage } from './help-and-rest-pages.js';
import { label, show } from './label-maker.js';

const SAME_KEY = { map: 'KeyM', errands: 'KeyJ', help: 'KeyH', pause: 'KeyP', ending: 'KeyE', sew: 'KeyF' };

export class PagesThatOpen {
  constructor(root) {
    this.root = root;
    this.current = null;
    this.closedNow = false;
    this.mapPage = label(root, 'map-page');
    this.card = label(root, 'page paper');
    show(this.mapPage, false);
    show(this.card, false);
    addEventListener('keydown', (e) => this.key(e));
    this.mapPage.addEventListener('click', (e) => e.target === this.whole?.canvas && this.whole.click(e));
    this.writers = { errands: errandsPage, help: helpPage, pause: restPage, ending: endingPage, sew: sewItPage };
  }

  join(game, pattern) {
    this.game = game;
    this.whole = new WholePattern(this.mapPage, pattern);
  }

  open(name) {
    this.current = name;
    show(this.mapPage, name === 'map');
    show(this.card, name !== 'map');
    if (name === 'map') this.whole.open(this.game);
    else this.write();
    this.game.sound.play('page');
  }

  close() {
    this.current = null;
    this.closedNow = true;
    show(this.mapPage, false);
    show(this.card, false);
  }

  /** Writes the open page again, after something on it has changed. */
  write() {
    this.card.replaceChildren();
    this.choices = this.writers[this.current](this.card, this.game, this) ?? [];
  }

  key(e) {
    if (!this.current || e.repeat) return;
    if (e.code === 'Escape' || e.code === SAME_KEY[this.current]) { this.close(); return; }
    if (this.current === 'map') { this.whole.key(e.code); return; }
    const n = e.code === 'Enter' ? 0 : Number(e.code.match(/^Digit(\d)$/)?.[1]) - 1;
    this.choices[n]?.();
  }

  /** True once after a page has closed, so that the key which closed it does nothing else. */
  tookTheKey() {
    const was = this.closedNow;
    this.closedNow = false;
    return was || Boolean(this.current);
  }

  update(dt) { if (this.current === 'map') this.whole.update(dt); }
}
