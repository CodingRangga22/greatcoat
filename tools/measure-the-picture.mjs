// Measures one frozen picture from inside the page: how much of it is labels, how big Dorrie and the
// Sleeper's face stand, how small the smallest words are, and whether anything covers anything else.
export const measureInThePage = `(() => {
  const { game } = window.greatcoat;
  const { scene } = game.world;
  const lens = game.camera.lens;
  const W = innerWidth, H = innerHeight;
  const Vector3 = lens.position.constructor;
  const v = new Vector3();
  lens.updateMatrixWorld(true);
  const boxOf = (roots) => {
    const b = { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    for (const root of roots) root.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      o.updateMatrixWorld(true);
      const p = o.geometry.attributes.position;
      const step = Math.max(1, Math.floor(p.count / 400));
      for (let i = 0; i < p.count; i += step) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(lens);
        if (v.z > 1) continue;
        const x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H;
        b.left = Math.min(b.left, x); b.right = Math.max(b.right, x); b.top = Math.min(b.top, y); b.bottom = Math.max(b.bottom, y);
      }
    });
    return b;
  };
  const cart = game.state.mender.mode === 'cart' ? [game.world.reelModel.cart] : [];
  const mender = boxOf([game.world.dorrie, ...cart]);
  const moths = game.world.moths.moths.filter((m) => m.model.visible).map((m) => boxOf([m.model])).filter((b) => b.right > 0 && b.left < W && b.bottom > 0 && b.top < H).map((b) => Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.right - b.left) + 'x' + Math.round(b.bottom - b.top));
  const face = boxOf([game.world.sleeper]);
  const seen = (n) => { const s = getComputedStyle(n); const r = n.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0; };
  const labels = [...document.querySelectorAll('.paper, .landmark, .button-map, .sheet, .flag-touch')].filter(seen);
  const cells = new Uint8Array(320 * 200);
  for (const n of labels) { const r = n.getBoundingClientRect(); for (let j = 0; j < 200; j++) for (let i = 0; i < 320; i++) { const x = (i + 0.5) / 320 * W, y = (j + 0.5) / 200 * H; if (x > r.left && x < r.right && y > r.top && y < r.bottom && (!n.classList.contains('button-map') || Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2)) cells[j * 320 + i] = 1; } }
  const areas = labels.map((n) => { const r = n.getBoundingClientRect(); return n.className.replace('paper ', '') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); });
  const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const name = (n) => n.className + ':' + n.textContent.slice(0, 18);
  const overlaps = [];
  labels.forEach((a, i) => {
    const ra = a.getBoundingClientRect();
    labels.slice(i + 1).forEach((b) => { if (!a.contains(b) && !b.contains(a) && meets(ra, b.getBoundingClientRect())) overlaps.push(name(a) + ' / ' + name(b)); });
    if (!a.classList.contains('sheet') && meets(ra, mender)) overlaps.push(name(a) + ' / Dorrie');
    if (ra.left < -1 || ra.top < -1 || ra.right > W + 1 || ra.bottom > H + 1) overlaps.push(name(a) + ' / edge');
  });
  let smallest = 999, words = 0;
  const key = [];
  const lum = (c) => { const m = c.match(/[\\d.]+/g).slice(0, 3).map((k) => { k /= 255; return k <= 0.03928 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  let contrast = 99, faintest = '';
  const walk = document.createTreeWalker(document.getElementById('hud'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode, n = t.parentElement;
    if (!t.textContent.trim() || !seen(n)) continue;
    const s = getComputedStyle(n), size = parseFloat(s.fontSize) * 1280 / W;
    if (size < smallest) smallest = size;
    if (size >= 39.5) { key.push(t.textContent.trim()); }
    let g = n; while (g && /rgba\\(0, 0, 0, 0\\)|transparent/.test(getComputedStyle(g).backgroundColor)) g = g.parentElement;
    const a = lum(s.color), b = lum(getComputedStyle(g ?? document.body).backgroundColor);
    const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (c < contrast) { contrast = c; faintest = t.textContent.trim(); }
  }
  const horizon = (() => { v.set(lens.position.x, lens.position.y, lens.position.z); const f = new Vector3(0, 0, -1).applyQuaternion(lens.quaternion); f.y = 0; f.normalize().multiplyScalar(4000).add(lens.position); f.project(lens); return (0.5 - f.y * 0.5); })();
  const round = (b) => ({ left: +(b.left / W * 100).toFixed(1), right: +(b.right / W * 100).toFixed(1), top: +(b.top / H * 100).toFixed(1), bottom: +(b.bottom / H * 100).toFixed(1) });
  const boxes = labels.map((n) => { const { left, right, top, bottom } = n.getBoundingClientRect(); return { left, right, top, bottom }; });
  return { boxes, moths, covered: +(cells.reduce((a, b) => a + b, 0) / 640).toFixed(1), mender: round(mender), menderTall: +((Math.min(H, mender.bottom) - Math.max(0, mender.top)) / H * 100).toFixed(1), face: round(face), faceWide: +((face.right - face.left) / W * 100).toFixed(1), horizon: +(horizon * 100).toFixed(1),
    smallest: +smallest.toFixed(1), keyWords: key.join(' ').split(/\\s+/).length, key, contrast: +contrast.toFixed(2), faintest, overlaps, strip: document.querySelector('.strip')?.textContent, areas, names: [...document.querySelectorAll('.landmark')].filter(seen).map((n) => n.textContent), drawn: game.drawn };
})()`;

