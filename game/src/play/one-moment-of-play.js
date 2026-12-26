// The game itself: holds the state, and moves it on by one moment at a time. Pictures taken for a shot run
// through exactly this.
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { lookForSomethingOdd, openWhatItOpens } from '../notice/noticing-opens-the-map.js';
import { openMetresOfCoat } from '../zips/unzip-the-land-to-get-through.js';
import { newRide, rideThePull } from '../zips/ride-the-pull.js';
import { roadById } from '../routes/roads-cut-by-open-zips.js';
import { PlanWhileYouTravel } from '../routes/plan-while-you-travel.js';
import { heIsGettingUp, letHimGetUp } from '../story/he-gets-up.js';
import { bodkinGetsBored } from '../story/bodkin-opens-zips.js';
import { dawnNews } from '../story/five-days-to-first-frost.js';
import { letTheHoursGoBy } from './hours-go-by.js';
import { newReel, rollWithWeight } from '../travel/cart-has-weight-on-slopes.js';
import { canOpenHandkerchief, glideOnHisBreath, newGlider, openHandkerchief } from '../travel/glide-on-his-breath.js';
import { waterOver } from '../travel/what-is-underfoot.js';
import { newWalker, walkWithWeight } from '../travel/on-foot-with-weight.js';
import { theReelComes, whistleForTheReel } from '../travel/whistle-for-the-reel.js';
import { DistanceCamera } from '../camera/frames-the-distance.js';
import { aMothEatsTheRoad } from '../night/a-moth-eats-the-road.js';
import { closeItOrLeaveIt } from '../night/close-it-or-leave-it.js';
import { TheThirdAnswer } from '../night/or-sew-it-for-good.js';
import { doTheDeed } from './doing-the-deed.js';
import { NO_WISH } from './keys-and-mouse.js';
import { standingHeight } from './solid-things.js';
import { writeItDown } from './save-and-carry-on.js';
import { whatIsInReach, zipToSew } from './what-is-in-reach.js';
import { standClearOfTheSeam } from '../zips/stand-clear-of-the-seam.js';
import { sewnPullsRunHome } from '../zips/sew-it-open-or-shut-for-good.js';
import { townsLayPlanks } from '../zips/plank-bridges-where-roads-were-cut.js';
import { TOWNS, townById } from '../towns/8-towns-one-in-each-region.js';
import { townsWonAndLost } from '../towns/joined-or-cut-off.js';
import { whereToNext } from './where-to-next.js';

const VISIT = 34;
const OVER_HER_HEAD = 1.7;
const SAVE_EVERY = 12;
const POINTS_FOR = 2.4;
const WAYS = { way1: 'over', way2: 'through', way3: 'round' };
/** The same three keys, when the night asks its question. */
const ANSWERS = { way1: 'close', way2: 'leave', way3: 'sew' };

export class Game {
  /** `news`, `sound` and `pages` are how it talks to the player. */
  constructor(state, { news, sound, pages, aspect }) {
    Object.assign(this, { news, sound, pages });
    this.walker = newWalker();
    this.reel = newReel();
    this.glider = newGlider();
    this.ride = newRide();
    this.plan = new PlanWhileYouTravel();
    this.thirdAnswer = new TheThirdAnswer();
    this.camera = new DistanceCamera(aspect);
    this.speed = 0;
    this.sinceKept = 0;
    /** Seconds for which Dorrie still points out the way that was just chosen. */
    this.pointing = 0;
    this.takeUp(state);
  }

  takeUp(state) {
    this.state = state;
    this.busy = null;
    this.coming = null;
    this.reach = null;
    this.sewable = null;
    this.joinedBefore = null;
    this.saving = true;
    if (state.mender.mode === 'pull' || state.mender.mode === 'glide') state.mender.mode = 'foot';
    this.camera.jumpBehind(state.mender.facing);
  }

  keep() { if (this.saving) writeItDown(this.state); }

  get look() {
    const h = this.camera.heading;
    return { x: Math.sin(h), z: Math.cos(h) };
  }

  /** What opening or closing a zip just did to the country. */
  afterTheRide(opened) {
    const metres = Math.round(openMetresOfCoat(this.state.coat));
    if (opened < 0) this.news.say(metres < 30 ? 'THE COAT IS SHUT' : `${Math.round(-opened)} M SHUT AGAIN`, metres < 30 ? 'he is warming up' : `${metres} m still open`, 'good');
    else this.news.say(`${Math.round(opened)} M OPEN BEHIND YOU`, 'leave it open and he gets cold', 'cold');
    this.keep();
  }

