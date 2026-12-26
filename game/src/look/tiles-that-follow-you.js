// Small things on the ground, laid in square tiles round wherever you are looking. A tile is worked out once
// when it comes within reach, drawn while it is in view, and handed on when you have left it behind.
import * as THREE from 'three';

export class TilesThatFollowYou {
  /** `sow(x, z, size, coat, put)` calls put(numbers) for each thing on a tile; `long` is how many numbers. */
  constructor(scene, { geometry, material, size, reach, most, attributes, sow, tall = 1 }) {
    Object.assign(this, { size, reach, most, attributes, sow, tall });
    this.group = new THREE.Group();
    this.free = [];
    this.laid = new Map();
    const across = Math.ceil(reach / size) * 2 + 2;
    for (let n = 0; n < Math.ceil(across * across * 0.9); n += 1) {
      const g = new THREE.InstancedBufferGeometry();
      g.index = geometry.index;
      for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a);
      const held = attributes.map(([name, wide]) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(most * wide), wide);
        g.setAttribute(name, a);
        return a;
      });
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), size);
      g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      this.group.add(mesh);
      this.free.push({ mesh, held, key: '' });
    }
    scene.add(this.group);
  }

  fill(tile, i, j, coat) {
    const { size, held } = { size: this.size, held: tile.held };
    let n = 0;
    let low = Infinity;
    let high = -Infinity;
    tile.byAZip = false;
    this.sow(i * size, j * size, size, coat, (...rows) => {
      if (n >= this.most) return;
      rows.forEach((row, k) => held[k].array.set(row, n * held[k].itemSize));
      low = Math.min(low, rows[0][1]);
      high = Math.max(high, rows[0][1]);
      n += 1;
    }, () => { tile.byAZip = true; });
    const g = tile.mesh.geometry;
    g.instanceCount = n;
    for (const a of held) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    if (n) {
      g.boundingSphere.center.set((i + 0.5) * size, (low + high) / 2, (j + 0.5) * size);
      g.boundingSphere.radius = Math.hypot(size * 0.75, (high - low) / 2 + this.tall);
    }
    tile.mesh.visible = n > 0;
  }

  /** Lays what is missing round a place: a tile or two at a time, or all at once after a leap. */
  follow(x, z, coat, { stirred, atOnce }) {
    const { size, reach, laid } = this;
    const wanted = new Set();
    const missing = [];
    for (let i = Math.floor((x - reach) / size); i <= Math.floor((x + reach) / size); i += 1) {
      for (let j = Math.floor((z - reach) / size); j <= Math.floor((z + reach) / size); j += 1) {
        const away = Math.hypot(Math.max(0, Math.abs((i + 0.5) * size - x) - size / 2), Math.max(0, Math.abs((j + 0.5) * size - z) - size / 2));
        if (away > reach) continue;
        const key = `${i},${j}`;
        wanted.add(key);
        if (!laid.has(key)) missing.push({ key, i, j, away });
      }
    }
    if (stirred) for (const [key, tile] of laid) if (tile.byAZip) missing.push({ key, i: tile.i, j: tile.j, away: 1, again: tile });
    if (!missing.length) return;
    for (const [key, tile] of laid) if (!wanted.has(key)) { laid.delete(key); tile.mesh.visible = false; this.free.push(tile); }
    missing.sort((a, b) => a.away - b.away);
    const now = atOnce || missing.length > wanted.size * 0.5 ? missing.length : stirred ? 3 : 1;
    for (const m of missing.slice(0, now)) {
      const tile = m.again ?? this.free.pop();
      if (!tile) return;
      Object.assign(tile, { i: m.i, j: m.j });
      this.fill(tile, m.i, m.j, coat);
      laid.set(m.key, tile);
    }
  }
}
