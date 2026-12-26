// The whole pattern, unfolded over the right-hand side of the screen while Dorrie stands and holds it on the
// left. Pick a landmark with the mouse or the arrow keys, and the three ways lead there.
import { LANDMARKS, landmarkById } from '../landmarks/24-landmarks.js';
import { clockTime } from '../routes/what-each-way-costs.js';
import { label, show, write } from '../hud/label-maker.js';
import { drawTheMap } from './map-drawn-from-the-same-coat.js';

export const SHARE_OF_THE_SCREEN = 0.6;
const MIDDLE = { x: -45, z: -20 };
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
      return { tag, time: label(tag, 'time', 'span') };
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

  get scale() { return Math.min(this.canvas.clientWidth / 3620, this.canvas.clientHeight / 3190); }

  nearest(px, pz) {
    const wx = MIDDLE.x + (px - this.canvas.clientWidth / 2) / this.scale;
    const wz = MIDDLE.z + (pz - this.canvas.clientHeight / 2) / this.scale;
    const [best] = LANDMARKS.map((l) => ({ l, d: Math.hypot(l.x - wx, l.z - wz) })).sort((a, b) => a.d - b.d);
    return best.d < 170 ? best.l : null;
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
    const names = [];
    const named = this.picked ? landmarkById(this.picked) : null;
    if (named) names.push({ text: named.name, wx: Math.max(-1050, Math.min(980, named.x)), wz: named.z + (named.z > 1000 ? -130 : 130), size });
    drawTheMap(this.brush, this.pattern, state, plan.ways, { width: w, height: h, ...MIDDLE, scale: this.scale, bold: h / 520, names });
    write(this.title, state.goal ? `TO ${state.goal.name.toUpperCase()}` : 'PICK A LANDMARK');
    ['over', 'through', 'round'].forEach((id, n) => {
      const way = plan.ways.find((one) => one.way === id);
      show(this.tags[n].tag, Boolean(way));
      if (way) write(this.tags[n].time, clockTime(way.seconds));
    });
  }
}
