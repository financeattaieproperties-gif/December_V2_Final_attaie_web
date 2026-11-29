import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const date = '2026-11-28T09:00:00Z';
const id = '1'.repeat(32);
const ownedId = '2'.repeat(32);
const conversationId = '3'.repeat(32);
const notificationId = '4'.repeat(32);
const uid = 'local-customer-fixture';
const email = 'customer@example.test';
const empty = { items: [], nextOffset: null };
const publicListing = {
  id, titleEn: 'Garden Apartment', titleDa: 'آپارتمان باغ', descriptionEn: 'Quiet courtyard apartment.',
  descriptionDa: '', cityEn: 'Kabul', cityDa: 'کابل', districtEn: 'District 4', districtDa: '',
  category: 'apartment', dealType: 'sale', currency: 'USD', price: '125000', areaSqm: '102',
  beds: 3, baths: 2, floor: 1, status: 'published', imageUrls: [], createdAt: date, updatedAt: date, publishedAt: date,
};
const inquiry = {
  id: conversationId, listingId: id, listingTitle: publicListing.titleEn, direction: 'received',
  senderName: 'Fixture Buyer', senderPhone: '+93700000000', message: 'Is it available?', status: 'open',
  createdAt: date, updatedAt: date,
};
let messages = [{ id: 'initial', direction: 'buyer', message: inquiry.message, createdAt: date }];
const notification = { id: notificationId, kind: 'inquiry_received', targetId: conversationId, createdAt: date, readAt: null };
let preference = { language: 'en', notificationsEnabled: true };
let profile;
let listing;
let agency;
let saved = false;
let verified = false;
let created = false;
let resetSent = false;
let verifySent = false;
let conflictNext = false;
let catalogFailure = false;
let profileFailure = false;
let tokenRefreshes = 0;
let deferredUploadId;
let revokedUploadId;
let evidenceStarted;
let releaseEvidence;
let evidenceFinished;
const uploads = new Map();
const expectedUploads = new Set(['listing_photo', 'agency_tazkira', 'agency_portrait', 'agency_licence']);
const unexpected = [];
const jsErrors = [];
const screenshotDir = process.env.CUSTOMER_WEB_SCREENSHOTS;

