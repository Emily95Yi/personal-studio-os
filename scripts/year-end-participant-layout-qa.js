async page => {
  const shift=async(p,direction)=>{
    const ids=['01','02','03','03-reflection','04','04-1','04-2','05','06','collection'],id=await p.evaluate(()=>document.querySelector('[data-yp-page]')?.dataset.ypPage??document.querySelector('[data-yp-step]')?.dataset.ypStep??'collection'),next=ids[ids.indexOf(id)+direction];
    if(!next)throw new Error('No adjacent participant section');
    await p.locator('main').focus();await p.evaluate(d=>scrollTo(0,d>0?document.documentElement.scrollHeight:0),direction);await p.waitForTimeout(240);await p.mouse.move(2,120);await p.mouse.wheel(0,direction*120);
    await p.locator(next==='collection'?'.yp-collection':`[data-yp-page="${next}"]`).waitFor();await p.waitForFunction(()=>!document.querySelector('.yp-shell')?.getAnimations().length);
  };

  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Isolated localhost only');
  await page.reload();await page.locator('.yp-shell').waitFor();
  const results=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  const measure=()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,headerBottom:document.querySelector('.yp-header').getBoundingClientRect().bottom,footer:document.querySelector('.yp-footer').getBoundingClientRect().top,inputs:[...document.querySelectorAll('main textarea,main input:not([type="file"])')].map(el=>({font:getComputedStyle(el).fontSize,bg:getComputedStyle(el).backgroundColor,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight})),outside:[...document.querySelectorAll('.yp-shell h1,.yp-shell h2,.yp-shell label,.yp-shell textarea,.yp-bottom-nav button')].filter(el=>getComputedStyle(el).visibility!=='hidden').filter(el=>{const r=el.getBoundingClientRect();return r.left<0||r.right>innerWidth+1;}).map(el=>el.textContent.slice(0,30))});
  await page.setViewportSize({width:375,height:667});await page.locator('[data-ye-root]').waitFor();
  if(await page.locator('[data-ye-action="start"]').count()){await page.screenshot({path:'deliverables/year-end-participant-memo/375-welcome.png',fullPage:true});await page.locator('[data-ye-action="start"]').click();await page.locator('[data-yp-step]').waitFor();}
  const settled=()=>page.waitForFunction(()=>!document.querySelector('.yp-shell')?.getAnimations().length);
  const current=()=>page.evaluate(()=>document.querySelector('[data-yp-page]')?.dataset.ypPage??document.querySelector('[data-yp-step]')?.dataset.ypStep??'collection');
  for(const [width,height] of [[375,667],[390,844],[393,852],[430,932]]){
    await page.setViewportSize({width,height});while(await current()!=='01'){await shift(page,-1);}
    for(const id of ['01','02','03','03-reflection','04','04-1','04-2','05','06','collection']){
      if(id==='collection')await page.locator('.yp-collection').waitFor();else await page.locator(`[data-yp-page="${id}"]`).waitFor();
      const value=await page.evaluate(measure);results.push({id,failed:value.scrollWidth>width||value.outside.length>0||value.inputs.some(input=>parseFloat(input.font)<16||input.bg!=='rgb(255, 255, 255)'),...value});
      await page.screenshot({path:`deliverables/year-end-participant-memo/${width}-${id}.png`,fullPage:true});
      if(id!=='collection'){await shift(page,1);}
    }
  }
  return {checked:results.length,problems:results.filter(r=>r.failed),results,errors};
}
