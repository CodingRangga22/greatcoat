// What the 72 things look like from a road: steam rising, birds going round, a glint, a red thread hanging
// from nothing, a warm stone in a knitted cosy. Once noticed, a thing settles down.
import * as THREE from 'three';
import { THINGS_TO_NOTICE } from './72-things-to-notice.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { air } from '../look/haze-between-planes.js';
import { Workbench } from '../look/build-shapes.js';

const STEAM_EACH = 7;
const BIRDS_EACH = 6;
const BAND = 500;
const SEEN_FROM = 450;

function drifting(count, vertexBody, fragmentBody, extra = {}) {
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const seat = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  g.setAttribute('seat', seat);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra,
    uniforms: { airTime: air.time, sunColour: air.sunColour, nightAmount: air.night },
    vertexShader: `attribute vec4 seat; uniform float airTime; varying vec2 vAt; varying float vAge; void main() { vAt = position.xy * 2.0; ${vertexBody} }`,
    fragmentShader: `uniform vec3 sunColour; uniform float nightAmount, airTime; varying vec2 vAt; varying float vAge; void main() { ${fragmentBody} }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return { mesh, seat };
}

export function putOutTheSigns() {
  const group = new THREE.Group();
  // One bench for each band of the country, so that what is too far off to notice is not drawn.
  const benches = new Map();
  const bandOf = (t) => Math.round(t.z / BAND);
  const benchFor = (t) => {
    if (!benches.has(bandOf(t))) benches.set(bandOf(t), new Workbench());
    return benches.get(bandOf(t));
  };
  const of = (sign) => THINGS_TO_NOTICE.filter((t) => t.sign === sign);
  const ground = (t) => closedLandHeight(t.x, t.z);

  for (const t of of('steam')) {
    const still = benchFor(t);
    const y = ground(t);
    still.ball(1.5, '#8a7a5c', { at: [t.x, y + 0.1, t.z], size: [1.3, 0.62, 1.2], sides: 10 });
    still.post(0.34, 0.46, 1.7, '#b06a42', { at: [t.x, y + 1.3, t.z], sides: 10 });
    still.ring(0.42, 0.1, '#c98a5c', { at: [t.x, y + 2.1, t.z], turned: [Math.PI / 2, 0, 0], sides: 12 });
  }
  for (const t of of('glint')) {
    const still = benchFor(t);
    const y = ground(t);
    still.ball(0.95, 'brass', { at: [t.x, y + 0.45, t.z], size: [1.1, 0.7, 1], finish: 'brass', sides: 16 });
    still.ring(1.25, 0.16, '#f2cf7c', { at: [t.x, y + 0.4, t.z], turned: [1.2, 0.4, 0], finish: 'brass', sides: 24 });
    for (let n = 0; n < 5; n += 1) still.post(0.02, 0.09, 1.1, 'deepGrass', { at: [t.x + Math.cos(n * 1.3) * 1.5, y + 0.5, t.z + Math.sin(n * 1.3) * 1.5], turned: [0.2, n, 0.25], sides: 4 });
  }
  for (const t of of('thread')) {
    const still = benchFor(t);
    const y = ground(t);
    const line = [];
    for (let n = 0; n <= 9; n += 1) line.push([t.x + Math.sin(n * 0.8) * 0.5, y + 1.6 + n * 2.1, t.z + Math.cos(n * 0.6) * 0.4]);
    still.rope(line, 0.13, 'satin', { sides: 6, steps: 40 });
    still.post(0.5, 0.5, 1, 'satin', { at: [t.x, y + 1.2, t.z], sides: 14 });
    for (const e of [-0.6, 0.6]) still.post(0.75, 0.75, 0.18, '#e6bd7f', { at: [t.x, y + 1.2 + e, t.z], sides: 16 });
  }
  for (const t of of('stone')) {
    const still = benchFor(t);
    const y = ground(t);
    still.ball(1.9, '#a3937c', { at: [t.x, y + 0.9, t.z], size: [1.15, 0.92, 1], sides: 14 });
    still.ring(1.86, 0.42, 'cobalt', { at: [t.x, y + 1.05, t.z], turned: [Math.PI / 2, 0, 0], size: [1.12, 1, 0.9], sides: 26 });
    still.ring(1.72, 0.36, 'tape', { at: [t.x, y + 1.7, t.z], turned: [Math.PI / 2, 0, 0], size: [1.08, 0.94, 0.8], sides: 26 });
    still.ball(0.3, '#ffcf8a', { at: [t.x, y + 2.62, t.z], finish: 'glow', sides: 8 });
  }
  for (const t of of('birds')) benchFor(t).post(0.16, 0.22, 3.4, '#8a6238', { at: [t.x, ground(t) + 1.4, t.z], turned: [0.1, 0, 0.08], sides: 6 });
  const bands = [...benches].map(([band, bench]) => {
    const drawn = bench.finish();
    group.add(drawn);
    return { z: band * BAND, drawn };
  });

  const steam = drifting(of('steam').length * STEAM_EACH, `
    float age = fract(airTime * 0.085 + seat.w);
    vAge = age;
    vec3 at = seat.xyz + vec3(sin(age * 5.0 + seat.w * 9.0) * 1.1 + age * age * 6.0, 1.8 + age * 19.0, cos(age * 4.0) * 0.8);
    vec4 seen = viewMatrix * vec4(at, 1.0);
    seen.xy += position.xy * (1.6 + age * 6.4);
    gl_Position = projectionMatrix * seen;`, `
    float r = length(vAt);
    if (r > 1.0) discard;
    vec3 c = mix(vec3(0.72, 0.74, 0.82), vec3(1.0, 0.98, 0.94), 0.55 + 0.45 * vAt.y) * (0.45 + 0.62 * sunColour);
    gl_FragColor = vec4(c, (1.0 - r * r) * 0.62 * smoothstep(0.0, 0.08, vAge) * (1.0 - vAge));`);
  const birds = drifting(of('birds').length * BIRDS_EACH, `
    float turn = airTime * (0.5 + fract(seat.w * 7.0) * 0.16) + seat.w * 6.283 * 3.0;
    float reach = 7.0 + fract(seat.w * 13.0) * 9.0;
    vAge = fract(seat.w * 5.0);
    vec3 at = seat.xyz + vec3(cos(turn) * reach, 13.0 + fract(seat.w * 11.0) * 10.0 + sin(turn * 2.0) * 0.8, sin(turn) * reach);
    vec3 ahead = vec3(-sin(turn), 0.0, cos(turn));
    vec3 side = vec3(cos(turn), 0.0, sin(turn));
    float flap = sin(airTime * 9.0 + seat.w * 60.0) * smoothstep(-0.2, 0.6, sin(airTime * 0.8 + seat.w * 30.0));
    vec3 p = at + side * position.x * 3.0 + ahead * position.y * 1.5 + vec3(0.0, abs(position.x) * (1.1 * flap + 0.4), 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);`, `
    float wing = 1.0 - abs(vAt.x);
    if (abs(vAt.y + abs(vAt.x) * 0.55 - 0.15) > 0.16 + 0.34 * wing * wing) discard;
    gl_FragColor = vec4(mix(vec3(0.1, 0.09, 0.1), vec3(0.24, 0.2, 0.2), vAge) * (0.5 + 0.5 * sunColour), 1.0);`, { depthWrite: true, transparent: false });
  const glint = drifting(of('glint').length, `
    vAge = pow(max(0.0, sin(airTime * 1.7 + seat.w * 40.0)), 5.0);
    vec4 seen = viewMatrix * vec4(seat.xyz + vec3(0.0, 1.0, 0.0), 1.0);
    seen.xy += position.xy * (4.0 + 5.0 * vAge) * (0.7 + min(2.4, -seen.z / 90.0));
    seen.z += 1.0;
    gl_Position = projectionMatrix * seen;`, `
    float star = max(0.0, 1.0 - abs(vAt.x) * 11.0) * (1.0 - abs(vAt.y)) + max(0.0, 1.0 - abs(vAt.y) * 11.0) * (1.0 - abs(vAt.x)) + 0.7 * smoothstep(0.3, 0.0, length(vAt));
    gl_FragColor = vec4(vec3(1.7, 1.42, 0.85) * star * (0.12 + vAge), star * (0.12 + vAge));`, { blending: THREE.AdditiveBlending });
  group.add(steam.mesh, birds.mesh, glint.mesh);

  let shown = -1;
  return {
    group,
    /** Draws only the bands near enough for a stone in a knitted cosy to be more than a dot. */
    nearTo(eye) { for (const { z, drawn } of bands) drawn.visible = Math.abs(eye.z - z) < BAND / 2 + SEEN_FROM; },
    /** Takes the signs away from things that have been noticed. */
    show(noticed) {
      if (noticed.length === shown) return;
      shown = noticed.length;
      const fill = (layer, sign, each) => {
        of(sign).forEach((t, n) => {
          const y = noticed.includes(t.id) ? -900 : ground(t);
          for (let k = 0; k < each; k += 1) layer.seat.setXYZW(n * each + k, t.x, y, t.z, k / each + n * 0.137);
        });
        layer.seat.needsUpdate = true;
      };
      fill(steam, 'steam', STEAM_EACH);
      fill(birds, 'birds', BIRDS_EACH);
      fill(glint, 'glint', 1);
    },
  };
}
