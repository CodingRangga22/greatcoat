// Scissor Bridge: two steel blades on one brass rivet, with cobalt handles. They open at four hours of the day.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { between } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';

function halfOfThePair(side) {
  const b = new Workbench();
  const blade = new THREE.Shape();
  blade.moveTo(-9, -3.4);
  blade.lineTo(30, -3.2);
  blade.quadraticCurveTo(58, -2.2, 74, 0.8);
  blade.quadraticCurveTo(48, 4.4, 20, 4.2);
  blade.lineTo(-9, 3.4);
  blade.closePath();
  b.slab(blade, 1.1, 'silver', { finish: 'steel', bevel: 0.3 });
  b.box(60, 0.5, 1.5, '#f1f3f4', { at: [32, side * -2.6, 0], finish: 'steel' });
  b.rope([[-8, 0, 0], [-22, side * 2.4, 0], [-31, side * 3.4, 0]], 2.3, 'cobalt', { finish: 'gloss', sides: 12 });
  b.ring(9.4, 2.3, 'cobalt', { at: [-41, side * 6.4, 0], size: [1.25, 0.9, 1], finish: 'gloss', sides: 44 });
  return b.finish();
}

export const hingeTheScissorBridge = () => setOnTheLand('scissors', { turn: 0.5 }, (b, solid, group) => {
  const hinge = 25;
  const upper = halfOfThePair(1);
  const lower = halfOfThePair(-1);
  upper.position.set(-4, hinge, 0.9);
  lower.position.set(-4, hinge, -0.9);
  group.add(upper, lower);
  b.post(3.2, 3.2, 4.4, 'brass', { at: [-4, hinge, 0], turned: [Math.PI / 2, 0, 0], finish: 'brass', sides: 30 });
  b.box(1, 3.6, 0.6, '#8f6420', { at: [-4, hinge, 2.4], turned: [0, 0, 0.7], finish: 'brass' });
  // Two stone piers hold the rivet, and a rest waits for the points.
  for (const z of [-5.4, 5.4]) {
    b.box(11, hinge + 17, 5, '#a3937c', { at: [-4, hinge / 2 - 6, z] });
    b.box(13, 2, 6.4, '#8f7c62', { at: [-4, hinge + 3, z] });
    solid.block(-4, z, 5.5, 2.6, -14, hinge + 3.6);
  }
  const far = solid.ground(58, 0);
  b.box(8, 24 - far * 0.5, 12, '#a3937c', { at: [58, far / 2 + 5, 0] });
  solid.block(58, 0, 4, 6, -16, far / 2 + 17 - far * 0.25);
  for (let n = 0; n < 4; n += 1) b.box(2, 1.1, 6, '#ffdf9a', { at: [-4, 6 + n * 4.5, 8], size: [0.5, 1, 0.1], finish: 'glow' });
  return ({ hour }) => {
    let open = 0;
    for (const boats of [7, 12, 17, 22]) open = Math.max(open, between(0, 0.35, 0.9 - Math.abs(hour - boats - 0.5)));
    const angle = 0.045 + open * 0.36;
    upper.rotation.z = angle;
    lower.rotation.z = -angle * 0.25;
  };
});
