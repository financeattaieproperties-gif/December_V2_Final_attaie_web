import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
await mkdir(path.join(here, 'assets'), { recursive: true });
const assets = [
  ['courtyard.jpg', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1920&q=85'],
  ['residence.jpg', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85'],
  ['interior.jpg', 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85'],
  ['commercial.jpg', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85'],
  ['inter.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf'],
  ['manrope.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/Manrope%5Bwght%5D.ttf'],
  ['vazirmatn.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/vazirmatn/Vazirmatn%5Bwght%5D.ttf'],
  ['inter-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt'],
  ['manrope-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt'],
  ['vazirmatn-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/vazirmatn/OFL.txt'],
];
const results = await Promise.allSettled(assets.map(async ([name, url]) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  await writeFile(path.join(here, 'assets', name), bytes);
  return { name, bytes: bytes.length, source: url };
}));
await writeFile(path.join(here, 'assets', 'sources.json'), JSON.stringify(results, null, 2));
for (const result of results) console.log(result.status === 'fulfilled' ? `${result.value.name}: ${result.value.bytes} bytes` : result.reason.message);
if (results.some(result => result.status === 'rejected')) process.exitCode = 1;
