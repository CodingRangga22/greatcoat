// Bottom edge: what there is in the country, and how much of it you have done. All of it is counted.
import { ERRANDS } from '../errands/36-errands.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { ZIPS } from '../zips/12-zips.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';
import { label, write } from './label-maker.js';

export class CounterStrip {
  constructor(hud) {
    this.strip = label(hud, 'paper strip');
    this.cells = {};
    for (const name of ['LANDMARKS', 'ZIPS OPEN', 'BUTTONS', 'ERRANDS', 'NOTICED', 'PINS']) {
      const cell = label(this.strip, 'cell', 'span');
      this.cells[name] = label(cell, 'figure', 'b');
      cell.append(` ${name}`);
    }
  }

  update(state) {
    const put = (name, done, all) => write(this.cells[name], all === undefined ? done : `${done}/${all}`);
    put('LANDMARKS', state.visited.length, LANDMARKS.length);
    put('ZIPS OPEN', ZIPS.filter((z) => state.coat.openMetres[z.id] > 5).length, ZIPS.length);
    put('BUTTONS', BUTTONS.filter((b) => state.coat.buttons[b.id]).length, BUTTONS.length);
    put('ERRANDS', state.errandsDone.length, ERRANDS.length);
    put('NOTICED', state.noticed.length, THINGS_TO_NOTICE.length);
    put('PINS', state.pins);
    this.strip.title = `${Math.round(openMetresOfCoat(state.coat))} m open to the sky`;
  }
}
