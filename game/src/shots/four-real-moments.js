// The four pictures, each a real moment. The director plays the game to get there: it takes errands, does them, rides
// Pulls, sews zips and glides through the same functions that the keys call, then stops the clock.
import { placeAlongZip, zipById } from '../zips/12-zips.js';
import { THINGS_TO_NOTICE } from '../notice/72-things-to-notice.js';
import { crossingsOf } from '../zips/plank-bridges-where-roads-were-cut.js';
import { besideThePull } from '../routes/travel-graph.js';
import { climbOntoThePull, pullStands } from '../zips/ride-the-pull.js';
import { openHandkerchief } from '../travel/glide-on-his-breath.js';
import { errandInHand, takeErrand } from '../errands/doing-an-errand.js';
import { NO_WISH } from '../play/keys-and-mouse.js';
import { doTheDeed, sewIt } from '../play/doing-the-deed.js';
import { zipToSew } from '../play/what-is-in-reach.js';
import { DAYS_TO_FIRST_FROST } from '../play/state-of-the-game.js';
import { landmarkById } from '../landmarks/24-landmarks.js';
import { ENDINGS, endTheWeek } from '../story/three-endings.js';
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

/** She sets off this far short of the lane, so as to be going fast when it is two seconds away. */
const RUN_UP = 150;
/** Behind the Pull, above and to the west of the torn edge, looking up the seam that is still shut to his whole face. */
const COVER_TRIPOD = (p) => ({ at: [p.x - 27, p.y + 27, p.z + 60], to: [p.x + 185, -235, -1960], fov: 58 });

const MAP_TRIPOD = (m) => ({ at: [m.x + 1.1, m.y + 2.3, m.z + 4.3], to: [m.x - 7.4, m.y + 1.6, m.z - 36], fov: 54 });
/** High enough for the whole of the coat's front, from the hem to his hat, with Dorrie and her handkerchief at the left. */
const GLIDE_TRIPOD = (m) => ({ at: [m.x + 6.25, m.y + 3.07, m.z + 11.60], to: [m.x + 6.25, m.y - 318, m.z - 952.00], fov: 60 });

/** The fourth day's coat: roads for ever up the front, along the hip, the hem and the left sleeve, and three seams shut. */
const THE_COAT_SHE_MADE = [['long', 'open'], ['hip', 'open'], ['hem', 'open'], ['left', 'open'], ['lining', 'shut'], ['hand', 'shut'], ['breast', 'shut']];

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
  /** Late afternoon, on the Pull of the Long Zip, with a sack of his own wool for the mill. In two seconds it will cut
   *  Hop Lane, where a carter has pulled up short, and Breast Pocket Town has come down to its edge to wave. */
  cover(game) {
    const { state, ride } = game;
    for (const id of FIRST_DAYS_WORK) doErrand(game, id);
    noticeSomething(game, 'path');
    takeErrand(state, 'mill-wool');
    doTheDeed(game, { deed: 'pick', step: errandInHand(state).step });
    const lane = crossingsOf('long').find((c) => c.road === 'hop');
    rideOpen(game, 'long', lane.s - RUN_UP);
    state.hour = 16;
    state.chosenWay = 'through';
    climbOntoThePull(state, ride, zipById('long'));
    ride.towsCart = true;
    while (lane.s - state.coat.openMetres.long > ride.speed * 2) run(game, TICK, { ahead: 1 });
    state.seconds = 90;
    state.breathClock = 22;
    clearTheNews(game);
    game.taughtAll = true;
    game.camera.tripod = COVER_TRIPOD(pullStands(state, zipById('long')));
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

  /** The fourth afternoon, high over the skirts under the handkerchief, with the country as she has sewn it below. */
  glide(game) {
    const { state, walker, glider } = game;
    for (const id of FIRST_DAYS_WORK.slice(0, 5)) doErrand(game, id);
    for (const [zip, fate] of THE_COAT_SHE_MADE) sewAt(game, zip, fate);
    goTo(game, 40, 1500, Math.PI);
    while (state.day < 4) { state.hour = 5.95; run(game, 3); }
    state.hour = 17;
    takeErrand(state, 'bite-lake');
    state.hour = 18.3;
    state.mender.y = 600;
    walker.grounded = false;
    openHandkerchief(state, walker, glider);
    Object.assign(state.mender, { x: -20, z: 2000, y: 640 });
    state.breathClock = 14;
    run(game, 0.9, { side: -0.35 });
    clearTheNews(game);
    game.taughtAll = true;
    state.seconds = Math.max(state.seconds, 200);
    Object.assign(state.mender, { x: -40, y: 420, z: 1590, facing: Math.PI - 0.9 });
    game.camera.tripod = GLIDE_TRIPOD(state.mender);
  },

  /** The sixth dawn, on the planks under his chin, ten seconds after she has told him about the kettle. */
  ending(game) {
    const { state } = game;
    for (const id of FIRST_DAYS_WORK) doErrand(game, id);
    for (const [zip, fate] of THE_COAT_SHE_MADE) sewAt(game, zip, fate);
    const things = [...THINGS_TO_NOTICE];
    const wake = ENDINGS.find((e) => e.id === 'wake-him');
    while (!wake.ready(state)) { const t = things.shift(); goTo(game, t.x, t.z + 7, Math.PI); run(game, 4); }
    goTo(game, ...landmarkById('chin').stop, Math.PI);
    state.day = DAYS_TO_FIRST_FROST;
    state.hour = 19;
    endTheWeek(state, 'wake-him');
    clearTheNews(game);
    game.taughtAll = true;
    run(game, 10.4);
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
