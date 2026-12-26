// The Sleeper. One sculpted head, 860 m wide, asleep behind the collar with his eyes shut and his face to
// the country. Brows, moustache and hat are laid on top. He is on the horizon wherever you stand.
import * as THREE from 'three';
import { hashOf, smoothMin } from '../coat/the-grain-of-the-cloth.js';
import { clamp } from '../coat/smooth-maths.js';
import { paint } from '../look/palette.js';
import { mergeParts, tint } from '../look/build-shapes.js';

export const HEAD = { x: 0, z: -1960, y: 226, scale: 384 };

// The sculpture is made of soft lumps, in units of 384 m. x is his left, y is up, z faces the country.
const LUMPS = [
  { at: [0, 0.05, 0], size: [0.99, 0.9, 0.8], soft: 0 },
  { at: [-0.5, -0.12, 0.42], size: [0.37, 0.3, 0.34], soft: 0.16 },
  { at: [0.5, -0.12, 0.42], size: [0.37, 0.3, 0.34], soft: 0.16 },
  { at: [0, 0.2, 0.74], size: [0.11, 0.24, 0.16], soft: 0.12 },
  { at: [0, 0.035, 0.94], size: [0.205, 0.17, 0.2], soft: 0.07 },
  { at: [-0.17, 0.0, 0.83], size: [0.115, 0.1, 0.13], soft: 0.05 },
  { at: [0.17, 0.0, 0.83], size: [0.115, 0.1, 0.13], soft: 0.05 },
  { at: [-0.36, 0.43, 0.62], size: [0.26, 0.085, 0.13], soft: 0.1 },
  { at: [0.36, 0.43, 0.62], size: [0.26, 0.085, 0.13], soft: 0.1 },
  { at: [0, -0.56, 0.52], size: [0.3, 0.2, 0.26], soft: 0.14 },
  { at: [0, -0.32, 0.74], size: [0.2, 0.06, 0.1], soft: 0.06 },
  { at: [-1.0, 0.08, 0.02], size: [0.12, 0.25, 0.15], soft: 0.05 },
  { at: [1.0, 0.08, 0.02], size: [0.12, 0.25, 0.15], soft: 0.05 },
];
const EYES = [-0.37, 0.37];

const lump = (l, x, y, z) => {
  const [a, b, c] = l.size;
  const q = Math.hypot((x - l.at[0]) / a, (y - l.at[1]) / b, (z - l.at[2]) / c);
  return (q - 1) * Math.min(a, b, c);
};

function fleshDistance(x, y, z) {
  let d = lump(LUMPS[0], x, y, z);
  for (let n = 1; n < LUMPS.length; n += 1) d = smoothMin(d, lump(LUMPS[n], x, y, z), LUMPS[n].soft);
  for (const ex of EYES) {
    const socket = lump({ at: [ex, 0.235, 0.86], size: [0.25, 0.15, 0.2] }, x, y, z);
    d = -smoothMin(-d, socket, 0.09);
    const lid = lump({ at: [ex, 0.215, 0.62], size: [0.185, 0.125, 0.15] }, x, y, z);
    d = smoothMin(d, lid, 0.025);
  }
  return d;
}

/** Walks in from outside along a ray to the centre until it meets the skin. */
function skinAlong(wx, wy, wz) {
  let r = 1.5;
  for (let n = 0; n < 46; n += 1) {
    const d = fleshDistance(wx * r, wy * r, wz * r);
    if (d < 0.0012) break;
    r -= d * 0.72;
    if (r < 0.2) break;
  }
  return r;
}

