// The four pictures, each a real moment. The director plays the game to get there: it takes errands, does
// them, rides Pulls, drives and glides through the same functions that the keys call, then stops the clock.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { nearestZip, placeAlongZip, zipById } from '../zips/12-zips.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { climbOntoThePull } from '../zips/ride-the-pull.js';
import { openHandkerchief } from '../travel/glide-on-his-breath.js';
import { errandInHand, takeErrand } from '../errands/doing-an-errand.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { NO_WISH } from '../play/keys-and-mouse.js';
import { doTheDeed } from '../play/doing-the-deed.js';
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
const COVER_TRIPOD = ({ cart }) => ({ at: [cart.x + 2, closedLandHeight(cart.x, cart.z) + 7.8, cart.z + 16], to: [cart.x - 130, -90, -1960], fov: 57.5 });

const MAP_TRIPOD = (m) => ({ at: [m.x + 1.1, m.y + 2.3, m.z + 4.3], to: [m.x - 7.4, m.y + 1.6, m.z - 36], fov: 54 });
const GLIDE_TRIPOD = (m) => ({ at: [m.x - 5.2, m.y + 5, m.z + 13.5], to: [m.x - 235, 0, 190], fov: 66 });
const NIGHT_TRIPOD = (m) => ({ at: [m.x + 2.4, m.y + 5.2, m.z + 9.4], to: [120, -110, -900], fov: 60 });

const MOMENTS = {
  /** Late afternoon beside the Tape Measure Road, on the lip of the Long Zip, with a sack of
   *  his own wool for the mill. From here the three ways part at once: ahead over the fields, right to the Pull, left by tape. */
  cover(game) {
    const { state, reel } = game;
    for (const id of FIRST_DAYS_WORK) doErrand(game, id);
    noticeSomething(game, 'path');
    takeErrand(state, 'mill-wool');
    doTheDeed(game, { deed: 'pick', step: errandInHand(state).step });
    const start = { x: -54, z: -114 };
    const near = nearestZip(start.x, start.z);
    rideOpen(game, 'long', near.s + 55);
    Object.assign(state.cart, { ...start, facing: Math.PI + 0.12 });
    state.mender.mode = 'cart';
    Object.assign(reel, { y: standingHeight(state.coat, start.x, start.z, 1000), vx: 0, vz: 0 });
    state.hour = 16;
    state.chosenWay = 'through';
    run(game, 0.6);
    state.seconds = 90;
    state.breathClock = 22;
    clearTheNews(game);
    game.taughtAll = true;
    game.pointing = 1;
    game.camera.tripod = COVER_TRIPOD(state);
    game.camera.settled = false;
  },

  /** The paper pattern unfolded at the hem, beside the Hem Zip: from here to the far cuff, right across him. */
  map(game) {
    const { state } = game;
    for (const id of FIRST_DAYS_WORK.slice(0, 4)) doErrand(game, id);
    goTo(game, 460, 1192, 2.37);
    state.hour = 16.6;
    state.pinned = 'orchard';
    game.pages.open('map');
    run(game, 0.8);
    clearTheNews(game);
    state.chosenWay = 'through';
    game.camera.jumpBehind(2.37);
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
    state.hour = 17.2;
    state.mender.y = 600;
    walker.grounded = false;
    openHandkerchief(state, walker, glider);
    Object.assign(state.mender, { x: 120, z: 1960 });
    state.breathClock = 14;
    run(game, 0.9, { side: -0.35 });
    const noticed = game.news.noticeFor;
    clearTheNews(game);
    game.news.noticeFor = Math.max(noticed, 1);
    game.taughtAll = true;
    state.seconds = Math.max(state.seconds, 200);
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
    const near = placeAlongZip(zipById('long'), 1140);
    goTo(game, near.x + near.tz * 24, near.z - near.tx * 24, Math.PI - 0.1);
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
  if (state.goal) {
    await plan.ready;
    plan.ways = await plan.ask(state, state.mender, state.goal, 'cart');
    game.waysChanged(plan.ways);
  }
}
