// Bodkin, the other mender. He is eleven. Twice a day he rides somebody's zip open to see what is inside,
// and then goes off to look at something else. The metres he leaves open are yours to shut. He cannot undo red thread.
import { ZIPS } from '../zips/12-zips.js';
import { furthestPull } from '../zips/unzip-the-land-to-get-through.js';
import { besideThePull } from '../routes/travel-graph.js';
import { makePerson } from '../errands/people-of-the-country.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { seededDice, turnTowards } from '../coat/smooth-maths.js';

const HOURS_HE_IS_BORED = [11, 17];
const NOT_WHILE_NEAR = 160;

/** At the hours when he is bored, opens a short zip that is shut. Returns the zip and the metres, or null. */
export function bodkinGetsBored(state, hour) {
  if (state.day < 2 || state.ending || !HOURS_HE_IS_BORED.includes(hour)) return null;
  const dice = seededDice(state.seed * 577 + state.day * 13 + hour);
  const choices = ZIPS.filter((z) => {
    if (z.id === 'long' || state.coat.sewn[z.id] || state.coat.openMetres[z.id] > 40) return false;
    const at = besideThePull(z, 0);
    return Math.hypot(at.x - state.mender.x, at.z - state.mender.z) > NOT_WHILE_NEAR;
  });
  if (!choices.length) return null;
  const zip = choices[Math.floor(dice() * choices.length)];
  const metres = Math.round(Math.min(furthestPull(zip), 150 + dice() * 170));
  state.coat.openMetres[zip.id] = metres;
  state.bodkin = { zip: zip.id, day: state.day };
  return { zip, metres };
}

/** Where he is loitering: beside the last zip he opened. */
export class Bodkin {
  constructor(scene) {
    this.model = makePerson({
      coat: '#5b7a4a', hat: 'flat', hatColour: '#8a5a3a', wide: 0.82, tall: 0.78,
      extra: (b) => {
        for (const s of [-1, 1]) {
          b.ring(0.13, 0.035, 'cobalt', { at: [-0.1 + s * 0.14, 1.5, -0.38], sides: 16 });
          b.box(0.05, 0.95, 0.03, 'silver', { at: [-0.1 - s * 0.07, 0.94, -0.38], turned: [0, 0, s * 0.12], finish: 'steel' });
        }
      },
    });
    this.model.visible = false;
    this.facing = 0;
    scene.add(this.model);
  }

  update(state, clock, dt) {
    const zip = state.bodkin && ZIPS.find((z) => z.id === state.bodkin.zip);
    this.model.visible = Boolean(zip);
    if (!zip) return;
    const at = besideThePull(zip, state.coat.openMetres[zip.id]);
    const m = state.mender;
    this.facing = turnTowards(this.facing, Math.atan2(m.x - at.x, m.z - at.z), 2, dt);
    this.model.position.set(at.x + 2, closedLandHeight(at.x + 2, at.z + 2) + Math.abs(Math.sin(clock * 3)) * 0.05, at.z + 2);
    this.model.rotation.y = this.facing;
    this.model.userData.arms[0].rotation.z = -0.24 - Math.max(0, Math.sin(clock * 0.9)) * 0.5;
  }
}
