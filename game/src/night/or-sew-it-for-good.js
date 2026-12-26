// The third answer to the night's question: finish the open zip for good. Before she says yes she is told what red
// thread would truly do there: the towns that would hang on that road for ever, or else the bridges, or the road.
import { zipById } from '../zips/12-zips.js';
import { crossingsOf } from '../zips/plank-bridges-where-roads-were-cut.js';
import { townsWonAndLost } from '../towns/joined-or-cut-off.js';
import { howMany } from '../routes/say-what-it-does-to-people.js';

/** The strongest true thing about sewing a zip open, in one line. `ifSewn` lists the towns that would be joined then,
 *  and those that would be with it sewn shut; `joined` are the towns that are joined tonight. */
export function whatSewingItDoes(zipId, ifSewn, joined) {
  if (!ifSewn) return 'SEW IT FOR GOOD';
  const { won, lost } = townsWonAndLost(joined, ifSewn.open);
  if (won.length) return `SEW IT: ${howMany(won.length, 'TOWN')} JOINED FOR GOOD`;
  if (lost.length) return `SEW IT: ${howMany(lost.length, 'TOWN')} CUT OFF`;
  const kept = ifSewn.open.filter((id) => !ifSewn.shut.includes(id)).length;
  if (kept) return `SEW IT: ${howMany(kept, 'TOWN')} KEPT FOR GOOD`;
  const roads = new Set(crossingsOf(zipId).map((c) => c.name)).size;
  return roads ? `SEW IT: ${howMany(roads, 'BRIDGE')} BY MORNING` : 'SEW IT: A ROAD FOR GOOD';
}

export class TheThirdAnswer {
  constructor() {
    this.about = null;
    this.ifSewn = null;
  }

  /** Asks the towns once for each zip, and again when it has been opened further. */
  ask(game) {
    const { zip, metres } = game.dilemma;
    const about = `${zip} ${Math.round(metres)}`;
    if (about === this.about) return this.asked;
    Object.assign(this, { about, ifSewn: null });
    this.asked = game.plan.askTheTowns(game.state, zip).then((ifSewn) => { if (this.about === about) this.ifSewn = ifSewn; });
    return this.asked;
  }

  /** She has said that she will sew it. Once she stands at its Pull the choice opens by itself. */
  whenSheGetsThere(game) {
    const { state, sewable, pages, busy } = game;
    if (!state.offToSew) return;
    if (state.coat.sewn[state.offToSew]) state.offToSew = null;
    else if (sewable?.id === state.offToSew && !pages.current && !busy) {
      state.offToSew = null;
      game.thinkAboutSewing(sewable);
    }
  }
}

export const zipSheIsOffToSew = (state) => (state.offToSew ? zipById(state.offToSew) : null);
