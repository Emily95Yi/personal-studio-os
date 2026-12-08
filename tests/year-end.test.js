import test from 'node:test';
import assert from 'node:assert/strict';
import { eventConfig, deck, steps, writingGroups, availableSteps, drawCard, experienceHref, experienceRoute, recordSlots } from '../site/year-end-config.js';
import { newDraft, migrateDraft, record, draftKey } from '../site/year-end-store.js';
import { publicExperienceList, hostFrames, stepView, journalData, journalView } from '../site/year-end-view.js';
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
test('host has every stage and prompts, no personal input, photos, cards or export',()=>{
  const d=newDraft('host');
  assert.equal(hostFrames(steps.find(s=>s.id==='03')).length,8);assert.equal(hostFrames(steps.find(s=>s.id==='04')).length,3);
  for(const step of steps){d.currentStepId=step.id;for(let i=0;i<hostFrames(step).length;i++){d.currentSubStepId=String(i);assert.doesNotMatch(stepView(d,'host',{reveal:99}),/<textarea|type="file"|data-ye-action="export"|data-ye-action="draw"/);}}
  assert.equal(writingGroups.length,5);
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
