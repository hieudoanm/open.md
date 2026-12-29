/**
 * E2E screenshot capture — renders the static export (out/) in headless
 * Chromium and saves deterministic app-state PNGs into ../screenshots/.
 *
 * Usage: pnpm e2e:screenshots   (run `pnpm build` first if out/ is stale)
 */

import { createServer } from 'node:http';
import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
for (const spec of [
  'playwright',
  '@playwright/test',
  process.env.PLAYWRIGHT_PKG,
].filter(Boolean)) {
  try {
    ({ chromium } = require(spec));
    break;
  } catch {
    // try next candidate
  }
}
if (!chromium) {
  console.error('playwright not found — run `pnpm add -D playwright`');
  process.exit(1);
}

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT_DIR = join(ROOT, 'out');
const SHOTS_DIR = join(ROOT, 'screenshots');
const VIEWPORT = { width: 1600, height: 900 };

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

async function resolveFile(urlPath) {
  const path = decodeURIComponent(urlPath);
  let file = normalize(join(OUT_DIR, path));
  if (!file.startsWith(OUT_DIR)) return null;
  const fileStat = await stat(file).catch(() => null);
  if (fileStat?.isDirectory()) {
    const index = join(file, 'index.html');
    file = (await stat(index).catch(() => null))?.isFile()
      ? index
      : `${file}.html`;
  } else if (!extname(file)) {
    file += '.html';
  }
  return (await stat(file).catch(() => null))?.isFile() ? file : null;
}

function serve() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const file = await resolveFile(new URL(req.url, 'http://x').pathname);
      if (!file) {
        res.writeHead(404).end('not found');
        return;
      }
      res.writeHead(200, {
        'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      });
      res.end(await readFile(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function capture(page, name) {
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(SHOTS_DIR, `${name}.png`) });
  console.log(`saved screenshots/${name}.png`);
}

if (!(await stat(OUT_DIR).catch(() => null))?.isDirectory()) {
  console.error('out/ not found — run `pnpm build` first');
  process.exit(1);
}

const server = await serve();
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

try {
  await rm(SHOTS_DIR, { recursive: true, force: true });
  await mkdir(SHOTS_DIR, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });

  const response = await page.goto(base, { waitUntil: 'networkidle' });
  if (!response || !response.ok()) {
    throw new Error(`${base} → HTTP ${response?.status()}`);
  }
  await page.waitForSelector('.cm-editor');
  await capture(page, '00-vault-split');

  await page
    .locator('[data-testid="markdown-preview"] a')
    .filter({ hasText: 'Ai Unslop Design' })
    .first()
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector('header h1')?.textContent === 'Ai Unslop Design'
  );
  await capture(page, '01-wikilink-note');

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await capture(page, '02-preview');

  await page.getByRole('button', { name: 'Editor', exact: true }).click();
  await capture(page, '03-editor');

  await page.getByRole('button', { name: 'Open graph' }).click();
  await page.waitForSelector('svg .graph-node');
  await page.waitForTimeout(700);
  await capture(page, '04-graph');

  await browser.close();
} finally {
  server.close();
}
