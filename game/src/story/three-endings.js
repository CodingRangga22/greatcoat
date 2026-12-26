// Three ways for the coat to end the week. Each asks for a different sort of game to have been played, follows the
// coat that she has made, and names what she sewed.
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { warmestHeCanBe, zipsSewn } from '../zips/sew-it-open-or-shut-for-good.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';

const SHUT_ENOUGH = 120;
const THINGS_KNOWN = 24;
const ERRANDS_SEWN = 12;
/** A coat hemmed open in too many places will not hold a hundred years of warmth. */
const WARM_ENOUGH_TO_SLEEP = 88;
/** Every road through the Lining has told him something already, and every seam that she shut is one less to do. */
const LESS_TO_TELL = 3;
const FEWEST_TO_TELL = 6;
const FEWEST_HANDS = 4;

const sewn = (s, fate) => zipsSewn(s.coat, fate).length;
const thingsToTell = (s) => Math.max(FEWEST_TO_TELL, THINGS_KNOWN - LESS_TO_TELL * sewn(s, 'open'));
const handsNeeded = (s) => Math.max(FEWEST_HANDS, ERRANDS_SEWN - sewn(s, 'shut'));

const listOf = (zips) => zips.map((z) => z.name.replace(/^The /, 'the ')).join(', ').replace(/, ([^,]*)$/, ' and $1');

/** The line in every ending that is about the coat she made. */
export function whatSheSewed(state) {
  const open = zipsSewn(state.coat, 'open');
  const shut = zipsSewn(state.coat, 'shut');
  if (!open.length && !shut.length) return 'You left every zip as you found it, to be opened by whoever comes next.';
  const said = [open.length ? `You sewed ${listOf(open)} open` : '', shut.length ? `${open.length ? 'and' : 'You sewed'} ${listOf(shut)} shut` : ''].filter(Boolean).join(', ');
  return `${said}. ${state.joined.length} of the 8 towns can be reached before the bread is cold.`;
}

export const ENDINGS = [
  {
    id: 'sleep-on',
    title: 'Button him up',
    does: 'He sleeps on, warm, for another hundred years.',
    needs: (s) => (warmestHeCanBe(s.coat) < WARM_ENOUGH_TO_SLEEP ? 'fewer zips sewn open than you have made' : 'all 9 buttons done up and the zips shut'),
    ready: (s) => BUTTONS.every((b) => s.coat.buttons[b.id]) && openMetresOfCoat(s.coat) < SHUT_ENOUGH && warmestHeCanBe(s.coat) >= WARM_ENOUGH_TO_SLEEP,
    says: ['You do up the last button and pat it.', 'He sighs. Every weathercock in the country turns once.', 'In the morning there is frost on the sea, and none on the coat.'],
  },
  {
    id: 'wake-him',
    title: 'Wake him',
    does: 'He gets up, very carefully, and the country walks south.',
    needs: (s) => `${thingsToTell(s)} things noticed, so that you know what to say to him`,
    ready: (s) => s.noticed.length >= thingsToTell(s),
    says: ['You tell him about the kettle, and the baker, and the mole who is the baker.', 'One eye opens. It is the size of a pond, and kind.', 'He stands up so slowly that nobody spills their tea, and wades south with all of you on.'],
  },
  {
    id: 'take-it-in',
    title: 'Take the coat in',
    does: 'You cut him a smaller, warmer one, and sew the country back on.',
    needs: (s) => `${handsNeeded(s)} errands done, so that everyone will lend a hand`,
    ready: (s) => s.errandsDone.length >= handsNeeded(s),
    says: ['It takes everybody. Hob measures, and does not round up.', 'The sleeves come in, the hem goes up, and the Long Zip is a little shorter.', 'It fits. It has never fitted before. He smiles in his sleep.'],
  },
];

/** Settles it. The country goes on afterwards, changed. */
export function endTheWeek(state, id) {
  const ending = ENDINGS.find((e) => e.id === id);
  if (!ending || !ending.ready(state)) return null;
  state.ending = id;
  state.warmth = warmestHeCanBe(state.coat);
  return ending;
}
