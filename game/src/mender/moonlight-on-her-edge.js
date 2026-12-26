// After dark the moon draws a thin pale line round Dorrie, so that she is never lost against the night.
import { FINISHES } from '../look/build-shapes.js';
import { air } from '../look/haze-between-planes.js';

function edgedWithMoonlight(material) {
  const edged = material.clone();
  const before = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null;
  edged.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    shader.uniforms.moonAmount = air.night;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float moonAmount;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float turnedAway = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += vec3(0.62, 0.8, 1.0) * smoothstep(0.45, 0.95, turnedAway) * (0.45 + 0.55 * clamp(normal.y + 0.3, 0.0, 1.0)) * 1.5 * moonAmount;`);
  };
  edged.customProgramCacheKey = () => `moonlit ${before ?? ''}`;
  return edged;
}

/** Gives everything she wears its own copy of its finish. Lamps keep theirs, since they come up with the dusk. */
export function putMoonlightOnHerEdge(figure) {
  const copies = new Map();
  figure.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material === FINISHES.glow) return;
    if (!copies.has(o.material)) copies.set(o.material, edgedWithMoonlight(o.material));
    o.material = copies.get(o.material);
  });
}
