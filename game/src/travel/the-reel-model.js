// The Reel as an object: a plank deck slung between two great cotton reels, a high sprung seat, a tiller,
// a lamp and two low baskets behind. The reels turn as far as the ground says they should.
import * as THREE from 'three';
import { Workbench } from '../look/build-shapes.js';

const WOOD = '#c98f4e';
const PALE_WOOD = '#e6bd7f';

/** A cotton reel lying across the cart: two wooden flanges and a fat winding of thread between them. */
function cottonReel(radius, width, thread, dark) {
  const bench = new Workbench();
  const lying = [0, 0, Math.PI / 2];
  for (const side of [-1, 1]) {
    bench.turned([[0.12, -0.09], [radius * 0.96, -0.09], [radius, -0.05], [radius, 0.05], [radius * 0.96, 0.09], [0.12, 0.09]], PALE_WOOD, { at: [side * (width / 2), 0, 0], turned: lying, sides: 32 });
    for (let n = 0; n < 6; n += 1) {
      const a = (n / 6) * Math.PI * 2;
      bench.post(0.085, 0.085, 0.03, '#a06a35', { at: [side * (width / 2 + 0.1), Math.sin(a) * radius * 0.6, Math.cos(a) * radius * 0.6], turned: lying, sides: 10 });
    }
    bench.post(0.15, 0.15, 0.16, 'brass', { at: [side * (width / 2 + 0.12), 0, 0], turned: lying, finish: 'brass', sides: 14 });
  }
  const winding = [];
  const turns = 15;
  for (let n = 0; n <= turns * 2; n += 1) {
    const t = n / (turns * 2);
    winding.push([radius * (0.74 + 0.05 * Math.sin(t * Math.PI)) + (n % 2 ? 0.024 : 0), (t - 0.5) * (width - 0.2)]);
  }
  bench.turned(winding, thread, { turned: lying, sides: 32 });
  bench.box(width - 0.26, 0.04, 0.05, dark, { at: [0, radius * 0.765, 0], turned: [0, 0.16, 0] });
  return bench.finish();
}

