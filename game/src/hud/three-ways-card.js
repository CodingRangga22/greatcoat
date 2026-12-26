// Right middle: the three ways with their times, what each costs him, and the one plain thing that each will
// do. After dark, with a zip left open, the same place asks the night's question instead.
import { WAYS } from '../routes/three-ways-with-real-times.js';
import { clockTime } from '../routes/what-each-way-costs.js';
import { label, show, write } from './label-maker.js';

/** What a way does to him, in plain words. */
export function warmthWord(warmth) {
  if (Math.abs(warmth) < 0.5) return 'STAYS WARM';
  return `${warmth > 0 ? 'WARMS HIM' : 'COSTS'} ${Math.max(1, Math.round(Math.abs(warmth)))}${warmth > 0 ? '' : ' WARMTH'}`;
}

export class ThreeWaysCard {
  constructor(hud, choose) {
    this.box = label(hud, 'ways');
    this.rows = Object.entries(WAYS).map(([id, way]) => {
      const row = label(this.box, 'paper way');
      row.style.setProperty('--colour', way.colour);
      const number = label(row, 'number');
      write(number, way.number);
      const time = label(row, 'time');
      const name = label(row, 'name');
      write(name, way.name);
      const cost = label(row, 'cost');
      const what = label(row, 'what');
      row.addEventListener('click', () => choose(`way${way.number}`));
      return { id, row, time, cost, what };
    });
    this.night = label(hud, 'dilemma');
    this.nightRows = ['way1', 'way2'].map((tap, n) => {
      const row = label(this.night, 'paper choice');
      const number = label(row, 'number');
      write(number, n + 1);
      const words = label(row, 'words');
      row.addEventListener('click', () => choose(tap));
      return words;
    });
  }

  update(plan, chosenWay, dilemma, mode) {
    show(this.night, Boolean(dilemma));
    // The times are for the road, so they are put away in the air.
    show(this.box, !dilemma && mode !== 'glide');
    if (dilemma) {
      write(this.nightRows[0], `CLOSE ${Math.round(dilemma.metres)} M, LOSE ${clockTime(dilemma.seconds)}`);
      write(this.nightRows[1], `LEAVE IT, LOSE ${Math.max(1, Math.round(dilemma.warmth))} WARMTH`);
      return;
    }
    for (const { id, row, time, cost, what } of this.rows) {
      const way = plan.ways.find((w) => w.way === id);
      show(row, Boolean(way));
      if (!way) continue;
      row.classList.toggle('chosen', id === chosenWay);
      write(time, clockTime(way.seconds));
      write(cost, warmthWord(way.warmth));
      write(what, way.consequence);
    }
  }
}
