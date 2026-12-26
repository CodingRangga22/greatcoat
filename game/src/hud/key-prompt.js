// Bottom centre: the one thing that the use key will do here, beside it the choice that F opens at a Pull, or how to handle what you are riding for the
// first few moments that you ride it.
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { label, show, write } from './label-maker.js';

const HANDLING = {
  pull: ['W', 'to open, S to shut'],
  cart: ['W A S D', 'to drive, Space to slide'],
  glide: ['W S', 'to dive and climb, A D to lean'],
};
const TAUGHT_FOR = 9;
const STEP_DOWN_FOR = 6;

export class KeyPrompt {
  constructor(hud, press, pressSew) {
    this.box = label(hud, 'paper prompt');
    this.key = label(this.box, 'key', 'b');
    this.words = label(this.box, 'words', 'span');
    this.box.addEventListener('click', press);
    this.sewBox = label(hud, 'paper prompt sew');
    write(label(this.sewBox, 'key', 'b'), 'F');
    write(label(this.sewBox, 'words', 'span'), 'sew it for good');
    this.sewBox.addEventListener('click', pressSew);
    this.taught = {};
  }

  update(game, dt) {
    const { state, reach, pages } = game;
    const { mode } = state.mender;
    const known = reach?.deed === 'get down' && (game.taughtAll || (this.taught.cart ?? 0) >= TAUGHT_FOR + STEP_DOWN_FOR);
    let says = reach && !game.busy && !known ? ['E', reach.say] : null;
    if (HANDLING[mode] && !game.taughtAll) {
      this.taught[mode] = (this.taught[mode] ?? 0) + dt;
      if (this.taught[mode] < TAUGHT_FOR) says = HANDLING[mode];
    }
    // High up, nobody lets go of a handkerchief on purpose.
    if (mode === 'glide' && game.state.mender.y - closedLandHeight(game.state.mender.x, game.state.mender.z) > 90) says = null;
    // Nobody steps off at a gallop, and there is something better to look at.
    if (mode === 'pull' && Math.abs(game.ride.speed) > 9) says = null;
    if (mode === 'foot' && !game.walker.grounded && game.walker.airSeconds > 0.4) says = ['SPACE', 'open the handkerchief'];
    show(this.sewBox, Boolean(game.sewable) && !game.busy && !pages.current && game.news.noticeFor <= 0);
    show(this.box, Boolean(says) && !pages.current && game.news.noticeFor <= 0);
    if (!says) return;
    write(this.key, says[0]);
    write(this.words, says[1]);
  }
}
