import { arrangePhotos } from '../site/year-end-export.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newDraft, migrateDraft, record } from '../site/year-end-store.js';
import { participantSections, participantSteps, gallerySlot, participantPreviewEntry, participantMoveTarget } from '../site/year-end-participant-config.js';
import { participantJournalData, participantLegacyRecords, removeParticipantPhoto } from '../site/year-end-participant-model.js';
import { stepView, shell, collectionView, journalData, journalView, welcome } from '../site/year-end-view.js';
import { participantGestureAtEdge } from '../site/year-end-participant-navigation.js';
import { hostGroups } from '../site/year-end-host-config.js';
import { dimensions, hostSteps, availableSteps } from '../site/year-end-config.js';
const rec=(memo='',photoIds=[])=>({memo,photoIds});
const legacy=records=>({key:'legacy',mode:'participant',schemaVersion:1,currentStepId:'07',started:true,records,selectedCards:{},drawnCards:{},composition:[],extra:{keep:'原样'}});

test('swipe through writing, paper prompts and a shared recap',()=>{
 const draft=newDraft('participant');
 for(const [key,slot] of [['02','year-review'],['03','story-memo'],['04','wheel-overall'],['05',null]]){
   assert.equal(participantMoveTarget(draft,1).key,key);
   draft.started=true;draft.currentStepId=key;
   const html=stepView(draft,'participant',{});
   assert.deepEqual([...html.matchAll(/data-ye-memo="([^"]+)"/g)].map(m=>m[1]),key==='05'?Array.from({length:5},(_,i)=>'echo-'+i):slot?[slot]:[]);
   assert.ok(shell(draft,'participant',html,{view:'step'}).includes(hostGroups.find(g=>g.id===key).title));
   assert.match(html,/yp-guidance/);assert.doesNotMatch(html,/data-ye-import|blessing/);
   assert.doesNotMatch(shell(draft,'participant',html,{view:'step'}),/整理照片/);
   if (key === '02') {
     assert.equal((html.match(/class="yp-words"/g)||[]).length,5);
     assert.equal((html.match(/data-yp-word /g)||[]).length,25);
     assert.doesNotMatch(html,/回想2026年，|一位很久没见的|有没有什么是你第一次尝试的/);
     draft.reviewWords = ['选择'];
     const restored = stepView(migrateDraft(draft, 'participant'), 'participant', {});
     assert.match(restored,/aria-pressed="true">选择</);
     assert.doesNotMatch(restored,/aria-pressed="true">勇气</);
   }
   if(key==='04')assert.doesNotMatch(html,/逐一看看|颜色的深浅/);
   if(key==='05')assert.equal((html.match(/<details name="echo-direction">/g)||[]).length,5);
   const page=shell(draft,'participant',html,{view:'step'});
   assert.doesNotMatch(page,/上一页|下一页|>Memo |心之所向/);
   assert.match(page,/class="yp-arrow"/);
   assert.doesNotMatch(page,/yiqiyihui-web-logo|已保存/);
   assert.match(page,/data-ye-action="home"/);
   if(key==='03')assert.match(html,/你的感受是什么/);
 }
 assert.equal(participantMoveTarget(draft,1).key,'collection');
 draft.currentStepId='collection';
 assert.equal(participantMoveTarget(draft,-1).key,'05');
 assert.equal((collectionView(draft).match(/data-ye-import=/g)||[]).length,1);
 record(draft,'story-memo').memo='联想记录';
 record(draft,'echo-0').memo='第一方向';
 record(draft,'echo-4').memo='另一方向';
 const restored=migrateDraft(draft,'participant');
 for(const value of ['第一方向','另一方向','联想记录']){
   assert.ok(collectionView(restored).includes(value));
   assert.equal(journalData(restored).records.filter(r=>r.memo===value).length,1);
 }
 assert.ok(welcome('participant').includes('借助图卡、书写和分享，慢慢回望2026，<br>为新的一年留一点空间。'));
 assert.ok(welcome('participant').includes('活动时随手记下，<br>结束后生成属于你的年末梳理手帐。'));
 assert.doesNotMatch(welcome('participant'),/默认选中投屏|记得导出手帐|清理浏览器数据/);
 assert.equal(journalData(draft).records.filter(r=>r.memo==='联想记录').length,1);
});
test('old fixed dimensions and original Unicode records migrate additively and idempotently',()=>{
 const source=legacy(Object.fromEntries(dimensions.map((d,i)=>['wheel-'+d.id,rec('旧维度 '+i+'\n日本語 😀\n')])));source.records['wheel-body'].name='原来的自定义名称';const original=structuredClone(source);
 const migrated=migrateDraft(source,'participant');assert.deepEqual(source,original);assert.equal(migrated.currentStepId,'collection');assert.deepEqual(migrated.participantDimensionNames,['原来的自定义名称',...dimensions.slice(1).map(d=>d.title)]);assert.deepEqual(migrated.extra,source.extra);
 for(const d of dimensions)assert.equal(migrated.records['wheel-'+d.id].memo,source.records['wheel-'+d.id].memo);
 assert.deepEqual(migrateDraft(migrated,'participant'),migrated);assert.throws(()=>migrateDraft({...migrated,participantMemoVersion:99},'participant'),/较新版本/);
});
test('legacy photos aggregate by main section without dropping overflow or original references',()=>{
 const source=legacy({'season-spring':rec('春',['s1','s2']), 'season-summer':rec('夏',['s3']), 'seasons-overall':rec('补充',['s4']), 'wheel-body':rec('维度',['w1']), 'wheel-overall':rec('', ['w2','w3']), 'paper':rec('纸本',['paper']), 'arrival':rec('诗歌卡',['poem'])});
 const migrated=migrateDraft(source,'participant');assert.deepEqual(migrated.records['participant-photos-02'].photoIds,['s1','s2','s3','s4']);assert.deepEqual(migrated.records['participant-photos-03'].photoIds,['w1','w2','w3']);assert.deepEqual(migrated.records['season-spring'].photoIds,['s1','s2']);assert.deepEqual(migrated.records['participant-photos-06'].photoIds,['paper']);
 const html=collectionView(migrated);assert.equal((html.match(/data-wall-photo=/g)||[]).length,9);assert.doesNotMatch(html,/data-ye-import="participant-photos-02"/);assert.equal((html.match(/data-yp-section=/g)||[]).length,0);
 const exported=participantJournalData(migrated);for(const id of ['s1','s2','s3','s4','w1','w2','w3','paper','poem'])assert.equal(exported.records.flatMap(r=>r.photoIds).filter(p=>p===id).length,1);
});
test('old poem, closing and unrecognized content remain editable history and exportable',()=>{
 const migrated=migrateDraft(legacy({arrival:rec('入场诗句'),closing:rec('最后的感受'),paper:rec('整页补充'),unknown:rec('不丢失的未知记录')}),'participant');
 const history=participantLegacyRecords(migrated,'01');assert.deepEqual(history.map(r=>r.memo),['入场诗句','最后的感受']);const data=journalData(migrated);for(const text of ['入场诗句','最后的感受','整页补充','不丢失的未知记录'])assert.ok(data.records.some(record=>record.memo===text));
 assert.ok(!participantSteps.some(step=>step.id==='07'));assert.match(collectionView(migrated),/保留的旧记录/);
});
test('old separated writing and future text merge with original headings and line breaks once',()=>{
 const migrated=migrateDraft(legacy({writing:rec('原始\n正文\n'),'writing-0':{...rec('第一段\n\n结束'),title:'发生了什么'},'writing-1':rec('另一段'),'future-one':rec('未来原文')}),'participant');
 assert.ok(migrated.records.writing.memo.startsWith('原始\n正文\n\n\n发生了什么\n第一段\n\n结束'));assert.equal(migrated.records['writing-0'].memo,'第一段\n\n结束');assert.ok(migrated.records.future.memo.includes('未来原文'));assert.deepEqual(migrateDraft(migrated,'participant'),migrated);
 assert.equal(participantJournalData(migrated).records.filter(record=>record.memo.includes('第一段')).length,1);
});
test('collection and active pages read the same Memo and dimension-name fields without trimming',()=>{
 const draft=newDraft('participant');record(draft,'year-review').memo='春天\n\n保留最后空行\n';draft.participantDimensionNames[0]='可以清空的名称';record(draft,'wheel-body').memo='多张实体图卡的记录';
 draft.currentStepId='02';assert.ok(stepView(draft,'participant',{}).includes('春天\n\n保留最后空行\n'));assert.ok(journalView(draft).includes('春天<br><br>保留最后空行'));assert.equal(journalData(draft).sections[1].records[0].memo,'春天\n\n保留最后空行\n');
 draft.participantDimensionNames[0]='';record(draft,'year-review').memo='整理页的修改\n';draft.currentStepId='03';assert.match(collectionView(draft),/value="" placeholder=""/);assert.equal(participantJournalData(draft).sections[2].records[0].name,'');assert.equal(participantJournalData(draft).sections[1].records[0].memo,'整理页的修改\n');
});
test('deleting a migrated photo clears its old references without resurrecting it or deleting a shared blob',()=>{
 const draft=migrateDraft(legacy({'season-spring':rec('', ['shared','spring']),writing:rec('', ['shared'])}),'participant');
 assert.equal(removeParticipantPhoto(draft,'participant-photos-02','shared'),false);assert.deepEqual(draft.records['season-spring'].photoIds,['spring']);assert.deepEqual(migrateDraft(draft,'participant').records['participant-photos-02'].photoIds,['spring']);
 assert.equal(removeParticipantPhoto(draft,'participant-photos-05','shared'),true);
});
test('fresh six-section export preserves blank names, all Memos, photos and stored old composition',()=>{
 const draft=newDraft('participant');for(const section of participantSections){for(const field of section.fields)record(draft,field.slot).memo=field.slot+'\n完整原文';record(draft,section.photoSlot).photoIds=[section.id+'a',section.id+'b'];}
 draft.participantDimensionNames[2]='日本語の名前😀';draft.composition=[{cardId:'reflection-01',x:.2,y:.4,rotation:8,scale:.3,zIndex:1}];const data=participantJournalData(draft);assert.equal(data.sections.length,6);assert.equal(data.records.filter(r=>r.memo).length,16);assert.equal(data.records.flatMap(r=>r.photoIds).length,12);assert.equal(data.sections[2].records[0].name,'');assert.equal(data.sections[2].records[2].title,'日本語の名前😀');assert.deepEqual(data.composition,draft.composition);
});

test('projection defaults on and keeps exclusions, shared photos are deduplicated and deletion survives reload',()=>{
 const draft=migrateDraft(legacy({writing:rec('文字',['abc']),arrival:rec('', ['abc'])}),'participant');
 const html=collectionView(draft);
 assert.equal((html.match(/data-wall-photo=/g)||[]).length,1);
 assert.doesNotMatch(html,/ checked/);assert.match(html,/选择不投屏的照片/);draft.wallExcluded=['abc'];assert.match(collectionView(draft),/ checked/);assert.match(collectionView(draft),/wall-send" disabled/);
 assert.doesNotMatch(journalView(draft),/允许投屏/);
 assert.equal(removeParticipantPhoto(draft,gallerySlot,'abc'),true);
 assert.deepEqual(journalData(migrateDraft(draft,'participant')).records.flatMap(r=>r.photoIds),[]);
});
test('participant swipe boundaries preserve normal long-page scrolling in both directions',()=>{
 assert.equal(participantGestureAtEdge(1,{top:0,height:1500,viewport:667}),false);
 assert.equal(participantGestureAtEdge(-1,{top:500,height:1500,viewport:667}),false);
 assert.equal(participantGestureAtEdge(1,{top:833,height:1500,viewport:667}),true);
 assert.equal(participantGestureAtEdge(-1,{top:0,height:1500,viewport:667}),true);
 assert.equal(participantGestureAtEdge(1,{top:0,height:667,viewport:667}),true);
});

test('annual review merges old season Memos once without disturbing v2 photos, names or content',()=>{
 const source={...newDraft('participant'),participantMemoVersion:2,currentStepId:'04',currentSubStepId:'participant:story-2',records:{'season-spring':rec('春天原文\n'), 'season-summer':rec('夏天\n\n段落'),'season-autumn':rec('秋天'),'season-winter':rec('冬天'),'seasons-overall':rec('整体补充'),'year-review':rec('已有年度记录'),'participant-photos-02':rec('', ['b','a']),'writing-0':rec('已合并的文字'),writing:rec('已合并的文字')},participantMergedSlots:['writing-0']};
 const migrated=migrateDraft(source,'participant');assert.equal(migrated.records['year-review'].memo,'已有年度记录\n\n春天原文\n\n\n夏天\n\n段落\n\n秋天\n\n冬天\n\n整体补充');assert.deepEqual(migrated.records['participant-photos-02'].photoIds,['b','a']);assert.deepEqual(migrated.participantDimensionNames,Array(6).fill(''));assert.equal(migrated.currentSubStepId,'0');assert.equal(migrated.records.writing.memo,'已合并的文字');assert.deepEqual(migrateDraft(migrated,'participant'),migrated);assert.equal(source.records['season-spring'].memo,'春天原文\n');
 const cleared=structuredClone(migrated);cleared.records['year-review'].memo='';assert.equal(migrateDraft(cleared,'participant').records['year-review'].memo,'');migrated.currentStepId='02';const html=stepView(migrated,'participant',{});assert.equal((html.match(/data-ye-memo="year-review"/g)||[]).length,1);assert.doesNotMatch(html,/data-ye-memo="season-/);const records=participantJournalData(migrated).sections[1].records;assert.equal(records.length,1);assert.equal(records[0].id,'year-review');
 migrated.currentStepId='02';const view=stepView(migrated,'participant',{});assert.equal((view.match(/data-ye-memo="year-review"/g)||[]).length,1);assert.doesNotMatch(view,/yp-season-dot|<label[^>]*>春|<label[^>]*>夏/);
});
test('mixed journals omit empty headings and switch width above four photos',()=>{
  const draft=newDraft('participant');
  record(draft,'writing').memo='  \n';
  record(draft,'year-review').memo='有内容';
  const ids=record(draft,gallerySlot).photoIds=['1','2','3','4'];
  assert.doesNotMatch(journalView(draft),/yp-many|自由书写/);
  ids.push('5');
  assert.match(journalView(draft),/yp-many yp-mixed/);
  draft.currentStepId='06';
  assert.equal(migrateDraft(draft,'participant').currentStepId,'collection');
});
test('photo layout preserves aspect ratios and rotated bounds',()=>{
  const ratios=[.4,2,1,.7,1.5,2.8,.9,.6,1.2,1,2,.8];
  for(const count of [1,2,3,4,5,6,7,8,9,10,12]){
    const boxes=arrangePhotos(ratios.slice(0,count),540,610);
    assert.equal(boxes.length,count);
    for(const [i,b] of boxes.entries()){
      assert.ok(Math.abs(b.w*b.h-boxes[0].w*boxes[0].h)<1e-5);
      assert.ok(Math.abs(b.w/b.h-ratios[i])<1e-6);
      const c=Math.cos(b.angle),s=Math.abs(Math.sin(b.angle));
      for(const prev of boxes.slice(0,i)){
        const pc=Math.cos(prev.angle),ps=Math.abs(Math.sin(prev.angle));
        assert.ok(2*Math.abs(prev.x-b.x)>=prev.w*pc+prev.h*ps+b.w*c+b.h*s||
          2*Math.abs(prev.y-b.y)>=prev.h*pc+prev.w*ps+b.h*c+b.w*s);
      }
      assert.ok(Math.min(b.x,540-b.x)+1e-6>=(b.w*c+b.h*s)/2);
      assert.ok(Math.min(b.y,610-b.y)+1e-6>=(b.w*s+b.h*c)/2);
    }
  }
});

test('ten photos fill a new journal, preview opens directly from the recap',()=>{
 const draft=newDraft('participant');draft.started=true;draft.currentStepId='collection';
 const ids=record(draft,gallerySlot).photoIds=Array.from({length:9},(_,i)=>String(i));
 const album=collectionView(draft);
 assert.match(album,/data-ye-import/);
 assert.ok(album.indexOf('data-ye-import')<album.indexOf('yp-wall-tools'));
 assert.match(album,/<p>最多添加 10 张照片，都会收进手帐。照片默认允许投屏。勾选不想展示的照片，它们仍会收进手帐。文字不会发送。<\/p>/);
 ids.push('9');
 const page=shell(draft,'participant',collectionView(draft),{view:'step'});
 assert.doesNotMatch(page,/data-ye-import|data-ye-action="journal"/);
 assert.match(page,/data-ye-action="print-preview"/);
 assert.match(page,/发送 10 张到大屏/);
 draft.wallExcluded=['0','2'];
 assert.match(collectionView(draft),/发送 8 张到大屏/);
 assert.equal(journalData(draft).records.flatMap(r=>r.photoIds).length,10);
});

test('saving a participant preview exports only one landscape A3 page with multiple photos', async t => {
  const { exportJournal } = await import('../site/year-end-export.js');
  const { readFile } = await import('node:fs/promises');
  const jpeg = await readFile(new URL('../site/year-end-thumb-01.jpg', import.meta.url));
  const previewCanvas = { toBlob: callback => callback(new Blob([jpeg])) };
  globalThis.PDFLib = await import('pdf-lib');
  globalThis.document = { fonts: { ready: Promise.resolve() } };
  t.after(() => {
    delete globalThis.PDFLib;
    delete globalThis.document;
  });
  const draft = newDraft('participant');
  record(draft, gallerySlot).photoIds = ['one', 'two', 'three'];
  record(draft, 'year-review').memo = '回望这一年';
  const pdf = await exportJournal(participantJournalData(draft), new Map(), { previewCanvas });
  const saved = await PDFLib.PDFDocument.load(await pdf.arrayBuffer());
  assert.equal(saved.getPageCount(), 1);
  const { width, height } = saved.getPage(0).getSize();
  assert.equal(Math.round(width * 25.4 / 72), 420);
  assert.equal(Math.round(height * 25.4 / 72), 297);
});

test('review keywords appear once in both recap and journal without changing the original memo',()=>{
  const draft=newDraft('participant');
  draft.started=true;
  draft.reviewWords=['选择','微光'];
  draft.customReviewWords=['初次独行','选择','<夏日>'];
  draft.reviewInput='  还想再来  ';
  const entry=()=>journalData(draft).records.find(r=>r.id==='year-review');
  assert.equal(entry().memo,'选择 · 微光 · 初次独行 · <夏日> · 还想再来');
  assert.match(collectionView(draft),/初次独行 · &lt;夏日&gt; · 还想再来/);
  record(draft,'year-review').memo='那天的阳光';
  assert.ok(entry().memo.endsWith('\n那天的阳光'));
  assert.equal(draft.records['year-review'].memo,'那天的阳光');
  assert.match(stepView(migrateDraft(draft,'participant'),'participant',{}),/移除初次独行/);
});

test('phone demonstration keeps upload and preview but omits wall and device controls',()=>{
  const draft={...newDraft('participant'),demo:true,started:true,currentStepId:'collection'};
  record(draft,gallerySlot).photoIds=['demo-image'];
  const html=shell(draft,'participant',collectionView(draft),{view:'step'});
  assert.match(html,/data-ye-import/);
  assert.match(html,/print-preview/);
  assert.doesNotMatch(html,/wall-send|wall-select|data-wall-photo|clear-all/);
});

test('QR demo starts on the matching phone page, with no writing page during the break',()=>{
  const expected={
    seasons:'02','seasons-questions':'02','memory-share':'02',
    'imagine-first':'03','imagine-new':'03',
    'wheel-define':'04','wheel-observe':'04',writing:'05',journal:'collection'
  };
  for(const step of hostSteps)assert.equal(participantPreviewEntry(step),expected[step.id]??'welcome',step.id);
  assert.equal(participantPreviewEntry(undefined),'welcome');
});
