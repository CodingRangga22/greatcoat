// Asks for three new ways whenever the answer could have changed: you moved, he shivered, a zip opened.

const MOVED = 24;
const EVERY_SECONDS = 1.2;

/** Everything about the coat that a route depends on, as one short word. */
const coatWord = (state) => [Object.values(state.coat.openMetres).map((m) => Math.round(m / 12)).join(), JSON.stringify(state.coat.sewn), state.coat.bridged.length, Object.values(state.coat.buttons).map(Number).join(''), state.shutRoads.join(), state.jammedZips.join(), state.holes.filter((h) => !h.sewn).length, state.noticed.length, Math.floor(state.hour * 2)].join('|');

export class PlanWhileYouTravel {
  constructor() {
    this.worker = new Worker(new URL('./planner-worker.js', import.meta.url), { type: 'module' });
    this.ways = [];
    /** How many of the landmarks can be reached from here with the coat as it is. */
    this.crossable = 0;
    /** Which towns a carter can reach, how long he takes, and the way that he goes. */
    this.towns = { joined: [], seconds: {}, carters: {} };
    this.townsWord = '';
    this.asked = null;
    this.number = 0;
    this.since = 0;
    this.waiting = new Map();
    this.ready = new Promise((done) => { this.worker.addEventListener('message', ({ data }) => data.ready && done()); });
    this.worker.addEventListener('message', ({ data }) => {
      const done = this.waiting.get(data.ask);
      if (!done) return;
      this.waiting.delete(data.ask);
      if (data.ways) this.crossable = data.crossable;
      done(data);
    });
  }

  /** The ways from here to there, for the coat as it is now. */
  ask(state, from, to, by) {
    this.number += 1;
    const ask = this.number;
    this.worker.postMessage({ ask, state: JSON.parse(JSON.stringify(state)), from: { x: from.x, z: from.z }, to: { x: to.x, z: to.z }, by });
    return new Promise((done) => { this.waiting.set(ask, done); }).then(({ ways, towns }) => {
      this.hearFromTheTowns(state, towns);
      return ways;
    });
  }

  /** Who is joined now, and who would be if a zip were sewn open, or shut. */
  askTheTowns(state, zip = null) {
    this.number += 1;
    const ask = this.number;
    this.worker.postMessage({ ask, state: JSON.parse(JSON.stringify(state)), zip });
    return new Promise((done) => { this.waiting.set(ask, done); }).then(({ towns, ifSewn }) => {
      this.hearFromTheTowns(state, towns);
      return ifSewn;
    });
  }

  hearFromTheTowns(state, towns) {
    this.towns = { ...towns, answered: true };
    state.joined = towns.joined;
  }

  /** Call every frame. Returns true when the ways have just changed. */
  keepUpWith(state, dt) {
    this.since += dt;
    const goal = state.goal;
    // With nowhere to go there are no ways to ask for, but a change to the coat still matters to the towns.
    if (!goal && !this.waiting.size && this.townsWord !== coatWord(state)) {
      this.townsWord = coatWord(state);
      this.askTheTowns(state);
    }
    if (!goal) {
      const had = this.ways.length > 0;
      this.ways = [];
      this.asked = null;
      return had;
    }
    const by = state.mender.mode === 'foot' && Math.hypot(state.cart.x - state.mender.x, state.cart.z - state.mender.z) > 90 ? 'foot' : 'cart';
    const word = `${goal.x},${goal.z},${by},${coatWord(state)}`;
    const a = this.asked;
    const stale = !a || a.word !== word || Math.hypot(a.x - state.mender.x, a.z - state.mender.z) > MOVED;
    if (stale && !this.waiting.size && (this.since > EVERY_SECONDS || !a || a.goal !== goal.id)) {
      this.asked = { word, x: state.mender.x, z: state.mender.z, goal: goal.id };
      this.since = 0;
      this.ask(state, state.mender, goal, by).then((ways) => {
        this.ways = state.goal ? ways : [];
        this.fresh = true;
      });
    }
    const fresh = this.fresh;
    this.fresh = false;
    return Boolean(fresh);
  }

  /** The way that the player has picked, or the first one that there is. */
  chosen(state) {
    return this.ways.find((w) => w.way === state.chosenWay) ?? this.ways[0] ?? null;
  }
}
