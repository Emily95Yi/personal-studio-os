async page => {
  const shift=async(p,direction)=>{
    const ids=['01','02','03','03-reflection','04','04-1','04-2','05','06','collection'],id=await p.evaluate(()=>document.querySelector('[data-yp-page]')?.dataset.ypPage??document.querySelector('[data-yp-step]')?.dataset.ypStep??'collection'),next=ids[ids.indexOf(id)+direction];
    if(!next)throw new Error('No adjacent participant section');
    await p.locator('main').focus();await p.evaluate(d=>scrollTo(0,d>0?document.documentElement.scrollHeight:0),direction);await p.waitForTimeout(240);await p.mouse.move(2,120);await p.mouse.wheel(0,direction*120);
    await p.locator(next==='collection'?'.yp-collection':`[data-yp-page="${next}"]`).waitFor();await p.waitForFunction(()=>!document.querySelector('.yp-shell')?.getAnimations().length);
  };

  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Isolated localhost only');
  const context=await page.context().browser().newContext(),test=await context.newPage();
  try {
    await test.goto('http://127.0.0.1:4181/#/workshop/year-end-2026/participant');await test.locator('.yp-shell').waitFor();
    const name='CUSTOM-'+('UnbrokenLongName'.repeat(40))+'-NAME-END';
    await test.evaluate(async name=>{const store=await import('./year-end-store.js'),draft=store.newDraft('participant');draft.started=true;draft.currentStepId='03';draft.participantDimensionNames[0]=name;draft.records['wheel-body']={memo:'长名称也可以自由编辑。',photoIds:[]};await store.saveDraft(draft);},name);
    await test.reload();await test.locator('[data-yp-step="03"]').waitFor();
    if(await test.locator('[data-ye-participant-dimension="0"]').inputValue()!==name)throw new Error('Long name must remain untruncated');
    for(let i=0;i<7;i++){await shift(test,1);}await test.locator('.yp-collection').waitFor();
    await test.locator('[data-ye-action="journal"]').click();await test.locator('.yp-journal').waitFor();
    const layouts=[];
    for(const [width,height] of [[375,667],[390,844],[393,852],[430,932]]){
      await test.setViewportSize({width,height});
      const value=await test.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,name:[...document.querySelectorAll('.yp-journal-record h3')].find(el=>el.textContent.startsWith('CUSTOM-'))?.textContent}));
      if(value.scrollWidth>width||value.name!==name)throw new Error('Long name overflows or is truncated: '+JSON.stringify(value));layouts.push({width,height,scrollWidth:value.scrollWidth});
    }
    const pdf=await test.evaluate(async name=>{
      const store=await import('./year-end-store.js'),view=await import('./year-end-view.js'),exporter=await import('./year-end-export.js');
      const calls=[],original=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(value,...args){calls.push(String(value));return original.call(this,value,...args);};
      try{const blob=await exporter.exportJournal(view.journalData(await store.loadDraft('participant')),new Map());const pdf=await PDFLib.PDFDocument.load(await blob.arrayBuffer());return {pages:pdf.getPageCount(),completeName:calls.join('').includes(name),bytes:blob.size};}finally{CanvasRenderingContext2D.prototype.fillText=original;}
    },name);
    if(!pdf.completeName)throw new Error('Detailed PDF must render the complete long name');
    return {checks:['Unbounded custom name survives save and reload','Four mobile previews wrap an unbroken name without horizontal overflow','Detailed PDF renders the complete long name'],layouts,pdf,errors:[]};
  } finally {await context.close();}
}
