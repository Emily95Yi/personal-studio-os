import { hostWheelDefaults, hostWheelKeywords, hostWheelSchedule } from '../site/year-end-host-config.js';
import { restoreHostState, hostNotes, hostMoveTarget } from '../site/year-end-host.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventConfig, deck, steps, hostSteps, writingGroups, availableSteps, drawCard, experienceHref, experienceRoute, recordSlots } from '../site/year-end-config.js';
import { newDraft, migrateDraft, record, draftKey } from '../site/year-end-store.js';
import { publicExperienceList, shell, stepView, journalData, journalView } from '../site/year-end-view.js';
import { wrapText } from '../site/year-end-export.js';
const plain=html=>html.replace(/<[^>]*>/g,'');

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
test('Host V3 has three warm-up stages and preserves the later sections',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  assert.equal(hostSteps.length,24);assert.equal(hostSteps[0].id,'welcome');assert.equal(hostSteps.at(-1).id,'journal');
  assert.deepEqual([...new Set(hostSteps.map(s=>s.group).filter(Boolean))],['01','02','03','04','05','06','07']);
  assert.equal(hostSteps.filter(s=>s.group==='01').length,4);assert.equal(hostSteps.filter(s=>s.group==='03').length,7);assert.equal(hostSteps.filter(s=>s.group==='04').length,3);assert.equal(hostSteps.filter(s=>s.group==='05').length,1);
  for(const step of hostSteps){d.currentStepId=step.id;const html=shell(d,'host',stepView(d,'host',{}),{});
    assert.doesNotMatch(html,/<ol|<textarea|type="file"|data-ye-action="(export|draw|reveal|host-controls)"|ye-screen-control-toggle|主持人投屏|主持人备用追问|ye-bottom-nav|可以继续正在进行的书写，不必跟随屏幕切换|重构场景|图像重组/);assert.match(html,/ye-screen-margin-art/);
    assert.match(html,/七个体验环节/);
  }
  d.currentStepId='welcome';for(const text of ['昵称','诗歌卡','喜欢的便签','白板','year-end-welcome-title.png','year-end-welcome-poster.png'])assert.ok(stepView(d,'host',{}).includes(text));
  assert.deepEqual(availableSteps('participant').map(s=>s.id),['01','02','03','04','05','06','collection']);
});
test('Host wheel starts with editable defaults and preserves the seven-stage flow',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'wheel-define'};
  let html=stepView(d,'host',{});assert.equal((html.match(/data-ye-host-dimension=/g)||[]).length,6);assert.deepEqual(d.hostDimensionNames,hostWheelDefaults);for(const word of hostWheelKeywords)assert.ok(html.includes(word));
  d.hostDimensionNames[0]='自己的<维度>';assert.match(stepView(d,'host',{}),/自己的&lt;维度&gt;/);assert.deepEqual(d.records,{});
  d.currentStepId='wheel-classify';html=stepView(d,'host',{});assert.equal((html.match(/data-ye-wheel-card="existing"/g)||[]).length,4);assert.equal((html.match(/data-zone="0"/g)||[]).length,2);assert.equal((html.match(/data-ye-wheel-card="waiting"/g)||[]).length,3);assert.match(plain(html),/每个维度都放上至少一张卡/);assert.match(plain(html),/同一个维度可以放入多张/);assert.ok(!hostSteps.some(s=>s.id==='wheel-supplement'));
  d.currentStepId='wheel-observe';html=stepView(d,'host',{});assert.doesNotMatch(html,/<svg|<img/);assert.equal((html.match(/<li/g)||[]).length,5);
  d.currentStepId='wheel-share';assert.match(plain(stepView(d,'host',{})),/每人4分钟/);const shareShell=shell(d,'host',stepView(d,'host',{}),{});assert.match(shareShell,/data-ye-host-timer/);assert.doesNotMatch(shareShell,/ye-host-timer-label|ye-host-timer-status|尚未开始|已暂停|计时中/);
  d.currentStepId='wheel-resonate';assert.match(plain(stepView(d,'host',{})),/其他人的分享中/);
  d.currentStepId='wheel-reflect';for(const q of hostSteps.find(s=>s.id===d.currentStepId).actions)assert.ok(plain(stepView(d,'host',{})).includes(q));
  d.currentStepId='wheel-echo';assert.match(plain(stepView(d,'host',{})),/刚才写下的话/);
  assert.equal(hostWheelSchedule.reduce((n,[,minutes])=>n+minutes,0),70);
});
test('Host wheel migrations retain custom names and intentional blanks; placement reverses within one page',()=>{
 assert.deepEqual(restoreHostState({hostLayoutVersion:8,hostDimensionNames:Array(6).fill('')}).hostDimensionNames,hostWheelDefaults);
 const names=['自己的主题','','身体','','',''];assert.deepEqual(restoreHostState({hostLayoutVersion:8,hostDimensionNames:names}).hostDimensionNames,names);assert.deepEqual(restoreHostState({hostLayoutVersion:9,hostDimensionNames:Array(6).fill('')}).hostDimensionNames,Array(6).fill(''));
 const saved=restoreHostState({hostLayoutVersion:8,currentStepId:'wheel-supplement'});assert.equal(saved.currentStepId,'wheel-classify');assert.equal(saved.hostWheelPhase,1);
 assert.deepEqual(hostMoveTarget({currentStepId:'wheel-classify',hostWheelPhase:0},1),{id:'wheel-classify',wheelPhase:1});assert.deepEqual(hostMoveTarget({currentStepId:'wheel-classify',hostWheelPhase:1},-1),{id:'wheel-classify',wheelPhase:0});assert.deepEqual(hostMoveTarget({currentStepId:'wheel-observe'},-1),{id:'wheel-classify',wheelPhase:1});assert.deepEqual(hostMoveTarget({currentStepId:'wheel-classify',hostWheelPhase:1},1),{id:'wheel-observe',reveal:false});
});
test('Host migration preserves old positions, custom dimensions and the selected writing topic',()=>{
  const mappings={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-define','04':'imagine-first','04-new':'imagine-new','05':'writing','06':'future','07':'poem'};
  for(const [old,id] of Object.entries(mappings))assert.equal(restoreHostState({hostLayoutVersion:4,currentStepId:old}).currentStepId,id);
  assert.equal(restoreHostState({currentStepId:'02'}).currentStepId,'seasons');
  for(const [old,id] of Object.entries({'wheel-open':'wheel-define','wheel-review':'wheel-reflect','wheel-focus':'wheel-resonate','imagine-compose':'imagine-next','writing-all':'writing'}))assert.equal(restoreHostState({hostLayoutVersion:5,currentStepId:old}).currentStepId,id);
  const saved=restoreHostState({hostLayoutVersion:5,currentStepId:'writing-2',hostDimensionNames:['自己的维度']});
  assert.equal(saved.currentStepId,'writing');assert.equal(saved.hostWritingTopic,2);assert.equal(saved.hostDimensionNames[0],'自己的维度');assert.equal(restoreHostState({hostLayoutVersion:6,currentStepId:'missing'}).currentStepId,'welcome');
  assert.deepEqual(restoreHostState({hostLayoutVersion:6,currentStepId:'writing',hostWritingTopic:4,hostWritingSettings:{enabled:false,durationSeconds:40}}).hostWritingSettings,{enabled:false,durationSeconds:40});
});
test('Host writing has five stable tabs, all seventeen questions and only a local wording change',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'writing',hostWritingTopic:3},html=stepView(d,'host',{});
  assert.equal((html.match(/role="tab"/g)||[]).length,5);assert.equal((html.match(/role="tabpanel"/g)||[]).length,5);assert.equal((html.match(/inert aria-hidden="true"/g)||[]).length,4);
  for(const group of writingGroups)for(const q of group.optional)assert.ok(plain(html).includes(q.replace('图像重组','图卡探索')));
  assert.match(html,/从那里开始写吧/);assert.match(plain(html),/以下五个方向可供自由选择，不必逐一作答/);assert.doesNotMatch(html,/writing-start|writing-all|共同起点|可以继续正在进行的书写/);
  assert.ok(writingGroups[3].optional[0].includes('图像重组'));
});
test('Host imagination shows two story cards and distinct situation/quality roles with open outcomes',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  for(const [i,id] of ['imagine-first','imagine-new','imagine-next'].entries()){
    d.currentStepId=id;const step=hostSteps.find(s=>s.id===id),html=stepView(d,'host',{});
    assert.match(html,new RegExp('data-ye-card-count="'+[1,2,4][i]+'"'));assert.doesNotMatch(html,/year-end-card-|year-end-thumb-|第三张卡|重构场景|图像重组/);
    assert.doesNotMatch(plain(html),/进入想象：故事还有另一种可能|第[一二三]幕/);assert.ok(html.includes('<h1>'+step.prompt+'</h1>'));assert.match(html,/图卡联想 · 随机性与想象力/);
    for(const q of step.optional)assert.ok(plain(html).includes(q));
  }
  d.currentStepId='imagine-next';for(const text of ['第三张图卡','灵感或阻碍','天使卡','内在品质'])assert.ok(stepView(d,'host',{}).includes(text));
  d.currentStepId='imagine-first';assert.match(plain(stepView(d,'host',{})),/回看眼前的图卡，选择一张此刻最想多停留一会儿的卡/);assert.doesNotMatch(plain(stepView(d,'host',{})),/选择一个此刻想深入探索的维度/);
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

test('Host copy removes requested labels and uses accent strips for wheel prompts',()=>{
  const d={...newDraft('host'),...restoreHostState()};
  for(const step of hostSteps){d.currentStepId=step.id;const html=stepView(d,'host',{});assert.doesNotMatch(plain(html),/若该维度有多张图卡|再次观察图卡，想象自己走进画面中的场景|此刻的你，有没有想做的事情|感官练习|选一个颜色|画一个图案|为四季留下片段|可选的探索方向|愿意的话，可以分享诗句|按照自己的意愿分享/);assert.doesNotMatch(html,/>诗歌分享(?: ·|<)/);if(step.group==='03')assert.doesNotMatch(html,/is-colored/);}
  d.currentStepId='poem';assert.match(plain(stepView(d,'host',{})),/将卡牌背面的诗歌分享给大家/);
  d.currentStepId='wheel-reflect';assert.match(stepView(d,'host',{}),/ye-wheel-global-guidance/);
});

test('V3 warm-up separates all guided text from projection and shares only after both drawings',()=>{
  const stages=hostSteps.filter(s=>s.kind.startsWith('warmup-'));assert.deepEqual(stages.map(s=>s.id),['sense','draw','meet']);
  const d={...restoreHostState(),currentStepId:'sense'},visible=plain(stepView(d,'host',{})),notes=hostNotes(d);
  assert.match(visible,/在年末与自己相遇/);assert.doesNotMatch(visible,/感官觉察 · 直觉涂鸦 · 彼此认识|感知 · 慢慢抵达此刻|感知此刻：|周围的空间、/);assert.match(visible,/给自己一点时间，感受此刻/);assert.match(visible,/感受自己的呼吸与身体/);
  const sensing=stepView(d,'host',{});assert.ok(sensing.indexOf('</h1>')<sensing.indexOf('ye-screen-breath')&&sensing.indexOf('ye-screen-breath')<sensing.indexOf('ye-screen-core'));
  assert.equal(stages[0].script.length,27);for(const paragraph of stages[0].script)assert.ok(notes.includes(paragraph));
  assert.doesNotMatch(visible,/双脚可以自然地放在地面上|轮流说出一件|物品/);
  d.currentStepId='draw';let html=stepView(d,'host',{});assert.match(html,/data-ye-time-content aria-hidden="false"/);assert.doesNotMatch(html,/data-ye-action="host-expression"/);assert.doesNotMatch(html,/type="file"|textarea|天晴代表|雨天代表/);
  d.hostExpressionRevealed=true;html=stepView(d,'host',{});assert.match(html,/ye-screen-expression is-revealed/);assert.match(html,/data-ye-time-content aria-hidden="false"/);
  d.currentStepId='meet';html=stepView(d,'host',{});for(const direction of stages[2].directions)for(const line of direction.description.split('\n'))assert.ok(plain(html).includes(line));assert.match(plain(html),/每人约2分钟以内/);assert.match(plain(html),/不打断、不解读、不评价、不提供建议/);
  const transition=hostNotes(d);for(const paragraph of stages[2].transition){assert.ok(transition.includes(paragraph));assert.ok(!html.includes(paragraph));}
});
test('Host expression shows both instructions and advances directly while preserving writing preferences',()=>{
  assert.deepEqual(hostMoveTarget({currentStepId:'sense'},1),{id:'draw',reveal:true});
  assert.deepEqual(hostMoveTarget({currentStepId:'draw',hostExpressionRevealed:false},1),{id:'meet',reveal:false});
  assert.deepEqual(hostMoveTarget({currentStepId:'draw',hostExpressionRevealed:true},1),{id:'meet',reveal:false});
  assert.deepEqual(hostMoveTarget({currentStepId:'meet'},-1),{id:'draw',reveal:true});
  assert.deepEqual(hostMoveTarget({currentStepId:'draw',hostExpressionRevealed:true},-1),{id:'sense',reveal:false});
  assert.deepEqual(hostMoveTarget({currentStepId:'draw'},-1),{id:'sense',reveal:false});
  assert.deepEqual(hostMoveTarget({currentStepId:'meet'},1),{id:'exploration',reveal:false});
  const restored=restoreHostState({hostLayoutVersion:8,currentStepId:'draw',hostExpressionRevealed:true,hostWritingTopic:3,hostWritingSettings:{enabled:false,durationSeconds:40}});
  assert.equal(restored.currentSubStepId,'warmup:time');assert.equal(restored.hostExpressionRevealed,true);assert.equal(restored.hostWritingTopic,3);assert.deepEqual(restored.hostWritingSettings,{enabled:false,durationSeconds:40});
  assert.equal(restoreHostState({hostLayoutVersion:7,currentStepId:'draw'}).hostExpressionRevealed,false);
});

test('Host annual recall uses nine open perspectives and simplified question headings',()=>{
 const d={...restoreHostState(),currentStepId:'seasons-questions'},html=stepView(d,'host',{});assert.match(plain(html),/回想2026年，有哪些生活片段、经历或感受，此刻浮现在你的脑海中？/);assert.equal((html.match(/class="ye-screen-year-row"/g)||[]).length,9);assert.doesNotMatch(html,/ye-screen-season-symbols|时间维度 · 主动选卡|春|夏|秋|冬/);
 for(const step of hostSteps.filter(s=>['01','02','03'].includes(s.group))){d.currentStepId=step.id;assert.doesNotMatch(stepView(d,'host',{}),/感官觉察 · 直觉涂鸦 · 彼此认识|时间维度 · 主动选卡|自主定义 · 图卡联想 · 彼此看见/);}
 d.currentStepId='meet';const meet=stepView(d,'host',{});assert.doesNotMatch(meet,/带着此刻的自己，认识彼此。|<h2>天气与线条<|<h2>期待</);assert.match(meet,/<h2>此刻的你是什么样的？<\/h2>/);
});

test('Host annual recall progresses from instructions through questions to shared-memory follow-up',()=>{
 assert.deepEqual(hostMoveTarget({currentStepId:'seasons'},1),{id:'seasons-questions',reveal:false});assert.deepEqual(hostMoveTarget({currentStepId:'seasons-questions'},1),{id:'seasons-echo',reveal:false});assert.deepEqual(hostMoveTarget({currentStepId:'seasons-echo'},1),{id:'wheel-define',reveal:false});assert.deepEqual(hostMoveTarget({currentStepId:'seasons-echo'},-1),{id:'seasons-questions',reveal:false});
 const d={...restoreHostState(),currentStepId:'seasons'},intro=stepView(d,'host',{});assert.equal((intro.match(/class="ye-year-keyword /g)||[]).length,9);assert.equal((intro.match(/<div class="ye-year-instructions">/g)||[]).length,1);assert.doesNotMatch(intro,/ye-screen-year-row|不必记得完整/);assert.match(plain(intro),/选择4张/);
 d.currentStepId='seasons-questions';const questions=stepView(d,'host',{});assert.match(questions,/ye-year-compact-instructions/);assert.equal((questions.match(/class="ye-screen-year-row"/g)||[]).length,9);assert.equal(hostSteps.find(s=>s.id===d.currentStepId).compact.length,4);for(const word of hostSteps.find(s=>s.id===d.currentStepId).extensions)assert.ok(plain(questions).includes(word));d.currentStepId='seasons-echo';assert.match(plain(stepView(d,'host',{})),/刚才听见的故事，有没有唤醒一些属于自己的记忆？/);
 d.currentStepId='draw';assert.doesNotMatch(plain(stepView(d,'host',{})),/此刻的天气|时间的线条|选择你想使用的颜色/);
});


test('Host restores three reflection questions before the closing invitation and uses revised card prompts',()=>{
 const d={...restoreHostState(),currentStepId:'wheel-reflect'},html=plain(stepView(d,'host',{})),restored=['这一年，你把最多的时间、心力和注意力给了什么？','有什么曾经对你很重要的东西，现在变得没那么重要了？又有什么变得更加重要了？','有没有某个不同于自己的观察角度，让你重新留意到自己的生活？'];
 for(const q of restored)assert.ok(html.includes(q)&&html.indexOf(q)<html.indexOf('记下此刻有所觉察的内容。'));
 d.currentStepId='imagine-new';let view=plain(stepView(d,'host',{}));for(const q of ['抽取第二张图卡','观察这张新卡带来新感受和联想，以及与第一张卡的关系','你觉得这张卡想进入故事里告诉你什么？'])assert.ok(view.includes(q));assert.equal(hostSteps.find(s=>s.id===d.currentStepId).optional.length,4);
 d.currentStepId='imagine-next';view=plain(stepView(d,'host',{}));for(const q of ['抽取第三张图卡和天使卡','留意其中让你感到意外、好奇或有所触动的地方','天使卡带来的内在品质，会带来什么变化？','此刻，你注意到了自己有怎样的需要或愿望？'])assert.ok(view.includes(q));assert.equal(hostSteps.find(s=>s.id===d.currentStepId).optional.length,4);assert.doesNotMatch(view,/如果这份灵感或阻碍成为故事的一部分/);
});
