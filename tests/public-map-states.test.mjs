import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';

function renderMap(props, language = 'en', keyed = false, options = {}) {
  const messages = JSON.parse(fs.readFileSync(`src/i18n/locales/${language}.json`, 'utf8'));
  const t = (key, values = {}) => {
    let result = key.split('.').reduce((value, part) => value?.[part], messages) || key;
    for (const [name, value] of Object.entries(values)) result = result.replaceAll(`{{${name}}}`, String(value));
    return result;
  };
  const context = { exports: {}, React, process: { env: keyed ? { GOOGLE_MAPS_PLATFORM_KEY: 'fictional-key' } : {} }, console,
    require(name) {
      if (name === 'react') return { ...React, useMemo: fn => fn(), ...options.hooks, default: React, __esModule: true };
      if (name === 'react-i18next') return { useTranslation: () => ({ t, i18n: { language } }) };
      if (name === 'react-router-dom') return { Link: 'a' };
      if (name === '@vis.gl/react-google-maps') return { APIProvider: 'api-provider', ...options.google };
      return new Proxy({}, { get: (_target, key) => key === '__esModule' ? true : () => null });
    },
  };
  const source = fs.readFileSync('src/components/map/AttaieGoogleMap.tsx', 'utf8').replaceAll('import.meta', '({env:{}})');
  vm.runInNewContext(ts.transpile(source + '\nexports.__workspace = MapWorkspaceInner;', { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true }), context);
  return options.workspace ? context.exports.__workspace(props) : context.exports.AttaieGoogleMap(props);
}
function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  return textOf(node.props?.children);
}
test('an empty office map never substitutes fabricated desks, hours or exact city coordinates', () => {
  for (const keyed of [false, true]) {
    const tree = renderMap({ mode: 'office', items: [] }, 'en', keyed);
    assert.match(textOf(tree), /No office locations published/);
    assert.doesNotMatch(textOf(tree), /Headquarters|Advisory Desk|West Kabul Desk|Open Sat|34\.5553|verified listings/i);
  }
});
test('the fallback directory renders only supplied location records and translated Dari controls', () => {
  const tree = renderMap({ mode: 'office', items: [{ id: 'fixture', title: 'Fictional branch', locationQuery: 'Fixture address, Kabul' }] }, 'fa');
  const text = textOf(tree);
  assert.match(text, /Fictional branch/);
  assert.match(text, /نقشه/);
  assert.doesNotMatch(text, /Open Map|Verified|Coordinates|Prime Locations/);
});
test('a keyed map provider uses the current display language', () => {
  const tree = renderMap({ items: [{ id: 'fixture', title: 'Fictional listing', locationQuery: 'Fixture address, Kabul' }] }, 'fa', true);
  assert.equal(tree.type, 'api-provider');
  assert.equal(tree.props.language, 'fa');
});
test('geocoded records retain returned coordinates even when multiple addresses overlap', async () => {
  let stateIndex = 0;
  let pins;
  const effects = [];
  const map = { panTo() {}, setZoom() {}, fitBounds() {} };
  renderMap({ items: [{ id: 1, title: 'First', locationQuery: 'First address, Kabul' }, { id: 2, title: 'Second', locationQuery: 'Second address, Kabul' }], defaultRegionQuery: 'Kabul', showNearbyExplorer: false, showRoutePlanner: false }, 'en', true, {
    workspace: true,
    hooks: {
      useState(initial) { const index = stateIndex++; return [typeof initial === 'function' ? initial() : initial, value => { if (index === 0) pins = value; }]; },
      useRef: value => ({ current: value }), useCallback: fn => fn, useEffect: fn => effects.push(fn),
    },
    google: {
      useMap: () => map,
      useMapsLibrary: name => name === 'places' ? { Place: { searchByText: async () => ({ places: [{ id: 'recorded-location', location: { lat: 34.5, lng: 69.2 } }] }) } } : name === 'core' ? { LatLngBounds: class { extend() {} } } : null,
    },
  });
  effects[0]();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pins.length, 2);
  for (const pin of pins) assert.deepEqual(JSON.parse(JSON.stringify(pin.position)), { lat: 34.5, lng: 69.2 });
});
