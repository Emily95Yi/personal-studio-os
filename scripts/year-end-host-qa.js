async page => {
  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Run only in an isolated localhost preview.');
  const names=await page.evaluate(()=>{try{return JSON.parse(localStorage.getItem('yiqiyihui-host-position')||'null')?.hostDimensionNames||[];}catch{return [];}});
  if(names.some(Boolean))throw new Error('Use a fresh isolated browser session; existing custom labels were not modified.');
  const checks=[],metrics=[],errors=[];
  const check=(ok,message)=>{if(!ok)throw new Error(message);checks.push(message);};
  const body=()=>page.locator('main').innerText();
  const select=async id=>{await page.locator('[data-ye-host-menu]').hover();await page.locator(`[data-ye-step="${id}"]`).click();await page.locator(`[data-ye-host-page="${id}"]`).waitFor();};
  const idle=()=>page.locator('.ye-screen-main[aria-busy]').waitFor({state:'hidden'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:4181/**',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Content-Security-Policy':"default-src 'self'; img-src 'self' data: https:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'"}});});
  await page.reload();await page.locator('[data-ye-host-page]').waitFor();await page.setViewportSize({width:1440,height:900});
  await select('01');
  check((await body()).includes('树叶便签')&&(await body()).includes('诗歌卡')&&(await body()).includes('白板'),'Merged welcome and arrival instructions are preserved');
  check((await body()).includes('在空白卡上写下自己的昵称'),'Arrival asks participants to write their nickname on a blank card');
  check(await page.locator('.ye-screen-instructions li').count()===4&&await page.locator('.ye-screen-leaves,.ye-screen-rule').count()===0,'Four arrival instructions replace the old illustration and rule');
  check(await page.locator('.ye-screen-heading').evaluate(el=>getComputedStyle(el).borderBottomWidth)==='0px','Welcome heading has no divider');
  check(await page.locator('.ye-screen-welcome-title image').count()===1,'Welcome uses the supplied handwritten title image');
  const poster=await page.locator('.ye-screen-welcome-poster').boundingBox(),welcome=await page.locator('.ye-screen-page').boundingBox();
  check(poster.width/welcome.width>.3&&poster.width/welcome.width<.35,'Poster occupies about one third of the welcome page');
  check(await page.locator('.ye-screen-welcome-poster').evaluate(el=>getComputedStyle(el).maskImage.includes('linear-gradient')),'Welcome poster has feathered edges');
  check(await page.locator('.ye-screen-subtitle').evaluate(el=>el.innerText.split('\n').length)===3,'Welcome subtitle is split into three lines');
  check(await page.locator('.ye-screen-heading').evaluate(el=>{const t=el.querySelector('h1').getBoundingClientRect(),s=el.querySelector('.ye-screen-subtitle').getBoundingClientRect();return s.left>=t.right+16&&Math.abs(s.top+s.height/2-t.top-t.height/2)<2;}),'Three-line description sits to the right of the handwritten title');
  check(await page.locator('main ol,main .ye-screen-panel').count()===0,'Arrival uses bullets and open sections');
  check(await page.locator('[data-ye-action="next"],[data-ye-action="previous"],[data-ye-action="reveal"]').count()===0,'No paging buttons or hidden prompt controls');
  check((await page.locator('[data-ye-host-menu] summary').innerText())==='环节','Floating label says 环节');
  await page.locator('[data-ye-host-menu]').hover();check(await page.locator('[data-ye-host-menu]').evaluate(el=>el.open),'Hover opens floating sections');
  const menu=await page.locator('[data-ye-host-menu]').boundingBox(),flyout=await page.locator('[data-ye-host-menu] nav').boundingBox();
  check(menu.x>1440*.8&&menu.y<30&&flyout.y>=menu.y+menu.height&&flyout.x+flyout.width<=1440&&flyout.y+flyout.height<=900,'Upper-right menu opens downward inside the screen');
  await page.mouse.move(700,70);check(!await page.locator('[data-ye-host-menu]').evaluate(el=>el.open),'Moving away hides the menu');
  const qr=page.locator('[data-ye-action="qr"]');
  check(await qr.locator('svg').count()===1&&(await qr.innerText())===''&&await qr.evaluate(el=>getComputedStyle(el).borderWidth)==='0px','Participant entry is a borderless QR icon');
  await qr.click();await page.locator('.ye-qr svg').waitFor();
  check((await page.locator('.ye-wrap-url').innerText()).includes('#/workshop/year-end-2026/participant'),'QR icon opens the participant entry');
  await page.locator('[data-ye-action="close-dialog"]').click();
  check(await page.locator('#ye-welcome-navy').count()===1,'Handwritten title uses a navy color filter without replacing its brush strokes');
  const welcomePosition=await page.locator('.ye-screen-page-arrival').evaluate(el=>{const page=el.getBoundingClientRect(),copy=el.querySelector('.ye-screen-copy').getBoundingClientRect();return {inset:copy.x-page.x,lift:parseFloat(getComputedStyle(el).getPropertyValue('--ye-content-lift'))};});
  check(welcomePosition.inset>=25&&welcomePosition.lift>0,'Welcome copy has increased left space and is slightly raised');
  check(await page.locator('h1').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=44,'Main heading is larger');
  check(await page.locator('.ye-screen-subtitle').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=22,'Subtitle is larger');
  await page.waitForTimeout(250);await page.screenshot({path:'output/playwright/year-end-host-v8-welcome.png',fullPage:true});
  await select('02');
  const calm=await page.locator('.ye-screen-page-relax .ye-screen-instructions li').evaluateAll(nodes=>nodes.map(el=>({x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y})));
  check(calm.length===4&&calm.every((r,i)=>r.x===calm[0].x&&(!i||r.y>calm[i-1].y)),'Relaxation is a single vertical sequence');
  check((await body()).includes('轮流说出一件'),'Object-sharing instruction is preserved');
  await page.waitForTimeout(250);await page.screenshot({path:'output/playwright/year-end-host-v8-relax.png',fullPage:true});
  await select('03');
  const review=await body();check(review.indexOf('为四个季节各选一张')<review.indexOf('如果要向一个很久没见的朋友'),'Season instructions precede questions');
  const rows=await page.locator('.ye-screen-season-questions>li').evaluateAll(nodes=>nodes.map(el=>({x:el.getBoundingClientRect().x,top:el.getBoundingClientRect().top})));
  check(rows.length===5&&rows.every((r,i)=>r.x===rows[0].x&&(!i||r.top>rows[i-1].top)),'Season questions form one vertical list');
  check(await page.locator('.ye-screen-rule').count()===0&&await page.locator('.ye-screen-heading').evaluate(el=>getComputedStyle(el).borderBottomWidth)==='0px','Season dividers are removed');
  check(!review.includes('回想2026年的这一季'),'Season repeated main question is removed');
  const seasonText=await page.locator('.ye-screen-copy').boundingBox(),seasonArt=await page.locator('[data-ye-illustration="seasons"]').boundingBox();
  check(seasonArt.x>seasonText.x+seasonText.width&&seasonArt.width>=400,'Larger four-season illustration sits on the right');
  const seasonHeading=await page.locator('.ye-screen-heading').boundingBox();
  check(seasonHeading.x+seasonHeading.width<seasonArt.x&&seasonArt.y<seasonHeading.y+seasonHeading.height,'Season illustration spans the heading divider without being cut');
  check(await page.locator('.ye-screen-season-questions>li').evaluateAll(nodes=>nodes.length===5&&nodes.every(el=>getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)')),'Five long season questions have colored backgrounds');
  await page.waitForTimeout(250);await page.screenshot({path:'output/playwright/year-end-host-v8-seasons.png',fullPage:true});
  await select('03-wheel');
  const top=await page.locator('.ye-screen-copy').boundingBox(),reflection=await page.locator('.ye-screen-wheel-reflection').boundingBox(),circle=await page.locator('.ye-screen-wheel').boundingBox(),wheelHeading=await page.locator('.ye-screen-heading').boundingBox();
  check(reflection.y>=top.y+top.height&&reflection.width>top.width,'Wheel reflection occupies the full second row');
  check(circle.width>=400&&circle.y<wheelHeading.y+wheelHeading.height&&wheelHeading.x+wheelHeading.width<circle.x,'Larger wheel spans the title and body without a divider across it');
  check(!((await body()).includes('当这张图卡出现在这个生活维度中')),'Wheel repeated main question is removed');
  check(await page.locator('[data-ye-host-dimension]').evaluateAll(nodes=>nodes.length===6&&nodes.every(n=>!n.value&&!n.required&&getComputedStyle(n).borderBottomWidth==='0px')),'Six optional blank dimensions have no horizontal input lines');
  check(await page.locator('.ye-screen-wheel-visual').evaluate(el=>getComputedStyle(el).backgroundColor)==='rgba(0, 0, 0, 0)','Wheel visual has no colored panel background');
  check((await body()).includes('随机抽取2–4张')&&(await body()).includes('每人3分钟'),'Wheel action and sharing requirements remain intact');
  check(await page.locator('.ye-screen-wheel-questions>li').evaluateAll(nodes=>nodes.length===3&&nodes.every(el=>getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)')),'Three lower wheel questions have colored backgrounds');
  const wheelRows=await page.locator('.ye-screen-wheel-questions>li').evaluateAll(nodes=>nodes.map(el=>({x:el.getBoundingClientRect().x,top:el.getBoundingClientRect().top})));
  check(wheelRows.every((r,i)=>r.x===wheelRows[0].x&&(!i||r.top>wheelRows[i-1].top)),'Wheel reflection questions form one vertical list');
  await page.waitForTimeout(250);await page.screenshot({path:'output/playwright/year-end-host-v8-wheel.png',fullPage:true});
  await page.locator('[data-ye-host-dimension="0"]').fill('自己的节奏');await page.reload();await page.locator('[data-ye-host-dimension="0"]').waitFor();
  check(await page.locator('[data-ye-host-dimension="0"]').inputValue()==='自己的节奏','Custom dimension survives reload');
  for(const [id,other] of [['04','再从桌上随机抽取一张'],['04-new','选择刚才让你印象深刻的1–2张']]) {
    await select(id);
    check(await page.locator('.ye-screen-imagine').count()===1&&await page.locator('.ye-screen-subtitle').count()===0&&!(await body()).includes(other),`${id} shows its own exploration part without a subtitle`);
    check(await page.locator('.ye-screen-action-lines>p').count()===(id==='04'?2:3),`${id} action is separated into two or three lines`);
    const spacing=await page.locator('.ye-screen-action-lines').evaluate(el=>({gap:parseFloat(getComputedStyle(el).marginBottom),font:parseFloat(getComputedStyle(el).fontSize),lines:[...el.children].map(n=>({height:n.getBoundingClientRect().height,lineHeight:parseFloat(getComputedStyle(n).lineHeight)}))}));
    check(spacing.gap>=28&&spacing.font>=24&&spacing.lines.every(r=>r.height<=r.lineHeight+1),`${id} actions have larger text and space before the questions`);
    const alignment=await page.locator('.ye-screen-imagine .ye-screen-prompt,.ye-screen-imagine .ye-screen-questions').evaluateAll(nodes=>nodes.map(el=>({left:el.getBoundingClientRect().left+parseFloat(getComputedStyle(el).paddingLeft),align:getComputedStyle(el).textAlign})));
    check(alignment.every(r=>r.align==='left')&&Math.abs(alignment[0].left-alignment[1].left)<2,`${id} main and optional question text align left`);
    const part=await page.locator('.ye-screen-imagine').boundingBox();
    const cards=await page.locator('[data-ye-illustration="cards"]').boundingBox(),heading=await page.locator('.ye-screen-heading').boundingBox();
    check(cards.x>part.x+part.width&&cards.y<heading.y+heading.height&&heading.x+heading.width<cards.x,`${id} card illustration spans the title and body without a divider across it`);
    if(id==='04-new')check((await body()).includes('不代表答案')&&(await body()).includes('没有固定牌义'),'Purpose of random drawing remains visible');
    await page.waitForTimeout(250);await page.screenshot({path:`output/playwright/year-end-host-v8-imagine-${id}.png`,fullPage:true});
  }
  await select('05');
  check(await page.locator('.ye-screen-writing-topic').count()===5&&await page.locator('.ye-screen-writing-topic li').count()===17,'All five topics and seventeen questions remain visible');
  check(await page.locator('[data-ye-illustration="envelope"]').count()===0,'Writing envelope illustration is removed');
  const topicColors=await page.locator('.ye-screen-writing-topic').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundColor));
  check(new Set(topicColors).size===5&&topicColors.every(color=>color!=='rgba(0, 0, 0, 0)'),'Five writing topics have distinct colored backgrounds');
  for(const size of [{width:1440,height:900},{width:1280,height:720},{width:1920,height:1080}]) {
    await page.setViewportSize(size);
    const result=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,
      questions:[...document.querySelectorAll('.ye-screen-writing-topic li')].every(el=>el.getBoundingClientRect().bottom<=innerHeight+1&&el.getBoundingClientRect().top>=0),
      centerDifference:Math.abs((()=>{const a=document.querySelector('.ye-screen-writing-area').getBoundingClientRect(),l=document.querySelector('.ye-screen-writing-layout').getBoundingClientRect();return a.y+a.height/2-l.y-l.height/2;})()),
      fontSize:getComputedStyle(document.querySelector('.ye-screen-writing-topic ul')).fontSize}));
    metrics.push(result);await page.evaluate(value=>document.documentElement.dataset.hostQAMetrics=JSON.stringify(value),metrics);
    await page.waitForTimeout(250);await page.screenshot({path:`output/playwright/year-end-host-v8-writing-${size.width}.png`,fullPage:true});
    check(result.scrollHeight<=size.height&&result.scrollWidth<=size.width&&result.questions,`All writing questions fit ${size.width}×${size.height}`);
    check(result.centerDifference<2,`Writing question area is vertically centered at ${size.width}px`);
  }
  await page.setViewportSize({width:1440,height:900});await select('07');
  check(await page.locator('.ye-screen-body>section').count()===1&&await page.locator('.ye-screen-final').evaluate(el=>getComputedStyle(el).backgroundColor)==='rgba(0, 0, 0, 0)','Single closing question has one open section without a color block');
  await page.waitForTimeout(250);await page.screenshot({path:'output/playwright/year-end-host-v8-closing.png',fullPage:true});
  for(const size of [{width:1440,height:900},{width:1280,height:720},{width:1920,height:1080}]) {
   await page.setViewportSize(size);
   for(const id of ['01','02','03','03-wheel','04','04-new','05','06','07']) {
    await select(id);
    const position=await page.evaluate(()=>{const main=document.querySelector('.ye-screen-main').getBoundingClientRect(),page=document.querySelector('.ye-screen-page').getBoundingClientRect();const lift=parseFloat(getComputedStyle(document.querySelector('.ye-screen-page')).getPropertyValue('--ye-content-lift'))||0;return {difference:Math.abs(page.top+page.height/2-main.top-main.height/2+lift),scrollHeight:document.documentElement.scrollHeight,height:innerHeight,top:page.top,headerBottom:document.querySelector('.ye-screen-header').getBoundingClientRect().bottom};});
    check(position.difference<2&&position.scrollHeight<=position.height&&position.top>=position.headerBottom-1,`${id} complete content fits its intended vertical position at ${size.width}×${size.height}`);
   }
  }
  await page.setViewportSize({width:1440,height:900});
  await select('04');await page.mouse.move(650,350);await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.locator('[data-ye-host-page="04-new"]').waitFor();await idle();check(true,'Wheel moves between the two image exploration pages');
  await select('01');await page.mouse.move(650,350);await page.waitForTimeout(280);
  await page.mouse.wheel(0,120);await page.locator('.ye-screen-main[aria-busy]').waitFor();await page.waitForTimeout(80);
  check(await page.locator('.ye-screen-main').evaluate(el=>parseFloat(getComputedStyle(el).opacity))<1,'Wheel navigation visibly fades out');
  await page.locator('[data-ye-host-page="02"]').waitFor();await idle();check(true,'Wheel enters the next section and completes fade-in');
  await page.waitForTimeout(280);for(let i=0;i<14;i++){await page.mouse.wheel(0,110);await page.waitForTimeout(15);}await idle();await page.waitForTimeout(300);
  check(await page.locator('[data-ye-host-page="03"]').count()===1,'Wheel momentum advances only one section');
  await page.waitForTimeout(280);await page.mouse.wheel(0,-120);await page.locator('[data-ye-host-page="02"]').waitFor();await idle();check(true,'Upward wheel can return to the preceding section');
  await page.emulateMedia({reducedMotion:'reduce'});await select('01');await page.mouse.move(650,350);await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.locator('[data-ye-host-page="02"]').waitFor();
  check(await page.locator('.ye-screen-main').evaluate(el=>el.getAnimations().length)===0,'Reduced-motion preference skips the fade animation');await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1280,height:400});await select('04-new');await page.mouse.move(650,380);
  check(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),'Small-height view exposes long content for scrolling');
  await page.mouse.wheel(0,160);await page.waitForTimeout(100);check(await page.locator('[data-ye-host-page="04-new"]').count()===1&&await page.evaluate(()=>scrollY>0),'Long content scrolls before switching sections');
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.locator('[data-ye-host-page="05"]').waitFor();await idle();check(true,'Fresh wheel gesture at the bottom enters the next section');
  await page.setViewportSize({width:1440,height:900});await select('07');await page.mouse.move(650,350);await page.waitForTimeout(280);await page.mouse.wheel(0,120);await page.waitForTimeout(300);
  check(await page.locator('[data-ye-host-page="07"]').count()===1,'Wheel does not wrap past the last section');
  check(errors.length===0,'No uncaught browser errors under production CSP');
  await select('05');await page.evaluate(report=>document.documentElement.dataset.hostQAReport=JSON.stringify(report),{checks,metrics,errors});
  return {checks,metrics,errors};
}
