import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
async function generate(response, status = 200) {
  const base = path.resolve('test-results');
  await fs.mkdir(base, { recursive: true });
  const target = await fs.mkdtemp(path.join(base, 'sitemap-records-'));
  await fs.mkdir(path.join(target, 'scripts')); await fs.mkdir(path.join(target, 'public'));
  await fs.copyFile('scripts/generate-sitemap.mjs', path.join(target, 'scripts/generate-sitemap.mjs'));
  // Isolated transport lets the real generator run even when loopback TCP is restricted.
  // Production code receives no fixture hooks or bundled records.
  await fs.writeFile(path.join(target, 'transport.mjs'), `globalThis.fetch = async (url) => {
    if (!String(url).startsWith('https://catalog.example.test/api/')) throw new Error('Unexpected test destination');
    return new Response(${JSON.stringify(JSON.stringify(response))}, { status: ${status}, headers: { 'Content-Type': 'application/json' } });
  };`);
  await exec(process.execPath, ['--import', './transport.mjs', 'scripts/generate-sitemap.mjs'], { cwd: target, env: { ...process.env, SITE_URL: 'https://example.test', API_URL: 'https://catalog.example.test/api' }, timeout: 20000 });
  return { xml: await fs.readFile(path.join(target, 'public/sitemap.xml'), 'utf8'), report: JSON.parse(await fs.readFile(path.join(target, 'public/sitemap-status.json'), 'utf8')) };
}
test('an authoritative empty catalog generates only static URLs, never bundled people or properties', async () => {
  const { xml, report } = await generate([]);
  assert.deepEqual(report.counts, { static: 7, properties: 0, projects: 0, careers: 0, agents: 0, total: 7 });
  assert.doesNotMatch(xml, /\/properties\/\d|\/agents\/\d|\/careers\/\d|unsplash/);
  assert.equal(report.catalog_status.properties, 'loaded');
});
test('an unavailable catalog has explicit unavailable status and never publishes fabricated detail links', async () => {
  const { xml, report } = await generate({ error: 'Fixture unavailable' }, 503);
  assert.equal(report.counts.total, 7);
  assert.doesNotMatch(xml, /\/properties\/\d|\/agents\/\d|\/careers\/\d/);
  assert.equal(report.catalog_status.properties, 'unavailable');
});
