// The decision at the Sleeper's Chin: three endings, what each needs, and what you did to earn it.
import { ENDINGS, endTheWeek, whatSheSewed } from '../story/three-endings.js';
import { label, write } from './label-maker.js';

export function endingPage(card, game, pages) {
  const { state } = game;
  if (state.ending) return afterwards(card, game, pages);
  write(label(card, 'heading'), 'First Frost is tonight. How should the coat end the week?');
  const choices = [];
  for (const ending of ENDINGS) {
    const ready = ending.ready(state);
    const node = label(card, `row${ready ? '' : ' done'}`);
    write(label(node, 'key', 'b'), choices.length + 1);
    const words = label(node, 'words');
    write(label(words, 'name'), ending.title);
    write(label(words, 'line'), ending.does);
    write(label(node, 'side'), ready ? 'READY' : `needs ${ending.needs(state)}`);
    const act = () => {
      if (!endTheWeek(state, ending.id)) { game.sound.play('no'); return; }
      game.sound.play('dawn');
      game.keep();
      pages.write();
    };
    choices.push(act);
    node.addEventListener('click', act);
  }
  write(label(card, 'foot'), 'Press a number, or Esc to think about it');
  return choices;
}

function afterwards(card, game, pages) {
  const { state } = game;
  const ending = ENDINGS.find((e) => e.id === state.ending);
  write(label(card, 'heading'), ending.title);
  for (const line of ending.says) write(label(card, 'quote'), line);
  write(label(card, 'quote'), whatSheSewed(state));
  const metres = Object.values(state.metresTravelled).reduce((a, b) => a + b, 0);
  write(label(card, 'line'), `${state.errandsDone.length} errands, ${state.noticed.length} things noticed, ${state.visited.length} landmarks, ${(metres / 1000).toFixed(1)} km of coat crossed.`);
  write(label(card, 'foot'), 'Enter to walk on');
  const close = () => pages.close();
  card.lastChild.addEventListener('click', close);
  return [close];
}
