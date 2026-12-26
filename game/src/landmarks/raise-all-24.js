// Raises all 24 landmarks and keeps the ones that move, moving.
import * as THREE from 'three';
import { LANDMARKS } from './24-landmarks.js';
import { raiseTheGreatBuckle } from './great-buckle-over-the-zip.js';
import { raiseThePocketWatch } from './pocket-watch-that-tells-the-time.js';
import { raiseTopButtonTower } from './top-button-tower.js';
import { raiseCottonReelMill } from './cotton-reel-mill.js';
import { raiseBreastPocketTown } from './breast-pocket-town.js';
import { raiseTheThimbleLight } from './thimble-light.js';
import { raiseTheMakersLabel } from './makers-label-cliff.js';
import { buildTheChinLookout } from './lookout-under-the-chin.js';
import { growTheFurCollarPines } from './fur-collar-pines.js';
import { raiseTheCollarStud } from './collar-stud-beacon.js';
import { standTheTicketUp } from './the-punched-ticket.js';
import { stuffPincushionHill } from './pincushion-hill.js';
import { setUpTheToll } from './tape-measure-toll.js';
import { openTheSafetyPin } from './safety-pin-span.js';
import { pitchTheMarket } from './hip-pocket-market.js';
import { unwrapTheBoiledSweet } from './the-boiled-sweet.js';
import { nibbleTheRim } from './moths-bite-lake.js';
import { sewOnTheSunflowerPatch } from './sunflower-patch.js';
import { letTheLooseThreadHang } from './loose-thread-falls.js';
import { hingeTheScissorBridge } from './scissor-bridge.js';
import { patchTheElbow } from './leather-elbow.js';
import { layDownTheLostKey } from './the-lost-key.js';
import { openTheHarbour } from './right-cuff-harbour.js';
import { plantTheOrchard } from './left-cuff-orchard.js';

const BUILDERS = [
  buildTheChinLookout, raiseTopButtonTower, raiseTheMakersLabel, growTheFurCollarPines, raiseTheCollarStud, raiseThePocketWatch,
  raiseBreastPocketTown, standTheTicketUp, raiseCottonReelMill, stuffPincushionHill, setUpTheToll, raiseTheGreatBuckle,
  openTheSafetyPin, pitchTheMarket, unwrapTheBoiledSweet, nibbleTheRim, sewOnTheSunflowerPatch, letTheLooseThreadHang,
  raiseTheThimbleLight, hingeTheScissorBridge, patchTheElbow, layDownTheLostKey, openTheHarbour, plantTheOrchard,
];

export function raiseAll24() {
  const group = new THREE.Group();
  const raised = BUILDERS.map((build) => build());
  const missing = LANDMARKS.filter((l) => !raised.some((r) => r.id === l.id));
  if (missing.length) throw new Error(`landmarks with no model: ${missing.map((l) => l.id)}`);
  for (const r of raised) group.add(r.group);
  const moving = raised.filter((r) => r.update);
  return {
    group,
    raised,
    /** `now` carries hour, seconds, night (0 to 1) and wind (0 to 1). */
    move(now) { for (const r of moving) r.update(now); },
  };
}
