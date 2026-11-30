import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';

// Exercise the real components and async data states without HTTP or live records.
function mount(filename, service, { exportName = 'default', search = '', props = {}, translate = key => key } = {}) {
  const states = [];
  const effects = [];
  let cursor = 0;
  let mounted = false;
  const hooks = {
    ...React,
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
    },
    useRef: () => ({ current: null }),
    useMemo: fn => fn(),
    useCallback: fn => fn,
    useEffect: fn => { if (!mounted) effects.push(fn); },
    lazy: () => () => null,
  };
  const boundary = new Proxy({}, { get: (_target, name) => name === '__esModule' ? true : () => null });
  const context = {
    exports: {}, React: hooks, console, URLSearchParams, Intl, window: { addEventListener() {}, removeEventListener() {} },
    require(name) {
      if (name === 'react') return { ...hooks, default: hooks, __esModule: true };
      if (name === 'react-router-dom') return { Link: 'a', useSearchParams: () => [new URLSearchParams(search), () => {}] };
      if (name === 'react-i18next') return { useTranslation: () => ({ t: translate, i18n: { language: 'en' } }) };
      if (name === 'motion/react') return { motion: new Proxy({}, { get: () => 'div' }), AnimatePresence: 'div' };
      if (name.endsWith('/dbService')) return service;
      if (name.endsWith('/projectExplorerUtils')) {
        const module = { exports: {} };
        vm.runInNewContext(ts.transpile(fs.readFileSync('src/lib/projectExplorerUtils.ts', 'utf8'), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }), module);
        return module.exports;
      }
      if (name.endsWith('/seoConfig')) return { buildPropertiesListingSeo: () => ({}) };
      return boundary;
    },
  };
  vm.runInNewContext(ts.transpile(fs.readFileSync(filename, 'utf8'), {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true,
  }), context, { filename });
  const render = () => {
    cursor = 0;
    const tree = context.exports[exportName](props);
    return tree.type === React.Suspense ? tree.props.children.type() : tree;
  };
  const initial = render();
  effects.forEach(fn => fn());
  mounted = true;
  return { initial, async settled() { await new Promise(resolve => setImmediate(resolve)); return render(); } };
}
function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  return textOf(node.props?.children);
}
function nodes(node) {
  if (node == null || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}
const directory = (getAgents) => mount('src/components/about/AgentsDirectoryContent.tsx', { getAgents }, { exportName: 'AgentsDirectoryContent' });

test('advisor loading and empty states never fabricate named people or verified badges', async () => {
  const page = directory(async () => []);
  assert.match(textOf(page.initial), /agentsDirectory.loading/);
  const text = textOf(await page.settled());
  assert.match(text, /agentsDirectory.emptyTitle/);
  assert.doesNotMatch(text, /Verified|Ahmad Jawid|Farhad Saljuqi|Mustafa Karimi/);
  assert.ok(nodes(await page.settled()).some(node => node.type === 'a' && node.props.to === '/contact#inquiry-form'));
});

test('advisor API failure offers retry and a successful retry loads only published records', async () => {
  let calls = 0;
  const page = directory(async () => {
    if (++calls === 1) throw new Error('offline');
    return [{ id: 31, name: 'Published advisor', published: true }, { id: 32, name: 'Unpublished advisor', published: false }];
  });
  const errorTree = await page.settled();
  assert.match(textOf(errorTree), /agentsDirectory.errorTitle/);
  assert.doesNotMatch(textOf(errorTree), /agentsDirectory.emptyTitle/);
  const retry = nodes(errorTree).find(node => node.type === 'button' && textOf(node) === 'inventoryState.retry');
  await retry.props.onClick();
  const text = textOf(await page.settled());
  assert.match(text, /Published advisor/);
  assert.doesNotMatch(text, /Unpublished advisor|Verified/);
  assert.equal(calls, 2);
});

test('malformed advisor response stays an error instead of a successful empty directory', async () => {
  const page = directory(async () => ({ error: 'bad response' }));
  assert.match(textOf(await page.settled()), /agentsDirectory.errorTitle/);
});

test('an empty published inventory provides contact guidance instead of blaming filters', async () => {
  const page = mount('src/pages/PropertiesPage.tsx', { getProperties: async () => [], getAllProjectUnits: async () => ({ items: [] }) });
  const text = textOf(await page.settled());
  assert.match(text, /inventoryState.noPublishedProperties/);
  assert.doesNotMatch(text, /propertyBrowse.adjustFilters/);
});

test('a populated inventory with no search match still offers filter recovery', async () => {
  const page = mount('src/pages/PropertiesPage.tsx', {
    getProperties: async () => [{ id: 91, title: 'Synthetic apartment', location: 'Kabul', serial_number: 'QA91', type: 'Apartment', listing_type: 'sale', price: 100, area: 80, status: 'available' }],
    getAllProjectUnits: async () => ({ items: [] }),
  }, { search: 'search=no-such-property' });
  const text = textOf(await page.settled());
  assert.match(text, /propertyBrowse.noMatches/);
  assert.match(text, /propertyBrowse.adjustFilters/);
  assert.doesNotMatch(text, /inventoryState.noPublishedProperties/);
});


test('published unit modal renders missing measurements truthfully in English and Dari', async () => {
  const unit = { id: 15, project_id: 7, unit_number: 'QA-15', status: 'available', title: 'Synthetic unit', floor: null, beds: null, baths: null, area: null, price: null, image_url: null, description: null };
  for (const language of ['en', 'fa']) {
    const messages = JSON.parse(fs.readFileSync('src/i18n/locales/' + language + '.json', 'utf8'));
    const translate = key => key.split('.').reduce((value, segment) => value?.[segment], messages) || key;
    const page = mount('src/components/project/ProjectUnitsSection.tsx', {}, { exportName: 'ApartmentFullInfoModal', props: { unit, projectName: 'Synthetic project', onClose() {} }, translate });
    const text = textOf(await page.settled());
    assert.ok(text.split(messages.projectUi.notProvided).length >= 5, 'Missing fields must show the localized unavailable value');
    assert.doesNotMatch(text, /3 Beds|2 Baths|165 m|Typical Floor/);
    assert.ok(text.includes(messages.unitInventory.priceOnRequest));
  }
});
