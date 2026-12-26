// The four pictures, each a real moment. The director plays the game to get there: it takes errands, does them, rides
// Pulls, sews zips and glides through the same functions that the keys call, then stops the clock.
import { nearestZip, placeAlongZip, zipById } from '../zips/12-zips.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { besideThePull } from '../routes/travel-graph.js';
import { climbOntoThePull } from '../zips/ride-the-pull.js';
import { openHandkerchief } from '../travel/glide-on-his-breath.js';
import { errandInHand, takeErrand } from '../errands/doing-an-errand.js';
import { NO_WISH } from '../play/keys-and-mouse.js';
import { doTheDeed, sewIt } from '../play/doing-the-deed.js';
import { zipToSew } from '../play/what-is-in-reach.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { air } from '../look/haze-between-planes.js';
import { standingHeight } from '../play/solid-things.js';

const TICK = 1 / 60;

function run(game, seconds, wish = {}) {
  for (let n = 0; n < Math.round(seconds / TICK); n += 1) {
    game.step({ ...NO_WISH, ...wish, taps: [] }, TICK);
    game.world.dust.update(TICK, air.sunColour.value, 0);
  }
}

export function goTo(game, x, z, facing = game.state.mender.facing) {
  const m = game.state.mender;
  Object.assign(m, { x, z, facing, mode: 'foot', y: standingHeight(game.state.coat, x, z, 1000) });
  Object.assign(game.walker, { vx: 0, vz: 0, vy: 0, grounded: true });
  game.camera.jumpBehind(facing);
}

/** Does an errand from beginning to end, going to each place that it names. */
export function doErrand(game, id) {
  takeErrand(game.state, id);
  while (errandInHand(game.state)?.errand.id === id) {
    const { step } = errandInHand(game.state);
    goTo(game, step.x, step.z);
    run(game, 0.1);
    for (let n = 0; n < 3 && errandInHand(game.state)?.step.deed === step.deed; n += 1) doTheDeed(game, { deed: step.deed, step });
  }
}

/** Rides a Pull until `metres` of its zip are open. */
export function rideOpen(game, id, metres) {
  const { state, ride } = game;
  const p = placeAlongZip(zipById(id), 0);
  goTo(game, p.x, p.z);
  climbOntoThePull(state, ride, zipById(id));
  let left = 9000;
  while (state.coat.openMetres[id] < metres && (left -= 1) > 0) game.step({ ...NO_WISH, ahead: 1, taps: [] }, TICK);
  doTheDeed(game, { deed: 'step off' });
  state.coat.openMetres[id] = Math.min(state.coat.openMetres[id], metres);
}

const FIRST_DAYS_WORK = ['last-button', 'lamp-oil', 'fifth-button', 'skirt-lane', 'teaspoon', 'bite-lake'];

function clearTheNews(game) {
  game.news.queue.length = 0;
  game.news.now = null;
  game.news.noticeFor = 0;
}

