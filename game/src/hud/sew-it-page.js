// The choice at the Pull, on one card: sew the zip open, sew it shut, or leave it. Each says what it will do to the
// towns and to him before you choose, because there is no unpicking red thread.
import { zipById } from '../zips/12-zips.js';
import { coatWithSewn, warmestHeCanBe } from '../zips/sew-it-open-or-shut-for-good.js';
import { crossingsOf } from '../zips/plank-bridges-where-roads-were-cut.js';
import { TOWNS, townById } from '../towns/8-towns-one-in-each-region.js';
import { townsWonAndLost } from '../towns/joined-or-cut-off.js';
import { sewIt } from '../play/doing-the-deed.js';
import { label, write } from './label-maker.js';

const named = (ids) => ids.map((id) => townById(id).name).join(', ').replace(/, ([^,]*)$/, ' and $1');

/** What a fate does to the towns, in one plain line. */
function whatItDoes(state, zip, fate, joinedThen) {
  const { won, lost } = townsWonAndLost(state.joined, joinedThen);
  const towns = [won.length ? `Joins ${named(won)}.` : '', lost.length ? `Cuts off ${named(lost)}.` : ''].filter(Boolean).join(' ') || `${joinedThen.length} of ${TOWNS.length} towns joined, as now.`;
  const roads = new Set(crossingsOf(zip.id).map((c) => c.name)).size;
  if (fate === 'open') return `${towns} The Lining is a road for ever${roads ? `, with ${roads === 1 ? 'a bridge' : `${roads} bridges`} by morning` : ''}.`;
  return `${towns} ${roads ? `No cold can shut the ${roads === 1 ? 'road' : `${roads} roads`} across it.` : 'No road crosses it.'} The way through is gone.`;
}

export function sewItPage(card, game, pages) {
  const { state } = game;
  const zip = zipById(game.sewing);
  const now = warmestHeCanBe(state.coat);
  write(label(card, 'heading'), `${zip.name}: finish it for good?`);
  write(label(card, 'quote'), 'Red thread. There is no unpicking it.');
  const choices = [];
  const row = (kind, title, line, side, act) => {
    const node = label(card, `row ${kind}`);
    choices.push(act);
    write(label(node, 'key', 'b'), choices.length);
    const words = label(node, 'words');
    write(label(words, 'name'), title);
    write(label(words, 'line'), line);
    write(label(node, 'side'), side);
    node.addEventListener('click', act);
  };
  for (const [fate, title] of [['open', 'Sew it open'], ['shut', 'Sew it shut']]) {
    const then = warmestHeCanBe(coatWithSewn(state.coat, zip.id, fate));
    const line = game.ifSewn ? whatItDoes(state, zip, fate, game.ifSewn[fate]) : 'Asking the towns...';
    row(`sew-${fate}`, title, line, then === now ? `warmest ${now}, as now` : `warmest ${now} to ${then}`, () => {
      pages.close();
      sewIt(game, zip.id, fate);
    });
  }
  row('leave', 'Leave it', 'Ride it open or shut whenever you like. So can Bodkin.', `warmest ${now}`, () => pages.close());
  write(label(card, 'foot'), 'Press a number, or Esc to think about it');
  return choices;
}