const configFile = fileURLToPath(new URL('../../apps/customer/vite.config.ts', import.meta.url));
const server = await createServer({ configFile, server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const address = server.httpServer.address();
const origin = `http://127.0.0.1:${address.port}`;
let browser;
let page;
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  page = await context.newPage();
  page.setDefaultTimeout(25000);
  page.on('pageerror', error => jsErrors.push(error.message));
  if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
  const shot = name => screenshotDir ? page.screenshot({ path: `${screenshotDir}/${name}.png`, fullPage: true }) : Promise.resolve();
  const heading = name => page.getByRole('heading', { name, exact: true }).first().waitFor();
  const button = name => page.getByRole('button', { name, exact: true });
  const expectText = text => page.getByText(text, { exact: true }).first().waitFor();
  const go = path => page.goto(`${origin}/customer/${path}`, { waitUntil: 'domcontentloaded' });
  const apiPage = items => ({ items, nextOffset: null });
  const firebaseToken = () => {
    const now = Math.floor(Date.now() / 1000);
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    return `${encode({ alg: 'RS256' })}.${encode({ sub: uid, iat: now, exp: now + 3600, email_verified: verified })}.fixture`;
  };

  await context.route(/identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com/, async route => {
    const path = new URL(route.request().url()).pathname;
    const input = route.request().postDataJSON();
    const reply = json => route.fulfill({ json });
    if (path.endsWith('accounts:signUp') || path.endsWith('accounts:signInWithPassword')) {
      created ||= path.endsWith('accounts:signUp');
      assert.equal(input.email, email);
      return reply({ localId: uid, email, idToken: firebaseToken(), refreshToken: 'local-refresh', expiresIn: '3600' });
    }
    if (path.endsWith('accounts:lookup')) return reply({ users: [{ localId: uid, email, emailVerified: verified, providerUserInfo: [{ providerId: 'password', email }], createdAt: '1720100000000', lastLoginAt: '1720100001000' }] });
    if (path.endsWith('accounts:sendOobCode')) {
      resetSent ||= input.requestType === 'PASSWORD_RESET';
      verifySent ||= input.requestType === 'VERIFY_EMAIL';
      return reply({ email });
    }
    if (path.endsWith('/token')) {
      tokenRefreshes++;
      return reply({ access_token: firebaseToken(), refresh_token: 'local-refresh', expires_in: '3600', user_id: uid });
    }
    unexpected.push(path);
    return route.fulfill({ status: 404 });
  });

  await context.route('**/api/get-*.php*', route => route.fulfill({ json: [] }));
  await context.route('**/customer-api/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/customer-api/v1', '');
    const method = request.method();
    const response = data => route.fulfill({ json: { data, requestId: 'browser-fixture' } });
    const fail = (status, code) => route.fulfill({ status, json: { error: { code }, requestId: 'browser-fixture' } });
    if (path.startsWith('/catalog') && method === 'GET') {
      assert.equal(request.headers().authorization, undefined);
      if (catalogFailure) return fail(503, 'UNAVAILABLE');
      if (path === '/catalog') return response(url.searchParams.get('q') === 'NoSuchHouse' ? empty : apiPage([publicListing]));
      if (path === `/catalog/${id}`) return response(publicListing);
      return fail(404, 'NOT_FOUND');
    }
    assert.match(request.headers().authorization ?? '', /^Bearer \S+$/);
    if (method !== 'GET') assert.match(request.headers()['idempotency-key'] ?? '', /^[a-f0-9-]{36}$/);
    const body = () => request.postDataJSON();
    if (path === '/profile') {
      if (profileFailure) return fail(503, 'AUTH_UNAVAILABLE');
      if (method === 'PUT') {
        profile = { ...profile, ...body(), uid, email, emailVerified: verified, policy: { free: true, individualActiveLimit: 2, intakeConfigured: true } };
      }
      return profile ? response(profile) : fail(404, 'PROFILE_REQUIRED');
    }
    if (path === '/preferences') {
      if (method === 'PUT') preference = { ...preference, ...body() };
      return response(preference);
    }
    if (path === '/favorites') return response(apiPage(saved ? [publicListing] : []));
    if (path === `/favorites/${id}`) {
      if (method === 'PUT') saved = true;
      if (method === 'DELETE') saved = false;
      return response({ listingId: id, saved });
    }
    if (path === '/listings') {
      if (method === 'GET') return response(apiPage(listing ? [listing] : []));
      listing = { ...body(), id: ownedId, status: 'draft', version: 1, reviewNote: null, imageUrls: [], createdAt: date, updatedAt: date };
      return response(listing);
    }
    if (path === `/listings/${ownedId}` && listing) {
      if (method === 'PATCH') {
        if (conflictNext) {
          conflictNext = false;
          listing = { ...listing, version: listing.version + 1 };
          return fail(409, 'VERSION_CONFLICT');
        }
        assert.equal(body().version, listing.version);
        listing = { ...listing, ...body(), version: listing.version + 1 };
      }
      return response(listing);
    }
    if (path === `/listings/${id}`) return fail(404, 'NOT_FOUND');
    if (path === `/listings/${ownedId}/submit`) {
      assert.equal(body().version, listing.version);
      listing = { ...listing, status: 'pending_review', version: listing.version + 1 };
      return response(listing);
    }
    if (path === `/listings/${ownedId}/status`) {
      assert.equal(body().version, listing.version);
      listing = { ...listing, status: body().status, version: listing.version + 1 };
      return response(listing);
    }
    if (path === '/uploads') {
      const purpose = request.postData().match(/name="purpose"\r\n\r\n([^\r]+)/)?.[1];
      assert.ok(expectedUploads.has(purpose), purpose);
      const uploadId = (6 + uploads.size).toString().repeat(32);
      uploads.set(uploadId, purpose);
      return response({ id: uploadId, purpose, mime: 'image/png', size: 68 });
    }
    if (path.startsWith('/uploads/')) {
      const uploadId = path.split('/').at(-1);
      if (uploadId === revokedUploadId) return fail(401, 'AUTH_INVALID');
      if (uploadId === deferredUploadId) {
        evidenceStarted();
        await new Promise(resolve => { releaseEvidence = resolve; });
        await route.fulfill({ contentType: 'image/png', body: png }).catch(() => {});
        evidenceFinished();
        return;
      }
      return route.fulfill({ contentType: 'image/png', body: png });
    }
    if (path === '/agency') {
      if (method === 'PUT') {
        assert.equal(body().version, agency?.version ?? 0);
        agency = { ...agency, ...body(), id: '5'.repeat(32), version: body().version + 1, status: 'draft', reviewNote: null, history: agency?.history ?? [] };
      }
      return response(agency ?? null);
    }
    if (path === '/agency/submit') {
      assert.equal(body().version, agency.version);
      assert.equal(uploads.get(agency.tazkiraId), 'agency_tazkira');
      assert.equal(uploads.get(agency.portraitId), 'agency_portrait');
      assert.equal(uploads.get(agency.licenceId), 'agency_licence');
      agency = { ...agency, version: agency.version + 1, status: 'submitted', history: [{ status: 'submitted', version: agency.version + 1, note: null, createdAt: date }] };
      return response(agency);
    }
    if (path === '/inquiries' && method === 'GET') return response(apiPage([inquiry]));
    if (path === '/inquiries' && method === 'POST') {
      assert.equal(body().listingId, id);
      assert.ok(body().message.length > 0);
      return response({ ...inquiry, direction: 'sent' });
    }
    if (path === `/inquiries/${conversationId}`) return response({ ...inquiry, messages: apiPage(messages) });
    if (path === `/inquiries/${conversationId}/replies`) {
      const message = { id: 'reply', direction: 'owner', message: body().message, createdAt: date };
      messages = [...messages, message];
      return response(message);
    }
    if (path === '/notifications') return response(apiPage([notification]));
    if (path === `/notifications/${notificationId}/read`) {
      notification.readAt = date;
      return response(notification);
    }
    unexpected.push(`${method} ${path}`);
    return fail(404, 'NOT_FOUND');
  });

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xl1sAAAAASUVORK5CYII=', 'base64');

  await go('welcome');
  await heading('Gateway of Transparent Dealings');
  await shot('01-welcome');
  await page.getByRole('link', { name: 'Explore properties' }).click();
  await heading('Find your next property');
  await expectText('Garden Apartment');
  await shot('06-discovery');
  await page.getByRole('link', { name: 'Advanced filters' }).click();
  await heading('Advanced filters');
  await shot('09-filters');
  await page.getByLabel('Category', { exact: true }).selectOption('apartment');
  await page.getByLabel('Search by title, city or district').fill('NoSuchHouse');
  await button('Apply filters').click();
  await heading('Property results');
  await expectText('No properties found.');
  await go('search');
  await heading('Recent searches');
  await shot('07-search');
  await button('Clear history').click();
  await page.getByRole('heading', { name: 'Recent searches' }).waitFor({ state: 'hidden' });
  await go('results');
  await expectText('Garden Apartment');
  await shot('08-results');
  await page.getByRole('link', { name: /Garden Apartment/ }).click();
  await heading('Property details');
  await expectText('Garden Apartment');
  await shot('10-property-detail');
  await page.getByRole('link', { name: 'Save property' }).click();
  await heading('Sign in');
  await shot('02-login');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await heading('Reset password');
  await page.getByLabel('Email address').fill(email);
  await button('Send reset link').click();
  await expectText('If an account exists for this email, a reset link has been sent.');
  assert.equal(resetSent, true);
  await page.getByRole('link', { name: 'Back to sign in' }).click();
  await page.getByRole('link', { name: 'Create account' }).click();
  await heading('Create account');
  await shot('03-register');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await button('Create account').click();
  await heading('Verify your email');
  await shot('04-verify');
  assert.equal(created, true);
  await button('Send verification email').click();
  await expectText('Verification email sent.');
  assert.equal(verifySent, true);
  await button('I verified my email').click();
  await expectText('Your email is still unverified.');
  verified = true;
  await button('I verified my email').click();
  await heading('Account type');
  await shot('05-account-type');
  await page.getByRole('radio', { name: /Company/ }).check();
  await page.getByLabel('Full name').fill('Fixture Customer');
  await page.getByLabel('Contact phone').fill('0700000000');
  await button('Continue').click();
  await heading('Property details');
  await button('Save property').click();
  await button('Remove saved property').waitFor();
  await page.getByLabel('Message').fill('Can I visit?');
  await button('Send inquiry').click();
  await expectText('Inquiry sent.');
  await go('saved');
  await expectText('Garden Apartment');
  await shot('11-saved');
  await button('Remove saved property').click();
  await expectText('No saved properties yet.');

  await go('dashboard');
  await heading('Dashboard');
  await expectText('Fixture Customer');
  await shot('12-dashboard');
  await page.getByRole('link', { name: 'Company verification' }).click();
  await page.getByRole('link', { name: 'Start application' }).click();
  await heading('Company details');
  await shot('16-agency-details');
  await page.getByLabel('Business name').fill('Fixture Realty');
  await page.getByLabel('Business address').fill('Kabul');
  await page.getByLabel('Business background').fill('A fictional testing agency.');
  await button('Continue').click();
  await heading('Company contacts');
  await shot('17-agency-contacts');
  await page.getByLabel('Company representative').fill('Fixture Representative');
  await button('Continue').click();
  await heading('Evidence documents');
  for (const name of ['Business licence', 'Representative Tazkira', 'Representative portrait']) {
    const row = page.getByRole('listitem').filter({ hasText: name });
    await row.getByLabel('Upload file').setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: png });
    await row.getByText('Uploaded', { exact: true }).waitFor();
  }
  await button('Save draft').click();
  await expectText('Draft saved.');
  await shot('18-agency-documents');
  await button('Submit application').click();
  await heading('Verification status');
  await expectText('Submitted');
  await shot('19-agency-status');
  agency = { ...agency, status: 'changes_requested', reviewNote: 'Correct the representative.', version: agency.version + 1 };
  await go('agency/status');
  await page.getByRole('link', { name: 'Correct application' }).click();
  await heading('Correct application');
  await expectText('Correct the representative.');
  await shot('20-agency-corrections');
  agency = { ...agency, status: 'approved' };

  await go('listings/new');
  await heading('Listing basics');
  await shot('14-listing-editor');
  await page.getByLabel('Title in English').fill('Fixture owner listing');
  await page.getByLabel('Category', { exact: true }).selectOption('apartment');
  await page.getByLabel('Sale or rent').selectOption('sale');
  await page.getByLabel('Description in English').fill('A fixture to verify a durable draft.');
  await button('Continue').click();
  await heading('Listing location');
  assert.match(page.url(), /\/edit\?step=2/);
  conflictNext = true;
  await page.getByLabel('City in English').fill('Kabul');
  await button('Continue').click();
  await page.getByRole('alert').filter({ hasText: 'This record has changed.' }).waitFor();
  await button('Reload record').click();
  await page.getByLabel('City in English').fill('Kabul');
  await page.getByLabel('District in English').fill('District 4');
  await button('Continue').click();
  await heading('Listing pricing');
  await page.getByLabel('Price', { exact: true }).fill('125000');
  await button('Continue').click();
  await heading('Property specifications');
  await page.getByLabel('Area (m²)').fill('90');
  await button('Continue').click();
  await heading('Photos');
  await page.getByLabel('Add photos').setInputFiles({ name: 'listing.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Remove photo' }).waitFor();
  await button('Continue').click();
  await heading('Review and submit');
  await button('Submit for review').click();
  await heading('Listing review');
  await expectText('Pending review');
  await shot('15-listing-review');
  assert.ok(listing.photoIds.length);
  assert.deepEqual(new Set(uploads.values()), expectedUploads);
  await go('listings');
  await expectText('Fixture owner listing');
  await shot('13-listings');
  listing = { ...listing, status: 'published', version: listing.version + 1 };
  await go(`listings/${ownedId}/review`);
  await button('Mark sold').click();
  await button('Confirm status change').click();
  await expectText('Sold');
  assert.equal(listing.status, 'sold');

  await go('notifications');
  await page.getByRole('link', { name: /New property inquiry/ }).waitFor();
  await shot('23-notifications');
  await page.getByRole('link', { name: /New property inquiry/ }).click();
  await heading('Conversation');
  assert.ok(notification.readAt);
  await page.getByLabel('Reply', { exact: true }).fill('Yes, please call to arrange a visit.');
  await button('Send reply').click();
  await expectText('Reply sent.');
  await expectText('Yes, please call to arrange a visit.');
  await shot('22-inquiry-detail');
  await go('inquiries');
  await heading('Inquiries');
  await expectText('Garden Apartment');
  await shot('21-inquiries');

  await go('profile');
  await heading('Profile');
  await page.getByLabel('Language', { exact: true }).waitFor();
  await shot('24-profile');
  await page.getByLabel('Full name').fill('Updated Fixture');
  await button('Save changes').first().click();
  await expectText('Changes saved.');
  assert.equal(profile.fullName, 'Updated Fixture');
  await page.getByLabel('Language', { exact: true }).selectOption('fa');
  await page.getByLabel('In-app notifications').uncheck();
  await button('Save changes').last().click();
  await page.waitForFunction(() => document.documentElement.dir === 'rtl');
  assert.deepEqual(preference, { language: 'fa', notificationsEnabled: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('24-profile-mobile-dari');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const primary = await page.locator('button.ap-ui-primary').first().evaluate(element => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.color];
  });
  assert.deepEqual(primary, ['rgb(41, 143, 206)', 'rgb(23, 26, 31)']);

  await page.getByRole('button', { name: /زبان English/ }).click();
  await button('Sign out').click();
  await heading('Sign in');
  await go('login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await button('Sign in').click();
  await page.waitForURL(/\/customer\/(?:dashboard|profile)$/);
  await page.waitForFunction(() => document.documentElement.dir === 'rtl');
  preference = { ...preference, language: 'en' };
  profileFailure = true;
  await go('profile');
  await page.getByRole('alert').filter({ hasText: 'temporarily unavailable' }).waitFor();
  profileFailure = false;
  await button('Retry').click();
  await heading('Profile');
  catalogFailure = true;
  await page.getByRole('link', { name: 'Search', exact: true }).click();
  await button('Search').click();
  await page.getByRole('alert').filter({ hasText: 'Could not complete the request. Try again.' }).waitFor();
  catalogFailure = false;
  await button('Retry').click();
  await expectText('Garden Apartment');

  deferredUploadId = agency.licenceId;
  revokedUploadId = agency.tazkiraId;
  const initialRefreshes = tokenRefreshes;
  const evidencePending = new Promise(resolve => { evidenceStarted = resolve; });
  const evidenceSettled = new Promise(resolve => { evidenceFinished = resolve; });
  let downloads = 0;
  page.on('download', () => { downloads++; });
  await go('agency/status');
  await heading('Verification status');
  const download = name => page.getByRole('listitem').filter({ hasText: name }).getByRole('button', { name: 'Download file' });
  await download('Business licence').click();
  await evidencePending;
  await download('Representative Tazkira').click();
  await heading('Sign in');
  assert.equal(tokenRefreshes, initialRefreshes + 1);
  releaseEvidence();
  await evidenceSettled;
  await page.getByRole('heading', { name: 'Verification status' }).waitFor({ state: 'hidden' });
  assert.equal(downloads, 0);
  assert.deepEqual(unexpected, []);
  assert.deepEqual(jsErrors, []);
  console.log('Customer browser fixture passed for 24 screens, mobile Dari, provider outage retry, session revocation and pending evidence download cancellation.');
} catch (error) {
  console.error(error, page?.url(), await page?.locator('main').innerText({ timeout: 2000 }).catch(() => ''), jsErrors, unexpected);
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
