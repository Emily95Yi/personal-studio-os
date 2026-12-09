async page => {
  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Localhost only');
  if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
  const ids=['welcome','sense','draw','seasons','wheel-open','wheel-review','wheel-focus','imagine-first','imagine-new','imagine-compose','writing-start','writing-0','writing-1','writing-2','writing-3','writing-4','writing-all','future','poem','closing','journal'];
  const results=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.reload();await page.locator('[data-ye-host-menu]').waitFor();
  for(const size of [{width:1920,height:1080},{width:1280,height:720},{width:1366,height:768},{width:1024,height:768}]){
    await page.setViewportSize(size);
    for(const id of ids){
      await page.locator('[data-ye-host-menu]').hover();await page.locator(`[data-ye-host-menu] [data-ye-step="${id}"]`).click();await page.locator(`[data-ye-host-page="${id}"]`).waitFor();
      const r=await page.evaluate(()=>{const p=document.querySelector('.ye-screen-page').getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,pageTop:p.top,pageBottom:p.bottom,core:document.querySelector('.ye-screen-core')?.getBoundingClientRect().bottom,heading:document.querySelector('.ye-screen-heading h1')?.textContent,unfitted:[...document.querySelectorAll('main p,main li,main h1,main h2,main button,main input')].filter(el=>{const r=el.getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<0;}).map(el=>el.textContent.slice(0,24))};});
      const failed=r.scrollWidth>size.width||r.scrollHeight>size.height||r.pageTop<0||r.unfitted.length>0;
      results.push({id,failed,...r});
      if(failed||(size.width===1920&&['sense','seasons','wheel-open','imagine-compose','writing-start','writing-3','future','closing'].includes(id))){await page.waitForTimeout(250);await page.screenshot({path:`output/playwright/year-end-presentation-${size.width}-${id}.png`,fullPage:true});}
    }
  }
  const checks=[];const check=(ok,label)=>{if(!ok)throw new Error(label);checks.push(label);};
  check(results.every(r=>!r.failed),'All 21 pages fit all four required screen sizes');
  const select=async id=>{await page.locator('[data-ye-host-menu]').hover();await page.locator(`[data-ye-host-menu] [data-ye-step="${id}"]`).click();await page.locator(`[data-ye-host-page="${id}"]`).waitFor();};
  await page.setViewportSize({width:1920,height:1080});await select('sense');
  check(await page.locator('.ye-screen-progress button').count()===7,'Seven numbered sections remain separate from welcome and journal');
  check(await page.locator('.ye-screen-position').innerText()==='01 / 07','Header identifies the current main section');
  await page.keyboard.press('ArrowRight');await page.locator('[data-ye-host-page="draw"]').waitFor();
  await page.locator('main').focus();await page.keyboard.press('Space');await page.locator('[data-ye-host-page="seasons"]').waitFor();
  await page.keyboard.press('ArrowLeft');await page.locator('[data-ye-host-page="draw"]').waitFor();check(true,'Arrow keys and Space navigate between substages');
  for(const [id,count] of [['imagine-first',1],['imagine-new',2],['imagine-compose',3]]){await select(id);check(await page.locator(`[data-ye-card-count="${count}"] rect`).count()===count,`${id} uses ${count} abstract cards`);check(await page.locator('main img[src*="year-end-card"],main img[src*="year-end-thumb"]').count()===0,'Imagination does not show actual deck images');}
  await select('writing-start');let questionCount=0;
  for(const i of [3,1,4,0,2]){await page.locator(`.ye-screen-writing-nav [data-ye-step="writing-${i}"]`).click();await page.locator(`[data-ye-host-page="writing-${i}"]`).waitFor();questionCount+=await page.locator('.ye-screen-questions>li').count();check((await page.locator('.ye-screen-hint').innerText()).includes('不必跟随屏幕切换'),`Writing direction ${i} retains the open reminder`);}
  check(questionCount===17,'All seventeen writing questions remain in the five independent directions');
  await page.locator('.ye-screen-writing-nav [data-ye-step="writing-start"]').click();await page.locator('[data-ye-host-page="writing-start"]').waitFor();
  await page.locator('.ye-screen-writing-nav [data-ye-step="writing-all"]').click();await page.locator('.ye-screen-writing-overview [data-ye-step="writing-4"]').click();await page.locator('[data-ye-host-page="writing-4"]').waitFor();
  await page.waitForTimeout(1000);check(await page.locator('[data-ye-host-page="writing-4"]').count()===1,'Writing supports arbitrary jumps and never advances on a timer');
  await select('future');const widths=await page.locator('.ye-screen-future-directions>section').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));check(widths.length===3&&Math.max(...widths)-Math.min(...widths)<1,'Future has three equal parallel areas');
  await select('wheel-open');check(await page.locator('[data-ye-host-dimension]').count()===6,'Wheel has six optional custom dimensions');
  check(!(await page.locator('main').innerText()).includes('身体与休息'),'Fixed dimension examples stay out of the projection');
  await page.locator('[data-ye-host-dimension="0"]').fill('自己的节奏');await page.keyboard.press('ArrowRight');check(await page.locator('[data-ye-host-page="wheel-open"]').count()===1,'Editing a dimension does not switch slides');
  await page.reload();await page.locator('[data-ye-host-page="wheel-open"]').waitFor();check(await page.locator('[data-ye-host-dimension="0"]').inputValue()==='自己的节奏','Custom dimensions and current stage survive reload');
  await page.locator('[data-ye-action="settings"]').click();await page.locator('[data-ye-action="host-notes"]').click();
  check((await page.locator('dialog[data-host-notes]').innerText()).includes('身体与休息'),'Backup prompts are available only in the deliberate notes panel');
  await page.evaluate(()=>document.documentElement.requestFullscreen());await page.waitForFunction(()=>!!document.fullscreenElement);
  await page.waitForFunction(()=>!document.querySelector('dialog[data-host-notes]')?.open);check(true,'Entering full screen closes host notes');
  await page.waitForTimeout(2250);check(await page.locator('.ye-screen-header-actions').evaluate(el=>getComputedStyle(el).opacity)==='0','Unrelated host controls hide in full screen');
  await page.mouse.move(500,100);await page.waitForTimeout(180);check(await page.locator('.ye-screen-header-actions').evaluate(el=>getComputedStyle(el).opacity)==='1','Mouse movement reveals host controls');
  await page.locator('[data-ye-action="settings"]').click();check(await page.locator('[data-ye-action="host-notes"]').isDisabled(),'Notes cannot open in full-screen projection');await page.locator('[data-ye-action="close-dialog"]').click();
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.fullscreenElement);check(await page.locator('[data-ye-host-page="wheel-open"]').count()===1,'Escape exits full screen without losing the current stage');
  await select('imagine-first');await page.mouse.move(700,400);await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.locator('.ye-screen-main[aria-busy]').waitFor();await page.waitForTimeout(70);check(await page.locator('.ye-screen-main').evaluate(el=>parseFloat(getComputedStyle(el).opacity))<1,'Wheel transition fades out');await page.locator('[data-ye-host-page="imagine-new"]').waitFor();await page.locator('.ye-screen-main[aria-busy]').waitFor({state:'hidden'});
  await page.emulateMedia({reducedMotion:'reduce'});await select('sense');await page.mouse.move(700,400);await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.locator('[data-ye-host-page="draw"]').waitFor();check(await page.locator('.ye-screen-main').evaluate(el=>el.getAnimations().length)===0,'Reduced motion skips transitions');await page.emulateMedia({reducedMotion:'no-preference'});
  await select('journal');check((await page.locator('main').innerText()).includes('导出我的 PDF')&&await page.locator('main [data-ye-action="export"]').count()===0,'Journal page guides the participant without exporting personal content from Host');
  check(errors.length===0,'No uncaught browser errors');await select('writing-start');
  const report={checked:results.length,checks,problems:results.filter(r=>r.failed),errors};await page.evaluate(report=>document.documentElement.dataset.hostQAReport=JSON.stringify(report),report);return report;
}
