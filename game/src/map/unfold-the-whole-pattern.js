// The whole pattern, unfolded over the right-hand side of the screen while Dorrie stands and holds it on the
// left. Pick a landmark with the mouse or the arrow keys, and the three ways lead there.
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { clockTime, warmthWord } from '../routes/what-each-way-costs.js';
import { drawTheMap } from './map-drawn-from-the-same-coat.js';
import { label, show, write } from '../hud/label-maker.js';

const NAMES = 4;
/** The middle of the coat, and how many metres of country the sheet must hold. */
const MIDDLE = { x: -40, z: -20 };
const HOLDS = { wide: 3640, tall: 3230 };
/** How much room, in metres, a name leaves on either side of a way. */
const WAY_ROOM = 48;
const REDRAW = 0.25;

export class WholePattern {
  constructor(page, pattern) {
    this.pattern = pattern;
    this.sheet = label(page, 'sheet');
    this.canvas = label(this.sheet, 'pattern', 'canvas');
    this.brush = this.canvas.getContext('2d');
    this.title = label(this.sheet, 'title');
    this.times = label(this.sheet, 'times');
    this.tags = [1, 2, 3].map((n) => {
      const tag = label(this.times, `tag n${n}`);
      const number = label(tag, 'number', 'span');
      write(number, n);
      return { tag, time: label(tag, 'time', 'span'), cost: label(tag, 'cost', 'span') };
    });
    this.hint = label(this.sheet, 'hint');
    write(this.hint, 'ARROWS PICK, ENTER GOES, M FOLDS IT');
    this.picked = null;
    this.canvas.addEventListener('mousemove', (e) => { this.picked = this.nearest(e.offsetX, e.offsetY)?.id ?? this.picked; });
    this.since = 9;
  }

  open(game) {
    this.game = game;
    this.picked = game.state.pinned;
    this.since = 9;
  }

  get scale() { return Math.min(this.canvas.clientWidth / HOLDS.wide, this.canvas.clientHeight / HOLDS.tall); }

  nearest(px, pz) {
    const wx = MIDDLE.x + (px - this.canvas.clientWidth / 2) / this.scale;
    const wz = MIDDLE.z + (pz - this.canvas.clientHeight / 2) / this.scale;
    const [best] = LANDMARKS.map((l) => ({ l, d: Math.hypot(l.x - wx, l.z - wz) })).sort((a, b) => a.d - b.d);
    return best.d < 170 ? best.l : null;
  }

  /** The picked landmark by name, then the tallest that have room for theirs. A name may stand under, over or beside
   *  its picture, wherever it covers no way, no pin, no other picture and no other name. */
  nameTheTallest(size) {
    const names = [];
    const { state, plan } = this.game;
    const tall = (size / this.scale) * 0.62;
    const walked = plan.ways.flatMap((w) => w.legs.flatMap((l) => {
      const n = Math.max(1, Math.ceil(Math.hypot(l.bx - l.ax, l.bz - l.az) / 25));
      return Array.from({ length: n + 1 }, (_, k) => [l.ax + ((l.bx - l.ax) * k) / n, l.az + ((l.bz - l.az) * k) / n]);
    }));
    const teeth = ZIPS.flatMap((zip) => Array.from({ length: Math.ceil(zip.length / 40) }, (_, k) => placeAlongZip(zip, k * 40)));
    const order = [...LANDMARKS].sort((a, b) => (b.id === this.picked) - (a.id === this.picked) || b.tall - a.tall);
    this.brush.font = `400 ${size}px 'Young Serif', serif`;
    for (const l of order) {
      if (names.length >= NAMES) break;
      const wide = this.brush.measureText(l.name).width / this.scale / 2;
      const spots = [[0, 130], [0, -165], [wide + 85, 0], [-wide - 85, 0], [wide + 60, 110], [-wide - 60, 110], [wide + 60, -110], [-wide - 60, -110], [wide + 130, 60], [wide + 130, 170]];
      let best = null;
      spots.forEach(([dx, dz]) => {
        const wx = Math.max(-1780 + wide, Math.min(1700 - wide, l.x + dx));
        const wz = l.z + dz;
        const covers = (x, z, room) => Math.abs(x - wx) < wide + room && Math.abs(z - wz) < tall + room;
        let bad = walked.filter(([x, z]) => covers(x, z, WAY_ROOM)).length;
        bad += teeth.filter((p) => covers(p.x, p.z, 20)).length;
        bad += 40 * LANDMARKS.filter((other) => covers(other.x, other.z, 45)).length;
        bad += covers(state.mender.x, state.mender.z, 60) ? 60 : 0;
        bad += 90 * names.filter((n) => Math.abs(n.wx - wx) < n.wide + wide + 30 && Math.abs(n.wz - wz) < tall * 2.6).length;
        if (!best || bad < best.bad) best = { bad, wx, wz };
      });
      if (!best.bad || l.id === this.picked) names.push({ text: l.name, wx: best.wx, wz: best.wz, wide, size });
    }
    return names;
  }

  /** Arrow keys step to the next landmark in that direction. */
  key(code) {
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    if (way) {
      const from = this.picked ? landmarkById(this.picked) : this.game.state.mender;
      let best = null;
      for (const l of LANDMARKS) {
        if (l.id === this.picked) continue;
        const dx = l.x - from.x;
        const dz = l.z - from.z;
        const along = dx * way[0] + dz * way[1];
        const off = Math.abs(dx * way[1]) + Math.abs(dz * way[0]);
        if (along > 20 && along > off * 0.5 && (!best || along + off * 1.6 < best.cost)) best = { id: l.id, cost: along + off * 1.6 };
      }
      if (best) this.picked = best.id;
      this.since = 9;
      return true;
    }
    if (code === 'Enter' || code === 'KeyE') { this.pin(); return true; }
    return false;
  }

  click(e) {
    const l = this.nearest(e.offsetX, e.offsetY);
    if (!l) return;
    this.picked = l.id;
    this.pin();
  }

  pin() {
    if (!this.picked) return;
    const { state } = this.game;
    state.pinned = state.pinned === this.picked ? null : this.picked;
    this.game.sound.play('choose');
    this.since = 9;
  }

  update(dt) {
    this.since += dt;
    if (this.since < REDRAW && dt) return;
    this.since = 0;
    const { state, plan } = this.game;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (this.canvas.width !== w * 2 || this.canvas.height !== h * 2) { this.canvas.width = w * 2; this.canvas.height = h * 2; }
    this.brush.setTransform(2, 0, 0, 2, 0, 0);
    const size = Math.max(20, h * 0.033);
    const names = this.nameTheTallest(size);
    drawTheMap(this.brush, this.pattern, state, plan.ways, { width: w, height: h, ...MIDDLE, scale: this.scale, bold: h / 520, names, pins: true });
    this.game.world.paper.userData.print(state, plan.ways, { x: -45, z: 95 });
    write(this.title, state.goal ? `TO ${state.goal.name.toUpperCase()}` : 'PICK A LANDMARK');
    ['over', 'through', 'round'].forEach((id, n) => {
      const way = plan.ways.find((one) => one.way === id);
      show(this.tags[n].tag, Boolean(way));
      if (way) write(this.tags[n].time, clockTime(way.seconds));
      if (way) write(this.tags[n].cost, warmthWord(way.warmth).replace(/ (WARM|WARMTH)$/, '\n$1'));
    });
  }
}
