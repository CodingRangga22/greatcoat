// Lays pictures out in a grid by letting the browser itself draw them.
import { writeFileSync } from 'node:fs';
import { openGame } from './drive-the-browser.mjs';

export async function tile(pictures, across, width, path, quality = 80) {
  const page = await openGame({ query: 'style.css', width: across * width, height: Math.ceil(pictures.length / across) * width * 0.625 });
  const cells = pictures.map((p) => `<img style="width:${width}px;height:${width * 0.625}px;display:block" src="data:image/jpeg;base64,${p.toString('base64')}">`).join('');
  await page.evaluate(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;display:grid;grid-template-columns:repeat(${across},${width}px)">${cells}</body>`)}`);
  await page.sleep(400);
  writeFileSync(path, await page.screenshot({ format: 'jpeg', quality }));
  await page.close();
}
