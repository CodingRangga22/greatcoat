// The Great Buckle: a brass frame 90 m tall that stands astride the Long Zip, with its prong let down.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';

function roundedFrame(w, h, thick, r) {
  const outer = new THREE.Shape();
  const trace = (path, hw, y0, y1, c) => {
    path.moveTo(-hw + c, y0);
    path.lineTo(hw - c, y0);
    path.quadraticCurveTo(hw, y0, hw, y0 + c);
    path.lineTo(hw, y1 - c);
    path.quadraticCurveTo(hw, y1, hw - c, y1);
    path.lineTo(-hw + c, y1);
    path.quadraticCurveTo(-hw, y1, -hw, y1 - c);
    path.lineTo(-hw, y0 + c);
    path.quadraticCurveTo(-hw, y0, -hw + c, y0);
  };
  trace(outer, w / 2, 0, h, r);
  const hole = new THREE.Path();
  trace(hole, w / 2 - thick, -12, h - thick, r * 0.6);
  // The hole runs out through the foot, so the frame is an arch on two legs.
  const arch = new THREE.Shape();
  const hw = w / 2;
  const iw = hw - thick;
  arch.moveTo(-hw, -8);
  arch.lineTo(-hw, h - r);
  arch.quadraticCurveTo(-hw, h, -hw + r, h);
  arch.lineTo(hw - r, h);
  arch.quadraticCurveTo(hw, h, hw, h - r);
  arch.lineTo(hw, -8);
  arch.lineTo(iw, -8);
  arch.lineTo(iw, h - thick - r * 0.6);
  arch.quadraticCurveTo(iw, h - thick, iw - r * 0.6, h - thick);
  arch.lineTo(-iw + r * 0.6, h - thick);
  arch.quadraticCurveTo(-iw, h - thick, -iw, h - thick - r * 0.6);
  arch.lineTo(-iw, -8);
  arch.closePath();
  return arch;
}

export const raiseTheGreatBuckle = () => setOnTheLand('buckle', {}, (b, solid) => {
  b.slab(roundedFrame(112, 90, 11, 18), 9, 'brass', { finish: 'brass', bevel: 1.6, curve: 12 });
  b.slab(roundedFrame(100, 84, 2.2, 14), 12.4, '#f2cf7c', { finish: 'brass', bevel: 0.4, curve: 12 });
  // The bar across the middle, and the prong hanging from it to rest on the belt.
  b.post(3.1, 3.1, 96, '#c78f2f', { at: [0, 52, 0], turned: [0, 0, Math.PI / 2], finish: 'brass', sides: 20 });
  b.ring(5.6, 2, 'brass', { at: [0, 52, 0], turned: [0, Math.PI / 2, 0], finish: 'brass' });
  b.rope([[0, 52, 5], [0, 62, 16], [0, 72, 28], [0, 80, 32]], 2.7, 'brass', { finish: 'brass', sides: 14, steps: 30 });
  b.ball(2.9, 'brass', { at: [0, 80, 32], finish: 'brass' });
  for (const side of [-1, 1]) {
    b.box(17, 5, 17, '#8f7c62', { at: [side * 50.5, 0.5, 0] });
    b.box(14, 3, 14, '#b09a7a', { at: [side * 50.5, 4, 0] });
    for (let n = 0; n < 5; n += 1) b.box(1.6, 2.4, 0.4, '#ffdf9a', { at: [side * 50.5, 14 + n * 12, 5.7], finish: 'glow' });
    solid.block(side * 50.5, 0, 8.5, 8.5, -6, 3);
    solid.block(side * 50.5, 0, 6.2, 5.4, -6, 88);
  }
  solid.block(0, 0, 56, 5.6, 79, 90);
  solid.block(0, 0, 48, 3, 49, 55);
});