/** Built facing +z with the ground at y = 0. */
export function buildTheReel() {
  const cart = new THREE.Group();
  cart.name = 'The Reel';
  const rear = cottonReel(1.05, 1.75, '#e2a33a', '#b87a1f');
  rear.position.set(0, 1.05, -1.25);
  const front = cottonReel(0.74, 1.35, '#3f7f86', '#2f646a');
  front.position.set(0, 0.74, 1.6);
  cart.add(rear, front);

  const body = new THREE.Group();
  const b = new Workbench();
  for (const side of [-1, 1]) {
    b.rope([[side * 1.16, 1.05, -1.25], [side * 1.14, 1.2, -0.3], [side * 0.96, 1.05, 0.7], [side * 0.92, 0.76, 1.6]], 0.085, WOOD, { sides: 8 });
    b.rope([[side * 1.18, 1.08, -1.25], [side * 1.2, 1.95, -1.7], [side * 0.98, 2.12, -1.3]], 0.04, 'brass', { finish: 'brass' });
  }
  for (let n = 0; n < 5; n += 1) b.box(1.9, 0.08, 0.27, n % 2 ? WOOD : PALE_WOOD, { at: [0, 1.24, -0.12 + n * 0.29] });
  // Seat on two coil springs.
  for (const side of [-0.28, 0.28]) {
    const coil = [];
    for (let n = 0; n <= 28; n += 1) coil.push([side + Math.cos(n * 0.9) * 0.09, 1.3 + n * 0.028, -0.42 + Math.sin(n * 0.9) * 0.09]);
    b.rope(coil, 0.018, 'silver', { finish: 'steel', steps: 60, sides: 5 });
  }
  b.box(0.95, 0.13, 0.6, 'leather', { at: [0, 2.13, -0.42] });
  b.box(0.95, 0.34, 0.11, 'leather', { at: [0, 2.33, -0.74], turned: [-0.16, 0, 0] });
  for (let n = 0; n < 5; n += 1) b.ball(0.028, 'brass', { at: [-0.36 + n * 0.18, 2.42, -0.7], finish: 'brass', sides: 6 });
  // Tiller.
  b.box(0.9, 0.1, 0.34, WOOD, { at: [0, 1.66, 0.42] });
  b.box(0.1, 0.42, 0.1, 'brass', { at: [0, 1.44, 0.42], finish: 'brass' });
  b.rope([[0, 1.25, 1.2], [0, 2.1, 0.95], [0, 2.56, 0.52]], 0.045, 'brass', { finish: 'brass' });
  b.rope([[-0.4, 2.54, 0.42], [-0.2, 2.58, 0.52], [0.2, 2.58, 0.52], [0.4, 2.54, 0.42]], 0.04, WOOD);
  // A splash board of three bent planks with a brass edge, and a lamp on it.
  for (let n = 0; n < 3; n += 1) b.box(1.35 - n * 0.09, 0.15, 0.07, n % 2 ? WOOD : PALE_WOOD, { at: [0, 1.38 + n * 0.15, 1.24 + n * 0.055], turned: [0.35, 0, 0] });
  b.rope([[-0.6, 1.72, 1.4], [0, 1.8, 1.42], [0.6, 1.72, 1.4]], 0.035, 'brass', { finish: 'brass' });
  b.post(0.15, 0.19, 0.24, 'brass', { at: [0.52, 1.82, 1.42], turned: [Math.PI / 2, 0, 0], finish: 'brass' });
  b.ball(0.14, '#ffe2a0', { at: [0.52, 1.82, 1.52], size: [1, 1, 0.5], finish: 'glow' });
  // Two baskets hang low behind the big reel, one with a blanket and one with a bobbin. The load goes there
  // too, so that nothing comes between you and Dorrie.
  b.rope([[-1.16, 1.05, -1.25], [-1.05, 0.98, -2.2], [-0.8, 0.94, -2.95]], 0.05, WOOD);
  b.rope([[1.16, 1.05, -1.25], [1.05, 0.98, -2.2], [0.8, 0.94, -2.95]], 0.05, WOOD);
  b.box(1.95, 0.07, 0.86, WOOD, { at: [0, 0.98, -2.68] });
  for (const [side, colour] of [[-1, '#b98b4f'], [1, '#a87c42']]) b.turned([[0.36, 0], [0.45, 0.42], [0.49, 0.46], [0.43, 0.46], [0.34, 0.05]], colour, { at: [side * 0.46, 1.02, -2.68], sides: 18 });
  b.ball(0.4, '#efe0bb', { at: [-0.46, 1.42, -2.68], size: [1, 0.5, 1] });
  b.post(0.13, 0.13, 0.36, 'satin', { at: [0.42, 1.5, -2.68], turned: [0.3, 0, 0.35] });
  for (const e of [-0.2, 0.2]) b.post(0.19, 0.19, 0.045, PALE_WOOD, { at: [0.42 - Math.sin(0.35) * e, 1.5 + e, -2.68 + e * 0.29], turned: [0.3, 0, 0.35] });
  // Whip mast with a scrap of tape for a pennant.
  b.post(0.018, 0.03, 2.3, WOOD, { at: [-0.95, 2.1, -2.75], turned: [-0.12, 0, 0], sides: 6 });
  b.add(new THREE.PlaneGeometry(0.75, 0.26, 6, 1).translate(0.38, 0, 0), 'tape', { at: [-0.95, 3.1, -2.88], turned: [0, Math.PI / 2 + 0.3, 0] });
  body.add(b.finish());
  cart.add(body);
  return { cart, body, rear, front, seat: new THREE.Vector3(0, 1.75, -0.4) };
}

/** Poses the cart from its physics. */
export function poseTheReel(model, cart, reel) {
  model.cart.position.set(cart.x, reel.y, cart.z);
  model.cart.rotation.set(0, cart.facing, 0);
  model.cart.rotateX(reel.pitch * 0.92);
  model.cart.rotateZ(-reel.roll * 0.6);
  model.body.rotation.set(reel.pitch * 0.1, 0, -reel.roll * 0.55);
  model.body.position.y = -reel.bump * 0.16;
  model.rear.rotation.x = reel.spin / 1.05;
  model.front.rotation.x = reel.spin / 0.74;
  model.front.rotation.y = reel.steer * 0.28;
}
