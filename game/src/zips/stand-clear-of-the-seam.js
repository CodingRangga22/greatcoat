// Nobody should be standing on a seam that is about to open for ever. Once a zip has been sewn open, Dorrie trots
// back to the lip, and the Reel is drawn back after her, and only then does the Pull run past.
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { standingHeight } from '../play/solid-things.js';
import { nearestZip, placeAlongZip } from './12-zips.js';
import { GORGE, furthestPull } from './unzip-the-land-to-get-through.js';

/** Metres from the seam at which the ground will still be there. */
export const SAFE = GORGE.halfWidth + 6;
/** The Pull waits for anybody who stands less than this far ahead of it. */
const AHEAD = 90;
const TROT = 15;

/** Where somebody on the seam should go, or null if they stand clear of it already. */
function wayOff(coat, x, z) {
  const near = nearestZip(x, z);
  if (!near || coat.sewn[near.zip.id] !== 'open' || Math.abs(near.across) >= SAFE) return null;
  const opened = coat.openMetres[near.zip.id];
  if (opened >= furthestPull(near.zip) - 1 || near.s < opened - GORGE.foldBehindPull || near.s > opened + AHEAD) return null;
  const p = placeAlongZip(near.zip, near.s);
  const mine = Math.sign(near.across) || 1;
  const lip = (side) => ({ x: p.x - p.tz * side * (SAFE + 1), z: p.z + p.tx * side * (SAFE + 1) });
  const there = [lip(mine), lip(-mine)].find((l) => metresInsideTheCoat(l.x, l.z) > 3);
  return there && { ...there, zip: near.zip.id };
}

/** Moves her, and the Reel, a little further off the seam. Returns the zip whose Pull must wait, or null. */
export function standClearOfTheSeam(state, walker, reel, dt) {
  const { coat, mender, cart } = state;
  let waiting = null;
  for (const who of [mender, cart]) {
    if (who === mender && mender.mode !== 'foot') continue;
    const to = wayOff(coat, who.x, who.z);
    if (!to) continue;
    waiting = to.zip;
    const away = Math.hypot(to.x - who.x, to.z - who.z);
    const step = Math.min(1, (TROT * dt) / away);
    who.x += (to.x - who.x) * step;
    who.z += (to.z - who.z) * step;
    if (who === mender) {
      mender.y = standingHeight(coat, mender.x, mender.z, mender.y + 2);
      mender.facing = Math.atan2(to.x - mender.x, to.z - mender.z);
      Object.assign(walker, { vx: 0, vz: 0, vy: 0, grounded: true });
    } else Object.assign(reel, { y: standingHeight(coat, cart.x, cart.z, reel.y + 2), vx: 0, vz: 0 });
  }
  return waiting;
}
