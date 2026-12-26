// What wants doing, three at a time, and at the market the six things that pins will buy.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { ERRAND_KINDS } from '../errands/errand-kinds.js';
import { UPGRADES, buyUpgrade } from '../errands/rewards-and-upgrades.js';
import { clockFace } from '../play/hours-go-by.js';
import { errandInHand, errandsOnOffer, takeErrand } from '../errands/doing-an-errand.js';
import { progressOf } from './counter-strip.js';
import { PINS_FROM_A_JOINED_TOWN } from '../errands/rewards-and-upgrades.js';
import { townOfErrand, townOfLandmark, wordFromTheTown } from '../towns/what-towns-give-and-say.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { label, write } from './label-maker.js';

const AT_THE_MARKET = 40;

export function errandsPage(card, game, pages) {
  const { state } = game;
  const choices = [];
  const row = (title, line, side, act, done = false) => {
    const node = label(card, `row${done ? ' done' : ''}`);
    const n = choices.length + 1;
    const key = label(node, 'key', 'b');
    write(key, done ? '' : n);
    const words = label(node, 'words');
    write(label(words, 'name'), title);
    write(label(words, 'line'), line);
    write(label(node, 'side'), side);
    if (done) return;
    choices.push(act);
    node.addEventListener('click', act);
  };

  // Whoever is here says first how the town stands, since that is all that anybody here talks about.
  const here = LANDMARKS.find((l) => Math.hypot(l.stop[0] - state.mender.x, l.stop[1] - state.mender.z) < AT_THE_MARKET);
  if (here) {
    const word = wordFromTheTown(state, townOfLandmark(here.id));
    const node = label(card, `town ${word.joined ? 'joined' : 'cut-off'}`);
    write(label(node, 'stands', 'b'), word.line);
    write(label(node, 'says', 'span'), ` “${word.says}”`);
  }
  const now = errandInHand(state);
  write(label(card, 'heading'), now ? 'In hand' : 'What wants doing');
  if (now) {
    write(label(card, 'quote'), `${now.errand.title}. ${now.errand.who}: “${now.errand.says}”`);
  } else {
    for (const errand of errandsOnOffer(state)) {
      row(errand.title, `${errand.who}: “${errand.says}”`, `${ERRAND_KINDS[errand.kind].name}, by ${clockFace(errand.by)}, ${errand.pins + (state.joined.includes(townOfErrand(errand).id) ? PINS_FROM_A_JOINED_TOWN : 0)} pins`, () => {
        takeErrand(state, errand.id);
        state.pinned = null;
        game.news.say(errand.title.toUpperCase(), 'three ways to go, each with its price', 'good');
        pages.close();
      });
    }
    if (!choices.length) write(label(card, 'quote'), 'Nothing. All 36 are done, and nobody can think of a thing.');
  }

  const stop = landmarkById('market').stop;
  if (Math.hypot(stop[0] - state.mender.x, stop[1] - state.mender.z) < AT_THE_MARKET) {
    write(label(card, 'heading second'), `Mrs Placket's shelf, ${state.pins} pins to spend`);
    for (const u of UPGRADES) {
      const owned = state.upgrades.includes(u.id);
      row(u.name, u.does, owned ? 'YOURS' : `${u.price} pins`, () => {
        if (buyUpgrade(state, u.id)) game.sound.play('paid');
        else game.sound.play('no');
        pages.write();
      }, owned);
    }
  }
  write(label(card, 'heading second'), 'Done so far');
  const sofar = label(card, 'sofar');
  for (const [figure, word] of progressOf(state)) {
    const cell = label(sofar, 'cell', 'span');
    write(label(cell, 'figure', 'b'), figure);
    write(label(cell, 'word', 'span'), word);
  }
  write(label(card, 'foot'), 'Press a number, or Esc to go on');
  return choices;
}
