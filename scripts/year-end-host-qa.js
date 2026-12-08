async page => {
  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Run only in an isolated localhost preview.');
  const names=await page.evaluate(()=>{try{return JSON.parse(localStorage.getItem('yiqiyihui-host-position')||'null')?.hostDimensionNames||[];}catch{return [];}});
  if(names.some(Boolean))throw new Error('Use a fresh isolated browser session; existing custom labels were not modified.');
  const checks=[],metrics=[],errors=[];
  const check=(ok,message)=>{if(!ok)throw new Error(message);checks.push(message);};
  const body=()=>page.locator('main').innerText();
  const select=async id=>{await page.locator('[data-ye-host-menu]').hover();await page.locator(`[data-ye-step="${id}"]`).click();await page.locator(`[data-ye-host-page="${id}"]`).waitFor();};
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:4181/**',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Content-Security-Policy':"default-src 'self'; img-src 'self' data: https:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'"}});});
  await page.reload();await page.locator('[data-ye-host-page]').waitFor();await page.setViewportSize({width:1440,height:900});
  await select('01');
  check((await body()).includes('树叶便签')&&(await body()).includes('诗歌卡')&&(await body()).includes('白板'),'Merged welcome, poetry, leaf drawing and expectations are visible together');
  check(!(await page.locator('body').innerText()).includes('主持人投屏'),'Projection badge is removed');
  check(await page.locator('[data-ye-action="next"],[data-ye-action="previous"],[data-ye-action="reveal"]').count()===0,'No slide paging or prompt reveal controls');
  check(!await page.locator('[data-ye-host-menu]').evaluate(el=>el.open),'Menu is closed after selection');
  await page.locator('[data-ye-host-menu]').hover();check(await page.locator('[data-ye-host-menu]').evaluate(el=>el.open),'Hover opens floating menu');
  const menuBox=await page.locator('[data-ye-host-menu]').boundingBox();
  check(menuBox.y+menuBox.height/2>900*.6,'Menu trigger sits in the lower left area');
  const flyout=await page.locator('[data-ye-host-menu] nav').boundingBox();check(flyout.y>=0&&flyout.y+flyout.height<=900,'Menu expands upward within the viewport');
  await page.mouse.move(700,70);check(!await page.locator('[data-ye-host-menu]').evaluate(el=>el.open),'Moving away hides menu');
  await page.screenshot({path:'output/playwright/year-end-host-v3-welcome.png',fullPage:true});
  await select('02');check(await page.locator('.ye-screen-relax>p').count()===4&&(await body()).includes('轮流说出一件'),'All relaxation guidance and object sharing are visible');
  await select('03');const review=await body();
  check(review.indexOf('为四个季节各选一张')<review.indexOf('回想2026年的这一季'),'Participant instructions precede reflection questions');
  check(await page.locator('.ye-season-art').count()===0,'Season title slides are removed');
  check(await page.locator('[data-ye-host-dimension]').count()===0,'Season memories occupy their own page');
  check(await page.locator('.ye-screen-season-questions>.ye-screen-panel').count()===5,'Season questions use five writing-style color panels');
  await page.screenshot({path:'output/playwright/year-end-host-v3-seasons.png',fullPage:true});
  await select('03-wheel');const wheel=await body();
  check(!wheel.includes('回想2026年的这一季'),'Life wheel occupies a separate page');
  check(await page.locator('[data-ye-host-dimension]').count()===6,'Wheel has six custom positions');
  check(await page.locator('[data-ye-host-dimension]').evaluateAll(nodes=>nodes.every(n=>n.value===''&&!n.required&&!n.placeholder)),'All six dimensions start blank and are optional');
  check(!/身体与休息|工作与学习|关系与连接|日常生活|兴趣与探索|内在感受/.test(wheel),'Host has no predefined life dimensions');
  check(wheel.includes('随机抽取2–4张')&&wheel.includes('每人3分钟')&&wheel.includes('先不展开故事'),'Wheel instructions include 2–4 draws and limited descriptive sharing');
  await page.screenshot({path:'output/playwright/year-end-host-v3-wheel.png',fullPage:true});
  await page.locator('[data-ye-host-dimension="0"]').fill('自己的节奏');await page.reload();await page.locator('[data-ye-host-dimension="0"]').waitFor();
  check(await page.locator('[data-ye-host-dimension="0"]').inputValue()==='自己的节奏','Custom dimension persists after reload');
  check((await page.locator('[data-ye-host-dimension]').evaluateAll(nodes=>nodes.filter(n=>n.value==='').length))===5,'Other dimensions may remain blank');
  await select('04');const image=await body();
  check(await page.locator('.ye-screen-imagine>section').count()===2,'Image exploration has two visible parts');
  check(image.indexOf('印象深刻的1–2张')<image.indexOf('再从桌上随机抽取一张'),'Chosen cards are described before introducing random cards');
  check(image.includes('暂时离开惯常的思路')&&image.includes('不代表答案')&&image.includes('没有固定牌义'),'Random drawing has an explicit purpose without fixed meanings');
  check(await page.locator('main details').count()===0,'All image questions are expanded');
  await page.screenshot({path:'output/playwright/year-end-host-v3-imagine.png',fullPage:true});
  await select('05');
  for(const size of [{width:1440,height:900},{width:1280,height:720},{width:1920,height:1080}]) {
    await page.setViewportSize(size);
    const result=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,
      topics:[...document.querySelectorAll('.ye-screen-writing-topic')].map(el=>({text:el.querySelector('h2').textContent,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom})),
      questions:[...document.querySelectorAll('.ye-screen-writing-topic li')].every(el=>el.getBoundingClientRect().bottom<=innerHeight+1&&el.getBoundingClientRect().top>=0),
      fontSize:getComputedStyle(document.querySelector('.ye-screen-writing-topic ol')).fontSize}));
    metrics.push(result);
    check(result.scrollHeight<=size.height&&result.scrollWidth<=size.width&&result.questions,`All 17 writing questions fit ${size.width}×${size.height} without scrolling`);
    await page.screenshot({path:`output/playwright/year-end-host-v3-writing-${size.width}.png`,fullPage:true});
  }
  check(await page.locator('.ye-screen-writing-topic').count()===5&&await page.locator('.ye-screen-writing-topic li').count()===17,'Five distinct topics preserve all original writing questions');
  check(await page.locator('.ye-screen-writing-note').evaluate(el=>el.getBoundingClientRect().top<document.querySelector('.ye-screen-writing-groups').getBoundingClientRect().top),'Writing guidance is above the topic groups');
  check(!(await page.locator('body').innerText()).includes('主持人备用追问'),'Host-only follow-ups are removed');
  check(errors.length===0,'No uncaught browser errors under production CSP');
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(report=>document.documentElement.dataset.hostQAReport=JSON.stringify(report),{checks,metrics,errors});
  return {checks,metrics,errors};
}
