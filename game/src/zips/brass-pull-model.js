// The Pull itself: a brass slider 18 m tall with two throats for the teeth, a loop, and a swinging tab.
import * as THREE from 'three';
import { Workbench } from '../look/build-shapes.js';

/** The plate of the slider from above: wide shoulders in front, narrow heel behind. */
function plateOutline(grow = 0) {
  const s = new THREE.Shape();
  s.moveTo(-3.6 - grow, -8 - grow);
  s.lineTo(3.6 + grow, -8 - grow);
  s.quadraticCurveTo(6.6 + grow, -5.5, 7.2 + grow, 1.5);
  s.quadraticCurveTo(7.6 + grow, 6.4, 5.2, 8 + grow);
  s.quadraticCurveTo(2.2, 9 + grow, 0, 5.4);
  s.quadraticCurveTo(-2.2, 9 + grow, -5.2, 8 + grow);
  s.quadraticCurveTo(-7.6 - grow, 6.4, -7.2 - grow, 1.5);
  s.quadraticCurveTo(-6.6 - grow, -5.5, -3.6 - grow, -8 - grow);
  return s;
}

/** Built pointing along +z, which is the way it opens. The tab hangs back over the rider's step. */
export function buildThePull() {
  const pull = new THREE.Group();
  pull.name = 'The Pull';
  const flat = [Math.PI / 2, 0, 0];
  const body = new Workbench();
  body.slab(plateOutline(), 1.5, 'brass', { at: [0, 1.4, 0], turned: flat, finish: 'brass', bevel: 0.45 });
  body.slab(plateOutline(0.5), 1.7, 'brass', { at: [0, 6.2, 0], turned: flat, finish: 'brass', bevel: 0.6 });
  body.box(3.2, 4, 9, 'brass', { at: [0, 3.9, 0.4], finish: 'brass' });
  body.box(1.3, 3.6, 11, '#b9842f', { at: [-6.6, 4, -0.4], turned: [0, 0.09, 0], finish: 'brass' });
  body.box(1.3, 3.6, 11, '#b9842f', { at: [6.6, 4, -0.4], turned: [0, -0.09, 0], finish: 'brass' });
  // The loop that the tab hangs from.
  body.rope([[0, 6.4, 5.2], [0, 10.4, 4.8], [0, 11.6, 1.4], [0, 11.2, -2.4], [0, 6.6, -5]], 1.05, 'brass', { finish: 'brass', steps: 40, sides: 12 });
  // A step and a rail for whoever is riding.
  body.box(6.4, 0.5, 3.4, 'leather', { at: [0, 7.4, -7.4] });
  body.rope([[-3, 7.4, -8.8], [-3, 10, -8.8], [3, 10, -8.8], [3, 7.4, -8.8]], 0.16, 'brass', { finish: 'brass', steps: 30 });
  pull.add(body.finish());

  const tabShape = new THREE.Shape();
  tabShape.moveTo(-1.7, 0.4);
  tabShape.quadraticCurveTo(-3.4, -7, -2.9, -9.6);
  tabShape.quadraticCurveTo(0, -12.4, 2.9, -9.6);
  tabShape.quadraticCurveTo(3.4, -7, 1.7, 0.4);
  tabShape.quadraticCurveTo(0, 1.8, -1.7, 0.4);
  const eye = new THREE.Path();
  eye.absarc(0, -0.6, 0.9, 0, Math.PI * 2, true);
  tabShape.holes.push(eye);
  const slot = new THREE.Path();
  slot.absellipse(0, -7.6, 1.3, 2, 0, Math.PI * 2, true);
  tabShape.holes.push(slot);
  const tab = new Workbench();
  tab.slab(tabShape, 0.7, 'brass', { finish: 'brass', bevel: 0.25, curve: 14 });
  tab.ring(1.75, 0.3, '#f0cf83', { at: [0, -7.6, 0.45], finish: 'brass', size: [0.86, 1.28, 1] });
  const swinging = tab.finish();
  // Held upright while it is being ridden, which is what makes the whole thing 18 m tall.
  swinging.position.set(0, 10.6, -0.6);
  swinging.rotation.set(Math.PI - 0.2, 0, 0);
  pull.add(swinging);
  pull.userData.tab = swinging;
  return pull;
}
