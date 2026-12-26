// Top left: the errand in hand, what to do next, how far off it is and the hour it is wanted by.
import { ERRAND_KINDS, whatToDoNow } from '../errands/errand-kinds.js';
import { clockFace } from '../play/hours-go-by.js';
import { errandInHand, isLate } from '../errands/doing-an-errand.js';
import { label, show, write } from './label-maker.js';

export class TaskCard {
  constructor(hud) {
    this.card = label(hud, 'paper task');
    this.kind = label(this.card, 'kind');
    this.title = label(this.card, 'name');
    this.next = label(this.card, 'line');
  }

  /** When the goal can be seen with its name and distance on it, the card need not say them too. */
  update(state, goalNamed) {
    show(this.next, !goalNamed || Boolean(errandInHand(state)?.step.hidden));
    const now = errandInHand(state);
    const goal = state.goal;
    const away = goal ? `${Math.round(Math.hypot(goal.x - state.mender.x, goal.z - state.mender.z)).toLocaleString('en-GB')}\u00a0m` : '';
    const day = `DAY\u00a0${state.day}, ${clockFace(state.hour)}`;
    write(this.kind, now ? `${ERRAND_KINDS[now.errand.kind].name}  ${now.by === null ? day : isLate(state) ? 'LATE' : `BY\u00a0${clockFace(now.by)}`}` : `${day}, ${state.pins} PINS`);
    if (state.closing || state.offToSew || state.pinned) {
      const doing = state.closing ? 'Shut ' : state.offToSew ? 'Sew ' : '';
      write(this.title, `${doing}${goal?.name ?? (doing ? 'the zip' : '')}`);
      write(this.next, away);
    } else if (now) {
      write(this.title, now.errand.title);
      write(this.next, now.step.hidden ? `${whatToDoNow(now.errand, now.stepNumber)}, near here` : `${goal?.name ?? now.step.place}, ${away}`);
    } else {
      write(this.title, goal ? 'Find an errand' : 'Ask what wants doing');
      write(this.next, goal ? `${goal.name}, ${away}` : 'press E beside anyone');
    }
  }
}
