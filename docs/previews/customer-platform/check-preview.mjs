import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(here, 'evidence');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.ATTAIE_PREVIEW_BROWSER_CHANNEL || 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const results = [];
const assert = (value, message) => { if (!value) throw new Error(message); };
try {
  await page.goto('http://127.0.0.1:5318', { waitUntil: 'networkidle' });
  for (const direction of ['Explore', 'Welcome', 'Marketplace']) {
    await page.selectOption('#variant-picker', direction);
    const root = page.locator(`[data-variant="${direction}"]`);
    await root.locator('.ap-property').first().waitFor();
    await page.screenshot({ path: path.join(output, `${direction.toLowerCase()}-desktop.png`), fullPage: true });
    assert(await root.locator('.ap-property').count() === 3, `${direction}: missing sample properties`);
    await root.getByRole('button', { name: 'Rent', exact: true }).click();
    assert(await root.locator('.ap-property').count() === 1, `${direction}: rent filter failed`);
    await root.getByRole('button', { name: 'All properties', exact: true }).click();
    await root.locator('.ap-save').first().click();
    await root.locator('.ap-header .ap-nav, .ap-sidebar .ap-nav').getByRole('button', {name:'Saved',exact:true}).click();
    assert(await root.locator('.ap-property').count() === 1, `${direction}: saved view failed`);
    await root.locator('.ap-header .ap-nav, .ap-sidebar .ap-nav').getByRole('button', {name:'Home',exact:true}).click();
    await root.getByRole('button', {name:'Open filters',exact:true}).click();
    await root.getByRole('combobox', {name:'Property type'}).selectOption('House');
    assert(await root.locator('.ap-property').count() === 1, `${direction}: category filter failed`);
    await root.getByRole('button', {name:'Clear filters',exact:true}).click();
    await root.getByRole('button', {name:'Open filters',exact:true}).click();
    await root.getByRole('textbox').fill('Taimani');
    assert(await root.locator('.ap-property').count() === 1, `${direction}: query failed`);
    await root.getByRole('textbox').fill('');
    await root.locator('.ap-photo-open').first().click();
    await root.getByRole('dialog').waitFor();
    await page.keyboard.press('Tab');
    assert(await root.getByRole('dialog').evaluate(el => el.contains(document.activeElement)), `${direction}: dialog Tab escaped`);
    await page.keyboard.press('Shift+Tab');
    assert(await root.getByRole('dialog').evaluate(el => el.contains(document.activeElement)), `${direction}: dialog Shift+Tab escaped`);
    await page.keyboard.press('Escape');
    await root.getByRole('dialog').waitFor({state:'hidden'});
    await root.getByRole('button', {name:'دری',exact:true}).click();
    assert(await root.locator('.customer-preview').getAttribute('dir') === 'rtl', `${direction}: RTL missing`);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({width,height:1080});
      const overflow = await root.locator('.customer-preview').evaluate(el => ({scroll:el.scrollWidth,width:el.clientWidth}));
      assert(overflow.scroll <= overflow.width + 1, `${direction}: RTL overflow at ${width}: ${JSON.stringify(overflow)}`);
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:path.join(output,`${direction.toLowerCase()}-mobile-rtl.png`),fullPage:true});
    await root.getByRole('button', {name:'English',exact:true}).click();
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({width,height:1080});
      const overflow=await root.locator('.customer-preview').evaluate(el => ({scroll:el.scrollWidth,width:el.clientWidth}));
      assert(overflow.scroll <= overflow.width+1,`${direction}: LTR overflow at ${width}: ${JSON.stringify(overflow)}`);
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:path.join(output,`${direction.toLowerCase()}-mobile.png`),fullPage:true});
    await page.setViewportSize({width:1440,height:1080});
    results.push({direction,result:'PASS',checks:['catalog','deal/category/query filters','save property','saved navigation','details dialog, trapped Tab/Shift+Tab and Escape','Dari RTL','LTR/RTL width 320/390/768/1024/1440','reduced-motion rendering']});
  }
  assert(errors.length===0,`Browser errors: ${errors.join('; ')}`);
  await writeFile(path.join(output,'checks.json'),JSON.stringify({results,errors},null,2));
  console.log(JSON.stringify({result:'PASS',results,errors}));
} finally { await browser.close(); }
