// One key does whatever makes sense here. This works out what that is, in order of importance, and says so
// in a few words before the key is pressed.
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { pullInReach } from '../zips/ride-the-pull.js';
import { whyNotSewn } from '../zips/sew-it-open-or-shut-for-good.js';
import { frostIsNear } from '../story/five-days-to-first-frost.js';
import { holeInReach } from '../night/a-moth-eats-the-road.js';
import { errandsOnOffer, deedInReach, facingTheRightWay } from '../errands/doing-an-errand.js';

const CART_REACH = 4.6;
const TALKING_DISTANCE = 9;
const BUTTON_REACH = 42;

const landmarkHere = (x, z, reach) => LANDMARKS.find((l) => Math.hypot(l.stop[0] - x, l.stop[1] - z) < reach);

/** `look` is the way the camera points. Returns { deed, say, ... } or null. */
export function whatIsInReach(state, look) {
  const { x, z, mode } = state.mender;
  if (mode === 'pull') return { deed: 'step off', say: 'step off the Pull' };
  if (mode === 'glide') return { deed: 'let go', say: 'fold the handkerchief' };

  const now = deedInReach(state, x, z);
  if (now) {
    if (now.step.deed !== 'look') return { deed: now.step.deed, say: now.step.say, step: now.step };
    if (facingTheRightWay(now.step, x, z, look.x, look.z)) return { deed: 'look', say: now.step.say, step: now.step };
  }
  const hole = holeInReach(state, x, z);
  if (hole) return { deed: 'stitch', say: 'stitch the hole', hole };
  if (mode === 'cart' && state.cart.speed > 6) return null;
  const pull = pullInReach(state, x, z);
  if (pull && !pull.sewn) return pull.jammed ? { deed: 'jammed', say: `${pull.zip.name} is jammed until dawn` } : { deed: 'ride', say: `ride ${pull.zip.name}`, zip: pull.zip };
  const here = landmarkHere(x, z, TALKING_DISTANCE);
  if (here?.id === 'chin' && frostIsNear(state)) return { deed: 'decide', say: 'decide how the week ends' };
  if (here && !state.errand && errandsOnOffer(state).length) return { deed: 'talk', say: here.id === 'market' ? 'talk to Mrs Placket' : 'ask what wants doing', landmark: here };
  if (here?.id === 'market') return { deed: 'talk', say: 'see what Mrs Placket sells', landmark: here };
  if (mode === 'cart') return { deed: 'get down', say: 'step down from the Reel' };
  if (Math.hypot(state.cart.x - x, state.cart.z - z) < CART_REACH) return { deed: 'climb aboard', say: 'take the Reel' };
  const button = BUTTONS.find((b) => !state.coat.buttons[b.id] && Math.hypot(b.x - x, b.z - z) < BUTTON_REACH);
  if (button) return { deed: 'button up', say: `do up ${button.name}`, button };
  return null;
}

/** The zip that she could sew for good from where she stands: the F key, beside whatever E would do. */
export function zipToSew(state) {
  const { x, z, mode } = state.mender;
  if (mode === 'pull' || mode === 'glide' || (mode === 'cart' && state.cart.speed > 6)) return null;
  const pull = pullInReach(state, x, z);
  return pull && !whyNotSewn(state, pull.zip.id) ? pull.zip : null;
}
