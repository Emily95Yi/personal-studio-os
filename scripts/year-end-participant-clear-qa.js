async page => {
  if(new URL(page.url()).origin!=='http://127.0.0.1:4181')throw new Error('Synthetic localhost session only.');
  await page.goto('http://127.0.0.1:4181/#/workshop/year-end-2026/participant');await page.locator('.yp-collection').waitFor();
  const before=await page.evaluate(async()=>{const store=await import('./year-end-store.js');return {participant:await store.loadDraft('participant'),photos:(await store.loadPhotos('participant')).length,publicDraft:await store.loadDraft('public')};});
  if(!before.participant.records.writing?.memo?.includes('END-PARTICIPANT-LONG-MEMO')||before.photos!==12)throw new Error('Synthetic fixture marker not found. Nothing was cleared.');
  // Only this explicitly guarded synthetic fixture auto-confirms its local deletion.
  await page.locator('[data-ye-action="journal"]').click();await page.locator('.yp-journal').waitFor();await page.evaluate(()=>{window.confirm=()=>true;});await page.locator('[data-ye-action="clear-all"]').click();await page.locator('[data-ye-action="start"]').waitFor();
  const after=await page.evaluate(async()=>{const store=await import('./year-end-store.js');return {participant:await store.loadDraft('participant'),photos:(await store.loadPhotos('participant')).length,publicDraft:await store.loadDraft('public'),pdfReference:!!globalThis.__yearEndPdf};});
  if(Object.keys(after.participant.records).length||after.photos||after.participant.participantDimensionNames.some(Boolean))throw new Error('Participant data was not fully cleared');
  if(JSON.stringify(before.publicDraft)!==JSON.stringify(after.publicDraft))throw new Error('Public draft must remain independent');
  if(after.pdfReference)throw new Error('In-memory export reference must be released');
  return {checks:['Manual clear removes all nineteen Memos, names and twelve local photos','Public draft remains unchanged','Cleared page retains no in-memory PDF reference'],errors:[]};
}
