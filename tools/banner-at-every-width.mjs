// Says the longest things the game can say, at every window width from 1024 to 2560 px, and fails if the banner
// touches the warmth box or the task card or leaves the window.   node tools/banner-at-every-width.mjs
import { openGame } from './drive-the-browser.mjs';

const WIDTHS = [];
for (let w = 1024; w <= 1920; w += 32) WIDTHS.push(w);
WIDTHS.push(2048, 2304, 2560);
const HEIGHTS = [640, 800, 1080];

const page = await openGame({ query: '?shot=glide&seed=1', width: 1280, height: 800 });
await page.waitFor('window.__shot && window.__shot.ready', 55);
const roads = await page.evaluate("import('/src/routes/roads-cut-by-open-zips.js').then((m) => m.ROADS.map((r) => r.name))");
const longest = roads.sort((a, b) => b.length - a.length)[0].toUpperCase();
const LINES = [
  ['', '', 'rule'],
  [`HE TURNED OVER. ${longest} IS SHUT.`, '12 zips are jammed until dawn', 'cold'],
  [`HE SHIVERED. ${longest} IS SHUT.`, 'stones on the road until dawn', 'cold'],
  ['12 ZIPS SEWN, 8 OF 8 TOWNS JOINED', '', 'wide'],
  ['HE GETS UP, AND THE COUNTRY WALKS SOUTH', 'ENDING 2 OF 3', 'wide ending'],
];
let failed = 0;
let tried = 0;
for (const height of HEIGHTS) {
  for (const width of WIDTHS) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const bad = await page.evaluate(`(async () => {
      const bad = [];
      const banner = greatcoat.screen.news;
      const node = banner.box;
      const state = { ...greatcoat.game.state, seconds: 0, mender: { ...greatcoat.game.state.mender, mode: 'foot' } };
      await new Promise(requestAnimationFrame);
      for (const [head, small, tone] of ${JSON.stringify(LINES)}) {
        banner.now = head ? { line: head, more: small, kind: tone, seconds: 5 } : null;
        banner.queue.length = 0;
        banner.update(state, greatcoat.game.plan, 0.01);
        const b = node.getBoundingClientRect();
        if (b.left < 0 || b.right > innerWidth || node.scrollWidth > node.clientWidth + 1) bad.push('leaves the window or its own paper: ' + head);
        for (const other of ['.warmth', '.task']) {
          const o = document.querySelector(other).getBoundingClientRect();
          if (o.width && b.left < o.right && b.right > o.left && b.top < o.bottom && b.bottom > o.top) bad.push('touches ' + other + ': ' + (head || 'the rule'));
        }
      }
      return bad;
    })()`);
    tried += LINES.length;
    if (bad.length) { failed += 1; console.log(`FAIL  ${width}x${height}  ${bad.join('; ')}`); }
  }
}
console.log(failed ? `${failed} FAILED` : `PASS: ${tried} banners, the longest naming ${longest}, clear of the warmth box and the task card`);
await Promise.race([page.close(), page.sleep(4000)]);
process.exit(failed ? 1 : 0);
