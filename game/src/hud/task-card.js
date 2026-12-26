// Top left: the errand in hand, what to do next, how far off it is and the hour it is wanted by.
import { errandInHand, isLate } from '../errands/doing-an-errand.js';
import { ERRAND_KINDS, whatToDoNow } from '../errands/errand-kinds.js';
import { clockFace } from '../play/hours-go-by.js';
import { daysLeft } from '../story/five-days-to-first-frost.js';
import { label, write } from './label-maker.js';

export class TaskCard {
  constructor(hud) {
    this.card = label(hud, 'paper task');
    this.kind = label(this.card, 'kind');
    this.title = label(this.card, 'name');
    this.next = label(this.card, 'line');
  }

  update(state) {
    const now = errandInHand(state);
    const goal = state.goal;
    const away = goal ? `${Math.round(Math.hypot(goal.x - state.mender.x, goal.z - state.mender.z)).toLocaleString('en-GB')} m` : '';
    const days = daysLeft(state);
    const day = `DAY ${state.day}, ${clockFace(state.hour)}`;
    write(this.kind, now ? `${ERRAND_KINDS[now.errand.kind].name}  ${now.by === null ? day : isLate(state) ? 'LATE' : `BY ${clockFace(now.by)}`}` : `${day}, ${days} TO FROST`);
    if (state.closing || state.pinned) {
      write(this.title, state.closing ? `Shut ${goal?.name ?? 'the zip'}` : goal?.name ?? '');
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
