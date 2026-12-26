// How to play, on one card, and a place to rest that can also start the week again.
import { forgetIt } from '../play/save-and-carry-on.js';
import { label, write } from './label-maker.js';

const KEYS = [
  ['W A S D', 'walk, drive, lean'], ['Shift', 'hurry'], ['Space', 'jump; again in the air for the handkerchief'],
  ['E', 'whatever is in reach'], ['F', 'beside a Pull: sew its zip for good'], ['1 2 3', 'choose a way'], ['M', 'unfold the map'], ['R', 'whistle for the Reel'],
  ['J', 'errands'], ['Mouse', 'drag to look, or use comma and full stop'], ['C', 'look ahead'], ['N', 'sound on or off'],
];

export function helpPage(card, game, pages) {
  write(label(card, 'heading'), 'The country is a coat');
  write(label(card, 'quote'), 'Ride a Pull to unzip the land and go through the Lining. Every metre left open lets the cold in. Do up buttons, shut zips behind you, or sew one open or shut for good, and see which towns that joins.');
  const table = label(card, 'keys');
  for (const [key, does] of KEYS) {
    write(label(table, 'key', 'b'), key);
    write(label(table, 'line'), does);
  }
  write(label(card, 'foot'), 'Enter or Esc to go on');
  card.lastChild.addEventListener('click', () => pages.close());
  return [() => pages.close()];
}

export function restPage(card, game, pages) {
  const choices = [];
  write(label(card, 'heading'), 'Resting');
  const row = (name, line, act) => {
    const node = label(card, 'row');
    choices.push(act);
    write(label(node, 'key', 'b'), choices.length);
    const words = label(node, 'words');
    write(label(words, 'name'), name);
    write(label(words, 'line'), line);
    node.addEventListener('click', act);
  };
  row('Go on', 'the country has been going on without you', () => pages.close());
  row(game.sound.on ? 'Sound off' : 'Sound on', 'teeth, wind, breathing, and a tune for every region', () => { game.sound.toggle(); pages.write(); });
  row('How to play', 'the keys, on one card', () => pages.open('help'));
  row('Start the week again', 'back to the first morning; this one is forgotten', () => { game.saving = false; forgetIt(); location.reload(); });
  write(label(card, 'foot'), 'Your week is kept in this browser');
  return choices;
}
