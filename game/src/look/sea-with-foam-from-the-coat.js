// The sea and the lakes. Depth and foam come from the same distance field that cuts the coastline, so
// the surf always follows the hem.
import * as THREE from 'three';
import { EDGES, metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { clamp } from '../coat/smooth-maths.js';
import { HAZE_GLSL, NOISE_GLSL, air } from './haze-between-planes.js';
import { paint } from './palette.js';

const FIELD = 512;
const REACH = 160;
/** The water goes on getting deeper for this far. */
const SHELF = 640;

function coastTexture() {
  const data = new Uint8Array(FIELD * FIELD * 4);
  for (let j = 0; j < FIELD; j += 1) {
    for (let i = 0; i < FIELD; i += 1) {
      const x = EDGES.minX + ((i + 0.5) / FIELD) * (EDGES.maxX - EDGES.minX);
      const z = EDGES.minZ + ((j + 0.5) / FIELD) * (EDGES.maxZ - EDGES.minZ);
      const inside = metresInsideTheCoat(x, z);
      data[(j * FIELD + i) * 4] = clamp(((40 - inside) / (REACH + 40)) * 255, 0, 255);
      data[(j * FIELD + i) * 4 + 1] = clamp((-inside / SHELF) * 255, 0, 255);
      data[(j * FIELD + i) * 4 + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, FIELD, FIELD);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const vertex = /* glsl */ `
varying vec3 vPlace;
varying float vFar;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vPlace = at.xyz;
  vec4 seen = viewMatrix * at;
  vFar = -seen.z;
  gl_Position = projectionMatrix * seen;
}`;

const fragment = /* glsl */ `
uniform sampler2D coast;
uniform vec4 countryEdges;
uniform vec3 rim, shallow, deep, sunDirection, sunColour, skyTop, skyEdge;
uniform float airTime, nightAmount, lakeRadius;
uniform vec2 lakeCentre;
varying vec3 vPlace;
varying float vFar;
${HAZE_GLSL}
${NOISE_GLSL}
void main() {
  float offshore, shelf;
  if (lakeRadius > 0.0) shelf = offshore = max(0.0, lakeRadius - distance(vPlace.xz, lakeCentre)) * 1.6;
  else {
    vec2 uv = (vPlace.xz - countryEdges.xy) / (countryEdges.zw - countryEdges.xy);
    vec2 held = clamp(uv, 0.0, 1.0);
    offshore = texture2D(coast, held).r * ${(REACH + 40).toFixed(1)} - 40.0;
    // An open zip runs below the level of the sea, so there is no sea under the coat.
    if (offshore < -14.0) discard;
    float beyond = length((uv - held) * (countryEdges.zw - countryEdges.xy));
    offshore = max(0.0, offshore) + beyond;
    shelf = texture2D(coast, held).g * ${SHELF.toFixed(1)} + beyond;
  }
  float calm = lakeRadius > 0.0 ? 0.45 : 1.0;
  vec2 p = vPlace.xz;
  float e = 0.9;
  float ripple = rolling(p / 9.0 + airTime * 0.22) + 0.6 * rolling(p / 31.0 - airTime * 0.09);
  float rx = rolling((p + vec2(e, 0)) / 9.0 + airTime * 0.22) + 0.6 * rolling((p + vec2(e, 0)) / 31.0 - airTime * 0.09);
  float rz = rolling((p + vec2(0, e)) / 9.0 + airTime * 0.22) + 0.6 * rolling((p + vec2(0, e)) / 31.0 - airTime * 0.09);
  float still = calm / (1.0 + vFar * 0.0022);
  vec3 up = normalize(vec3((ripple - rx) * still * 1.5, 1.0, (ripple - rz) * still * 1.5));
  vec3 way = normalize(cameraPosition - vPlace);
  float glance = pow(clamp(1.0 - dot(up, way), 0.0, 1.0), 4.0);
  // Three washes: a pale rim over the sand, turquoise over the shelf, and then the deep.
  float outTo = max(shelf, offshore * 0.6);
  vec3 colour = mix(rim, shallow, smoothstep(14.0, 85.0, outTo));
  colour = mix(colour, deep, smoothstep(110.0, 620.0, outTo));
  colour *= (0.74 + 0.3 * max(dot(up, sunDirection), 0.0)) * mix(vec3(1.0), sunColour, 0.18) * mix(1.0, 0.35, nightAmount);
  vec3 bounced = reflect(-way, up);
  colour = mix(colour, mix(skyEdge, skyTop, clamp(0.35 + bounced.y * 2.4, 0.0, 1.0)), 0.05 + 0.24 * glance);
  colour += sunColour * pow(max(dot(bounced, sunDirection), 0.0), 220.0) * 2.2;
  float lapping = 5.0 + 3.0 * sin(airTime * 0.5 + p.x * 0.02 + p.y * 0.017);
  float foam = smoothstep(lapping + 2.5, lapping, offshore + 5.0 * (noise2(p / 6.0) - 0.5));
  float rollers = smoothstep(0.93, 1.0, sin(offshore * 0.21 + airTime * 0.55 + 2.0 * noise2(p / 40.0))) * smoothstep(75.0, 18.0, offshore) * 0.55 * calm;
  colour = mix(colour, vec3(0.96, 0.95, 0.9) * mix(1.0, 0.45, nightAmount), clamp(max(foam * calm * 0.9, rollers * noise2(p / 14.0)), 0.0, 1.0));
  // The sea has no far edge: long before it ends it has become the air above it.
  float farOff = distance(vPlace.xz, cameraPosition.xz);
  colour = mix(throughTheHaze(colour, vFar * 0.12), furthestWater(way.y, nightAmount), smoothstep(4200.0, 8800.0, farOff));
  gl_FragColor = vec4(colour, 1.0);
}`;

export function fillTheSea(sky) {
  const shared = {
    coast: { value: coastTexture() },
    countryEdges: { value: new THREE.Vector4(EDGES.minX, EDGES.minZ, EDGES.maxX, EDGES.maxZ) },
    rim: { value: paint('#d3f7e4') }, shallow: { value: paint('#3fd2c8') }, deep: { value: paint('#1767ae') },
    skyTop: sky.dome.material.uniforms.skyTop, skyEdge: sky.dome.material.uniforms.skyEdge,
    sunDirection: air.sunDirection, sunColour: air.sunColour, airTime: air.time, nightAmount: air.night,
    hazeColour: air.hazeColour, hazePerMetre: air.hazePerMetre,
  };
  const waterMaterial = (radius, x, z) => new THREE.ShaderMaterial({
    uniforms: { ...shared, lakeRadius: { value: radius }, lakeCentre: { value: new THREE.Vector2(x, z) } },
    vertexShader: vertex, fragmentShader: fragment,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(9000, 96).rotateX(-Math.PI / 2), waterMaterial(0, 0, 0));
  sea.name = 'the sea';
  const lakes = new THREE.Group();
  for (const l of LAKES) {
    const lake = new THREE.Mesh(new THREE.CircleGeometry(l.radius * 1.06, 48).rotateX(-Math.PI / 2), waterMaterial(l.radius, l.x, l.z));
    lake.position.set(l.x, l.level, l.z);
    lake.name = l.name;
    lakes.add(lake);
  }
  return { sea, lakes };
}
