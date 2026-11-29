import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function fixture(pathname, native = false) {
  const calls = [];
  const exports = {};
  const source = fs.readFileSync(new URL('../../../apps/staff/src/pwa/register.ts', import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    window: { location: { pathname, protocol: 'https:' }, __ATTAIE_ANDROID_APP__: native },
    document: { readyState: 'complete' },
    navigator: { serviceWorker: { register: (...args) => { calls.push(args); return Promise.resolve({ addEventListener() {} }); } } },
  });
  return { register: exports.registerSalesServiceWorker, calls };
}
test('Sales Leader never registers the Sales service worker', () => {
  const f = fixture('/sales-leader/'); f.register('sales-leader'); assert.equal(f.calls.length, 0);
});
test('Sales registers at its own scope, including a deep link', () => {
  const f = fixture('/sales/leads'); f.register('sales'); assert.equal(f.calls[0][0], '/sales/sw.js'); assert.equal(f.calls[0][1].scope, '/sales/');
});
test('native and development clients do not request a missing production worker', () => {
  const native = fixture('/sales/', true); native.register('sales'); assert.equal(native.calls.length, 0);
  const dev = fixture('/sales/'); dev.register('sales', true); assert.equal(dev.calls.length, 0);
});
