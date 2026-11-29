import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const adminRoot = path.join(root, 'admin-panel');
const server = await createServer({
  root: adminRoot,
  configFile: false,
  envDir: false,
  base: '/admin/',
  plugins: [react()],
  resolve: {
    alias: {
      react: path.join(adminRoot, 'node_modules/react'),
      'react-dom': path.join(adminRoot, 'node_modules/react-dom'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 0,
    hmr: false,
    watch: { ignored: ['**/out/**'] },
    fs: { allow: [root] },
  },
});
await server.listen();
const origin = server.resolvedUrls.local[0].replace(/\/admin\/$/, '');
let browser;
try {
  const evidence = path.join(root, 'test-results/admin/screens');
  await fs.mkdir(evidence, { recursive: true });
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/chat-service.php') return route.fulfill({ json: [] });
    if (url.pathname === '/login-logo.png') {
      return route.fulfill({ path: path.join(root, 'public/login-logo.png'), contentType: 'image/png' });
    }
    if (url.pathname === '/visual-config/read.php') return route.fulfill({ json: {} });
    if (url.pathname === '/api/admin-login.php') return route.fulfill({ json: { success: true } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
    return route.continue();
  });
  await page.goto(origin + '/admin/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Email address or username' }).fill('fixture-user');
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await page.getByRole('button', { name: 'Show password' }).click();
  assert.equal(await page.getByLabel('Password', { exact: true }).getAttribute('type'), 'text');
  await page.getByRole('button', { name: 'Sign in' }).click();

  const trigger = page.getByRole('button', { name: 'Toggle menu' });
  await trigger.click();
  const drawer = page.getByRole('dialog', { name: 'Admin CRM navigation' });
  await drawer.getByRole('button', { name: 'Close menu' }).waitFor();
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Toggle menu');

  const section = page.getByRole('navigation', { name: 'Current section' });
  await section.getByRole('link', { name: 'Properties' }).click();
  await page.waitForURL('**/admin/properties');
  await section.locator('a[aria-current="page"]', { hasText: 'Properties' }).waitFor();

  await page.setViewportSize({ width: 1280, height: 900 });
  const shell = page.getByTestId('admin-alabaster-split-rail');
  const compact = shell.getByTestId('admin-sidebar-compact-toggle');
  await compact.click();
  assert.equal(await shell.getAttribute('data-sidebar-mode'), 'compact');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await compact.waitFor();
  assert.equal(await shell.getAttribute('data-sidebar-mode'), 'compact');
  await compact.click();
  assert.equal(await shell.getAttribute('data-sidebar-mode'), 'expanded');
  await page.getByRole('button', { name: 'Search modules' }).click();
  const search = page.getByRole('dialog', { name: 'Search modules' });
  await search.getByRole('searchbox', { name: 'Module name' }).fill('Site Visits');
  await search.getByRole('link', { name: 'Site Visits' }).click();
  await page.waitForURL('**/admin/visits');
  await search.waitFor({ state: 'hidden' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const routes = ['overview','properties','properties/new','properties/1/edit','projects','projects/new','projects/1/edit','tasks','leads','chat','vault','visits','agents','agents/new','agents/1/edit','branches','branches/new','branches/1/edit','careers','careers/new','careers/1/edit','careers/applications','careers/1/applications','seo','settings'];
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(origin + '/admin/' + route, { waitUntil: 'networkidle' });
      await page.getByTestId('admin-alabaster-split-rail').waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true, `${route} overflow at ${width}`);
      assert.deepEqual(errors, [], `${route}: runtime exceptions`);
      await page.screenshot({ path: path.join(evidence, `${route.replaceAll('/', '-')}-${width}.png`) });
    }
  }
  await fs.writeFile(path.join(evidence, '../coverage.json'), JSON.stringify({ scope: 'Local fictional API screen/render smoke, not hosted authentication.', routes, widths: [1440,375], screenshots: routes.length * 2 }, null, 2));
  console.log('Admin login, mobile drawer focus, section navigation, desktop rail persistence, and module search passed');
} finally {
  await browser?.close();
  await server.close();
}
