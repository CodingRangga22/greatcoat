// What happens when the use key is pressed. Every deed changes the state, tells the player in a few words,
// and makes its sound.
import { climbOntoThePull, stepOffThePull } from '../zips/ride-the-pull.js';
import { sewForGood, warmestHeCanBe } from '../zips/sew-it-open-or-shut-for-good.js';
import { feelTheCold } from '../coat/he-shivers-and-a-road-shuts.js';
import { deedDone } from '../errands/doing-an-errand.js';
import { standingHeight } from './solid-things.js';

const STITCHES_FOR_A_HOLE = 3;
const SEWING_SECONDS = 3;

function finishTheStep(game) {
  const done = deedDone(game.state);
  if (!done) return;
  if (!done.finished) {
    game.news.say(`GOT ${done.errand.load.toUpperCase()}`, '', 'small');
    game.sound.play('pick');
    return;
  }
  const { pins, warmth } = done.paid;
  game.news.say(`${done.errand.title.toUpperCase()}: DONE`, `${pins ? `${pins} pins` : 'late, so no pins'}, and he is ${warmth} warmer`, 'good');
  game.sound.play('paid');
  game.keep();
}

function stitch(game, hole) {
  const { state } = game;
  const needed = state.upgrades.includes('long-needle') ? 1 : STITCHES_FOR_A_HOLE;
  hole.stitches = (hole.stitches ?? 0) + 1;
  game.busy = { doing: 'mend', seconds: 0.8 };
  game.sound.play('stitch');
  if (hole.stitches < needed) return false;
  hole.sewn = true;
  return true;
}

/** Finishes a zip for good. Hemming it open lowers the warmth that he can reach, and he may feel that at once. */
export function sewIt(game, zipId, fate) {
  const { state } = game;
  const done = sewForGood(state, zipId, fate);
  if (!done) { game.sound.play('no'); return; }
  if (state.mender.mode === 'cart') getDownFromTheReel(game);
  game.busy = { doing: 'mend', seconds: SEWING_SECONDS };
  game.sound.play('stitch');
  const name = done.zip.name.toUpperCase();
  if (fate === 'open') game.news.say(`${name} SEWN OPEN`, `a road for ever, and he can be no warmer than ${warmestHeCanBe(state.coat)}`, 'good', 8);
  else game.news.say(`${name} SEWN SHUT`, 'nothing across it can ever be cut again', 'good', 8);
  const cold = feelTheCold(state, done.before, done.after);
  if (cold) game.hearTheNews([cold]);
  game.keep();
}

export function getDownFromTheReel(game) {
  const { state, walker, reel } = game;
  const m = state.mender;
  const c = state.cart;
  m.mode = 'foot';
  m.x = c.x + Math.cos(c.facing) * 2.3;
  m.z = c.z - Math.sin(c.facing) * 2.3;
  m.y = standingHeight(state.coat, m.x, m.z, reel.y + 1.5);
  Object.assign(walker, { vx: reel.vx * 0.4, vz: reel.vz * 0.4, vy: 0, grounded: true });
}

/** Does whatever `what` says is in reach. */
export function doTheDeed(game, what) {
  const { state } = game;
  const m = state.mender;
  switch (what.deed) {
    case 'fasten':
    case 'button up': {
      const id = what.step?.button ?? what.button.id;
      state.coat.buttons[id] = true;
      game.busy = { doing: 'mend', seconds: 0.9 };
      game.sound.play('button');
      if (what.step) finishTheStep(game);
      else game.news.say(`${what.button.name.toUpperCase()} DONE UP`, 'the road goes over, and he keeps more warmth', 'good');
      break;
    }
    case 'pick':
    case 'drop':
    case 'look':
      finishTheStep(game);
      break;
    case 'mend': {
      const hole = state.holes.find((h) => h.errand === state.errand.id && !h.sewn);
      if (!hole || stitch(game, hole)) finishTheStep(game);
      break;
    }
    case 'stitch':
      if (stitch(game, what.hole)) {
        state.pins += 1;
        game.news.say('HOLE MENDED', '1 pin, and the road is whole', 'good');
      }
      break;
    case 'ride':
      if (m.mode === 'cart') getDownFromTheReel(game);
      climbOntoThePull(state, game.ride, what.zip);
      game.sound.play('climb');
      break;
    case 'step off': {
      const opened = stepOffThePull(state, game.ride, game.walker);
      if (Math.abs(opened) > 30) game.afterTheRide(opened);
      break;
    }
    case 'let go':
      m.mode = 'foot';
      Object.assign(game.walker, { vx: Math.sin(m.facing) * game.glider.speed * 0.6, vz: Math.cos(m.facing) * game.glider.speed * 0.6, vy: game.glider.vy, grounded: false, airSeconds: 0 });
      game.foldedAt = game.state.seconds;
      break;
    case 'talk':
      game.pages.open('errands');
      break;
    case 'decide':
      game.pages.open('ending');
      break;
    case 'get down':
      getDownFromTheReel(game);
      break;
    case 'climb aboard':
      m.mode = 'cart';
      game.sound.play('climb');
      break;
    default:
      game.sound.play('no');
  }
}