  hearTheNews(events) {
    const { state, news, sound } = this;
    for (const e of events) {
      if (e.kind === 'shivered' || e.kind === 'turned') {
        const road = e.road ? `${e.road.name.toUpperCase()} IS SHUT.`.replaceAll(' ', '\u00a0') : '';
        news.say(`${e.kind === 'turned' ? 'HE TURNED OVER.' : 'HE SHIVERED.'} ${road}`, e.kind === 'turned' ? `${e.jammed} zips are jammed until dawn` : 'stones on the road until dawn', 'cold', 14);
        this.camera.shake = 1.1;
        sound.play('shiver');
        state.lastShut = e.road?.id ?? null;
      } else if (e.kind === 'dawn') {
        const [line, more] = dawnNews(e.day);
        news.say(line, e.opened.length ? `${e.opened.join(' and ')} open again. ${more}` : more, 'good', 9);
        sound.play('dawn');
        const laid = townsLayPlanks(state.coat);
        if (laid.length) news.say(laid.length > 1 ? `${laid.length} BRIDGES WERE LAID IN THE NIGHT` : `${laid[0].name.toUpperCase()} HAS A BRIDGE`, 'planks, bunting, and carts before breakfast', 'good', 8);
        this.keep();
      } else if (e.kind === 'hour') {
        const bored = bodkinGetsBored(state, e.hour);
        if (bored) news.say(`BODKIN OPENED ${bored.zip.name.toUpperCase()}`, `${bored.metres} m, and he has wandered off`, 'cold');
        if (e.hour === 22 || e.hour === 2) {
          const hole = aMothEatsTheRoad(state);
          if (hole) news.say(`A MOTH ATE ${roadById(hole.road).name.toUpperCase()}`, 'stitch it, or go round', 'cold');
        }
      }
    }
  }

  /** The towns notice before you do. The first answer of a morning is only how things stand. */
  hearFromTheTowns() {
    const { joined } = this.state;
    const before = this.joinedBefore;
    this.joinedBefore = joined;
    if (!before || joined.join() === before.join()) return;
    const { won, lost } = townsWonAndLost(before, joined);
    const count = `${joined.length} of ${TOWNS.length} towns joined`;
    if (lost.length) this.news.say(lost.length > 1 ? `${lost.length} TOWNS ARE CUT OFF` : `${townById(lost[0]).name.toUpperCase()} IS CUT OFF`, count, 'cold', 8);
    if (won.length) {
      this.news.say(won.length > 1 ? `${won.length} TOWNS ARE JOINED` : `${townById(won[0]).name.toUpperCase()} IS JOINED`, count, 'good', 8);
      this.sound.play('arrive');
    }
  }

  /** Opens the choice at a Pull, and asks the towns what each half of it would mean to them. */
  thinkAboutSewing(zip) {
    this.sewing = zip.id;
    this.ifSewn = null;
    this.pages.open('sew');
    this.plan.askTheTowns(this.state, zip.id).then((ifSewn) => {
      this.ifSewn = ifSewn;
      if (this.pages.current === 'sew') this.pages.write();
    });
  }

  arrive() {
    const { state } = this;
    const m = state.mender;
    for (const l of LANDMARKS) {
      if (state.visited.includes(l.id) || Math.hypot(l.stop[0] - m.x, l.stop[1] - m.z) > VISIT) continue;
      state.visited.push(l.id);
      this.news.say(l.name.toUpperCase(), l.says, 'place');
      this.sound.play('arrive');
      this.keep();
    }
  }

  takeKeys(wish) {
    const { state } = this;
    for (const tap of wish.taps) {
      if (this.dilemma && ANSWERS[tap]) this.settleTheDilemma(ANSWERS[tap]);
      else if (WAYS[tap]) {
        if (this.plan.ways.some((w) => w.way === WAYS[tap])) {
          state.chosenWay = WAYS[tap];
          this.pointing = POINTS_FOR;
          this.sound.play('choose');
        }
      } else if (tap === 'whistle') whistleForTheReel(this);
      else if (tap === 'use' && !this.busy) {
        if (this.reach) doTheDeed(this, this.reach);
        this.reach = null;
      } else if (tap === 'sew') {
        if (this.sewable && !this.busy) this.thinkAboutSewing(this.sewable);
      } else if (tap === 'map' || tap === 'errands' || tap === 'help' || tap === 'pause') this.pages.open(tap);
      else if (tap === 'sound') this.sound.toggle();
      else if (tap === 'close') this.pages.open('pause');
    }
  }

  settleTheDilemma(answer) {
    this.state.closing = answer === 'close' ? this.dilemma.zip : null;
    this.state.offToSew = answer === 'sew' ? this.dilemma.zip : null;
    this.state.leftOpenOn = this.state.day;
    this.sound.play('choose');
    this.dilemma = null;
  }

