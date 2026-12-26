// What the ground bears at any one place: which grass, how long, how stiff, in rows or in clumps, and which
// flowers and stones belong to that part of the coat.
import { metresInsideTheCoat, regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { nearestZip } from '../zips/12-zips.js';
import { howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { roadUnder } from '../travel/what-is-underfoot.js';
import { closedLandHeight, lakeAt } from '../coat/land-height-from-the-coat.js';
import { fieldAt, furrowTurn } from './fields-and-hedges.js';
import { paint } from './palette.js';

/** How tall in metres, how stiff from 0 to 1, how thickly it stands, and which colour its tips take. */
const GRASSES = {
  grass: { tall: 0.46, stiff: 0, thick: 1, tip: 0 },
  deepGrass: { tall: 0.62, stiff: 0, thick: 1, tip: 0 },
  paleGrass: { tall: 0.5, stiff: 0.1, thick: 0.95, tip: 1 },
  russet: { tall: 0.42, stiff: 0.2, thick: 0.8, tip: 1 },
  tweed: { tall: 0.3, stiff: 0.3, thick: 0.6, tip: 1 },
  stubble: { tall: 0.27, stiff: 0.92, thick: 1, tip: 1, rows: 0.75 },
  heather: { tall: 0.4, stiff: 0.6, thick: 0.9, tip: 2 },
  dune: { tall: 0.66, stiff: 0.15, thick: 0.45, tip: 1 },
};

const dyes = (...names) => names.map((n) => paint(n).toArray());
const FLOWERS = {
  chest: dyes('#fffdf2', '#fffdf2', '#f7d94a', '#e6d3ee'), skirts: dyes('#6f8ce0', '#fffdf2', '#f7d94a', '#fffdf2'), hip: dyes('#f3a93a', '#fffdf2', '#e6d3ee'),
  hem: dyes('#dcbfe0', '#fffdf2', '#f7d94a'), 'left-sleeve': dyes('#f7d94a', '#fffdf2'), 'right-sleeve': dyes('#b993cc', '#f6efdc', '#b993cc'), collar: dyes('#ffffff', '#cdd8ff'),
};
const STONES = { chest: dyes('#cfc3aa', '#b3a78f'), skirts: dyes('#c9bda5', '#a89c86'), hip: dyes('#c4b698'), hem: dyes('#efe3c8', '#d8c7a0'), 'left-sleeve': dyes('#bdb29a'), 'right-sleeve': dyes('#9a968c', '#b7b2a6'), collar: dyes('#8f949c', '#dfe4ea'), belt: dyes('#a58b6c') };
const CLODS = dyes('#6b4e36', '#7d5d42', '#5a4230');

/** Is this place, so far along a zip and so far to one side of it, taken by the gap just now? */
export const insideTheGap = (coat, zip, s, across) => across < 22 * howOpen(coat.openMetres[zip.id], s) + 2.4;
/** Metres to each side of a seam within which opening it could ever make a difference. */
export const BY_A_ZIP = 26;

/** Everything about one place, or null where nothing can grow. It is what would grow there with every zip shut. */
export function whatGrowsAt(x, z) {
  if (metresInsideTheCoat(x, z) < 15 || lakeAt(x, z)) return null;
  const region = regionOfTheCoatAt(x, z);
  if (region === 'collar' && closedLandHeight(x, z) > 48) return null;
  if (region === 'belt' && Math.abs(z - 80) < 48) return null;
  const road = roadUnder(x, z);
  if (road && road.away < (road.road.kind === 'tape' ? 5.7 : 2.9)) return null;
  const field = fieldAt(x, z, region);
  const worn = road ? Math.min(1, 0.6 + (road.away - 3) * 0.08) : 1;
  const flowers = FLOWERS[region];
  if (field?.crop === 'plough') return { region, bare: true, turn: furrowTurn(field.furrows), stones: CLODS };
  if (field) return { region, ...GRASSES[field.crop], worn, turn: furrowTurn(field.furrows), flowers, stones: STONES[region], hedge: field.toEdge };
  if (region === 'right-sleeve') return { region, ...GRASSES.heather, worn, flowers, stones: STONES[region] };
  return { region, ...(region === 'hem' ? GRASSES.dune : GRASSES.grass), worn, flowers, stones: STONES[region] };
}

/** Moves a place on to the nearest row of its field. */
export function ontoTheRow(x, z, turn, apart) {
  const [nx, nz] = [-Math.sin(turn), Math.cos(turn)];
  const off = x * nx + z * nz;
  const move = Math.round(off / apart) * apart - off;
  return [x + nx * move, z + nz * move];
}
