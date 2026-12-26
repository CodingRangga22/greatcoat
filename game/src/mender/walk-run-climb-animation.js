// How Dorrie moves: every pose is a set of joint angles, and she eases from one pose into the next.
import { clamp, settle } from '../coat/smooth-maths.js';

const REST = { hipsY: 0.82, hipsTilt: 0, lean: 0, twist: 0, sway: 0, neckX: 0, armLX: 0.08, armLZ: 0.16, armRX: 0.08, armRZ: -0.16, elbowL: -0.25, elbowR: -0.25, legLX: 0, legRX: 0, kneeL: 0.05, kneeR: 0.05, legSpread: 0.03 };

function idlePose(clock) {
  const breath = Math.sin(clock * 1.7);
  return { ...REST, lean: 0.02 + breath * 0.012, neckX: -0.03 + Math.sin(clock * 0.6) * 0.04, twist: Math.sin(clock * 0.43) * 0.06, hipsY: 0.82 + breath * 0.005 };
}

function stridePose(stride, speed) {
  const run = clamp((speed - 3.4) / 4, 0, 1);
  const s = Math.sin(stride);
  const c = Math.cos(stride);
  const swing = 0.55 + run * 0.5;
  return {
    ...REST,
    hipsY: 0.8 + Math.abs(c) * (0.03 + run * 0.06) - run * 0.03,
    lean: 0.09 + run * 0.24, twist: s * (0.1 + run * 0.12), sway: c * 0.04, neckX: -0.06 - run * 0.16,
    legLX: -s * swing, legRX: s * swing,
    kneeL: 0.12 + Math.max(0, c) * (0.6 + run * 0.9), kneeR: 0.12 + Math.max(0, -c) * (0.6 + run * 0.9),
    armLX: s * (0.5 + run * 0.55), armRX: -s * (0.5 + run * 0.55), armLZ: 0.14, armRZ: -0.14,
    elbowL: -0.35 - run * 1.05, elbowR: -0.35 - run * 1.05,
  };
}

function climbPose(stride) {
  const s = Math.sin(stride);
  return { ...REST, hipsY: 0.78 + Math.abs(s) * 0.05, lean: 0.3, neckX: -0.5, armLX: -2.3 - s * 0.45, armRX: -2.3 + s * 0.45, elbowL: -0.5 + s * 0.4, elbowR: -0.5 - s * 0.4, legLX: -0.75 + s * 0.45, legRX: -0.75 - s * 0.45, kneeL: 1.1 - s * 0.5, kneeR: 1.1 + s * 0.5, legSpread: 0.16, twist: s * 0.12 };
}

const POSES = {
  jump: { ...REST, lean: 0.12, armLX: -0.7, armRX: -0.7, armLZ: 0.9, armRZ: -0.9, legLX: -0.7, legRX: 0.25, kneeL: 1.1, kneeR: 0.6, neckX: -0.1 },
  drive: { ...REST, hipsY: 0.44, lean: 0.12, armLX: -0.98, armRX: -0.98, armLZ: 0.1, armRZ: -0.1, elbowL: -0.42, elbowR: -0.42, legLX: -1.35, legRX: -1.35, kneeL: 1.02, kneeR: 1.02, legSpread: 0.12, neckX: -0.08 },
  point: { ...REST, hipsY: 0.44, lean: 0.02, twist: -0.18, armLX: -0.98, armLZ: 0.1, armRX: -0.5, armRZ: -1.42, elbowL: -0.42, elbowR: -0.08, legLX: -1.35, legRX: -1.35, kneeL: 1.02, kneeR: 1.02, legSpread: 0.12, neckX: -0.06 },
  ride: { ...REST, hipsY: 0.76, lean: 0.22, armLX: -1.1, armRX: -1.1, armLZ: 0.2, armRZ: -0.2, elbowL: -0.4, elbowR: -0.4, legLX: -0.3, legRX: 0.25, kneeL: 0.4, kneeR: 0.25, neckX: -0.12 },
  glide: { ...REST, lean: 0.42, armLX: -2.75, armRX: -2.75, armLZ: 0.42, armRZ: -0.42, elbowL: -0.12, elbowR: -0.12, legLX: 0.42, legRX: 0.62, kneeL: 0.5, kneeR: 0.28, neckX: -0.36 },
  mend: { ...REST, hipsY: 0.5, lean: 0.55, armLX: -1.0, armRX: -1.2, elbowL: -0.7, elbowR: -0.5, legLX: -1.3, legRX: 0.12, kneeL: 1.4, kneeR: 1.5, neckX: 0.12 },
  cheer: { ...REST, hipsY: 0.84, lean: -0.1, armLX: -2.75, armRX: -2.75, armLZ: 0.5, armRZ: -0.5, elbowL: -0.15, elbowR: -0.15, legSpread: 0.16, neckX: -0.45 },
  map: { ...REST, armLX: -0.72, armRX: -0.72, armLZ: 0.42, armRZ: -0.42, elbowL: -0.72, elbowR: -0.72, neckX: 0.26, lean: 0.03 },
};

export class MenderAnimation {
  constructor(joints) {
    this.joints = joints;
    this.pose = { ...REST };
  }

  /** `doing` is one of idle, stride, climb or a named pose. */
  update(doing, { stride = 0, speed = 0, turn = 0, land = 0 }, clock, dt) {
    let target;
    if (doing === 'stride') target = stridePose(stride, speed);
    else if (doing === 'climb') target = climbPose(stride);
    else target = POSES[doing] ?? idlePose(clock);
    const eager = doing === 'stride' || doing === 'climb' ? 16 : 8;
    for (const k of Object.keys(REST)) this.pose[k] = settle(this.pose[k], target[k], eager, dt);
    if (doing === 'mend') this.pose.armRX += Math.sin(clock * 9) * 0.06;
    const p = this.pose;
    const { hips, spine, neck, left, right, legLeft, legRight } = this.joints;
    hips.position.y = p.hipsY - land * 0.2;
    hips.rotation.z = p.sway;
    spine.rotation.set(p.lean + land * 0.35, p.twist, -clamp(turn, -0.5, 0.5) * 0.35);
    neck.rotation.set(p.neckX, -p.twist * 0.8, 0);
    left.shoulder.rotation.set(p.armLX, 0, p.armLZ);
    right.shoulder.rotation.set(p.armRX, 0, p.armRZ);
    left.elbow.rotation.x = p.elbowL;
    right.elbow.rotation.x = p.elbowR;
    legLeft.hip.rotation.set(p.legLX, 0, p.legSpread);
    legRight.hip.rotation.set(p.legRX, 0, -p.legSpread);
    legLeft.knee.rotation.x = p.kneeL + land * 0.5;
    legRight.knee.rotation.x = p.kneeR + land * 0.5;
  }
}