function sculptTheFace() {
  const geometry = new THREE.SphereGeometry(1, 176, 120);
  const p = geometry.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const normals = geometry.attributes.normal;
  const skin = paint('skin');
  const rosy = paint('#d9806a');
  const dusk = paint('#8a5147');
  const colour = new THREE.Color();
  const way = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    way.fromBufferAttribute(p, i).normalize();
    const r = skinAlong(way.x, way.y, way.z);
    const x = way.x * r;
    const y = way.y * r;
    const z = way.z * r;
    const e = 0.006;
    const nx = fleshDistance(x + e, y, z) - fleshDistance(x - e, y, z);
    const ny = fleshDistance(x, y + e, z) - fleshDistance(x, y - e, z);
    const nz = fleshDistance(x, y, z + e) - fleshDistance(x, y, z - e);
    const n = Math.hypot(nx, ny, nz) || 1;
    normals.setXYZ(i, nx / n, ny / n, nz / n);
    // Shade gathers in the folds: compare how far out the skin is with how far it should be.
    const reach = 0.13;
    const open = clamp(fleshDistance(x + (nx / n) * reach, y + (ny / n) * reach, z + (nz / n) * reach) / reach, 0, 1);
    colour.copy(skin);
    const cheeks = Math.exp(-(((Math.abs(x) - 0.52) / 0.24) ** 2) - (((y + 0.06) / 0.2) ** 2));
    const nose = Math.exp(-((x / 0.24) ** 2) - (((y - 0.02) / 0.17) ** 2));
    if (z > 0) colour.lerp(rosy, clamp(cheeks * 0.55 + nose * 0.6, 0, 0.8));
    colour.lerp(dusk, (1 - open) * 0.62);
    for (const ex of EYES) {
      const lash = Math.abs(y - (0.142 + 0.55 * (x - ex) ** 2));
      if (z > 0.4 && Math.abs(x - ex) < 0.178) colour.lerp(paint('#4a2a24'), clamp(1.5 - lash / 0.014, 0, 1) * 0.97);
    }
    colour.toArray(colours, i * 3);
    p.setXYZ(i, x, y, z);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.deleteAttribute('uv');
  return geometry;
}

