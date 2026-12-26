// Every road and lane, and the one question that matters about each: is it cut? An open zip cuts any
// road that crosses it, unless a fastened button carries the road over.
import { nearestZip } from '../zips/12-zips.js';
import { howOpen, openZipBetween } from '../zips/unzip-the-land-to-get-through.js';

const SURVEY = [
  { id: 'tape-south', name: 'Tape Measure Road', kind: 'tape', line: [[176, -158], [128, -40], [92, 78], [170, 215], [262, 345], [352, 470], [428, 508], [520, 628], [580, 760], [596, 900], [560, 1040], [545, 1140], [540, 1246]] },
  { id: 'tape-west', name: 'Tape Road West', kind: 'tape', line: [[176, -158], [80, -96], [-15, -90], [-50, -92], [-76, -118], [-94, -162], [-140, -204], [-232, -230], [-322, -218], [-420, -170], [-550, -400], [-662, -590], [-790, -492], [-944, -285], [-1100, -75], [-1260, 140], [-1400, 326], [-1462, 372]] },
  { id: 'tape-east', name: 'Tape Road East', kind: 'tape', line: [[176, -158], [330, -330], [560, -540], [700, -745], [850, -687], [1060, -560], [1240, -460], [1390, -376], [1382, -200], [1366, 60], [1350, 330], [1398, 566]] },
  { id: 'tape-end', name: 'Loose End of the Tape', kind: 'tape', line: [[-58, 1404], [-47, 1340], [-36, 1274], [-24, 1190], [-14, 1120], [-8, 1060], [-10, 1016]] },
  { id: 'hop', name: 'Hop Lane', kind: 'lane', line: [[-318, -412], [-200, -462], [-62, -486], [90, -520], [186, -640], [204, -800], [186, -918]] },
  { id: 'mill', name: 'Mill Lane', kind: 'lane', line: [[-292, -868], [-180, -866], [-62, -856], [70, -880], [186, -918]] },
  { id: 'watch', name: "Watchmaker's Lane", kind: 'lane', line: [[-292, -868], [-352, -780], [-404, -660], [-424, -540], [-392, -452], [-318, -412]] },
  { id: 'collar-walk', name: 'Collar Walk', kind: 'lane', line: [[-292, -868], [-250, -980], [-158, -1068], [-48, -1000], [100, -1010], [196, -1062], [262, -1130], [236, -1200]] },
  { id: 'pine-walk', name: 'Pine Walk', kind: 'lane', line: [[-158, -1068], [-250, -1118], [-306, -1180], [-392, -1262]] },
  { id: 'chin-steps', name: 'Chin Steps', kind: 'lane', line: [[-158, -1068], [-84, -1140], [-62, -1240], [-20, -1330], [0, -1398]] },
  { id: 'stud-stair', name: 'Stud Stair', kind: 'lane', line: [[236, -1200], [330, -1180], [410, -1176], [462, -1222]] },
  { id: 'ticket', name: 'Ticket Lane', kind: 'lane', line: [[-318, -412], [-430, -362], [-528, -318], [-516, -336]] },
  { id: 'pin', name: 'Pin Lane', kind: 'lane', line: [[176, -158], [310, -150], [452, -196], [560, -330], [560, -540]] },
  { id: 'belt', name: 'Belt Road', kind: 'lane', line: [[-600, 92], [-392, 112], [-200, 84], [12, 76], [92, 78], [330, 90], [610, 84]] },
  { id: 'hand', name: 'Hand Lane', kind: 'lane', line: [[-392, 112], [-430, 240], [-360, 346], [-292, 482], [-258, 610], [-380, 716], [-512, 792]] },
  { id: 'belt-button', name: 'Garter Lane', kind: 'lane', line: [[-430, 240], [-200, 212], [32, 200], [170, 215]] },
  { id: 'market', name: 'Placket Lane', kind: 'lane', line: [[352, 470], [230, 476], [63, 470], [-110, 476], [-292, 482]] },
  { id: 'sweet', name: 'Sugar Lane', kind: 'lane', line: [[520, 628], [570, 684], [580, 760]] },
  { id: 'skirt', name: 'Skirt Lane', kind: 'lane', line: [[-512, 792], [-300, 842], [-120, 796], [69, 740], [250, 716], [400, 650], [520, 628]] },
  { id: 'falls', name: 'Falls Lane', kind: 'lane', line: [[250, 716], [236, 880], [262, 1010], [160, 1040], [47, 1010], [-10, 1016], [-140, 1030], [-236, 1076], [-262, 1200], [-236, 1300]] },
  { id: 'last', name: 'Last Lane', kind: 'lane', line: [[-236, 1300], [-120, 1282], [-36, 1274], [8, 1270], [220, 1290], [400, 1280], [540, 1246]] },
  { id: 'apple', name: 'Apple Lane', kind: 'lane', line: [[-944, -285], [-1060, -380], [-1150, -330], [-1240, -200], [-1180, -170], [-1100, -75]] },
  { id: 'key', name: 'Key Lane', kind: 'lane', line: [[1366, 60], [1398, 88], [1512, 96], [1590, 60]] },
];

