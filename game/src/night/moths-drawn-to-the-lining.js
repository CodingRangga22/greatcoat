// Moths. After dark the red light of an open zip draws them up out of the hedges, each the size of a cart.
// One of them will eat a hole in a road near the opening before morning. This file is where they fly.
import * as THREE from 'three';
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { between, clamp, settle } from '../coat/smooth-maths.js';
import { Workbench } from '../look/build-shapes.js';

const MOTHS = 3;

function paintedWing() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const b = canvas.getContext('2d');
  const wing = (path, dark, pale) => {
    b.save();
    b.beginPath();
    path();
    b.closePath();
    const g = b.createRadialGradient(20, 128, 10, 60, 120, 230);
    g.addColorStop(0, dark);
    g.addColorStop(0.55, pale);
    g.addColorStop(1, dark);
    b.fillStyle = g;
    b.fill();
    b.clip();
    b.strokeStyle = 'rgba(74, 52, 37, 0.55)';
    b.lineWidth = 6;
    for (let n = 0; n < 6; n += 1) {
      b.beginPath();
      b.arc(0, 128, 60 + n * 36, -1.5, 1.5);
      b.stroke();
    }
    b.restore();
  };
  wing(() => { b.moveTo(4, 120); b.bezierCurveTo(60, 40, 170, 2, 250, 22); b.bezierCurveTo(246, 100, 170, 142, 6, 140); }, '#8a6a45', '#f0dcae');
  wing(() => { b.moveTo(4, 128); b.bezierCurveTo(90, 128, 176, 150, 188, 204); b.bezierCurveTo(150, 250, 60, 232, 6, 148); }, '#9a7a50', '#f6e6c0');
  for (const [x, y, r] of [[160, 72, 24], [116, 184, 17]]) {
    b.fillStyle = '#4a3425';
    b.beginPath();
    b.arc(x, y, r, 0, 7);
    b.fill();
    b.fillStyle = '#ffcf6a';
    b.beginPath();
    b.arc(x, y, r * 0.55, 0, 7);
    b.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 });
  // The light is below them: whatever faces down is red with it.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float below = max(0.0, dot(normal, (viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz));
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.9, 0.3, 0.14) * (0.25 + below);`);
  };
  return material;
}

function buildAMoth(wingSurface) {
  const moth = new THREE.Group();
  const b = new Workbench();
  b.ball(0.5, '#d9c096', { at: [0, 0, 0.45], size: [1, 0.95, 1.25], sides: 12 });
  b.ball(0.42, '#b99a6b', { at: [0, -0.06, -0.75], size: [0.9, 0.85, 2.1], sides: 12 });
  for (let n = 0; n < 4; n += 1) b.ring(0.36 - n * 0.045, 0.07, '#8a6a45', { at: [0, -0.06, -0.45 - n * 0.32], sides: 12 });
  b.ball(0.32, '#efe0bb', { at: [0, 0.05, 1.12], sides: 10 });
  for (const s of [-1, 1]) {
    b.ball(0.14, 'ink', { at: [s * 0.22, 0.12, 1.28], finish: 'gloss', sides: 8 });
    b.rope([[s * 0.1, 0.24, 1.3], [s * 0.45, 0.62, 1.8], [s * 0.95, 0.72, 1.95]], 0.05, '#8a6a45', { sides: 5 });
    for (let n = 0; n < 3; n += 1) b.rope([[s * 0.2, -0.3, 0.6 - n * 0.4], [s * 0.5, -0.8, 0.7 - n * 0.4], [s * 0.45, -1.2, 0.5 - n * 0.4]], 0.035, '#6b4a33', { sides: 4, steps: 5 });
  }
  moth.add(b.finish());
  const wings = [-1, 1].map((s) => {
    const shape = new THREE.PlaneGeometry(4.4, 4.4).translate(2.2, 0, 0).rotateX(-Math.PI / 2);
    const wing = new THREE.Mesh(shape, wingSurface);
    wing.scale.x = s;
    wing.position.set(s * 0.25, 0.2, 0.3);
    wing.castShadow = true;
    moth.add(wing);
    return { wing, s };
  });
  moth.userData.wings = wings;
  return moth;
}

export class MothsDrawnToTheLining {
  constructor(scene) {
    const wing = paintedWing();
    this.moths = Array.from({ length: MOTHS }, (_, n) => {
      const model = buildAMoth(wing);
      model.scale.setScalar(2.1 + (n % 2) * 0.35);
      model.visible = false;
      scene.add(model);
      return { model, x: 0, y: 0, z: 0, there: 0, seed: n * 2.39 };
    });
  }

  /** The moths near the mender circle the closest open zip. `there` fades them in and out with the night. */
  update(state, night, clock, dt) {
    const m = state.mender;
    let zip = null;
    let nearest = 520;
    for (const z of ZIPS) {
      if (state.coat.openMetres[z.id] < 60) continue;
      for (let s = 20; s < state.coat.openMetres[z.id] - 10; s += 60) {
        const p = placeAlongZip(z, s);
        const d = Math.hypot(p.x - m.x, p.z - m.z);
        if (d < nearest) { nearest = d; zip = z; }
      }
    }
    const wanted = zip ? between(0.35, 0.9, night) : 0;
    this.moths.forEach((moth, n) => {
      moth.there = settle(moth.there, wanted, 0.8, dt);
      moth.model.visible = moth.there > 0.03;
      if (!moth.model.visible || !zip) return;
      const reach = 8 + n * 3;
      const turn = clock * (0.42 - n * 0.03) + moth.seed;
      let best = 0;
      let away = 1e9;
      for (let s = 20; s < state.coat.openMetres[zip.id] - 6; s += 12) {
        const p = placeAlongZip(zip, s);
        const d = Math.hypot(p.x - m.x, p.z - m.z);
        if (d < away) { away = d; best = s; }
      }
      // They keep in front of you, where the lantern is going.
      const here = placeAlongZip(zip, best);
      const ahead = here.tx * Math.sin(m.facing) + here.tz * Math.cos(m.facing) < 0 ? -1 : 1;
      const at = placeAlongZip(zip, clamp(best + ahead * (34 + n * 15) + Math.sin(turn * 0.7) * 9, 0, state.coat.openMetres[zip.id]));
      const x = at.x + Math.cos(turn) * reach;
      const z = at.z + Math.sin(turn) * reach;
      const y = closedLandHeight(at.x, at.z) + 1 + n * 2.6 + Math.sin(turn * 2.3) * 1.6 + (1 - moth.there) * 30;
      this.place(moth, x, y, z, Math.atan2(-Math.sin(turn), Math.cos(turn)), clock);
    });
  }

  place(moth, x, y, z, facing, clock) {
    Object.assign(moth, { x, y, z });
    moth.model.position.set(x, y, z);
    if (Number.isFinite(facing)) moth.model.rotation.set(-0.35, facing, 0.12);
    const beat = Math.sin(clock * 13 + moth.seed * 5) * 0.75 + 0.18;
    for (const { wing, s } of moth.model.userData.wings) wing.rotation.z = s * beat;
  }
}