/** One tapered lock of hair along a curve. */
function lockOfHair(points, thick, colour) {
  const curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  const geometry = new THREE.TubeGeometry(curve, 12, 1, 7, false);
  const p = geometry.attributes.position;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= 12; i += 1) {
    const t = i / 12;
    const width = thick * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))) * (1 - t ** 3) + 0.002;
    curve.getPointAt(t, centre);
    for (let k = 0; k <= 7; k += 1) {
      const at = i * 8 + k;
      v.fromBufferAttribute(p, at).sub(centre).multiplyScalar(width).add(centre);
      p.setXYZ(at, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  geometry.deleteAttribute('uv');
  return tint(geometry, colour);
}

function combTheMoustache() {
  const locks = [];
  const shades = ['#f3ebdd', '#e6dac4', '#fbf6ec', '#d9cbb2'];
  for (const side of [-1, 1]) {
    for (let n = 0; n < 34; n += 1) {
      const f = n / 33;
      const j = hashOf(n, side + 5) - 0.5;
      const start = [side * (0.02 + 0.13 * f), -0.13 - 0.03 * f + 0.02 * j, 0.95 - 0.05 * f];
      const middle = [side * (0.2 + 0.22 * f), -0.2 - 0.17 * (1 - f) + 0.03 * j, 0.9 - 0.08 * f];
      const out = [side * (0.36 + 0.34 * f), -0.3 - 0.13 * (1 - f) + 0.12 * f + 0.03 * j, 0.77 - 0.14 * f];
      const curl = [side * (0.45 + 0.45 * f), -0.27 - 0.17 * (1 - f) + 0.21 * f, 0.66 - 0.18 * f];
      locks.push(lockOfHair([start, middle, out, curl], 0.062, shades[n % 4]));
    }
  }
  return locks;
}

function combTheBrows() {
  const locks = [];
  const shades = ['#e6dac4', '#f3ebdd', '#cfc0a5'];
  for (const side of [-1, 1]) {
    for (let n = 0; n < 17; n += 1) {
      const f = n / 16;
      const x = 0.13 + 0.4 * f;
      const y = 0.405 + 0.06 * Math.sin(f * Math.PI * 0.85) - 0.03 * f;
      const z = 0.79 - 0.2 * f * f;
      const j = 0.03 * (hashOf(n, side + 9) - 0.5);
      locks.push(lockOfHair([[side * (x - 0.05), y - 0.03 + j, z + 0.02], [side * (x + 0.04), y + 0.012 + j, z + 0.05], [side * (x + 0.16), y - 0.03 - 0.03 * f + j, z - 0.04]], 0.05, shades[n % 3]));
    }
  }
  return locks;
}

function knitTheHat() {
  const crown = new THREE.SphereGeometry(1, 120, 28, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const rib = 1 + 0.02 * Math.cos(a * 44);
    const slump = 0.07 * Math.max(0, p.getY(i)) ** 2;
    p.setXYZ(i, p.getX(i) * 1.01 * rib + slump, 0.555 + p.getY(i) * 0.57, p.getZ(i) * 0.86 * rib - slump);
  }
  crown.computeVertexNormals();
  crown.deleteAttribute('uv');
  const brim = new THREE.TorusGeometry(1, 0.1, 10, 130).rotateX(Math.PI / 2);
  const b = brim.attributes.position;
  for (let i = 0; i < b.count; i += 1) {
    const a = Math.atan2(b.getZ(i), b.getX(i));
    const rib = 1 + 0.018 * Math.cos(a * 44);
    b.setXYZ(i, b.getX(i) * 0.985 * rib, 0.585 + b.getY(i) * 0.98, b.getZ(i) * 0.835 * rib);
  }
  brim.computeVertexNormals();
  brim.deleteAttribute('uv');
  const bobble = new THREE.IcosahedronGeometry(0.17, 5);
  const o = bobble.attributes.position;
  for (let i = 0; i < o.count; i += 1) {
    const puff = 1 + 0.13 * Math.sin(o.getX(i) * 70) * Math.sin(o.getY(i) * 66) * Math.sin(o.getZ(i) * 74);
    o.setXYZ(i, o.getX(i) * puff + 0.09, o.getY(i) * puff + 1.18, o.getZ(i) * puff - 0.08);
  }
  bobble.computeVertexNormals();
  bobble.deleteAttribute('uv');
  return [tint(crown, 'hat'), tint(brim, '#d9a94e'), tint(bobble, '#f0e2c2')];
}

/** When he is cold enough to shiver he half opens one eye, his left, and looks at you with it. */
function oneEyeHalfOpen() {
  const parts = [];
  const lidded = [];
  const [ex, ey, ez] = [EYES[1], 0.205, 0.63];
  const put = (geometry, colour, size, at = [ex, ey, ez], tip = 0, to = parts) => {
    geometry.rotateX(tip).scale(...size).translate(...at);
    geometry.deleteAttribute('uv');
    to.push(tint(geometry, colour));
  };
  put(new THREE.SphereGeometry(1, 40, 24), '#f3ead8', [0.176, 0.112, 0.168]);
  const look = [ex - 0.03, ey - 0.028, ez + 0.128];
  put(new THREE.SphereGeometry(1, 30, 18), '#3f7f9a', [0.072, 0.072, 0.045], look);
  put(new THREE.SphereGeometry(1, 24, 14), '#1b1410', [0.036, 0.04, 0.03], [look[0], look[1], look[2] + 0.022]);
  put(new THREE.SphereGeometry(1, 12, 8), '#ffffff', [0.013, 0.013, 0.01], [look[0] - 0.022, look[1] + 0.012, look[2] + 0.044]);
  // The heavy upper lid, and the dark line of lashes along its edge.
  put(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 'skin', [0.196, 0.138, 0.196], [ex, ey + 0.004, ez], 0.12, lidded);
  put(new THREE.TorusGeometry(1, 0.055, 8, 40, Math.PI).rotateX(Math.PI / 2), '#4a2a24', [0.194, 0.12, 0.194], [ex, ey + 0.004, ez], 0.12, lidded);
  const eye = new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0xfff0d4, emissiveIntensity: 2.1, fog: false }));
  // Each part shines in its own colour, so that the blue and the black of it are still there after dark.
  const shineInItsOwnColour = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb * vColor.rgb;');
  };
  eye.material.onBeforeCompile = shineInItsOwnColour;
  // The lid is warm skin with the light of the eye coming through it, or it would be lost against the blue of his face.
  const lid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, emissive: 0xffeee6, emissiveIntensity: 0.4, fog: false });
  lid.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;');
  };
  eye.add(new THREE.Mesh(mergeParts(lidded), lid));
  eye.visible = false;
  return eye;
}

