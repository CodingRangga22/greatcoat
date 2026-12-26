// Dorrie Darn, the mender: a silver thimble for a hat, a needle as long as she is, red thread at the hip,
// cobalt dungarees. Built from separate limbs so that she can walk, climb and lean.
import * as THREE from 'three';
import { dimpledWall } from '../look/thimble-with-dimples.js';
import { Workbench } from '../look/build-shapes.js';
import { ScarfInTheWind } from './scarf-in-the-wind.js';

/** Outline of the thimble above its rim, [radius, height]. */
const CUP = [[0.238, 0.1], [0.212, 0.26], [0.188, 0.345], [0.13, 0.39], [0, 0.402]];

const COBALT = 'cobalt';
const WOOL = '#f3e4c4';
const HAIR = '#a5522c';
const BOOT = '#5b3a26';

function limb(build) {
  const bench = new Workbench();
  build(bench);
  return bench.finish();
}

function makeArm(side) {
  const shoulder = new THREE.Group();
  shoulder.add(limb((b) => {
    b.ball(0.115, WOOL, { sides: 12 });
    b.post(0.085, 0.075, 0.3, WOOL, { at: [0, -0.16, 0], sides: 10 });
  }));
  const elbow = new THREE.Group();
  elbow.position.y = -0.31;
  elbow.add(limb((b) => {
    b.ball(0.08, WOOL, { sides: 10 });
    b.post(0.075, 0.09, 0.2, WOOL, { at: [0, -0.11, 0], sides: 10 });
    b.ring(0.08, 0.025, '#e2cda0', { at: [0, -0.21, 0], turned: [Math.PI / 2, 0, 0], sides: 12 });
    b.ball(0.078, 'skin', { at: [0, -0.28, 0], sides: 10 });
  }));
  shoulder.add(elbow);
  shoulder.position.set(side * 0.27, 0.47, 0);
  return { shoulder, elbow };
}

function makeLeg(side) {
  const hip = new THREE.Group();
  hip.add(limb((b) => b.post(0.125, 0.11, 0.36, COBALT, { at: [0, -0.17, 0], sides: 10 })));
  const knee = new THREE.Group();
  knee.position.y = -0.36;
  knee.add(limb((b) => {
    b.ball(0.11, COBALT, { sides: 10 });
    b.post(0.11, 0.125, 0.22, COBALT, { at: [0, -0.12, 0], sides: 10 });
    b.ring(0.115, 0.03, '#dfe6ff', { at: [0, -0.23, 0], turned: [Math.PI / 2, 0, 0], sides: 12 });
    b.post(0.1, 0.11, 0.16, BOOT, { at: [0, -0.32, 0], sides: 10 });
    b.ball(0.12, BOOT, { at: [0, -0.4, 0.06], size: [0.95, 0.62, 1.5], sides: 12 });
  }));
  hip.add(knee);
  hip.position.set(side * 0.125, 0, 0);
  return { hip, knee };
}

function makeBody() {
  return limb((b) => {
    b.ball(0.24, COBALT, { at: [0, 0.03, 0], size: [1.02, 0.8, 0.82] });
    b.post(0.225, 0.25, 0.34, COBALT, { at: [0, 0.2, 0], sides: 16 });
    b.ball(0.235, WOOL, { at: [0, 0.4, 0], size: [1.04, 0.82, 0.8] });
    b.box(0.27, 0.24, 0.05, COBALT, { at: [0, 0.36, 0.185], turned: [-0.12, 0, 0] });
    b.box(0.13, 0.1, 0.03, '#23479a', { at: [0, 0.37, 0.215], turned: [-0.12, 0, 0] });
    for (const s of [-1, 1]) {
      b.rope([[s * 0.11, 0.46, 0.17], [s * 0.15, 0.6, 0.05], [s * 0.1, 0.52, -0.16], [s * 0.04, 0.28, -0.22]], 0.03, COBALT);
      b.ball(0.028, 'brass', { at: [s * 0.105, 0.46, 0.205], finish: 'brass', sides: 8 });
    }
    b.ring(0.2, 0.055, '#f0c04a', { at: [0, 0.57, 0.01], turned: [Math.PI / 2, 0, 0], sides: 18 });
    // A bobbin of red thread at the hip.
    b.post(0.075, 0.075, 0.16, 'satin', { at: [0.29, 0.02, 0.02], turned: [0, 0, 0.12], sides: 12 });
    for (const y of [-0.075, 0.115]) b.post(0.1, 0.1, 0.025, '#d9b67c', { at: [0.29 - y * 0.12, y, 0.02], turned: [0, 0, 0.12], sides: 12 });
  });
}

