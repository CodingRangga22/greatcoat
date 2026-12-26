// Bottom edge: what there is in the country, and how much of it you have done. All of it is counted.
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { ZIPS } from '../zips/12-zips.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { ERRANDS } from '../errands/36-errands.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';
import { LEARNING_SECONDS } from './banner-and-news.js';
import { label, show, write } from './label-maker.js';

/** Every pair of landmarks, with the zips shut, one open, all open, all sewn open and all sewn shut. `tools/prove-crossings.mjs`
 *  walks each of these and stops at the first that cannot be made. */
export const COAT_STATES_PROVED = 5;
export const PROVEN_CROSSINGS = (LANDMARKS.length * (LANDMARKS.length - 1) * COAT_STATES_PROVED) / 2;

/** How much of the country you have done, counted from the state of the game. */
export const progressOf = (state) => [
  [`${state.visited.length}/${LANDMARKS.length}`, 'LANDMARKS'],
  [`${ZIPS.filter((z) => state.coat.openMetres[z.id] > 5).length}/${ZIPS.length}`, 'ZIPS OPEN'],
  [`${BUTTONS.filter((b) => state.coat.buttons[b.id]).length}/${BUTTONS.length}`, 'BUTTONS'],
  [`${state.errandsDone.length}/${ERRANDS.length}`, 'ERRANDS'],
  [`${state.noticed.length}/${THINGS_TO_NOTICE.length}`, 'NOTICED'],
];

export class CounterStrip {
  constructor(hud) {
    this.strip = label(hud, 'paper strip');
    this.cells = [0, 1, 2, 3, 4, 5].map(() => {
      const cell = label(this.strip, 'cell', 'span');
      return { cell, figure: label(cell, 'figure', 'b'), word: label(cell, 'word', 'span') };
    });
  }

  /** While the rule is new the strip says how much there is; after that, how much of it you have done. */
  update(state) {
    const learning = state.seconds < LEARNING_SECONDS;
    const facts = learning ? [
      [LANDMARKS.length, 'LANDMARKS'], [ZIPS.length, 'ZIPS'], [BUTTONS.length, 'BUTTONS'], [ERRANDS.length, 'ERRANDS'],
      [THINGS_TO_NOTICE.length, 'TO NOTICE'], [PROVEN_CROSSINGS, 'CROSSINGS'],
    ] : progressOf(state);
    this.cells.forEach(({ cell, figure, word }, n) => {
      show(cell, n < facts.length);
      if (n >= facts.length) return;
      write(figure, facts[n][0]);
      write(word, facts[n][1]);
    });
    this.strip.title = `${Math.round(openMetresOfCoat(state.coat))} m open to the sky`;
  }
}
