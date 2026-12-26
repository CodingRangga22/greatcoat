// Tiles quick pictures of several addresses of the game into one image, for looking at while building.
// node tools/peek.mjs tmp/peek.jpg 2 "?shot=cover" "?shot=map"     (output, columns, addresses)
import { writeFileSync } from 'node:fs';
import { openGame } from './drive-the-browser.mjs';

const [to = 'tmp/peek.jpg', columns = '2', ...addresses] = process.argv.slice(2);
const views = addresses.length ? addresses : ['?'];

async function capture(address) {
  const game = await openGame({ query: address });
  try {
    await game.waitFor('window.__shot && window.__shot.ready', 50);
    await game.sleep(150);
    const picture = await game.screenshot({ format: 'jpeg', quality: 88 });
    console.log(address, JSON.stringify(await game.evaluate('window.__shot')));
    return picture;
  } finally {
    const said = [...new Set(game.errors)].filter((e) => !e.includes('X4122'));
    if (said.length) console.log('ERRORS', address, said.slice(0, 6).join('\n').slice(0, 2500));
    await game.close();
  }
}

/** Lays pictures out in a grid by letting the browser itself draw them. */
export async function tile(pictures, across, width, path, quality = 80) {
  const page = await openGame({ query: 'style.css', width: across * width, height: Math.ceil(pictures.length / across) * width * 0.625 });
  const cells = pictures.map((p) => `<img style="width:${width}px;height:${width * 0.625}px;display:block" src="data:image/jpeg;base64,${p.toString('base64')}">`).join('');
  await page.evaluate(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;display:grid;grid-template-columns:repeat(${across},${width}px)">${cells}</body>`)}`);
  await page.sleep(400);
  writeFileSync(path, await page.screenshot({ format: 'jpeg', quality }));
  await page.close();
}

const pictures = [];
for (let n = 0; n < views.length; n += 3) pictures.push(...await Promise.all(views.slice(n, n + 3).map(capture)));
await tile(pictures, Number(columns), views.length === 1 ? 1000 : 720, to);
