import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import { after, before, test } from 'node:test';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const images = ['/logo.png?photo=1', '/logo.png?photo=2', '/logo.png?photo=3'];
const property = {
  id: 91,
  title: 'Fictional Sale Listing',
  description: 'Browser test listing.',
  serial_number: 'UI-91',
  location: 'Taimani, Kabul',
  price: 110000,
  beds: 3,
  baths: 2,
  area: 130,
  status: 'available',
  type: 'Apartment',
  listing_type: 'sale',
  image_url: images[0],
  gallery_images: images,
};
const otherProperty = { ...property, id: 92, title: 'Fictional Outside Budget', price: 180000 };
let server;
let browser;
let baseURL;
let cacheDirectory;

before(async () => {
  cacheDirectory = await fs.mkdtemp(resolve(os.tmpdir(), 'attaie-public-ui-'));
  server = await createServer({
    cacheDir: cacheDirectory,
    configFile: false,
    envDir: false,
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': resolve('src') } },
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  });
  await server.listen();
  baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
  const channel = process.env.ATTAIE_TEST_BROWSER_CHANNEL;
  browser = await chromium.launch(channel ? { channel } : {});
});

after(async () => {
  await browser?.close();
  await server?.close();
  if (cacheDirectory?.startsWith(resolve(os.tmpdir(), 'attaie-public-ui-'))) await fs.rm(cacheDirectory, { recursive: true, force: true });
});

test('every public route renders without exceptions or page overflow', async () => {
  const directory = resolve('test-results/website/screens');
  await fs.mkdir(directory, { recursive: true });
  const project = { id: 91, name: 'Fictional Courtyard Project', location: 'Kabul', delivery_date: null, status: 'In Progress', available_units: 0, total_units: 0, image_url: images[0], gallery_images: images, video_url: null, masterplan_image: null, description: 'Fictional project for local screen rendering.', created_at: '2026-11-28' };
  const agent = { id: 91, name: 'Fictional Agent', role: 'Property advisor', background: 'Local fixture only.', portrait_url: images[0], phone: '0700000000', email: 'fixture@example.test', whatsapp: null, published: true };
  const career = { id: 91, title: 'Fictional Property Adviser', location: 'Kabul', employment_type: 'Full time', description: 'Fictional position for local UI testing.', qualifications: 'Fictional requirements.', deadline_at: '2099-01-01 00:00:00', status: 'published', created_at: '2026-11-28' };
  const routes = ['/', '/properties', '/properties/91', '/projects', '/projects/91', '/contact', '/about', '/agents', '/agents/91', '/careers', '/careers/91', '/careers/999999', '/workspace', '/page-not-found'];
  for (const width of [1440, 375]) for (const route of routes) {
    const errors = [];
    const page = await openPage(route, { viewport: { width, height: 900 } }, (endpoint, url) => {
      if (endpoint === '/api/get-projects.php') return { json: [project] };
      if (endpoint === '/api/get-project.php') return { json: project };
      if (endpoint === '/api/get-agents.php') return { json: [agent] };
      if (endpoint === '/api/get-agent.php') return { json: agent };
      if (endpoint === '/api/get-branches.php') return { json: [] };
      if (endpoint === '/api/get-careers.php') return { json: [career] };
      if (endpoint === '/api/get-career.php' && url.searchParams.get('id') === '91') return { json: career };
      if (endpoint === '/api/get-seo-settings.php') return { json: {} };
    });
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.locator('h1, [role="alert"]').first().waitFor({ timeout: 30000 });
      await page.waitForLoadState('networkidle');
      assert.deepEqual(errors, [], route);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true, `${route} at ${width}px`);
      await page.screenshot({ path: resolve(directory, `${route.replaceAll('/', '-') || 'home'}-${width}.png`) });
    } finally { await page.close(); }
  }
  await fs.writeFile(resolve(directory, '../coverage.json'), JSON.stringify({ scope: 'Local fictional public catalog; career detail exercises not-found state.', routes, widths: [1440,375] }, null, 2));
});