/** Finds the first thing of a kind that is nearest to a place, and stands and looks at it until it is noticed. */
function noticeSomething(game, what) {
  const thing = THINGS_TO_NOTICE.filter((t) => t.opens === what && !game.state.noticed.includes(t.id)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
  goTo(game, thing.x, thing.z + 7, Math.PI);
  run(game, 4);
  return game.state.noticed.includes(thing.id);
}

/** Behind her and a little to the right, so that the road, the fields and the red gorge share the frame. */
const COVER_TRIPOD = ({ cart }) => ({ at: [cart.x + 3.6, closedLandHeight(cart.x, cart.z) + 7.5, cart.z + 17], to: [cart.x + 120, -100, -1960], fov: 61.5 });

const MAP_TRIPOD = (m) => ({ at: [m.x + 1.1, m.y + 2.3, m.z + 4.3], to: [m.x - 7.4, m.y + 1.6, m.z - 36], fov: 54 });
/** Just far enough out to sea for the coat to fill the frame from cuff to cuff, with Dorrie and the whole of her
 *  handkerchief in the empty sky at the left. */
const GLIDE_TRIPOD = (m) => ({ at: [m.x + 6.25, m.y + 3.07, m.z + 11.60], to: [m.x + 6.25, m.y - 264.13, m.z - 952.00], fov: 60 });
/** In line with the Great Buckle, so that the whole of his face stands inside the gate, and over the lip of the open zip. */
const NIGHT_TRIPOD = (m) => ({ at: [4, m.y + 4.6, 262], to: [262, m.y + 44, -840], fov: 54 });

const SEWN_BY_THE_THIRD_DAY = [['cuff', 'open'], ['left', 'open'], ['lining', 'shut'], ['breast', 'shut']];

/** Walks up to a Pull and sews its zip, then waits for the Pull to run home. */
function sewAt(game, id, fate) {
  const zip = zipById(id);
  const { x, z } = besideThePull(zip, game.state.coat.openMetres[id]);
  goTo(game, x, z);
  run(game, 0.1);
  if (zipToSew(game.state)?.id !== id) throw new Error(`no Pull to sew at on ${id}`);
  sewIt(game, id, fate);
  run(game, 1);
  while (game.runningHome.length) run(game, 0.5);
}

const MOMENTS = {
  /** Late afternoon at a good speed along the lip of the Long Zip, with a sack of his own wool for
   *  the mill, which stands in plain sight. From here the three ways part at once. */
  cover(game) {
    const { state, reel } = game;
    for (const id of FIRST_DAYS_WORK) doErrand(game, id);
    noticeSomething(game, 'path');
    takeErrand(state, 'mill-wool');
    doTheDeed(game, { deed: 'pick', step: errandInHand(state).step });
    const start = { x: -96, z: -404 };
    const near = nearestZip(start.x, start.z);
    rideOpen(game, 'long', near.s + 100);
    Object.assign(state.cart, { ...start, facing: Math.PI });
    state.mender.mode = 'cart';
    Object.assign(reel, { y: standingHeight(state.coat, start.x, start.z, 1000), vx: 0, vz: 0 });
    state.hour = 16;
    state.chosenWay = 'through';
    run(game, 3.1, { ahead: 1 });
    run(game, 0.55, { ahead: 1, side: -1 });
    state.seconds = 90;
    state.breathClock = 22;
    clearTheNews(game);
    game.taughtAll = true;
    game.camera.tripod = COVER_TRIPOD(state);
    game.camera.settled = false;
  },

  /** The third afternoon: the paper pattern unfolded at the hem, with what she has sewn so far, and three ways to the
   *  far shoulder that hardly meet. */
  map(game) {
    const { state } = game;
    for (const id of FIRST_DAYS_WORK.slice(0, 4)) doErrand(game, id);
    for (const [zip, fate] of SEWN_BY_THE_THIRD_DAY) sewAt(game, zip, fate);
    while (state.day < 3) { state.hour = 5.95; run(game, 3); }
    goTo(game, 300, 1148, 2.75);
    state.hour = 16.6;
    state.pinned = 'pincushion';
    game.pages.open('map');
    run(game, 0.8);
    clearTheNews(game);
    state.chosenWay = 'through';
    game.camera.jumpBehind(2.75);
    game.camera.tripod = MAP_TRIPOD(state.mender);
  },

  /** High over the hem under the handkerchief in the last gold of the day, with the whole coat below. */
  glide(game) {
    const { state, walker, glider } = game;
    for (const id of FIRST_DAYS_WORK.slice(0, 5)) doErrand(game, id);
    rideOpen(game, 'long', 1240);
    noticeSomething(game, 'path');
    takeErrand(state, 'bite-lake');
    goTo(game, 40, 1500, Math.PI);
    state.hour = 17.4;
    state.mender.y = 600;
    walker.grounded = false;
    openHandkerchief(state, walker, glider);
    Object.assign(state.mender, { x: -20, z: 2545, y: 765 });
    state.breathClock = 14;
    run(game, 0.9, { side: -0.35 });
    const noticed = game.news.noticeFor;
    clearTheNews(game);
    game.news.noticeFor = Math.max(noticed, 1);
    game.taughtAll = true;
    state.seconds = Math.max(state.seconds, 200);
    Object.assign(state.mender, { x: -38.3, y: 741.9, z: 2418.4, facing: Math.PI - 0.9 });
    game.camera.tripod = GLIDE_TRIPOD(state.mender);
  },

  /** After dark on the lip of the Long Zip, with the Great Buckle over it and one of his eyes half open. */
  night(game) {
    const { state } = game;
    for (const id of FIRST_DAYS_WORK) doErrand(game, id);
    noticeSomething(game, 'path');
    noticeSomething(game, 'lift');
    rideOpen(game, 'long', 1640);
    state.hour = 21;
    state.day = 3;
    takeErrand(state, 'collar-stud');
    goTo(game, 11.6, 256.6, Math.PI - 0.1);
    state.warmth = 60.4;
    state.seconds = Math.max(state.seconds, 200);
    clearTheNews(game);
    let left = 60 * 60;
    while (state.warmth >= 60 && (left -= 1) > 0) game.step(NO_WISH, TICK);
    run(game, 1.2, { ahead: 1 });
    game.camera.tripod = NIGHT_TRIPOD(state.mender);
  },
};

/** Plays to a moment, waits for the three ways, and leaves the clock stopped there. */
export async function playToTheMoment(game, name) {
  const moment = MOMENTS[name];
  if (!moment) throw new Error(`no such moment: ${name}`);
  game.saving = false;
  moment(game);
  const { state, plan } = game;
  game.camera.settled = false;
  game.step(NO_WISH, TICK);
  if (game.dilemma) await game.thirdAnswer.ask(game);
  if (state.goal) {
    await plan.ready;
    plan.ways = await plan.ask(state, state.mender, state.goal, 'cart');
    game.waysChanged(plan.ways);
  }
}
