// The stuff that crowns and hedges are made of: it sways, it is soft where the sun strikes it, and it glows
// a little when you stand on the shady side and look towards the light.
import * as THREE from 'three';
import { air } from './haze-between-planes.js';

/** Trees nearer than this to `at` are drawn in better detail by somebody else, so the plain ones step aside. */
export const closeBy = { at: { value: new THREE.Vector3(0, -9999, 0) }, reach: { value: 0 } };

export function leafMaterial({ plain = false } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55, side: plain ? THREE.FrontSide : THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { airTime: air.time, sunDirection: air.sunDirection, sunColour: air.sunColour, nightAmount: air.night, closeAt: closeBy.at, closeReach: closeBy.reach });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float airTime; uniform vec3 closeAt; uniform float closeReach; varying float vLeaf;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vLeaf = smoothstep(0.35, 0.7, position.y);
      vec3 stands = instanceMatrix[3].xyz;
      float gust = sin(airTime * 1.1 + stands.x * 0.05 + stands.z * 0.04);
      transformed.x += (gust * 0.012 * position.y + sin(airTime * 3.1 + position.x * 9.0 + position.z * 7.0 + stands.x) * 0.006) * position.y;
      ${plain ? 'if (distance(stands, closeAt) < closeReach) transformed *= 0.0;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 sunDirection; uniform vec3 sunColour; uniform float nightAmount; varying float vLeaf;')
      // Both sides of a leaf are lit as the crown is lit there.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      // What brushes against the lens thins out, so that a hedge is never all there is to see.
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > ((vFogDepth - 2.5) * 0.12)) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 sunward = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
        float against = max(0.0, dot(-normalize(vViewPosition), sunward));
        float shady = max(0.0, 0.25 - dot(normal, sunward));
        totalEmissiveRadiance += vLeaf * diffuseColor.rgb * vec3(1.15, 1.08, 0.5) * sunColour * (against * against * 0.55 + shady * 0.16) * (1.0 - nightAmount * 0.85);`);
  };
  material.customProgramCacheKey = () => (plain ? 'leaf far' : 'leaf near');
  return material;
}
