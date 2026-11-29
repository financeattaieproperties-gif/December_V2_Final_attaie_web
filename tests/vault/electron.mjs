import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { _electron as electron } from 'playwright';

const executablePath = process.env.VAULT_ELECTRON_EXECUTABLE;
assert.ok(executablePath, 'Set VAULT_ELECTRON_EXECUTABLE to the Admin Electron runtime');
const profile = await mkdtemp(join(tmpdir(), 'attaie-vault-electron-profile-'));
let app;
const seen = [];
const server = createServer(async (request, response) => {
  if (request.url !== '/api/vault.php' && !request.url.startsWith('/api/vault.php?')) {
    response.writeHead(404).end();
    return;
  }
  if (request.url.includes('q=redirect')) {
    response.writeHead(302, { Location: '/outside-vault' }).end();
    return;
  }
  const payload = [];
  for await (const chunk of request) payload.push(chunk);
  seen.push({
    cookie: request.headers.cookie,
    origin: request.headers.origin,
    csrf: request.headers['x-csrf-token'],
    type: request.headers['content-type'],
    method: request.method,
    payload: Buffer.concat(payload).toString(),
  });
  if (request.url.includes('q=delay')) return;
  response.writeHead(200, { 'Content-Type': 'application/json' }).end('{"verified":true}');
});

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  app = await electron.launch({
    executablePath,
    args: [resolve('admin-panel'), `--user-data-dir=${profile}`],
    env: { ...process.env, ATTAIE_ADMIN_DEV_VAULT_ORIGIN: origin, ELECTRON_RENDERER_URL: '' },
    timeout: 30_000,
  });
  const page = await app.firstWindow({ timeout: 30_000 });
  await page.waitForFunction(() => Boolean(window.electronAPI?.vaultRequest));
  assert.match(page.url(), /^file:\/\/\/.*\/admin-panel\/out\/renderer\/index\.html/);
  await app.evaluate(async ({ session }, url) => {
    await session.defaultSession.cookies.set({ url, name: 'PHPSESSID', value: 'native-fixture', httpOnly: true });
  }, origin);

  const result = await page.evaluate(async origin => {
    const endpoint = `${origin}/api/vault.php`;
    const vault = (url, options = {}) => window.electronAPI.vaultRequest({ id: crypto.randomUUID(), url, method: 'GET', ...options });
    const download = await vault(`${endpoint}?download_id=7`);
    const upload = new Request(endpoint, { method: 'POST', body: new FormData() });
    const mutation = await vault(endpoint, {
      method: 'POST',
      contentType: upload.headers.get('Content-Type'),
      csrf: 'native-csrf',
      body: await upload.arrayBuffer(),
    });
    const denied = await Promise.allSettled([
      vault(`${origin}/api/admin/csrf.php`),
      vault('http://127.0.0.1:1/api/vault.php'),
      vault(`${endpoint}?q=redirect`),
    ]);
    const id = crypto.randomUUID();
    const pending = window.electronAPI.vaultRequest({ id, url: `${endpoint}?q=delay`, method: 'GET' });
    await new Promise(resolve => setTimeout(resolve, 120));
    window.electronAPI.cancelVaultRequest(id);
    const [canceled] = await Promise.allSettled([pending]);
    return {
      download: new TextDecoder().decode(download.body),
      mutation: mutation.status,
      denied: denied.map(result => result.status),
      canceled: canceled.status,
    };
  }, origin);
  assert.deepEqual(result, { download: '{"verified":true}', mutation: 200, denied: ['rejected', 'rejected', 'rejected'], canceled: 'rejected' });
  assert.equal(seen[0].cookie, 'PHPSESSID=native-fixture');
  assert.equal(seen[1].cookie, 'PHPSESSID=native-fixture');
  assert.notEqual(seen[0].origin, 'null');
  assert.notEqual(seen[1].origin, 'null');
  assert.equal(seen[1].csrf, 'native-csrf');
  assert.match(seen[1].type, /^multipart\/form-data; boundary=/);
  console.log('Admin Electron bundled renderer Vault bridge passed');
} finally {
  await app?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  await rm(profile, { recursive: true, force: true });
}
