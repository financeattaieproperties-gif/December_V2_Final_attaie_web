import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(here, 'compiled');
await mkdir(output, { recursive: true });
const css = '';
const variants = ['Explore', 'Welcome', 'Marketplace'].map((v,i) => `<section data-variant="${v}" aria-label="${v} landing page"${i ? ' hidden' : ''}><div id="attaie-${v.toLowerCase()}"></div></section>`).join('\n');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Attaie Properties — Landing page directions</title><style>body{margin:0;background:#f6f8fa;font-family:Arial,Helvetica,sans-serif}.review-bar{padding:16px 24px;background:#fff;border-bottom:1px solid #e4e8ee;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.review-bar h1{font-size:16px;margin:0;color:#171a1f}.review-bar p{font-size:12px;margin:4px 0 0;color:#545454}.review-bar select{font:inherit;padding:10px;border:1px solid #e4e8ee;border-radius:10px;background:white;color:#171a1f}.review-bar label{font-size:13px;color:#545454}.review-bar a{color:#186a9c;font-size:13px}section[hidden]{display:none!important}${css}</style></head><body><div class="review-bar"><div><h1>Attaie Properties · Android-to-web directions</h1><p>24-screen Android style preserved. Fictional sample listing details. No live account or backend actions.</p></div><label>Landing page <select id="variant-picker"><option>Explore</option><option>Welcome</option><option>Marketplace</option></select></label></div><div id="variant-gallery">${variants}</div><script src="./preview.js"></script><script>const picker=document.getElementById('variant-picker');function select(){document.querySelectorAll('[data-variant]').forEach(p=>p.hidden=p.dataset.variant!==picker.value);history.replaceState(null,'','#'+picker.value.toLowerCase())}const initial=location.hash.slice(1);const found=Array.from(picker.options).find(o=>o.value.toLowerCase()===initial);if(found)picker.value=found.value;picker.addEventListener('change',select);select();</script></body></html>`;
await writeFile(path.join(here, 'index.html'), html.replace('<title>', '<link rel="icon" href="data:,"><title>').replace('<script src="./preview.js"></script>', '<script type="module" src="./main.tsx"></script>'));
await build({ configFile: false, root: here, envDir: here, publicDir: false, base: './', plugins: [react()], build: { outDir: output, emptyOutDir: false }, logLevel: 'warn' });
console.log('Built isolated three-direction preview:', output);
