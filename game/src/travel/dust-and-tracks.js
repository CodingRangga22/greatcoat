// What travel leaves behind: dust off dry roads, clods off the grass, spray off water, and two pressed
// lines where the reels have been.
import * as THREE from 'three';
import { groundHeight } from '../zips/unzip-the-land-to-get-through.js';
import { paint } from '../look/palette.js';

const PUFFS = 300;
const MARKS = 640;

const DUST = { tape: '#f3e2b4', lane: '#f6ecd6', path: '#eee2c6', grass: '#e2d6a8', lining: '#d98a8a', water: '#e4f2f2', smoke: '#f4efe6' };

export class DustAndTracks {
  constructor(scene) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    this.place = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.tone = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('place', this.place);
    geometry.setAttribute('tone', this.tone);
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { light: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec4 place; attribute vec4 tone; varying vec4 vTone; varying vec2 vAt;
        void main() { vTone = tone; vAt = position.xy * 2.0; vec4 seen = viewMatrix * vec4(place.xyz, 1.0); seen.xy += position.xy * place.w; gl_Position = projectionMatrix * seen; }`,
      fragmentShader: `uniform vec3 light; varying vec4 vTone; varying vec2 vAt;
        void main() { float r = length(vAt); if (r > 1.0) discard; float soft = (1.0 - r * r); float up = 0.78 + 0.3 * vAt.y; gl_FragColor = vec4(vTone.rgb * light * up, vTone.a * soft); }`,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.light = material.uniforms.light.value;
    this.puffs = Array.from({ length: PUFFS }, () => ({ life: 0 }));
    this.next = 0;

    this.markShape = new Float32Array(MARKS * 4 * 3);
    const marks = new THREE.BufferGeometry();
    marks.setAttribute('position', new THREE.BufferAttribute(this.markShape, 3).setUsage(THREE.DynamicDrawUsage));
    const index = [];
    for (let n = 0; n < MARKS; n += 1) index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 1, n * 4 + 3, n * 4 + 2);
    marks.setIndex(index);
    this.marks = new THREE.Mesh(marks, new THREE.MeshBasicMaterial({ color: paint('#453c1f'), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }));
    // Pressed into the grass, so nothing that stands up round them may hide them.
    this.marks.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 nearer = projectionMatrix * (mvPosition * (1.0 - 1.1 / max(4.0, -mvPosition.z)));\n gl_Position.z = nearer.z / nearer.w * gl_Position.w;');
    };
    this.marks.frustumCulled = false;
    this.marks.renderOrder = 2;
    this.nextMark = 0;
    this.lastMark = null;
    scene.add(this.mesh, this.marks);
  }

  puff(x, y, z, kind, { size = 1, vx = 0, vy = 0.8, vz = 0, life = 1.3 } = {}) {
    const p = this.puffs[this.next];
    this.next = (this.next + 1) % PUFFS;
    Object.assign(p, { x, y, z, vx, vy, vz, size, life, whole: life, colour: paint(DUST[kind] ?? DUST.grass) });
  }

  /** Dust thrown up behind something moving over the ground. */
  kickUp(x, y, z, facing, speed, slide, surface, dt, clock) {
    const how = Math.max(0, speed - 5) * 0.1 + Math.abs(slide) * 0.35;
    this.owed = Math.min(6, (this.owed ?? 0) + how * 34 * dt);
    while (this.owed > 1) {
      this.owed -= 1;
      const j = Math.sin(clock * 91 + this.next * 12.9);
      const k = Math.cos(clock * 57 + this.next * 7.1);
      const back = 1.7 + 0.9 * Math.abs(j);
      const reel = this.next % 2 ? 0.85 : -0.85;
      this.puff(x - Math.sin(facing) * back + Math.cos(facing) * (reel + k * 0.3), y + 0.25, z - Math.cos(facing) * back - Math.sin(facing) * (reel + k * 0.3), surface, {
        size: 0.9 + Math.abs(j) * 1.0 + speed * 0.05, vx: -Math.sin(facing) * speed * 0.1 + j * 0.8, vy: 0.9 + Math.abs(k) * 1.1, vz: -Math.cos(facing) * speed * 0.1 + k * 0.8, life: 1.4 + Math.abs(j) * 1.1,
      });
    }
  }

  /** Two pressed lines behind the reels, drawn as short strips on the ground. */
  press(coat, x, z, facing) {
    const last = this.lastMark;
    if (last && Math.hypot(x - last.x, z - last.z) < 1.1) return;
    if (last && Math.hypot(x - last.x, z - last.z) < 5) {
      for (const side of [-0.92, 0.92]) {
        const at = this.nextMark * 12;
        this.nextMark = (this.nextMark + 1) % MARKS;
        const corner = (k, p, f, off) => {
          const px = p.x + Math.cos(f) * off;
          const pz = p.z - Math.sin(f) * off;
          this.markShape.set([px, groundHeight(coat, px, pz) + 0.09, pz], at + k * 3);
        };
        corner(0, last, last.facing, side - 0.24);
        corner(1, last, last.facing, side + 0.24);
        corner(2, { x, z }, facing, side - 0.24);
        corner(3, { x, z }, facing, side + 0.24);
      }
      this.marks.geometry.attributes.position.needsUpdate = true;
    }
    this.lastMark = { x, z, facing };
  }

  update(dt, sun, night) {
    this.light.copy(sun).multiplyScalar(0.75).addScalar(0.28).multiplyScalar(1 - night * 0.55);
    this.puffs.forEach((p, n) => {
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= Math.exp(-1.5 * dt);
        p.vz *= Math.exp(-1.5 * dt);
        p.vy *= Math.exp(-1.1 * dt);
        const age = 1 - Math.max(0, p.life) / p.whole;
        this.place.setXYZW(n, p.x, p.y, p.z, p.size * (0.5 + age * 2.1));
        this.tone.setXYZW(n, p.colour.r, p.colour.g, p.colour.b, Math.min(1, age * 7) * (1 - age) * 0.72);
      } else this.place.setXYZW(n, 0, -999, 0, 0);
    });
    this.place.needsUpdate = true;
    this.tone.needsUpdate = true;
  }
}
