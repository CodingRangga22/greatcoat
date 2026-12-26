// Loose Thread Falls: water off a turf cliff, and beside it a red thread as thick as an oak that comes from
// somewhere up the hill and really must not be pulled.
import * as THREE from 'three';
import { air } from '../look/haze-between-planes.js';
import { setOnTheLand } from './set-on-the-land.js';

function fallingWater() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { airTime: air.time, nightAmount: air.night },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float airTime, nightAmount; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float strand(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float s = 0.6 * strand(vec2(vUv.x * 26.0, vUv.y * 3.0 + airTime * 1.5)) + 0.4 * strand(vec2(vUv.x * 60.0, vUv.y * 7.0 + airTime * 2.6));
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        vec3 c = mix(vec3(0.33, 0.62, 0.66), vec3(0.97, 0.98, 0.95), smoothstep(0.3, 0.72, s + (1.0 - vUv.y) * 0.18));
        gl_FragColor = vec4(c * (1.0 - 0.6 * nightAmount), edge * (0.72 + 0.28 * s));
      }`,
  });
}

export const letTheLooseThreadHang = () => setOnTheLand('falls', { y: 11, dz: -4 }, (b, solid, group) => {
  const lip = solid.ground(0, -52) + 1.5;
  for (const [x, z, w, h, d, c] of [[-21, -25, 24, lip + 3, 26, '#94846e'], [21, -25, 24, lip + 5, 26, '#a3937c'], [0, -31, 22, lip - 1, 26, '#8a7a64'], [-35, -20, 14, lip - 7, 18, '#a3937c'], [35, -20, 14, lip - 5, 18, '#94846e']]) {
    b.box(w, h + 12, d, c, { at: [x, h / 2 - 6, z], turned: [0, x * 0.004, 0] });
    b.ball(w * 0.56, '#7f9a4e', { at: [x, h - 0.4, z], size: [1.06, 0.16, 1.2], sides: 14 });
    solid.block(x, z, w / 2, d / 2, -12, h + 1, x * 0.004);
  }
  for (let n = 0; n < 9; n += 1) b.ball(2 + (n % 3) * 0.8, n % 2 ? '#8a7a64' : '#a3937c', { at: [-16 + n * 4, 0.4, -14 + (n % 2) * 3], size: [1.2, 0.7, 1], sides: 9 });
  // Water comes over the lip in one bent sheet.
  const sheet = new THREE.PlaneGeometry(15, 1, 10, 24);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const t = 0.5 - p.getY(i);
    p.setXYZ(i, p.getX(i) * (1 + t * 0.12), (lip - 1) * (1 - t * t) + 0.3 * t, -19 + Math.sqrt(t) * 6.4);
  }
  group.add(new THREE.Mesh(sheet, fallingWater()));
  // The Loose Thread: red, three-ply, frayed at the end, moving very slightly.
  const thread = [];
  for (let ply = 0; ply < 3; ply += 1) {
    const line = [];
    for (let n = 0; n <= 28; n += 1) {
      const t = n / 28;
      const a = n * 0.9 + ply * 2.094;
      const y = lip + 7 - Math.max(0, t - 0.22) * (lip + 6) * 1.26;
      const z = -40 + Math.min(1, t / 0.3) * 30;
      line.push([13.5 + Math.cos(a) * 0.8 + Math.sin(t * 4) * 1.6, y + Math.sin(a) * 0.8, z + Math.sin(a) * 0.5]);
    }
    thread.push(line);
  }
  for (const line of thread) b.rope(line, 0.95, 'satin', { sides: 8, steps: 90 });
  for (let n = 0; n < 7; n += 1) b.rope([[13, 2.4, -10], [13 + Math.cos(n) * 1.4, 0.2, -10 + Math.sin(n) * 1.4], [13 + Math.cos(n) * 3, -1.4, -10 + Math.sin(n) * 3]], 0.22, 'satin', { sides: 5, steps: 6 });
  solid.post(13.5, -10, 1.8, -2, lip);
  // A small notice.
  b.box(3.4, 1.7, 0.2, '#f1e8d6', { at: [-62, solid.ground(-62, -4) + 2.4, -4], turned: [0, 0.8, 0] });
  b.post(0.14, 0.14, 3, '#8a6238', { at: [-62, solid.ground(-62, -4) + 1, -4], sides: 6 });
});