/** Rounds the corners of a surveyed line. It still passes through every surveyed point. */
function walkOf(line) {
  const walk = [];
  const held = (n) => line[Math.max(0, Math.min(line.length - 1, n))];
  for (let i = 0; i < line.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [held(i - 1), held(i), held(i + 1), held(i + 2)];
    const length = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(1, Math.round(length / 9));
    // The bend at each end is limited by the shorter neighbour, so tight corners never loop.
    const pull = (a, b, c) => {
      const span = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const reach = Math.min(length, Math.hypot(b[0] - a[0], b[1] - a[1]) || length, Math.hypot(c[0] - b[0], c[1] - b[1]) || length) * 0.9;
      return [((c[0] - a[0]) / span) * reach, ((c[1] - a[1]) / span) * reach];
    };
    const m1 = pull(p0, p1, p2);
    const m2 = pull(p1, p2, p3);
    for (let k = 0; k < steps; k += 1) {
      const t = k / steps;
      const [t2, t3] = [t * t, t * t * t];
      walk.push([0, 1].map((n) => (2 * t3 - 3 * t2 + 1) * p1[n] + (t3 - 2 * t2 + t) * m1[n] + (3 * t2 - 2 * t3) * p2[n] + (t3 - t2) * m2[n]));
    }
  }
  walk.push(line[line.length - 1]);
  return walk;
}

/** `line` is the survey that the route planner uses; `walk` is the road as laid, painted and driven. */
export const ROADS = SURVEY.map((road) => ({ ...road, walk: walkOf(road.line) }));

export const roadById = (id) => ROADS.find((r) => r.id === id);

/** Each road as short straight pieces, with the metre mark where the piece begins. */
export function piecesOf(road, longest = 1e9) {
  const pieces = [];
  let mark = 0;
  for (let i = 0; i < road.line.length - 1; i += 1) {
    const [ax, az] = road.line[i];
    const [bx, bz] = road.line[i + 1];
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(length / longest));
    for (let k = 0; k < n; k += 1) {
      pieces.push({ ax: ax + ((bx - ax) * k) / n, az: az + ((bz - az) * k) / n, bx: ax + ((bx - ax) * (k + 1)) / n, bz: az + ((bz - az) * (k + 1)) / n, mark: mark + (length * k) / n, length: length / n });
    }
    mark += length;
  }
  return pieces;
}

/** The zips that would cut a road if they were open this far, and nothing were buttoned. */
export function cutsAcross(coat, road) {
  const cuts = [];
  for (const p of piecesOf(road)) {
    const near = openZipBetween(coat, p.ax, p.az, p.bx, p.bz);
    if (near && !cuts.some((c) => c.zip === near.zip)) cuts.push(near);
  }
  return cuts;
}

/** Names of the roads that opening a zip further would cut, that are whole now. */
export function roadsNewlyCut(coat, zipId, openTo) {
  const then = { ...coat, openMetres: { ...coat.openMetres, [zipId]: openTo } };
  return ROADS.filter((road) => cutsAcross(then, road).length > cutsAcross(coat, road).length).map((road) => road.name);
}

/** True when the seam under a place is open enough to have swallowed the road surface there. */
export function roadSwallowedAt(coat, x, z) {
  const near = nearestZip(x, z);
  if (!near || near.s < 0 || near.s > near.zip.length || Math.abs(near.across) > 29) return false;
  return howOpen(coat.openMetres[near.zip.id], near.s) > 0.01;
}
