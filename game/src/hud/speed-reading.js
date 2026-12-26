// Beside the map: how fast you are going in a Reel or under a handkerchief. On a Pull, the line beside it says how
// soon you will be there instead.
import { label, show, write } from './label-maker.js';

const WALKING_PACE = 1.5;

export class SpeedReading {
  constructor(hud) {
    this.box = label(hud, 'paper speed');
  }

  update(state, metresASecond) {
    const riding = !['foot', 'pull'].includes(state.mender.mode) && metresASecond > WALKING_PACE;
    show(this.box, riding);
    if (riding) write(this.box, `${Math.round(metresASecond * 3.6)} KM/H`);
  }
}
