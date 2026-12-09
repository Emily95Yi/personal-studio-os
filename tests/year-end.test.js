import { restoreHostState } from '../site/year-end-host.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventConfig, deck, steps, hostSteps, writingGroups, availableSteps, drawCard, experienceHref, experienceRoute, recordSlots } from '../site/year-end-config.js';
import { newDraft, migrateDraft, record, draftKey } from '../site/year-end-store.js';
import { publicExperienceList, shell, stepView, journalData, journalView } from '../site/year-end-view.js';
import { wrapText } from '../site/year-end-export.js';

test('shared deck has 36 stable cards, group uniqueness is configurable, and no draw is implicit',()=>{
  assert.equal(deck.cards.length,36);assert.equal(new Set(deck.cards.map(c=>c.cardId)).size,36);
  assert.equal(drawCard([],()=>0),deck.cards[0].cardId);
  assert.equal(drawCard([deck.cards[0].cardId],()=>0),deck.cards[1].cardId);
  assert.equal(drawCard(deck.cards.map(c=>c.cardId)),null);
  assert.deepEqual(newDraft('public').drawnCards,{});
});
test('routes and records isolate host, participant and public; public omits workshop-only data',()=>{
  for(const mode of ['host','participant','public'])assert.equal(experienceRoute(experienceHref(mode)).mode,mode);
  assert.equal(experienceRoute('#/experience/other'),null);
  assert.notEqual(draftKey('participant'),draftKey('public'));
  assert.equal(availableSteps('public').some(s=>s.id==='00'),false);
  assert.equal(recordSlots('public').some(s=>['arrival','present','paper'].includes(s.id)),false);
  assert.equal(recordSlots('participant').length,22);
});
test('additive migrations retain unknown metadata, Unicode and independent records, and reject newer schemas',()=>{
  const d=newDraft('participant');record(d,'season-spring').memo='春\n日本語 café 😀';record(d,'wheel-body').memo='休息';d.extra='keep';
  const restored=migrateDraft(structuredClone(d),'participant');
  assert.equal(restored.records['season-spring'].memo,'春\n日本語 café 😀');assert.equal(restored.records['wheel-body'].memo,'休息');assert.equal(restored.extra,'keep');
  assert.throws(()=>migrateDraft({...d,schemaVersion:99},'participant'),/较新版本/);
});
test('public sensing is introduction only; workshop pages never expose digital card controls',()=>{
  const state={season:'spring',dimension:'body',wheelStage:0,scene:0,selectedComposition:0,reveal:0};
  const pub=newDraft('public');pub.currentStepId='01';
  const intro=stepView(pub,'public',state);assert.match(intro,/开始回望/);assert.doesNotMatch(intro,/<textarea|type="file"|data-ye-action="draw"/);
  const participant=newDraft('participant');
  for(const step of steps){participant.currentStepId=step.id;const html=stepView(participant,'participant',state);assert.doesNotMatch(html,/data-ye-action="(gallery|draw|scene-draw)"|is-editable/);}
});
test('host sequence merges arrival, adds relaxation, and renders complete sections without slides',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  assert.deepEqual(availableSteps('host').map(s=>s.id),['01','02','03','03-wheel','04','04-new','05','06','07']);
  for(const step of hostSteps){
    d.currentStepId=step.id;
    const html=shell(d,'host',stepView(d,'host',{}),{});
    assert.doesNotMatch(html,/<ol|ye-screen-panel|<textarea|type="file"|data-ye-action="(export|draw|next|previous|reveal)"|主持人投屏|主持人备用追问|ye-bottom-nav/);
  }
  d.currentStepId='01';const arrival=stepView(d,'host',{});assert.match(arrival,/树叶便签/);assert.match(arrival,/诗歌卡/);assert.match(arrival,/白板/);assert.match(arrival,/在空白卡上写下自己的昵称/);assert.match(arrival,/year-end-welcome-title.png/);assert.match(arrival,/year-end-welcome-poster.png/);assert.doesNotMatch(arrival,/ye-screen-leaves/);
  d.currentStepId='02';const calm=stepView(d,'host',{});assert.match(calm,/深呼吸/);assert.match(calm,/轮流说出一件/);
  d.currentStepId='03';const review=stepView(d,'host',{});
  assert.ok(review.indexOf('为四个季节各选一张')<review.indexOf(steps.find(s=>s.id==='02').optional[0]));
  assert.ok(!review.includes(steps.find(s=>s.id==='02').prompt));
  for(const q of steps.find(s=>s.id==='02').optional)assert.ok(review.includes(q));
  assert.doesNotMatch(review,/data-ye-host-dimension|随机抽取2–4张|ye-season-art/);
  assert.match(review,/data-ye-illustration="seasons"/);
  assert.equal((review.match(/class="ye-screen-question-card /g)||[]).length,5);
  d.currentStepId='03-wheel';const wheel=stepView(d,'host',{});
  assert.equal((wheel.match(/class="ye-screen-question-card /g)||[]).length,3);
  assert.match(wheel,/随机抽取2–4张/);assert.match(wheel,/每人3分钟/);assert.doesNotMatch(wheel,/回想2026年的这一季|身体与休息|工作与学习|关系与连接|兴趣与探索/);
  assert.ok(!wheel.includes(steps.find(s=>s.id==='03').prompt));
});
test('host wheel names are blank by default, escaped, optional and independent of personal records',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'03-wheel'};
  let html=stepView(d,'host',{});assert.equal((html.match(/data-ye-host-dimension=/g)||[]).length,6);assert.equal((html.match(/value=""/g)||[]).length,6);
  d.hostDimensionNames[0]='我自己的<维度>';html=stepView(d,'host',{});assert.match(html,/我自己的&lt;维度&gt;/);assert.deepEqual(d.records,{});
  assert.equal(restoreHostState({currentStepId:'02',currentSubStepId:'3'}).currentStepId,'03');
  assert.equal(restoreHostState({hostLayoutVersion:2,currentStepId:'02'}).currentStepId,'02');
  assert.equal(restoreHostState({hostLayoutVersion:3,currentStepId:'03-wheel',hostDimensionNames:['自己的维度']}).currentStepId,'03-wheel');
  assert.equal(restoreHostState({hostLayoutVersion:2,currentStepId:'03',hostDimensionNames:['自己的维度']}).hostDimensionNames[0],'自己的维度');
});
test('host writing shows every topic and question together with instructions first',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'05'};const html=stepView(d,'host',{});
  assert.equal((html.match(/class="ye-screen-writing-topic /g)||[]).length,5);assert.doesNotMatch(html,/<details|<summary/);
  assert.ok(html.indexOf('以下五组问题')<html.indexOf('ye-screen-writing-groups'));
  assert.match(shell(d,'host',html,{}),/打开活动环节">环节/);
  for(const group of writingGroups)for(const q of group.optional)assert.ok(html.includes(q));
  d.currentStepId='07';assert.doesNotMatch(stepView(d,'host',{}),/ye-screen-question-card/);
  d.currentStepId='05';assert.doesNotMatch(stepView(d,'host',{}),/data-ye-illustration="envelope"/);
});
test('host image exploration separates familiar and new cards without dropping guidance',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'04'};
  const first=stepView(d,'host',{});
  assert.match(first,/选择刚才让你印象深刻的1–2张/);assert.doesNotMatch(first,/ye-screen-subtitle|先在熟悉的图像里停留/);
  assert.doesNotMatch(first,/再从桌上随机抽取一张/);
  d.currentStepId='04-new';const second=stepView(d,'host',{});
  assert.match(second,/再从桌上随机抽取一张/);assert.doesNotMatch(second,/ye-screen-subtitle|让一个新的元素进入/);
  assert.match(second,/没有固定牌义/);assert.match(second,/不代表答案/);
  assert.doesNotMatch(second,/选择刚才让你印象深刻的1–2张/);
  for(const html of [first,second])assert.match(html,/data-ye-illustration="cards"/);
  for(const step of hostSteps.filter(s=>s.kind==='imagine'))for(const q of step.part.optional)assert.ok((step.id==='04'?first:second).includes(q));
  assert.equal(restoreHostState({hostLayoutVersion:3,currentStepId:'04',hostDimensionNames:['保留']}).currentStepId,'04');
  assert.equal(restoreHostState({hostLayoutVersion:4,currentStepId:'04-new'}).currentStepId,'04-new');
});
test('journals retain all raw content and transform values, accept blank drafts and escape user HTML',()=>{
  const d=newDraft('public');record(d,'writing').memo='<img onerror=alert(1)>\n日本語';record(d,'season-spring').memo='only memo';
  d.selectedCards['season-summer']=deck.cards[0].cardId;d.composition=[{cardId:deck.cards[1].cardId,x:.3,y:.4,scale:.25,rotation:23,zIndex:2}];
  const data=journalData(d);assert.equal(data.records.find(s=>s.id==='writing').memo,record(d,'writing').memo);assert.equal(data.composition[0].rotation,23);
  const html=journalView(d);assert.match(html,/&lt;img onerror/);assert.doesNotMatch(html,/<img onerror|入场诗歌卡|直觉涂鸦|未完成|完成率/);
  assert.doesNotThrow(()=>journalView(newDraft('participant')));
});
test('public directory requires both release switch and production deck, while direct preview routes remain available',()=>{
  assert.doesNotMatch(publicExperienceList({...eventConfig,publicEntryEnabled:false,deckReady:true}),/href=/);
  assert.doesNotMatch(publicExperienceList({...eventConfig,publicEntryEnabled:true,deckReady:false}),/href=/);
  assert.match(publicExperienceList({...eventConfig,publicEntryEnabled:true,deckReady:true}),/experience\/year-end-2026/);
});
test('PDF line wrapping preserves every Unicode code point, paragraph and final blank line',()=>{
  const ctx={measureText:s=>({width:Array.from(s).length})};const original='中文日本語abc😀\n\n第二段\n';
  const wrapped=wrapText(ctx,original,3);assert.equal(wrapped.filter(Boolean).join(''),original.replaceAll('\n',''));assert.equal(wrapped.at(-1),'');assert.ok(wrapped.includes(''));
});
