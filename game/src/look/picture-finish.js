// The last pass over every frame: a soft glow round bright brass and lamps, a gentle film curve that keeps
// colours clean, cooler shadows, warmer lights and a slight darkening at the corners.
import * as THREE from 'three';

const fullScreen = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const pickBright = /* glsl */ `
uniform sampler2D picture; varying vec2 vUv;
void main() {
  vec3 c = min(texture2D(picture, vUv).rgb, vec3(12.0));
  float light = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(1.15, 2.6, light), 1.0);
}`;

const blur = /* glsl */ `
uniform sampler2D picture; uniform vec2 stride; varying vec2 vUv;
void main() {
  vec3 c = texture2D(picture, vUv).rgb * 0.227;
  c += (texture2D(picture, vUv + stride * 1.385).rgb + texture2D(picture, vUv - stride * 1.385).rgb) * 0.316;
  c += (texture2D(picture, vUv + stride * 3.231).rgb + texture2D(picture, vUv - stride * 3.231).rgb) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

const develop = /* glsl */ `
uniform sampler2D picture; uniform sampler2D glowNear; uniform sampler2D glowWide;
uniform float exposure; uniform float cold; varying vec2 vUv;
void main() {
  vec3 c = texture2D(picture, vUv).rgb;
  c += texture2D(glowNear, vUv).rgb * 0.24 + texture2D(glowWide, vUv).rgb * 0.26;
  c = 1.0 - exp(-max(c, 0.0) * exposure);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.42);
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(grey), c, 1.12);
  c += mix(vec3(-0.006, 0.0, 0.016), vec3(0.014, 0.006, -0.012), smoothstep(0.08, 0.75, grey));
  c = mix(c, c * vec3(0.9, 0.97, 1.08), cold);
  vec2 corner = vUv - 0.5;
  c *= 1.0 - 0.34 * smoothstep(0.32, 0.85, length(corner * vec2(1.0, 0.9)));
  gl_FragColor = linearToOutputTexel(vec4(clamp(c, 0.0, 1.0), 1.0));
}`;

export function finishThePicture(renderer) {
  const type = THREE.HalfFloatType;
  const picture = new THREE.WebGLRenderTarget(4, 4, { type, samples: 4 });
  const glow = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false }));
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  sheet.frustumCulled = false;
  const stage = new THREE.Scene().add(sheet);
  const make = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: fullScreen, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const bright = make(pickBright, { picture: { value: picture.texture } });
  const soft = make(blur, { picture: { value: null }, stride: { value: new THREE.Vector2() } });
  const last = make(develop, { picture: { value: picture.texture }, glowNear: { value: glow[0].texture }, glowWide: { value: glow[2].texture }, exposure: { value: 1.12 }, cold: { value: 0 } });
  const pass = (material, target) => {
    sheet.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, lens);
  };
  const smear = (from, to, x, y) => {
    soft.uniforms.picture.value = from.texture;
    soft.uniforms.stride.value.set(x / to.width, y / to.height);
    pass(soft, to);
  };
  return {
    uniforms: last.uniforms,
    resize(width, height) {
      picture.setSize(width, height);
      glow.forEach((g, n) => g.setSize(Math.ceil(width / (n < 2 ? 4 : 12)), Math.ceil(height / (n < 2 ? 4 : 12))));
    },
    /** Hands the shaders over to be compiled in the background, for this picture and no other. */
    startCompiling(scene, camera) {
      renderer.setRenderTarget(picture);
      renderer.compile(scene, camera);
    },
    async waitUntilCompiled(scene, camera) {
      renderer.setRenderTarget(picture);
      await renderer.compileAsync(scene, camera);
    },
    /** `shown` is how much of the width can be seen from the left: under the open map nothing is drawn. */
    render(scene, camera, shown = 1) {
      const whole = shown < 1 && camera.view ? { ...camera.view } : null;
      if (whole) camera.setViewOffset(whole.fullWidth, whole.fullHeight, whole.offsetX, whole.offsetY, whole.width * shown, whole.height);
      picture.viewport.set(0, 0, picture.width * (whole ? shown : 1), picture.height);
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      if (whole) camera.setViewOffset(whole.fullWidth, whole.fullHeight, whole.offsetX, whole.offsetY, whole.width, whole.height);
      const drawn = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      pass(bright, glow[0]);
      smear(glow[0], glow[1], 1, 0);
      smear(glow[1], glow[0], 0, 1);
      smear(glow[0], glow[2], 1, 0);
      smear(glow[2], glow[3], 1, 0);
      smear(glow[3], glow[2], 0, 1);
      pass(last, null);
      return drawn;
    },
  };
}