/** Draws one thing in plain magenta, first where it stands and then in front of everything, and so finds how much
 *  of it is in plain sight of the player, with whatever is written on the screen counted as in the way. */
export const seenInThePage = (which) => `(async () => {
  const THREE = await import('three');
  const { game } = window.greatcoat;
  const { scene } = game.world;
  const lens = game.camera.lens;
  const thing = ${which};
  const [W, H] = [1280, 800];
  const renderer = window.greatcoat.renderer;
  const sheet = new THREE.WebGLRenderTarget(W, H);
  const plain = new THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false, toneMapped: false });
  const before = new Map();
  thing.traverse((o) => { if (o.isMesh) { before.set(o, [o.material, o.renderOrder, o.instanceColor]); o.material = plain; o.instanceColor = null; } });
  const words = [...document.querySelectorAll('.paper, .landmark, .button-map')].map((n) => n.getBoundingClientRect()).filter((r) => r.width);
  const count = () => {
    renderer.setRenderTarget(sheet);
    renderer.render(scene, lens);
    const d = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(sheet, 0, 0, W, H, d);
    let n = 0, left = W, right = 0, top = H, bottom = 0;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const i = ((H - 1 - y) * W + x) * 4;
      if (d[i] < 250 || d[i + 1] > 5 || d[i + 2] < 250) continue;
      if (!plain.transparent && words.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) continue;
      n += 1; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    return { n, left, right, top, bottom };
  };
  // Dust is thin enough to see through, but it would change the colour that is being counted.
  const { mesh: dust } = game.world.dust;
  const dusty = dust.visible;
  dust.visible = false;
  const seen = count();
  // The flags that the three ways carry are no part of the hills and trees: how much do they alone hide?
  const { group: flags } = game.world.routes;
  const flying = flags.visible;
  flags.visible = false;
  const behindFlags = count().n - seen.n;
  flags.visible = flying;
  Object.assign(plain, { depthTest: false, transparent: true, needsUpdate: true });
  before.forEach((_, o) => { o.renderOrder = 1e6; });
  const whole = count();
  before.forEach(([material, order, colours], o) => { o.material = material; o.renderOrder = order; o.instanceColor = colours; });
  dust.visible = dusty;
  renderer.setRenderTarget(null);
  sheet.dispose();
  return { share: +((100 * seen.n) / Math.max(1, whole.n)).toFixed(1), tall: +(((whole.bottom - whole.top) / H) * 100).toFixed(1), seen, whole, behindFlags };
})()`;
