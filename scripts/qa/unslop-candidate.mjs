import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'test-results/unslop-fixes-20261130');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const tracked = git('diff', '--name-only').split(/\r?\n/);
const untracked = git('ls-files', '--others', '--exclude-standard').split(/\r?\n/);
const owned = /^(?:src\/|apps\/(?:staff|customer)\/|admin-panel\/src\/|scripts\/qa\/|scripts\/generate-sitemap\.mjs$|tests\/(?:admin|customer-web|staff|website)\/|tests\/(?:public-|walkthrough-video\.test\.mjs$)|docs\/superpowers\/plans\/2026-11-30-unslop-fixes\.md$)/;
const sourcePaths = [...new Set([...tracked, ...untracked])].filter(file => owned.test(file)).sort();
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
async function entries(files) {
  return Promise.all(files.map(async file => {
    try { const bytes = await fs.readFile(path.join(root, file)); return { path: file.replaceAll('\\', '/'), sha256: digest(bytes), bytes: bytes.length }; }
    catch (error) { if (error.code === 'ENOENT') return { path: file, deleted: true }; throw error; }
  }));
}
async function walk(directory) {
  const list = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) list.push(...await walk(target));
    else if (entry.isFile()) list.push(path.relative(root, target).replaceAll('\\', '/'));
  }
  return list;
}
const source = await entries(sourcePaths);
const built = await entries((await walk(path.join(root, 'dist'))).sort());
const report = { baseline: git('rev-parse', 'HEAD'), sourceSha256: digest(JSON.stringify(source)), buildSha256: digest(JSON.stringify(built)), generatedAt: new Date().toISOString(), excludedUserWork: ['customer-android/app/build.gradle.kts', 'customer-android/app/src/debug/', 'docs/previews/gallery-studio/'], source, built };
await fs.mkdir(out, { recursive: true });
await fs.writeFile(path.join(out, 'candidate-sha256.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ sourceSha256: report.sourceSha256, buildSha256: report.buildSha256, sourceFiles: source.length, buildFiles: built.length }));
