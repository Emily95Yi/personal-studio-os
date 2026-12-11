async page => {
  const shift=async(p,direction)=>{
    const ids=['01','02','03','03-reflection','04','04-1','04-2','05','06','collection'],id=await p.evaluate(()=>document.querySelector('[data-yp-page]')?.dataset.ypPage??document.querySelector('[data-yp-step]')?.dataset.ypStep??'collection'),next=ids[ids.indexOf(id)+direction];
    if(!next)throw new Error('No adjacent participant section');
    await p.locator('main').focus();await p.evaluate(d=>scrollTo(0,d>0?document.documentElement.scrollHeight:0),direction);await p.waitForTimeout(240);await p.mouse.move(2,120);await p.mouse.wheel(0,direction*120);
    await p.locator(next==='collection'?'.yp-collection':`[data-yp-page="${next}"]`).waitFor();await p.waitForFunction(()=>!document.querySelector('.yp-shell')?.getAnimations().length);
  };

  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Run only in an isolated localhost preview.');
  const requests=[],checks=[],report=await page.evaluate(()=>JSON.parse(document.documentElement.dataset.hostQAReport||'null'));
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push({url:r.url(),method:r.method()});});
  const check=(ok,message)=>{if(!ok)throw new Error(message);checks.push(message);};
  await page.locator('[data-ye-writing-topic="3"]').click();
  await page.locator('[data-ye-action="settings"]').click();await page.locator('[data-ye-action="offline"]').click();
  await page.locator('[data-ye-offline]').filter({hasText:'体验资源已加载完成，可以离线使用'}).waitFor({timeout:50000});
  await page.locator('[data-ye-action="close-dialog"]').click();await page.unrouteAll({behavior:'wait'});
  await page.context().setOffline(true);
  try {
    await page.reload();await page.locator('[data-ye-host-page="writing"]').waitFor();
    check(await page.locator('[data-ye-writing-topic]').count()===5,'All five writing Topics restore offline');
    check(await page.locator('[data-ye-writing-topic="3"]').getAttribute('aria-selected')==='true','Selected writing Topic restores offline');
    const preferences=await page.evaluate(()=>JSON.parse(localStorage.getItem('yiqiyihui-host-position')).hostWritingSettings);check(preferences.enabled&&preferences.durationSeconds===35&&!('idleSeconds' in preferences),'Autoplay settings restore offline');
    check(await page.locator('[data-ye-writing-status]').innerText()==='自动轮播','New player module runs offline');
    await page.locator('[data-ye-host-menu]').hover();await page.locator('[data-ye-host-menu] [data-ye-step="wheel-define"]').click();
    check(await page.locator('[data-ye-host-dimension="0"]').inputValue()==='自己的节奏','Custom host dimension restores offline');
    await page.locator('[data-ye-host-menu]').hover();await page.locator('[data-ye-host-menu] [data-ye-step="welcome"]').click();
    const images=await page.evaluate(async()=>{const sources=['./year-end-welcome-title.png','./year-end-welcome-poster.png'];return Promise.all(sources.map(async src=>{const image=new Image();image.src=src;await image.decode();return image.naturalWidth>0;}));});
    check(images.every(Boolean)&&((await page.locator('main').innerText()).includes('在空白卡上写下自己的昵称')),'New title and poster images and nickname instruction restore offline');
  } finally { await page.context().setOffline(false); }
  const context=await page.context().browser().newContext({viewport:{width:390,height:844}}),other=await context.newPage();
  try {
    for(const mode of ['public','participant']) {
      const address=mode==='public'?'#/experience/year-end-2026':'#/workshop/year-end-2026/participant';
      await other.goto('http://127.0.0.1:4181/'+address);await other.locator('[data-ye-action="start"]').click();
      if(mode==='public')check(await other.locator('textarea,input[type="file"]').count()===0,'Public sensing remains introduction only');
      if(mode==='participant'){await shift(other,1);await shift(other,1);check(await other.locator('[data-ye-participant-dimension]').count()===6,'Participant keeps six independent custom dimensions');}
      else{await other.locator('[data-ye-step="03"]').click();check(await other.locator('[data-ye-dimension]').count()===6&&await other.locator('[data-ye-host-dimension]').count()===0,'Public keeps its existing personal wheel and record slots');}
    }
  } finally { await context.close(); }
  check(requests.every(r=>r.method==='GET'&&!r.url.includes('/api/')),'Host revision uses static resources without private API requests');
  await page.locator('[data-ye-host-menu]').hover();await page.locator('[data-ye-host-menu] [data-ye-step="writing"]').click();
  await page.evaluate(value=>document.documentElement.dataset.hostQAReport=JSON.stringify(value),{...report,additionalChecks:checks});
  return {checks,requests:requests.length};
}
