// The 12 zips as data, laid out every 4 m along smooth lines. s is metres from the end that opens first.

export const SECTION = 4;
export const CORRIDOR = 30;

/** Metres from one brass tooth to the next: what you see on the lips and hear under the Pull. */
export const TOOTH_PITCH = 2.4;

const longZipLine = [];
for (let z = 1400; z >= -1180; z -= 20) longZipLine.push([70 * Math.sin(z / 420), z]);

const ZIP_LINES = [
  { id: 'long', name: 'The Long Zip', points: longZipLine },
  { id: 'breast', name: 'Breast Pocket Zip', points: [[-560, -520], [-330, -560], [-120, -540]] },
  { id: 'watch', name: 'Watch Zip', points: [[-560, -800], [-300, -760], [-125, -800]] },
  { id: 'hip', name: 'Hip Pocket Zip', points: [[170, 330], [420, 360], [660, 440]] },
  { id: 'hand', name: 'Hand Pocket Zip', points: [[-170, 330], [-420, 350], [-660, 420]] },
  { id: 'collar', name: 'Collar Zip', points: [[-420, -1140], [-250, -1190], [-95, -1200]] },
  { id: 'hood', name: 'Hood Zip', points: [[80, -1130], [260, -1130], [460, -1110]] },
  { id: 'left', name: 'Left Sleeve Zip', points: [[-640, -880], [-1000, -440], [-1330, 60], [-1520, 220]] },
  { id: 'elbow', name: 'Elbow Zip', points: [[760, -880], [1080, -690], [1340, -580]] },
  { id: 'cuff', name: 'Right Cuff Zip', points: [[1500, -260], [1510, 60], [1480, 420]] },
  { id: 'hem', name: 'Hem Zip', points: [[120, 1180], [400, 1160], [690, 1110]] },
  { id: 'lining', name: 'Lining Zip', points: [[-120, 1090], [-380, 1060], [-640, 1040]] },
];

/** A smooth curve through the points, then cut into steps of exactly one section. */
function layOut(points) {
  const dense = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < 40; k += 1) {
      const t = k / 40;
      const curve = (n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t
        + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t);
      dense.push([curve(0), curve(1)]);
    }
  }
  dense.push(points[points.length - 1]);
  let total = 0;
  for (let i = 1; i < dense.length; i += 1) total += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
  const count = Math.floor(total / SECTION);
  const stations = [];
  let walked = 0;
  let i = 1;
  for (let n = 0; n <= count; n += 1) {
    const goal = n * SECTION;
    let step = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    while (walked + step < goal && i < dense.length - 1) {
      walked += step;
      i += 1;
      step = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    }
    const t = (goal - walked) / step;
    stations.push({ x: dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * t, z: dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * t, tx: 0, tz: 0 });
  }
  stations.forEach((p, n) => {
    const a = stations[Math.max(0, n - 1)];
    const b = stations[Math.min(stations.length - 1, n + 1)];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    p.tx = (b.x - a.x) / length;
    p.tz = (b.z - a.z) / length;
  });
  return stations;
}

export const ZIPS = ZIP_LINES.map(({ id, name, points }, index) => {
  const stations = layOut(points);
  return { id, name, index, stations, length: (stations.length - 1) * SECTION };
});

export const zipById = (id) => ZIPS.find((z) => z.id === id);
export const metresOfZip = ZIPS.reduce((sum, z) => sum + z.length, 0);

/** The place `s` metres along a zip, with the direction it runs in. */
export function placeAlongZip(zip, s) {
  const at = Math.min(zip.stations.length - 1.0001, Math.max(0, s / SECTION));
  const i = Math.floor(at);
  const t = at - i;
  const a = zip.stations[i];
  const b = zip.stations[i + 1];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t };
}

// A coarse grid of which stations are close by, so that asking "am I on a zip?" costs almost nothing.
const BIN = 64;
const bins = new Map();
const binKey = (x, z) => Math.floor(x / BIN) * 4096 + Math.floor(z / BIN);
for (const zip of ZIPS) {
  zip.stations.forEach((p, n) => {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const key = binKey(p.x + dx * BIN, p.z + dz * BIN);
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push(zip, n);
      }
    }
  });
}

/** The nearest zip within about 64 m: how far along it (s) and how far to its side (across), or null. */
export function nearestZip(x, z) {
  const list = bins.get(binKey(x, z));
  if (!list) return null;
  let bestZip = null;
  let bestN = 0;
  let best = Infinity;
  for (let k = 0; k < list.length; k += 2) {
    const p = list[k].stations[list[k + 1]];
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) {
      best = d;
      bestZip = list[k];
      bestN = list[k + 1];
    }
  }
  const p = bestZip.stations[bestN];
  const along = (x - p.x) * p.tx + (z - p.z) * p.tz;
  return { zip: bestZip, s: bestN * SECTION + along, across: (x - p.x) * -p.tz + (z - p.z) * p.tx };
}
