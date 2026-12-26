// Sheep. They graze, they wander, and they get out of the way of a cart at the last possible moment.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { openGround } from './woods-orchards-and-hedges.js';
import { seededDice, turnTowards } from '../coat/smooth-maths.js';
import { mergeParts, tint } from './build-shapes.js';

/** Where each flock is at home. A third number is how widely it spreads, if that is not 70 m. */
export const FLOCKS = [[-150, -300], [240, -420], [-260, 250], [250, 640], [-150, 840], [90, 1180], [-400, 700], [-900, -350], [-1180, 80], [1000, -720], [1320, -260], [-190, -770], [-125, -457, 40]];
const EACH = 9;
/** Further off than this a sheep is smaller than the stitch in a hedge. */
const SEEN_FROM = 480;

function sheepShape() {
  const parts = [];
  for (const [x, y, z, r] of [[0, 1, 0, 0.62], [0.12, 1.12, 0.42, 0.5], [-0.1, 1.08, -0.45, 0.52], [0, 1.36, 0.02, 0.46]]) parts.push(tint(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), '#f4ecda'));
  parts.push(tint(new THREE.SphereGeometry(0.24, 8, 6).scale(0.8, 0.95, 1.4).translate(0, 1.22, 1), '#3c332c'));
  for (const s of [-1, 1]) parts.push(tint(new THREE.SphereGeometry(0.1, 5, 4).scale(1.6, 0.6, 0.7).translate(s * 0.26, 1.34, 0.9), '#3c332c'));
  for (const [x, z] of [[-0.28, 0.4], [0.28, 0.4], [-0.28, -0.4], [0.28, -0.4]]) parts.push(tint(new THREE.CylinderGeometry(0.07, 0.06, 0.7, 5).translate(x, 0.32, z), '#3c332c'));
  return mergeParts(parts);
}

export class SheepThatGraze {
  constructor(scene) {
    const dice = seededDice(77);
    this.sheep = [];
    for (const [fx, fz, spread = 70] of FLOCKS) {
      for (let tries = 0, got = 0; tries < 60 && got < EACH; tries += 1) {
        const x = fx + (dice() - 0.5) * spread;
        const z = fz + (dice() - 0.5) * spread;
        if (!openGround(x, z, 2)) continue;
        got += 1;
        this.sheep.push({ x, z, homeX: x, homeZ: z, facing: dice() * 6.28, speed: 0, until: dice() * 8, size: 0.9 + dice() * 0.35, hop: 0 });
      }
    }
    this.mesh = new THREE.InstancedMesh(sheepShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 }), this.sheep.length);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.seat = new THREE.Object3D();
    this.dice = dice;
    scene.add(this.mesh);
  }

  /** `comer` is whatever is coming through: where it is and how fast. */
  update(dt, clock, comer) {
    let drawn = 0;
    this.sheep.forEach((s, n) => {
      const dx = s.x - comer.x;
      const dz = s.z - comer.z;
      const away = Math.hypot(dx, dz);
      if (away > SEEN_FROM) return;
      const alarmed = away < 9 + comer.speed * 0.9 && comer.speed > 2.5;
      if (alarmed) {
        s.facing = turnTowards(s.facing, Math.atan2(dx, dz), 9, dt);
        s.speed = 6.4;
        s.until = clock + 1.4 + this.dice();
      } else if (clock > s.until) {
        s.until = clock + 3 + this.dice() * 9;
        const wander = this.dice() > 0.55;
        s.speed = wander ? 0.7 : 0;
        s.facing = wander ? Math.atan2(s.homeX - s.x + (this.dice() - 0.5) * 34, s.homeZ - s.z + (this.dice() - 0.5) * 34) : s.facing;
      }
      if (s.speed > 0) {
        const nx = s.x + Math.sin(s.facing) * s.speed * dt;
        const nz = s.z + Math.cos(s.facing) * s.speed * dt;
        if (openGround(nx, nz)) { s.x = nx; s.z = nz; } else s.facing += 2.2 * dt;
      }
      const running = s.speed > 3;
      this.seat.position.set(s.x, closedLandHeight(s.x, s.z) + (running ? Math.abs(Math.sin(clock * 11 + n)) * 0.4 : 0), s.z);
      this.seat.rotation.set(running ? Math.sin(clock * 11 + n) * 0.16 : s.speed === 0 ? 0.13 : 0, s.facing, 0);
      this.seat.scale.setScalar(s.size);
      this.seat.updateMatrix();
      this.mesh.setMatrixAt(drawn, this.seat.matrix);
      drawn += 1;
    });
    this.mesh.count = drawn;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
