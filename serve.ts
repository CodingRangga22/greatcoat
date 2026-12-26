// Serves game/ for local play: node serve.ts [port]. A convenience for one computer, nothing more.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameFolder = resolve(fileURLToPath(new URL('./game', import.meta.url)));

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

export function serveGame(port: number) {
  const server = createServer(async (request, reply) => {
    const wanted = decodeURIComponent(new URL(request.url ?? '/', 'http://local').pathname);
    const path = resolve(join(gameFolder, wanted.endsWith('/') ? `${wanted}index.html` : wanted));
    if (!path.startsWith(gameFolder + sep)) {
      reply.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(path);
      reply.writeHead(200, { 'content-type': contentTypes[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      reply.end(body);
    } catch {
      reply.writeHead(404).end();
    }
  });
  return new Promise<typeof server>((ready) => server.listen(port, '127.0.0.1', () => ready(server)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2]) || 8080;
  await serveGame(port);
  console.log(`GREATCOAT is at http://localhost:${port}`);
}