/** Both of his eyes, wide open, looking down at whoever is standing under his chin. `userData.open` lifts the lids. */
export function bothEyesOpen() {
  const eyes = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.3, fog: false });
  white.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const lids = [];
  for (const ex of EYES) {
    const ball = { at: [ex, 0.205, 0.64], size: [0.188, 0.134, 0.176] };
    // Down and out, and a little inwards, as eyes go when they look at something small and near.
    const look = new THREE.Vector3(-Math.sign(ex) * 0.16, -0.42, 0.9).normalize();
    const parts = [];
    const put = (r, flat, colour, far, dx = 0, dy = 0) => {
      const g = new THREE.SphereGeometry(1, 30, 18).scale(r, r, flat);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), look));
      g.translate(ball.at[0] + look.x * ball.size[0] * far + dx, ball.at[1] + look.y * ball.size[1] * far + dy, ball.at[2] + look.z * ball.size[2] * far);
      g.deleteAttribute('uv');
      parts.push(tint(g, colour));
    };
    const g = new THREE.SphereGeometry(1, 40, 24).scale(...ball.size).translate(...ball.at);
    g.deleteAttribute('uv');
    parts.push(tint(g, '#fbf4e6'));
    put(0.082, 0.03, '#2f7f9e', 0.93);
    put(0.062, 0.03, '#56b3c9', 0.955);
    put(0.041, 0.03, '#17110e', 0.985);
    put(0.015, 0.012, '#ffffff', 1.14, -0.026, 0.03);
    eyes.add(new THREE.Mesh(mergeParts(parts), white));
    const lid = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.204, 0.15, 0.196);
    const lash = new THREE.TorusGeometry(1, 0.05, 8, 40, Math.PI).rotateX(Math.PI / 2).scale(0.203, 0.12, 0.196);
    for (const part of [lid, lash]) part.deleteAttribute('uv');
    const mesh = new THREE.Mesh(mergeParts([tint(lid, 'skin'), tint(lash, '#4a2a24')]), skin);
    mesh.position.set(ball.at[0], ball.at[1], ball.at[2]);
    lids.push(mesh);
    eyes.add(mesh);
  }
  // Shut, a lid hangs forward over the whole of the eye; open, it is drawn up under the brow.
  eyes.userData.open = (much) => { for (const lid of lids) lid.rotation.x = 1.25 - much * 1.62; };
  return eyes;
}

/** A knitted muffler, which nobody sees until he stands up. */
export function mufflerRoundHisNeck() {
  const rolls = ['#2b56b5', '#f1e8d6', '#2b56b5', '#d9a94e', '#2b56b5', '#f1e8d6'].map((colour, n) => {
    const roll = new THREE.TorusGeometry(0.6 + n * 0.035, 0.13, 12, 90).rotateX(Math.PI / 2);
    const p = roll.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const rib = 1 + 0.02 * Math.cos(a * 60 + p.getY(i) * 18);
      p.setXYZ(i, p.getX(i) * rib, p.getY(i) - 0.86 - n * 0.17, p.getZ(i) * rib * 0.86);
    }
    roll.computeVertexNormals();
    roll.deleteAttribute('uv');
    return tint(roll, colour);
  });
  return new THREE.Mesh(mergeParts(rolls), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
}

export function sculptTheSleeper() {
  const face = sculptTheFace();
  const all = mergeParts([face, ...combTheMoustache(), ...combTheBrows(), ...knitTheHat()]);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.7 });
  const head = new THREE.Mesh(all, material);
  head.scale.setScalar(HEAD.scale);
  head.position.set(HEAD.x, HEAD.y, HEAD.z);
  head.rotation.set(-0.06, 0, 0.055);
  head.name = 'The Sleeper';
  head.userData.eye = oneEyeHalfOpen();
  head.add(head.userData.eye);
  // He is so large that the air takes less of him than it takes of a hill.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      float hazeAmount = min(0.32, 1.0 - exp(-fogDensity * 0.5 * vFogDepth));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hazeAmount);`);
  };
  return head;
}

/** Where his breath leaves him, in the world. */
export const NOSTRILS = new THREE.Vector3(HEAD.x, HEAD.y - 0.06 * HEAD.scale, HEAD.z + 1.05 * HEAD.scale);