  /** One moment. While a page is open the country goes on, but nobody steers. */
  step(wish, dt) {
    const { state, walker, reel, glider, ride } = this;
    const m = state.mender;
    letHimGetUp(this, wish, dt);
    const watching = heIsGettingUp(state);
    const steering = this.pages.current || this.busy || watching ? { ...NO_WISH, taps: [] } : wish;
    this.pointing = Math.max(0, this.pointing - dt);
    if (this.busy && (this.busy.seconds -= dt) <= 0) this.busy = null;
    if (!this.pages.current && !watching) this.takeKeys(wish);

    const wasX = m.x;
    const wasZ = m.z;
    const aboard = m.mode === 'cart';
    if (m.mode === 'foot') {
      walkWithWeight(state, walker, steering, this.camera.heading, dt);
      if (!walker.grounded && steering.taps.includes('jump') && walker.airSeconds > 0.12 && canOpenHandkerchief(state, walker)) {
        openHandkerchief(state, walker, glider);
        this.sound.play('handkerchief');
      }
    } else if (m.mode === 'glide') {
      if (glideOnHisBreath(state, glider, steering, dt)) {
        m.mode = 'foot';
        Object.assign(walker, { vx: Math.sin(m.facing) * glider.speed * 0.5, vz: Math.cos(m.facing) * glider.speed * 0.5, vy: 0, grounded: true, landedHard: Math.min(1, Math.abs(glider.vy) / 9) });
        this.sound.play('land');
      }
    } else if (m.mode === 'pull') {
      const teeth = rideThePull(state, ride, steering, dt);
      if (teeth) this.sound.teeth(teeth, Math.abs(ride.speed));
      if (Math.abs(ride.speed) > 6) this.camera.shake = Math.max(this.camera.shake, Math.abs(ride.speed) * 0.0035);
    }
    if (m.mode !== 'pull' || !ride.towsCart) rollWithWeight(state, reel, steering, dt, aboard);
    else reel.y = 0;
    if (aboard && m.mode === 'cart') Object.assign(m, { x: state.cart.x, y: reel.y, z: state.cart.z, facing: state.cart.facing });
    theReelComes(this, dt);
    this.stayOutOfTheSea();
    this.speed = Math.hypot(m.x - wasX, m.z - wasZ) / dt;

    this.runningHome = sewnPullsRunHome(state.coat, dt, standClearOfTheSeam(state, walker, reel, dt));
    this.hearTheNews(letTheHoursGoBy(state, dt));
    this.arrive();
    const look = this.look;
    if (!this.pages.current && m.mode !== 'pull') {
      const thing = lookForSomethingOdd(state, m.x, m.z, look.x, look.z, dt);
      if (thing) {
        this.news.notice(thing, openWhatItOpens(state, thing));
        this.sound.play('notice');
        this.keep();
      }
    }
    this.dilemma = closeItOrLeaveIt(state);
    if (this.dilemma) this.thirdAnswer.ask(this);
    state.goal = whereToNext(state);
    if (this.plan.keepUpWith(state, dt)) this.waysChanged?.(this.plan.ways);
    if (this.plan.towns.answered) this.hearFromTheTowns();
    this.reach = whatIsInReach(state, look);
    this.sewable = zipToSew(state);
    this.thirdAnswer.whenSheGetsThere(this);
    this.camera.follow(state, this.pages.current ? NO_WISH : wish, this.speed, dt, state.seconds, this.pages.current === 'map');
    this.kickUpDust(dt);
    if ((this.sinceKept += dt) > SAVE_EVERY) {
      this.sinceKept = 0;
      this.keep();
    }
  }

  /** Out of the sea or out of a lake, somebody always fishes her out, and puts her back where she was last dry. */
  stayOutOfTheSea() {
    const { state, walker } = this;
    const m = state.mender;
    if (m.mode !== 'foot' || !walker.grounded) return;
    const deep = waterOver(state, m.x, m.z, m.y) > OVER_HER_HEAD;
    if (metresInsideTheCoat(m.x, m.z) > 3 && !deep) {
      this.lastDry = { x: m.x, z: m.z, y: m.y };
      return;
    }
    if (metresInsideTheCoat(m.x, m.z) > -4 && !deep) return;
    Object.assign(m, this.lastDry ?? this.nearestStop(m));
    Object.assign(walker, { vx: 0, vz: 0, vy: 0 });
    this.camera.jumpBehind(m.facing);
    this.news.say('WET THROUGH', 'somebody fished you out with a hook', 'small');
  }

  /** Somewhere dry, for a game that was closed while she was out over the water. */
  nearestStop({ x, z }) {
    const away = (l) => Math.hypot(l.stop[0] - x, l.stop[1] - z);
    const [sx, sz] = LANDMARKS.reduce((a, b) => (away(b) < away(a) ? b : a)).stop;
    return { x: sx, z: sz, y: standingHeight(this.state.coat, sx, sz, 1000) };
  }

  kickUpDust(dt) {
    const { state, world, reel, walker } = this;
    if (!world) return;
    if (state.mender.mode === 'pull') world.tearing.raiseDust(world.dust, state, this.ride, dt);
    const c = state.cart;
    if (c.speed > 1 && reel.grounded && reel.y) {
      world.dust.kickUp(c.x, reel.y, c.z, c.facing, c.speed, reel.slide, reel.surface, dt, state.seconds);
      if (reel.surface !== 'tape' && reel.surface !== 'lining') world.dust.press(state.coat, c.x, c.z, c.facing);
    }
    if (state.mender.mode === 'foot' && walker.wading > 0.1 && walker.speed > 1 && Math.sin(walker.stride) > 0.9) world.dust.puff(state.mender.x, state.mender.y + 0.3, state.mender.z, 'water', { size: 0.6, vy: 1.6, life: 0.6 });
  }
}
