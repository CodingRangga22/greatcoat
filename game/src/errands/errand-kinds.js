// What each of the 6 kinds of errand asks for, as a short list of steps. A step is a place and a deed.
import { landmarkById } from '../landmarks/24-landmarks.js';
import { buttonById } from '../zips/buttons-bridge-the-gap.js';

export const ERRAND_KINDS = {
  button: { name: 'BUTTON UP', count: 6 },
  carry: { name: 'CARRY', count: 6 },
  mend: { name: 'MEND', count: 6 },
  find: { name: 'FIND', count: 6 },
  fetch: { name: 'FETCH HOME', count: 6 },
  look: { name: 'LOOK OUT', count: 6 },
};

const standAt = (id) => {
  const l = landmarkById(id);
  return { x: l.stop[0], z: l.stop[1], place: l.name, landmark: id };
};

/** The steps of an errand. Each has where to be, how near, and the deed that finishes it. */
export function stepsOf(errand) {
  switch (errand.kind) {
    case 'button': {
      const b = buttonById(errand.button);
      return [{ deed: 'fasten', x: b.x - 26, z: b.z, place: b.name, reach: 44, button: b.id, say: `fasten ${b.name}` }];
    }
    case 'carry':
      return [{ deed: 'pick', ...standAt(errand.at), reach: 26, say: `take ${errand.load}` }, { deed: 'drop', ...standAt(errand.to), reach: 26, say: `hand over ${errand.load}` }];
    case 'mend':
      return [{ deed: 'mend', x: errand.x, z: errand.z, place: 'the hole', reach: 16, road: errand.road, say: 'stitch the hole' }];
    case 'find':
      return [{ deed: 'pick', x: errand.x, z: errand.z, place: 'somewhere near here', reach: 16, say: `pick up ${errand.load}`, hidden: true }, { deed: 'drop', ...standAt(errand.to), reach: 26, say: `hand over ${errand.load}` }];
    case 'fetch':
      return [{ deed: 'pick', ...standAt(errand.at), reach: 26, say: `call ${errand.load}`, follows: true }, { deed: 'drop', ...standAt(errand.to), reach: 26, say: `see ${errand.load} home` }];
    case 'look':
      return [{ deed: 'look', ...standAt(errand.at), reach: 40, towards: errand.towards, say: `look towards ${landmarkById(errand.towards).name}` }];
    default:
      throw new Error(`no such kind of errand: ${errand.kind}`);
  }
}

/** One line for the task card. */
export function whatToDoNow(errand, step) {
  const s = stepsOf(errand)[step];
  if (s.deed === 'fasten') return `Fasten ${s.place}`;
  if (s.deed === 'mend') return 'Stitch the hole in the road';
  if (s.deed === 'look') return `Stand at ${s.place} and look towards ${landmarkById(s.towards).name}`;
  if (s.deed === 'pick') return s.hidden ? `Find ${errand.load}` : s.follows ? `Call ${errand.load} at ${s.place}` : `Take ${errand.load} from ${s.place}`;
  return `Bring ${errand.load} to ${s.place}`;
}