function makeHead() {
  return limb((b) => {
    b.ball(0.2, 'skin', { at: [0, 0.18, 0.01], size: [1, 1.04, 0.98] });
    b.ball(0.036, '#e08f74', { at: [0, 0.16, 0.21], sides: 8 });
    for (const s of [-1, 1]) {
      b.ball(0.024, 'ink', { at: [s * 0.075, 0.21, 0.187], size: [1, 1.35, 0.6], sides: 8 });
      b.ball(0.05, '#e39a80', { at: [s * 0.125, 0.135, 0.15], size: [1, 0.7, 0.5], sides: 8 });
      b.ball(0.085, HAIR, { at: [s * 0.185, 0.1, -0.06], sides: 10 });
      b.rope([[s * 0.17, 0.16, -0.07], [s * 0.25, 0.03, -0.08], [s * 0.26, -0.12, -0.05], [s * 0.22, -0.2, -0.03]], 0.055, HAIR);
      b.ball(0.036, 'satin', { at: [s * 0.225, -0.19, -0.03], sides: 8 });
    }
    b.ball(0.212, HAIR, { at: [0, 0.2, -0.035], size: [1, 1, 0.94] });
    // The thimble: a rolled rim, a tapering cup and rows of dimples pressed into it.
    const crown = { at: [0, 0.265, -0.01], turned: [-0.08, 0, 0], finish: 'steel' };
    b.turned([[0.262, 0], [0.292, 0.016], [0.29, 0.054], [0.246, 0.07], [0.238, 0.1]], 'silver', { ...crown, sides: 28 });
    b.add(dimpledWall(CUP, { from: 0.1, to: 0.345, across: 15, rows: 4, deep: 0.1, fine: 5 }), null, crown);
    b.turned(CUP.slice(2), 'silver', { ...crown, sides: 28 });
  });
}

function makeNeedle() {
  return limb((b) => {
    b.post(0.024, 0.024, 1.35, 'silver', { finish: 'steel', sides: 8 });
    b.post(0.024, 0.002, 0.3, 'silver', { at: [0, -0.82, 0], finish: 'steel', sides: 8 });
    b.ring(0.055, 0.018, 'silver', { at: [0, 0.74, 0], size: [0.7, 1.7, 1], finish: 'steel', sides: 16 });
    b.rope([[0, 0.76, 0], [0.12, 0.62, -0.05], [0.18, 0.3, -0.07], [0.08, 0, -0.06], [0.2, -0.24, -0.05]], 0.013, 'satin');
  });
}

/** Builds Dorrie facing +z with her boots at y = 0. `joints` is what the animation moves. */
export function buildDorrie() {
  const figure = new THREE.Group();
  figure.name = 'Dorrie Darn';
  const hips = new THREE.Group();
  hips.position.y = 0.82;
  const spine = new THREE.Group();
  spine.add(makeBody());
  const neck = new THREE.Group();
  neck.position.set(0, 0.6, 0.01);
  neck.add(makeHead());
  const needle = makeNeedle();
  needle.position.set(0.02, 0.36, -0.25);
  needle.rotation.set(0.1, 0, -0.62);
  const left = makeArm(1);
  const right = makeArm(-1);
  const scarf = new ScarfInTheWind();
  spine.add(scarf.mesh, neck, needle, left.shoulder, right.shoulder);
  const legLeft = makeLeg(1);
  const legRight = makeLeg(-1);
  hips.add(spine, legLeft.hip, legRight.hip);
  figure.add(hips);
  return { figure, scarf, joints: { hips, spine, neck, needle, left, right, legLeft, legRight } };
}
