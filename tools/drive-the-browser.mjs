// Drives the installed Edge or Chrome over the DevTools protocol. No packages: Node's own WebSocket.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveGame } from '../serve.ts';

export const repository = join(dirname(fileURLToPath(import.meta.url)), '..');

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let turn = Promise.resolve();

/** Opens one headless page on the game and returns helpers that act on it. Only one browser is ever open: whoever
 *  asks next waits until the last one has been closed, so that a small machine is not asked for too much at once. */
export async function openGame(options) {
  const before = turn;
  let mine;
  turn = new Promise((done) => { mine = done; });
  await before;
  try {
    const page = await openOne(options);
    return { ...page, close: () => page.close().finally(mine) };
  } catch (e) { mine(); throw e; }
}

async function openOne({ query = '', width = 1280, height = 800, port = 8100 + Math.floor(Math.random() * 800) } = {}) {
  const server = await serveGame(port);
  const debugPort = port + 1000;
  const profile = join(repository, 'tmp', `profile-${port}`);
  mkdirSync(profile, { recursive: true });
  const executable = browsers.find(existsSync);
  const browser = spawn(executable, [
    '--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, '--no-first-run', '--no-proxy-server', '--no-default-browser-check', '--disable-extensions',
    '--force-device-scale-factor=1', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion',
    '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', 'about:blank',
  ], { stdio: 'ignore' });
  process.on('exit', () => browser.kill());

  let target;
  for (let i = 0; i < 80 && !target; i += 1) {
    await sleep(150);
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
      target = list.find((t) => t.type === 'page');
    } catch { /* the browser is still starting */ }
  }
  if (!target) throw new Error('the browser did not start');

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let nextId = 0;
  const waiting = new Map();
  const errors = [];
  const outside = [];
  const requests = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message)); else done(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      errors.push(`${d.exception?.description ?? d.text}`);
    }
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      errors.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    if (message.method === 'Network.requestWillBeSent') {
      const { url } = message.params.request;
      requests.push(url);
      if (!url.startsWith(`http://localhost:${port}/`) && !/^(data|blob|about):/.test(url)) outside.push(url);
    }
  };
  // A browser that goes away answers nobody, so whoever still waits for it is told at once.
  socket.onclose = () => {
    for (const { fail } of waiting.values()) fail(new Error('the browser has closed'));
    waiting.clear();
  };
  const send = (method, params = {}) => new Promise((done, fail) => {
    if (socket.readyState !== WebSocket.OPEN) { fail(new Error('the browser has closed')); return; }
    nextId += 1;
    waiting.set(nextId, { done, fail });
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
  await Promise.all(['Page', 'Runtime', 'Network', 'Log'].map((d) => send(`${d}.enable`)));
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const waitFor = async (expression, seconds = 45) => {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      if (await evaluate(expression).catch(() => false)) return true;
      // A script that has fallen over will never be ready, so there is no use in waiting for it.
      const fallen = errors.find((e) => /^(Type|Reference|Syntax|Range)Error/.test(e));
      if (fallen) throw new Error(fallen);
      await sleep(100);
    }
    throw new Error(`waited ${seconds} s for ${expression}; errors: ${errors.slice(0, 4).join(' | ')}`);
  };
  const screenshot = async (options = { format: 'png' }) => Buffer.from((await send('Page.captureScreenshot', options)).data, 'base64');
  const goto = (address) => send('Page.navigate', { url: `http://localhost:${port}/${address}` });
  const close = async () => {
    await send('Browser.close').catch(() => {});
    socket.close();
    server.close();
    server.closeAllConnections();
    await sleep(700);
    browser.kill();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }); } catch { /* the browser still holds a file; tmp/ is ignored */ }
  };
  await goto(query);
  return { send, evaluate, waitFor, screenshot, goto, close, errors, outside, requests, sleep };
}
