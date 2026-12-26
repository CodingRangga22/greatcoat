// Whistle, and the Reel comes. It rolls itself over from close by; with a tin whistle it comes from anywhere.
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { groundHeight } from '../zips/unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';

const HEARS_FROM = 320;
const ROLLS_AT = 24;

export function whistleForTheReel(game) {
  const { state } = game;
  const { cart, mender } = state;
  if (mender.mode !== 'foot' || game.coming) return;
  const away = Math.hypot(cart.x - mender.x, cart.z - mender.z);
  game.sound.play('whistle');
  const anywhere = state.upgrades.includes('tin-whistle');
  if (away < 7) return;
  if (away > HEARS_FROM && !anywhere) {
    game.news.say('TOO FAR TO HEAR', `the Reel is ${Math.round(away)} m away`, 'small');
    return;
  }
  game.coming = { seconds: anywhere ? 0.35 : away / ROLLS_AT };
}

/** The first dry, level spot in a small ring round the mender. */
function aPlaceToPullUp(state) {
  const { x, z, y, facing } = state.mender;
  for (let n = 0; n < 12; n += 1) {
    const a = facing - 1.2 + n * 0.55;
    const px = x + Math.sin(a) * 4.2;
    const pz = z + Math.cos(a) * 4.2;
    const ground = groundHeight(state.coat, px, pz, y + 3);
    if (Math.abs(ground - y) < 1.6 && metresInsideTheCoat(px, pz) > 6 && closedLandHeight(px, pz) > 0.8) return { x: px, z: pz };
  }
  return null;
}

export function theReelComes(game, dt) {
  if (!game.coming) return;
  game.coming.seconds -= dt;
  if (game.coming.seconds > 0) return;
  game.coming = null;
  const place = aPlaceToPullUp(game.state);
  if (!place) {
    game.news.say('NO ROOM FOR THE REEL HERE', 'try somewhere level', 'small');
    return;
  }
  Object.assign(game.state.cart, place, { facing: game.state.mender.facing, speed: 0 });
  Object.assign(game.reel, { vx: 0, vz: 0, vy: 0, y: 0, pitch: 0, roll: 0, grounded: true, bump: 0.6 });
}
