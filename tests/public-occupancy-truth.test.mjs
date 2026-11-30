import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';

const chartComponents = new Proxy({}, { get: (_, key) => key === '__esModule' ? true : String(key) });
function render(units) {
  const react = { ...React, useMemo: fn => fn() };
  const context = { React: react, exports: {}, require(name) {
    if (name === 'react') return react;
    if (name === 'react-i18next') return { useTranslation: () => ({ t: key => key }) };
    if (name === 'recharts') return chartComponents;
    throw new Error(`Unexpected component dependency ${name}`);
  } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/components/project/ProjectUnitsOccupancyChart.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText, context);
  return context.exports.ProjectUnitsOccupancyChart({ units, projectName: 'Fictional project' });
}
function nodes(node) {
  if (node == null || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}
function text(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return Array.isArray(node) ? node.map(text).join(' ') : text(node.props?.children);
}
test('occupancy identifies combined sold/rented stock consistently in cards, pie, bar and tooltip', () => {
  const tree = render(['sold', 'rented', 'available', 'reserved'].map((status, index) => ({ id: index + 1, status })));
  const all = nodes(tree);
  const pie = all.find(node => node.type === 'Pie');
  assert.equal(pie.props.data.find(row => row.key === 'sold').count, 2);
  assert.equal(pie.props.data.find(row => row.key === 'sold').pct, 50);
  assert.equal(pie.props.data.find(row => row.key === 'sold').label, 'unitInventory.soldOrRented');
  assert.equal(all.find(node => node.type === 'Bar' && node.props.dataKey === 'soldPct').props.name, 'unitInventory.soldOrRented');
  assert.match(text(tree), /unitInventory.soldOrRented/);
  assert.doesNotMatch(text(tree), /projectUi.soldOccupied|projectUi.soldVsAvailableApartments/);
  const bar = all.find(node => node.type === 'BarChart').props.data[0];
  assert.equal(bar.availablePct, 25);
  assert.equal(bar.reservedPct, 25);
  const tooltip = all.find(node => node.type === 'Tooltip').props.content;
  assert.match(text(tooltip.type({ active: true, payload: [{ payload: bar }] })), /unitInventory.soldOrRented/);
});
test('empty inventory does not manufacture an occupancy chart', () => {
  assert.equal(render([]), null);
});
