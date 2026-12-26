// Night in an open zip: the satin gives back a red glow from below, snow drifts in over the lips, and when he
// has turned over the mist lies in the bottom.
import * as THREE from 'three';
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { GORGE } from '../zips/unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { clamp, settle } from '../coat/smooth-maths.js';
import { air } from '../look/haze-between-planes.js';

const FLAKES = 520;
const MIST = 26;

export class RedLightFromTheLining {
  constructor(scene) {
    this.lamps = [0, 1, 2].map(() => {
      const lamp = new THREE.PointLight('#ff4a26', 0, 95, 1.3);
      scene.add(lamp);
      return lamp;
    });
    this.lantern = new THREE.PointLight('#ffc98a', 0, 26, 1.6);
    scene.add(this.lantern);

    const quad = new THREE.PlaneGeometry(1, 1);
    const flakes = new THREE.InstancedBufferGeometry();
    flakes.index = quad.index;
    flakes.setAttribute('position', quad.attributes.position);
    const seed = Float32Array.from({ length: FLAKES * 4 }, (_, n) => { const v = Math.sin(n * 78.233 + 4) * 43758.5; return v - Math.floor(v); });
    flakes.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    this.snowing = { value: 0 };
    this.centre = { value: new THREE.Vector3() };
    const snow = new THREE.Mesh(flakes, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { airTime: air.time, snowing: this.snowing, centre: this.centre },
      vertexShader: `attribute vec4 seed; uniform float airTime, snowing; uniform vec3 centre; varying vec2 vAt; varying float vPink;
        void main() {
          vAt = position.xy * 2.0;
          vec3 box = vec3(76.0, 46.0, 76.0);
          vec3 p = seed.xyz * box + vec3(sin(airTime * 0.5 + seed.w * 20.0) * 2.0 + airTime * 1.1, -airTime * (2.0 + seed.w * 1.6), airTime * 0.5);
          p = mod(p - centre, box) - box * 0.5 + centre;
          vPink = smoothstep(centre.y + 14.0, centre.y - 8.0, p.y);
          vec4 seen = viewMatrix * vec4(p, 1.0);
          seen.xy += position.xy * (0.13 + seed.w * 0.2);
          gl_Position = projectionMatrix * seen;
          if (seed.w > snowing) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: 'varying vec2 vAt; varying float vPink; void main() { float r = length(vAt); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.62, 0.58), vPink), (1.0 - r) * 0.95); }',
    }));
    snow.frustumCulled = false;
    snow.renderOrder = 7;

    const wisps = new THREE.InstancedBufferGeometry();
    wisps.index = quad.index;
    wisps.setAttribute('position', quad.attributes.position);
    this.wispSeat = new THREE.InstancedBufferAttribute(new Float32Array(MIST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    wisps.setAttribute('seat', this.wispSeat);
    this.thick = { value: 0 };
    const mist = new THREE.Mesh(wisps, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { airTime: air.time, thick: this.thick, nightAmount: air.night },
      vertexShader: 'attribute vec4 seat; uniform float airTime; varying vec2 vAt; void main() { vAt = position.xy * 2.0; vec4 seen = viewMatrix * vec4(seat.xyz + vec3(sin(airTime * 0.2 + seat.w) * 4.0, 0.0, cos(airTime * 0.16 + seat.w) * 4.0), 1.0); seen.xy += position.xy * vec2(46.0, 17.0); gl_Position = projectionMatrix * seen; }',
      fragmentShader: 'uniform float thick, nightAmount; varying vec2 vAt; void main() { float r = length(vAt); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.95, 0.86, 0.82), vec3(0.95, 0.24, 0.2), nightAmount), (1.0 - r) * (1.0 - r) * thick); }',
    }));
    mist.frustumCulled = false;
    mist.renderOrder = 6;
    scene.add(snow, mist);
  }

  update(state, night, dt) {
    const m = state.mender;
    // The open zip nearest to the mender is the one that is lit.
    let best = null;
    for (const zip of ZIPS) {
      const open = state.coat.openMetres[zip.id];
      if (open < 50) continue;
      for (let s = 24; s < open - 14; s += 24) {
        const p = placeAlongZip(zip, s);
        const away = Math.hypot(p.x - m.x, p.z - m.z);
        if (!best || away < best.away) best = { zip, s, open, away };
      }
    }
    this.lamps.forEach((lamp, n) => {
      const lit = best && best.away < 420;
      if (lit) {
        const p = placeAlongZip(best.zip, Math.min(best.open - 16, Math.max(16, best.s + (n - 1) * 46)));
        // The middle one comes up the near wall, so that it finds her boots when she stands on the lip.
        const lip = n === 1 ? clamp((m.x - p.x) * p.tz - (m.z - p.z) * p.tx, -GORGE.halfWidth + 5, GORGE.halfWidth - 5) : 0;
        lamp.position.set(p.x + p.tz * lip, closedLandHeight(p.x, p.z) - (n === 1 ? 5 : GORGE.depth - 9), p.z - p.tx * lip);
      }
      lamp.intensity = settle(lamp.intensity, lit ? (n === 1 ? 105 : 90) * night + 0.01 : 0, 4, dt);
    });
    for (let n = 0; n < MIST; n += 1) {
      if (!best) { this.wispSeat.setXYZW(n, 0, -999, 0, 0); continue; }
      const p = placeAlongZip(best.zip, Math.min(best.open - 8, Math.max(8, best.s + (n - MIST / 2) * 13)));
      this.wispSeat.setXYZW(n, p.x, closedLandHeight(p.x, p.z) - GORGE.depth + 3 + (n % 3) * 2.6, p.z, n * 1.7);
    }
    this.wispSeat.needsUpdate = true;
    this.thick.value = settle(this.thick.value, state.mist ? 0.62 : 0.26 * night, 1.5, dt);
    this.snowing.value = settle(this.snowing.value, night * (state.warmth < 60 ? 1 : 0.45), 1, dt);
    this.centre.value.set(m.x, m.y + 9, m.z);
    this.lantern.position.set(m.x + Math.sin(m.facing) * 1.6, m.y + 2.6, m.z + Math.cos(m.facing) * 1.6);
    this.lantern.intensity = 26 * night;
  }
}