async function openPage(path, options, interceptApi) {
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(90000);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    const intercepted = interceptApi?.(url.pathname, url);
    if (intercepted) return route.fulfill(intercepted);
    if (url.pathname === '/api/get-properties.php') return route.fulfill({ json: [property, otherProperty] });
    if (url.pathname === '/api/get-property.php') return route.fulfill({ json: property });
    if (url.pathname === '/api/get-projects.php') return route.fulfill({ json: [] });
    if (url.pathname === '/api/get-project-units.php') return route.fulfill({ json: { items: [] } });
    return route.fulfill({ status: 404, json: {} });
  });
  await page.goto(path, { waitUntil: 'commit' });
  return page;
}

test('home search forwards real filters to the property catalog', async () => {
  const page = await openPage('/');
  try {
    await page.getByLabel('Location', { exact: true }).selectOption('Taimani');
    await page.getByLabel('Property Type', { exact: true }).selectOption('Apartment');
    await page.getByLabel('Bedrooms', { exact: true }).selectOption('3');
    await page.getByLabel('Budget', { exact: true }).selectOption('125000');
    await page.getByRole('button', { name: 'Search Properties' }).click();
    const url = new URL(page.url());
    assert.equal(url.pathname, '/properties');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      search: 'Taimani', type: 'Apartment', beds: '3', maxPrice: '125000',
    });
    await page.getByRole('heading', { name: 'Browse properties', level: 1 }).waitFor();
    await page.getByRole('heading', { name: property.title, exact: true }).waitFor();
    assert.equal(await page.getByRole('heading', { name: otherProperty.title, exact: true }).count(), 0);
  } finally {
    await page.close();
  }
});

test('the home property section separates an API outage from an empty catalog', async () => {
  let unavailable = true;
  const page = await openPage('/', {}, (path) => (
    unavailable && path === '/api/get-properties.php' ? { status: 503, json: {} } : undefined
  ));
  try {
    const retry = page.getByRole('button', { name: 'Try again' });
    await retry.waitFor();
    assert.equal(await page.getByText('No properties listed yet', { exact: true }).count(), 0);
    unavailable = false;
    await retry.click();
    await page.getByRole('heading', { name: property.title, exact: true }).waitFor();
  } finally {
    await page.close();
  }
});

test('mobile language switch keeps the Dari search controls usable', async () => {
  const page = await openPage('/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Switch language' }).click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    await page.getByRole('button', { name: 'بستن منو' }).click();
    const search = page.locator('#hero-location');
    await search.selectOption('Taimani');
    assert.equal(await search.inputValue(), 'Taimani');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  } finally {
    await page.close();
  }
});

test('property thumbnails and fullscreen share the selected photo', async () => {
  const page = await openPage('/properties/91');
  try {
    await page.getByRole('button', { name: 'View photo 2' }).click();
    const mainPhoto = page.getByRole('img', { name: 'Fictional Sale Listing — Photo 2 of 3' });
    const photoBounds = await mainPhoto.boundingBox();
    const frameBounds = await page.locator('.site-gallery-frame').boundingBox();
    assert.ok(photoBounds && frameBounds && Math.abs(photoBounds.x - frameBounds.x) < 2);
    await page.getByRole('button', { name: 'Open fullscreen gallery' }).click();
    const dialog = page.getByRole('dialog', { name: 'Property photos' });
    await dialog.waitFor();
    assert.equal(await dialog.getByRole('img', { name: 'Fictional Sale Listing — Photo 2 of 3' }).getAttribute('src'), images[1]);
    await page.keyboard.press('ArrowRight');
    assert.equal(await dialog.getByRole('img', { name: 'Fictional Sale Listing — Photo 3 of 3' }).getAttribute('src'), images[2]);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.getByRole('button', { name: 'View photo 3' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', { name: 'Open fullscreen gallery' }).evaluate((button) => button === document.activeElement), true);
  } finally {
    await page.close();
  }
});
