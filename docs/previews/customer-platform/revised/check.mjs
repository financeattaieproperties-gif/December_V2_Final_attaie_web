import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const evidence=path.join(here,'evidence');
await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const assert=(test,message)=>{if(!test)throw new Error(message);};
const results=[];
try{
  await page.goto('http://127.0.0.1:5318/revised/',{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  for(const variant of ['architectural','cinematic','editorial']){
    await page.selectOption('#direction-picker',variant);
    const root=page.locator(`[data-direction="${variant}"]`);
    await root.locator('.property-grid .property-card').first().waitFor();
    const carousel=root.locator('.project-stage');
    assert(await carousel.locator('.project-caption-title h3').innerText()==='Courtyard Residences',`${variant}: initial slide`);
    await carousel.getByRole('button',{name:'Next project',exact:true}).click();
    assert(await carousel.locator('.project-caption-title h3').innerText()==='City Residence',`${variant}: next project`);
    await carousel.getByRole('button',{name:'Previous project',exact:true}).click();
    await carousel.getByRole('button',{name:'Show Business Quarter',exact:true}).click();
    assert(await carousel.locator('.project-caption-title h3').innerText()==='Business Quarter',`${variant}: project selection`);
    await carousel.getByRole('button',{name:'Show Courtyard Residences',exact:true}).click();
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(evidence,`${variant}-desktop.png`),fullPage:true});
    await page.screenshot({path:path.join(evidence,`${variant}-desktop-first-view.png`)});
    await root.locator('.intent-tabs').getByRole('button',{name:'Rent',exact:true}).click();
    await root.getByRole('textbox',{name:'Location or keyword',exact:true}).fill('Shahr');
    await root.getByRole('combobox',{name:'Property type',exact:true}).selectOption('Apartment');
    await root.getByRole('button',{name:'Search properties',exact:true}).click();
    assert(await root.locator('.property-grid .property-card').count()===1,`${variant}: search results`);
    await root.getByRole('button',{name:'View all properties',exact:true}).click();
    assert(await root.locator('.property-grid .property-card').count()===3,`${variant}: reset results`);
    await root.locator('.property-grid .save-property').first().click();
    await root.getByRole('button',{name:'Saved properties',exact:true}).click();
    assert(await root.locator('.property-grid .property-card').count()===1,`${variant}: saved properties`);
    await root.getByRole('button',{name:'View all properties',exact:true}).click();
    await root.locator('.property-grid .property-photo').first().click();
    const dialog=root.getByRole('dialog');
    await dialog.waitFor();
    for(let i=0;i<5;i++)await page.keyboard.press('Tab');
    assert(await dialog.evaluate(el=>el.contains(document.activeElement)),`${variant}: dialog focus trap`);
    await dialog.getByRole('button',{name:'Contact seller',exact:true}).click();
    assert(await dialog.locator('.inquiry-form').isVisible(),`${variant}: inquiry form`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await carousel.getByRole('button',{name:'Explore project',exact:true}).click();
    await dialog.waitFor();
    assert(await dialog.locator('.project-preview-options').isVisible(),`${variant}: project detail`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    for(const language of ['en','fa']){
      if(language==='fa')await root.getByRole('button',{name:'دری',exact:true}).click();
      for(const width of [1440,1024,768,390,320]){
        await page.setViewportSize({width,height:1100});
        const sizes=await root.locator('.architectural-site').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
        assert(sizes.scroll<=sizes.client+1,`${variant}: ${language} overflow ${width} ${JSON.stringify(sizes)}`);
      }
      await page.setViewportSize({width:390,height:844});
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:path.join(evidence,`${variant}-mobile-${language}.png`),fullPage:true});
      await root.getByRole('button',{name:language==='en'?'Toggle menu':'باز و بسته کردن فهرست',exact:true}).click();
      assert(await root.locator('.public-nav').isVisible(),`${variant}: mobile menu ${language}`);
      await root.getByRole('button',{name:language==='en'?'Toggle menu':'باز و بسته کردن فهرست',exact:true}).click();
    }
    await root.getByRole('button',{name:'English',exact:true}).click();
    await page.setViewportSize({width:1440,height:1100});
    results.push({variant,result:'PASS',checks:['manual carousel next/previous/selection','query + deal + category search','saved properties','property details/inquiry form','project detail','native dialog focus/Escape','EN/Dari menu','320–1440 LTR/RTL overflow','reduced-motion rendering']});
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.selectOption('#direction-picker','architectural');
  const root=page.locator('[data-direction="architectural"]');
  await root.getByRole('button',{name:'Next project',exact:true}).click();
  await root.locator('.project-image img').last().waitFor();
  await page.waitForTimeout(600);
  assert(await root.locator('.project-image img').count()===1,'Normal-motion transition did not settle');
  assert(errors.length===0,errors.join('\n'));
  await writeFile(path.join(evidence,'checks.json'),JSON.stringify({results,normalMotion:'PASS',errors},null,2));
  console.log(JSON.stringify({result:'PASS',results,normalMotion:'PASS',errors}));
}finally{await browser.close();}
