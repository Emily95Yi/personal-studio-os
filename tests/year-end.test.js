import { restoreHostState, hostNotes } from '../site/year-end-host.js';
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
test('host has seven numbered sections, independent substages and separate welcome/journal pages',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  assert.equal(hostSteps.length,21);assert.equal(hostSteps[0].id,'welcome');assert.equal(hostSteps.at(-1).id,'journal');
  assert.deepEqual([...new Set(hostSteps.map(s=>s.group).filter(Boolean))],['01','02','03','04','05','06','07']);
  assert.equal(hostSteps.filter(s=>s.group==='03').length,3);assert.equal(hostSteps.filter(s=>s.group==='04').length,3);
  assert.equal(hostSteps.filter(s=>s.group==='05').length,7);
  for(const step of hostSteps){d.currentStepId=step.id;const html=shell(d,'host',stepView(d,'host',{}),{});
    assert.doesNotMatch(html,/<ol|<textarea|type="file"|data-ye-action="(export|draw|reveal)"|主持人投屏|主持人备用追问|ye-bottom-nav/);
    assert.match(html,/七个体验环节/);
  }
  d.currentStepId='welcome';const welcome=stepView(d,'host',{});
  for(const text of ['昵称','诗歌卡','树叶便签','白板','year-end-welcome-title.png','year-end-welcome-poster.png'])assert.ok(welcome.includes(text));
  assert.deepEqual(availableSteps('participant').map(s=>s.id),['00','01','02','03','04','05','06','07']);
});
test('host wheel preserves blank custom dimensions and the established card mechanism',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'wheel-open'};
  let html=stepView(d,'host',{});assert.equal((html.match(/data-ye-host-dimension=/g)||[]).length,6);assert.equal((html.match(/value=""/g)||[]).length,6);
  assert.match(html,/上一轮/);assert.match(html,/随机抽取2–4张/);assert.match(html,/每人3分钟/);
  assert.doesNotMatch(html,/身体与休息|工作与学习|关系与连接|兴趣与探索|随机抽取六张/);
  d.hostDimensionNames[0]='自己的<维度>';assert.match(stepView(d,'host',{}),/自己的&lt;维度&gt;/);assert.deepEqual(d.records,{});
  assert.match(hostNotes(d),/身体与休息/);
});
test('host preference migration preserves positions and names across old and current layouts',()=>{
  const mappings={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-open','04':'imagine-first','04-new':'imagine-new','05':'writing-start','06':'future','07':'poem'};
  for(const [old,id] of Object.entries(mappings))assert.equal(restoreHostState({hostLayoutVersion:4,currentStepId:old}).currentStepId,id);
  assert.equal(restoreHostState({currentStepId:'02'}).currentStepId,'seasons');
  const saved=restoreHostState({hostLayoutVersion:5,currentStepId:'writing-2',hostDimensionNames:['自己的维度']});
  assert.equal(saved.currentStepId,'writing-2');assert.equal(saved.hostDimensionNames[0],'自己的维度');assert.equal(restoreHostState({hostLayoutVersion:5,currentStepId:'missing'}).currentStepId,'welcome');
});
test('host writing directions can be selected independently and retain all seventeen original questions',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  for(const [i,group] of writingGroups.entries()){d.currentStepId='writing-'+i;const html=stepView(d,'host',{});
    for(const q of group.optional)assert.ok(html.includes(q));
    assert.match(html,/共同起点/);assert.match(html,/全部方向/);assert.match(html,/可以继续正在进行的书写，不必跟随屏幕切换/);
    assert.doesNotMatch(html,/data-ye-illustration="envelope"/);
  }
  d.currentStepId='writing-start';assert.match(stepView(d,'host',{}),/不是五道必答题/);
  d.currentStepId='writing-all';for(let i=0;i<5;i++)assert.match(stepView(d,'host',{}),new RegExp('data-ye-step="writing-'+i+'"'));
});
test('host imagination has one, two and three abstract cards with no real deck images or lost questions',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  for(const [i,id] of ['imagine-first','imagine-new','imagine-compose'].entries()){
    d.currentStepId=id;const step=hostSteps.find(s=>s.id===id),html=stepView(d,'host',{});
    assert.match(html,new RegExp('data-ye-card-count="'+(i+1)+'"'));assert.doesNotMatch(html,/year-end-card-|year-end-thumb-/);
    for(const q of step.optional)assert.ok(html.includes(q));
  }
  d.currentStepId='imagine-compose';assert.match(stepView(d,'host',{}),/另一张卡加入，或再随机抽取一张/);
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
