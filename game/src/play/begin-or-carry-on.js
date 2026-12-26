// The cover of the game: the title over the living country, and one or two ways in.
import { whereWeLeftOff } from './save-and-carry-on.js';
import { label, write } from '../hud/label-maker.js';

export function openTheCover(opening, game, begin) {
  const kept = whereWeLeftOff();
  opening.classList.add('ready');
  opening.replaceChildren();
  write(label(opening, '', 'h1'), 'GREATCOAT');
  write(label(opening, '', 'p'), 'The country is a coat, and somebody is wearing it. Unzip a road, then sew it open or shut for good.');
  const buttons = label(opening, 'buttons');
  let begun = false;
  const start = (state) => {
    if (begun) return;
    begun = true;
    if (state) game.takeUp(state);
    opening.classList.add('gone');
    setTimeout(() => opening.remove(), 800);
    removeEventListener('keydown', byKey);
    begin();
  };
  const byKey = (e) => {
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); start(kept); }
    if (e.code === 'KeyN' && kept) start(null);
  };
  const first = label(buttons, 'start', 'button');
  write(first, kept ? `Carry on, day ${kept.day}` : 'Pick up the needle');
  first.addEventListener('click', () => start(kept));
  if (kept) {
    const again = label(buttons, 'start second', 'button');
    write(again, 'A new week (N)');
    again.addEventListener('click', () => start(null));
  }
  addEventListener('keydown', byKey);
  return start;
}
