async page => {
  const context=await page.context().browser().newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const touch=await context.newPage();const checks=[];
  const assert=(ok,message)=>{if(!ok)throw new Error(message);checks.push(message);};
  try {
    await touch.goto('http://127.0.0.1:4181/#/experience/year-end-2026');await touch.locator('[data-ye-action="start"]').click();
    await touch.locator('[data-ye-step="04"]').click();
    for(let i=0;i<3;i++)await touch.locator(`[data-ye-action="scene-draw"][data-index="${i}"]`).click();
    const card=touch.locator('[data-ye-composed="2"]');await card.scrollIntoViewIfNeeded();const box=await card.boundingBox();const initial=await card.getAttribute('style');
    const cdp=await context.newCDPSession(touch),x=box.x+box.width/2,y=box.y+box.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-i*5,y:y-i*3,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await touch.locator('[data-ye-save]').filter({hasText:'已保存在本机'}).waitFor();
    const changed=await touch.locator('[data-ye-composed="2"]').getAttribute('style');assert(changed!==initial,'Real touch events move the composed card');
    await touch.reload();await touch.locator('[data-ye-composed="2"]').waitFor();assert(await touch.locator('[data-ye-composed="2"]').getAttribute('style')===changed,'Touch composition survives reload');
    await touch.setViewportSize({width:375,height:667});assert(await touch.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'375px touch layout has no horizontal overflow');
    await touch.emulateMedia({reducedMotion:'reduce'});await touch.locator('[data-ye-step="01"]').click();
    assert(await touch.locator('.ye-breath span').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).animationName==='none')),'Reduced-motion preference disables breathing animation');
    return {checks};
  } finally { await context.close(); }
}
