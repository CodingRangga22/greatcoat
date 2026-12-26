// Beside the map: how fast you are going, whenever something other than your boots is carrying you.
import { label, show, write } from './label-maker.js';

const WALKING_PACE = 1.5;

export class SpeedReading {
  constructor(hud) {
    this.box = label(hud, 'paper speed');
  }

  update(state, metresASecond) {
    const riding = state.mender.mode !== 'foot' && metresASecond > WALKING_PACE;
    show(this.box, riding);
    if (riding) write(this.box, `${Math.round(metresASecond * 3.6)} KM/H`);
  }
}
