import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function loadModule(filename, fetch) {
  const context = { exports: {}, fetch, URLSearchParams, console, sessionStorage: { getItem: () => null }, require: () => ({ default: '/sample-image.jpg', DEFAULT_VISUAL_CONFIG: { projects: {}, landingHero: { imageUrl: null } }, __esModule: true }) };
  const source = fs.readFileSync(filename, 'utf8').replace(/^const API = .*$/m, "const API = '/api';");
  vm.runInNewContext(ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }), context);
  return context.exports;
}
const unit = (id = 1, project_id = 7) => ({ id, project_id, unit_number: String(id), status: 'available', floor: 2, price: 100000, currency: 'USD', image_url: null, description: null });
const response = (items, { page = 1, total = items.length, has_more = false } = {}) => ({ ok: true, json: async () => ({ items, page, limit: 100, total, has_more }) });
const loadService = fetch => loadModule('src/lib/dbService.ts', fetch);

test('project and all-project outages reject without fabricated inventory', async () => {
  const service = loadService(async () => ({ ok: false }));
  await assert.rejects(service.getProjectUnits(7), /Failed to fetch/);
  await assert.rejects(service.getAllProjectUnits(), /Failed to fetch/);
});

test('valid empty inventory stays empty', async () => {
  const service = loadService(async () => response([]));
  assert.equal((await service.getProjectUnits(7)).items.length, 0);
  assert.equal((await service.getAllProjectUnits()).total, 0);
});

test('a later-page failure rejects instead of reporting partial inventory as complete', async () => {
  let calls = 0;
  const service = loadService(async () => ++calls === 1 ? response([unit()], { total: 2, has_more: true }) : { ok: false });
  await assert.rejects(service.getProjectUnits(7), /Failed to fetch/);
  assert.equal(calls, 2);
});

test('complete pagination preserves project/status filters and real records', async () => {
  const urls = [];
  const service = loadService(async url => {
    urls.push(new URL(url, 'https://local.invalid'));
    return urls.length === 1 ? response([unit()], { total: 2, has_more: true }) : response([unit(2)], { page: 2, total: 2 });
  });
  const result = await service.getAllProjectUnits('available');
  assert.equal(result.items.length, 2);
  assert.equal(result.has_more, false);
  assert.deepEqual(urls.map(url => url.searchParams.get('all')), ['1', '1']);
  assert.deepEqual(urls.map(url => url.searchParams.get('status')), ['available', 'available']);
  assert.deepEqual(urls.map(url => url.searchParams.get('page')), ['1', '2']);
});

test('malformed metadata, duplicate units, empty continuation and incomplete final pages reject', async () => {
  for (const value of [null, { items: [] }, { items: [], page: 1, limit: 100, total: 1, has_more: true }, { items: [unit()], page: 1, limit: 100, total: 2, has_more: false }]) {
    const service = loadService(async () => ({ ok: true, json: async () => value }));
    await assert.rejects(service.getProjectUnits(7), /Invalid|Incomplete/);
  }
  let calls = 0;
  const duplicate = loadService(async () => ++calls === 1 ? response([unit()], { total: 2, has_more: true }) : response([unit()], { page: 2, total: 2 }));
  await assert.rejects(duplicate.getProjectUnits(7), /Invalid apartment inventory record/);
});

test('out-of-project records and invalid route IDs never become unrelated units', async () => {
  let calls = 0;
  const service = loadService(async () => { calls += 1; return response([unit(1, 99)]); });
  await assert.rejects(service.getProjectUnits(7), /Invalid apartment inventory record/);
  await assert.rejects(service.getProjectUnits(0), /Invalid project ID/);
  await assert.rejects(service.getProjectUnits(NaN), /Invalid project ID/);
  assert.equal(calls, 1);
});

test('catalog changes and the pagination cap produce explicit failures', async () => {
  let page = 0;
  const changing = loadService(async () => ++page === 1 ? response([unit()], { total: 2, has_more: true }) : response([unit(2)], { page: 2, total: 3, has_more: true }));
  await assert.rejects(changing.getAllProjectUnits(), /changed while loading/);
  page = 0;
  const capped = loadService(async () => response([unit(++page)], { page, total: 21, has_more: true }));
  await assert.rejects(capped.getAllProjectUnits(), /supported page limit/);
  assert.equal(page, 20);
});

test('plan resolution never substitutes sample imagery or a photo as an uploaded plan', () => {
  const utils = loadModule('src/lib/projectExplorerUtils.ts');
  const missing = utils.resolveUnitPlans({ ...unit(), image_url: '/real-property-photo.jpg' }, { masterplan_image: '/project-masterplan.jpg' });
  assert.equal(missing.technicalPlan, '');
  assert.equal(missing.furnishedPlan, '');
  assert.equal(missing.masterplanImg, '/project-masterplan.jpg');
  assert.equal(utils.resolveUnitPlans({ ...unit(), technical_plan_url: '/published-plan.pdf' }).technicalPlan, '/published-plan.pdf');
  assert.equal(utils.resolveUnitPlans({ ...unit(), description: '[TECHNICAL_PLAN: /real-plan.jpg]' }).technicalPlan, '/real-plan.jpg');
});

test('floor and room data are never synthesized and mixed currencies are not labeled USD', () => {
  const utils = loadModule('src/lib/projectExplorerUtils.ts');
  assert.equal(utils.buildFloorGroups([], 7, 200).length, 0);
  assert.equal(utils.getUnitRooms(unit()).length, 0);
  const floors = utils.buildFloorGroups([unit(), { ...unit(2), currency: 'AFN', price: 500 }], 7);
  assert.equal(floors.length, 1);
  assert.equal(floors[0].totalUnits, 2);
  assert.equal(floors[0].availableUnits, 2);
  assert.equal(floors[0].startingPriceUsd, 100000);
  assert.doesNotMatch(floors[0].label, /Penthouse|Commercial|Sky/);
  const unknownUsd = utils.buildFloorGroups([{ ...unit(), price: null }, { ...unit(2), currency: 'AFN', price: 500 }]);
  assert.equal(unknownUsd[0].startingPriceUsd, 0);
});


test('visual plan outages reject and can be retried rather than caching an empty success', async () => {
  let calls = 0;
  const service = loadModule('src/lib/visualConfigService.ts', async () => ++calls === 1 ? { ok: false, status: 503 } : { ok: true, json: async () => ({ projects: {} }) });
  await assert.rejects(service.getProjectVisualConfig(7), /Failed to fetch/);
  assert.equal(await service.getProjectVisualConfig(7), null);
  assert.equal(calls, 2);
});

test('an unconfigured visual endpoint is empty, malformed published plans reject', async () => {
  const absent = loadModule('src/lib/visualConfigService.ts', async () => ({ ok: false, status: 404 }));
  assert.equal(await absent.getProjectVisualConfig(7), null);
  const malformed = loadModule('src/lib/visualConfigService.ts', async () => ({ ok: true, json: async () => ({ projects: { 7: { name: 'Broken record' } } }) }));
  await assert.rejects(malformed.getProjectVisualConfig(7), /Invalid published project floor/);
});
