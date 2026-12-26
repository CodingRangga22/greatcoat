// Three ways for the coat to end the week. Each asks for a different sort of game to have been played.
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';

const SHUT_ENOUGH = 120;
const THINGS_KNOWN = 24;
const ERRANDS_SEWN = 12;

export const ENDINGS = [
  {
    id: 'sleep-on',
    title: 'Button him up',
    does: 'He sleeps on, warm, for another hundred years.',
    needs: 'all 9 buttons done up and the zips shut',
    ready: (s) => BUTTONS.every((b) => s.coat.buttons[b.id]) && openMetresOfCoat(s.coat) < SHUT_ENOUGH,
    says: ['You do up the last button and pat it.', 'He sighs. Every weathercock in the country turns once.', 'In the morning there is frost on the sea, and none on the coat.'],
  },
  {
    id: 'wake-him',
    title: 'Wake him',
    does: 'He gets up, very carefully, and the country walks south.',
    needs: `${THINGS_KNOWN} things noticed, so that you know what to say to him`,
    ready: (s) => s.noticed.length >= THINGS_KNOWN,
    says: ['You tell him about the kettle, and the baker, and the mole who is the baker.', 'One eye opens. It is the size of a pond, and kind.', 'He stands up so slowly that nobody spills their tea, and wades south with all of you on.'],
  },
  {
    id: 'take-it-in',
    title: 'Take the coat in',
    does: 'You cut him a smaller, warmer one, and sew the country back on.',
    needs: `${ERRANDS_SEWN} errands done, so that everyone will lend a hand`,
    ready: (s) => s.errandsDone.length >= ERRANDS_SEWN,
    says: ['It takes everybody. Hob measures, and does not round up.', 'The sleeves come in, the hem goes up, and the Long Zip is a little shorter.', 'It fits. It has never fitted before. He smiles in his sleep.'],
  },
];

/** Settles it. The country goes on afterwards, changed. */
export function endTheWeek(state, id) {
  const ending = ENDINGS.find((e) => e.id === id);
  if (!ending || !ending.ready(state)) return null;
  state.ending = id;
  state.warmth = 100;
  return ending;
}
