import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { after, before, test } from 'node:test';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright';
import { build } from 'vite';

let server;
let browser;
let origin;
before(async () => {
  const result = await build({
    configFile: false,
    plugins: [react()],
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      write: false,
      lib: { entry: resolve('tests/vault/browser.fixture.tsx'), name: 'VaultBrowserFixture', formats: ['iife'] },
    },
  });
  const bundle = result[0].output.find(entry => entry.type === 'chunk').code;
  server = createServer((request, response) => {
    if (request.url === '/fixture.js') {
      response.writeHead(200, { 'Content-Type': 'application/javascript' }).end(bundle);
      return;
    }
    if (request.url === '/vault-browser-fixture') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end('<!doctype html><div id="root"></div><script src="/fixture.js"></script>');
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

for (const label of ['Start logout', 'Leave vault', 'Switch account']) {
  test(`cancels a private download on ${label.toLowerCase()}`, async () => {
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(`${origin}/vault-browser-fixture`);
      const download = page.getByRole('button', { name: 'Download private.txt' });
      await download.click();
      await page.waitForFunction(() => window.bodyStarted === 1);
      await page.evaluate(() => window.finishDownload());
      await page.waitForFunction(() => window.clicks === 1);
      await download.click();
      await page.waitForFunction(() => window.bodyStarted === 2);
      await page.getByRole('button', { name: label }).click();
      await page.waitForFunction(() => window.aborted);
      const observed = await page.evaluate(async () => {
        window.finishDownload();
        await new Promise(resolve => setTimeout(resolve, 0));
        return { attempts: window.attempts, clicks: window.clicks };
      });
      assert.deepEqual(observed, { attempts: 2, clicks: 1 });
    } catch (error) {
      throw new Error(`${error.message}\nBrowser errors: ${errors.join('; ')}\nPage: ${await page.locator('body').innerText().catch(() => '')}`, { cause: error });
    } finally {
      await page.close();
    }
  });
}
