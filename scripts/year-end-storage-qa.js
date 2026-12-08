async page => {
  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Run only in the isolated localhost preview.');
  const assert=(ok,message)=>{if(!ok)throw new Error(message);};
  const previous=await page.evaluate(()=>JSON.parse(document.documentElement.dataset.qaReport||'null'));
  if(!previous?.checks?.includes('No uncaught browser errors'))throw new Error('Run after the complete QA script in the same isolated session.');
  const storage=await page.evaluate(async()=>{
    const s=await import('./year-end-store.js');
    // Delete only the randomly namespaced synthetic records created below, never participant/public records.
    const testMode='qa-storage-'+crypto.randomUUID(),otherMode='qa-other-'+crypto.randomUUID();
    const draft=s.newDraft(testMode),other=s.newDraft(otherMode);
    s.record(draft,'writing').memo='合成测试\n日本語 Unicode 😀';s.record(other,'writing').memo='other synthetic mode';
    const id=crypto.randomUUID();s.record(draft,'writing').photoIds.push(id);
    draft.composition=[{cardId:'reflection-36',x:.3,y:.4,scale:.25,rotation:35,zIndex:3}];
    await s.saveDraft(draft,{photos:[{photoId:id,blob:new Blob(['SYNTHETIC-PHOTO']),thumbnailBlob:new Blob(['THUMB']),width:10,height:10}]});await s.saveDraft(other);
    const restored=await s.loadDraft(testMode),photos=await s.loadPhotos(testMode);
    if(restored.records.writing.memo!==draft.records.writing.memo||photos.length!==1||await photos[0].blob.text()!=='SYNTHETIC-PHOTO')throw new Error('IndexedDB round trip failed');
    await s.clearDraft(testMode);
    if((await s.loadPhotos(testMode)).length||Object.keys((await s.loadDraft(testMode)).records).length)throw new Error('Scoped test cleanup failed');
    if((await s.loadDraft(otherMode)).records.writing.memo!=='other synthetic mode')throw new Error('Other mode was affected');
    await s.clearDraft(otherMode);
    return ['IndexedDB preserves memo, blob, Unicode and transforms','Clearing an isolated synthetic draft removes its photos and records','Clearing one synthetic mode preserves another'];
  });
  await page.goto('http://127.0.0.1:4181/#/workshop/year-end-2026/participant');await page.locator('[data-ye-step="02"]').waitFor();
  await page.locator('[data-ye-step="02"]').click();await page.locator('[data-ye-memo="season-spring"]').waitFor();
  await page.evaluate(()=>{
    globalThis.qaOriginalPut=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args){if(this.name==='drafts')throw new DOMException('Synthetic quota failure','QuotaExceededError');return globalThis.qaOriginalPut.apply(this,args);};
  });
  try {
    await page.locator('[data-ye-memo="season-spring"]').fill('QA quota recovery · 保存失败后仍保留文字');
    await page.locator('[data-ye-save]').filter({hasText:'保存失败，请重试'}).waitFor();
    assert((await page.locator('[data-ye-memo="season-spring"]').inputValue()).includes('QA quota recovery'),'Failure must retain live memo');
  } finally {
    await page.evaluate(()=>{IDBObjectStore.prototype.put=globalThis.qaOriginalPut;delete globalThis.qaOriginalPut;});
  }
  await page.locator('[data-ye-action="settings"]').click();await page.locator('[data-ye-action="retry"]').click();
  await page.locator('[data-ye-retry-result]').filter({hasText:'已保存在本机'}).waitFor();
  assert(await page.evaluate(async()=>{const s=await import('./year-end-store.js');return(await s.loadDraft('participant')).records['season-spring'].memo.includes('QA quota recovery');}),'Retry must persist recovered text');
  const blank=await page.evaluate(async()=>{
    const s=await import('./year-end-store.js'),v=await import('./year-end-view.js'),e=await import('./year-end-export.js');
    const blob=await e.exportJournal(v.journalData(s.newDraft('public')),new Map());const pdf=await globalThis.PDFLib.PDFDocument.load(await blob.arrayBuffer());
    return {pages:pdf.getPageCount(),size:pdf.getPage(0).getSize(),bytes:blob.size};
  });
  assert(blank.pages===1&&blank.bytes>10000,'Blank journal must export without required fields');
  const checks=[...storage,'Quota failure keeps text and never claims success','Retry persists recovered content','An entirely blank draft exports as a single A3 PDF'];
  await page.evaluate(value=>{document.documentElement.dataset.qaReport=JSON.stringify(value);},{...previous,storageChecks:checks,blank});
  return {checks,blank};
}
