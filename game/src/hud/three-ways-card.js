// Right middle: the three ways, each with its time, its price in warmth and what it does to people. When their flags can all be seen on the land, the cards fold away. After dark, with a
// zip left open, the same three keys answer the night's question instead.
import { WAYS } from '../routes/three-ways-with-real-times.js';
import { clockTime, warmthWord } from '../routes/what-each-way-costs.js';
import { whatSewingItDoes } from '../night/or-sew-it-for-good.js';
import { label, show, write } from './label-maker.js';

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
    // The flags on the land can be clicked just as the cards can.
    this.flags = label(hud, 'flags');
    this.touch = Object.fromEntries(Object.entries(WAYS).map(([id, way]) => {
      const node = label(this.flags, 'flag-touch');
      node.addEventListener('click', () => choose(`way${way.number}`));
      return [id, node];
    }));
    this.night = label(hud, 'dilemma');
    this.nightRows = ['way1', 'way2', 'way3'].map((tap, n) => {
      const row = label(this.night, 'paper choice');
      const number = label(row, 'number');
      write(number, n + 1);
      const words = label(row, 'words');
      row.addEventListener('click', () => choose(tap));
      return words;
    });
  }

  update(plan, chosenWay, dilemma, mode, routes, ifSewn, joined) {
    show(this.night, Boolean(dilemma));
    const onTheLand = !dilemma && mode !== 'glide' && routes.allInView;
    for (const [id, node] of Object.entries(this.touch)) {
      const flag = routes.flags?.find((f) => f.way === id);
      show(node, Boolean(onTheLand && flag));
      if (!onTheLand || !flag) continue;
      const { left, right, top, bottom } = flag.box;
      Object.assign(node.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    }
    // The times are for the road, so they are put away in the air.
    show(this.box, !dilemma && mode !== 'glide' && !onTheLand);
    if (dilemma) {
      write(this.nightRows[0], `CLOSE ${Math.round(dilemma.metres)} M, LOSE ${clockTime(dilemma.seconds)}`);
      write(this.nightRows[1], `LEAVE IT, LOSE ${Math.max(1, Math.round(dilemma.warmth))} WARMTH`);
      write(this.nightRows[2], whatSewingItDoes(dilemma.zip, ifSewn, joined));
      return;
    }
    for (const { id, row, time, cost, what } of this.rows) {
      const way = plan.ways.find((w) => w.way === id);
      show(row, Boolean(way));
      if (!way) continue;
      row.classList.toggle('chosen', id === chosenWay);
      write(time, clockTime(way.seconds));
      write(cost, warmthWord(way.warmth));
      write(what, way.effect === warmthWord(way.warmth) ? way.consequence.toUpperCase() : way.effect);
    }
  }
}
