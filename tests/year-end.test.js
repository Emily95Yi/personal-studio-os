import { hostWheelDefaults, hostWheelKeywords } from '../site/year-end-host-config.js';
import { restoreHostState, hostMoveTarget, hostTimerStep } from '../site/year-end-host.js';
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
  assert.equal(hostSteps.length,19);assert.equal(hostSteps[0].id,'welcome');assert.equal(hostSteps.at(-1).id,'journal');
  assert.deepEqual([...new Set(hostSteps.map(s=>s.group).filter(Boolean))],['01','02','03','04','05','06','07']);
  assert.equal(hostSteps.filter(s=>s.group==='01').length,5);assert.equal(hostSteps.filter(s=>s.group==='03').length,3);assert.equal(hostSteps.filter(s=>s.group==='04').length,2);assert.equal(hostSteps.filter(s=>s.group==='05').length,1);
  for(const step of hostSteps){d.currentStepId=step.id;const html=shell(d,'host',stepView(d,'host',{}),{});
    assert.doesNotMatch(html,/<ol|<textarea|type="file"|data-ye-action="(export|draw|reveal|host-controls)"|ye-screen-control-toggle|主持人投屏|主持人备用追问|ye-bottom-nav|可以继续正在进行的书写，不必跟随屏幕切换|重构场景|图像重组/);assert.doesNotMatch(html,/ye-screen-margin-art/);
    assert.match(html,/七个体验环节/);
    assert.doesNotMatch(html,/ye-screen-position|data-ye-action="settings"|host-notes|更多设置/);
  }
  d.currentStepId='welcome';for(const text of ['昵称','喜欢的便签','活动开始前可以随意查看桌上的卡牌','year-end-welcome-title.png','year-end-welcome-poster.png'])assert.ok(stepView(d,'host',{}).includes(text));
  assert.deepEqual(availableSteps('participant').map(s=>s.id),['01','02','03','04','05','06','collection']);
});
test('Host wheel starts with editable defaults and preserves the seven-stage flow',()=>{
  const d={...newDraft('host'),...restoreHostState(),currentStepId:'wheel-define'};
  let html=stepView(d,'host',{});assert.equal((html.match(/data-ye-host-dimension=/g)||[]).length,6);assert.deepEqual(d.hostDimensionNames,hostWheelDefaults);for(const word of hostWheelKeywords)assert.ok(html.includes(word));
  d.hostDimensionNames[0]='自己的<维度>';assert.match(stepView(d,'host',{}),/自己的&lt;维度&gt;/);assert.deepEqual(d.records,{});
  d.currentSubStepId='wheel:placement:0';html=stepView(d,'host',{});assert.equal((html.match(/data-ye-wheel-card="existing"/g)||[]).length,6);assert.equal((html.match(/data-zone="0"/g)||[]).length,3);assert.equal((html.match(/data-ye-wheel-card="waiting"/g)||[]).length,3);assert.match(plain(html),/手上全部图卡/);assert.match(plain(html),/一个维度可以放多张/);assert.ok(!hostSteps.some(s=>s.id==='wheel-supplement'));
  assert.match(plain(html),/逐一看看每个维度.*两种不同颜色的笔.*线段.*离圆心越远.*花了多少心力.*满意度.*连接同色的点.*雷达图/s);
  assert.doesNotMatch(plain(html),/翻开刚才保留的3张图卡|也可以让某个维度保持空白|用颜色的深浅|自由书写3分钟/);
  assert.equal((html.match(/<polygon /g)||[]).length,2);
  assert.equal((html.match(/<line x1="200" y1="200"/g)||[]).length,6);
  const radar=html.match(/<svg class="wheel-radar"[\s\S]*?<\/svg>/)[0];
  assert.doesNotMatch(radar,/data-ye-wheel-card|ye-wheel-zone-label/);
  assert.equal((radar.match(/data-wheel-name=/g)||[]).length,6);
  assert.match(radar,/自己的&lt;维度&gt;/);
  assert.equal((radar.match(/class="wheel-ring"/g)||[]).length,5);
  assert.equal((radar.match(/<circle [^>]*r="5"/g)||[]).length,12);
  assert.match(plain(html),/示例.*心力投入.*满意度/);
  assert.equal(hostTimerStep(hostSteps.find(s=>s.id==='wheel-define'),'wheel:placement:1'),null);
  d.currentStepId='wheel-observe';d.currentSubStepId='0';html=stepView(d,'host',{});
  assert.match(html,/data-ye-wheel-variant="overview"/);
  assert.doesNotMatch(html,/wheel-radar|wheel-legend/);
  assert.equal((html.match(/data-ye-wheel-card=/g)||[]).length,9);
  assert.match(plain(html),/心力/);assert.doesNotMatch(plain(html),/逐一看看每个维度|用颜色的深浅|自由书写3分钟/);
  assert.match(plain(html),/每人约2分钟/);assert.equal(hostSteps.find(s=>s.id==='wheel-observe').timerSeconds,120);const shareShell=shell(d,'host',stepView(d,'host',{}),{});assert.match(shareShell,/data-ye-host-timer/);assert.doesNotMatch(shareShell,/ye-host-timer-label|ye-host-timer-status|尚未开始|已暂停|计时中/);
  assert.deepEqual(hostSteps.filter(s=>s.group==='04').map(s=>s.id),['wheel-define','wheel-observe']);
});
test('Host wheel migrations retain custom names and intentional blanks; placement reverses within one page',()=>{
 assert.deepEqual(restoreHostState({hostLayoutVersion:8,hostDimensionNames:Array(6).fill('')}).hostDimensionNames,hostWheelDefaults);
 const names=['自己的主题','','身体','','',''];assert.deepEqual(restoreHostState({hostLayoutVersion:8,hostDimensionNames:names}).hostDimensionNames,names);assert.deepEqual(restoreHostState({hostLayoutVersion:9,hostDimensionNames:Array(6).fill('')}).hostDimensionNames,Array(6).fill(''));
 const saved=restoreHostState({hostLayoutVersion:8,currentStepId:'wheel-supplement'});assert.equal(saved.currentStepId,'wheel-define');
 assert.equal(saved.currentSubStepId,'wheel:placement:1');
 const initial={currentStepId:'wheel-define',currentSubStepId:'0'};
 const first=hostMoveTarget(initial,1);
 assert.equal(first.sub,'wheel:placement:0');
 assert.equal(hostMoveTarget(saved,-1).sub,first.sub);
 assert.equal(hostMoveTarget(saved,1).id,'wheel-observe');
 assert.equal(hostMoveTarget({currentStepId:'wheel-observe'},-1).sub,'wheel:placement:1');
});
test('Host migration preserves old positions, custom dimensions and the selected writing topic',()=>{
  assert.equal(restoreHostState(null).currentStepId,'welcome');
  const mappings={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-define','04':'imagine-first','04-new':'imagine-new','05':'writing','06':'future','07':'blessing'};
  for(const [old,id] of Object.entries(mappings))assert.equal(restoreHostState({hostLayoutVersion:4,currentStepId:old}).currentStepId,id);
  assert.equal(restoreHostState({currentStepId:'02'}).currentStepId,'seasons');
  for(const [old,id] of Object.entries({'wheel-open':'wheel-define','wheel-review':'wheel-observe','wheel-focus':'imagine-new','imagine-compose':'imagine-new','writing-all':'writing'}))assert.equal(restoreHostState({hostLayoutVersion:5,currentStepId:old}).currentStepId,id);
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
test('Host imagination combines one chosen card with two revealed cards before sharing and resting',()=>{
  const steps=hostSteps.filter(s=>s.group==='03');
  assert.deepEqual(steps.map(s=>s.id),['imagine-first','imagine-new','break']);
  for(const step of steps.slice(0,2)){
    const html=stepView({...restoreHostState(),currentStepId:step.id},'host',{});
    assert.ok(html.includes('<h1>'+step.title+'</h1>'));
    assert.ok(html.includes(step.stage));
    for(const group of step.groups) for(const line of group) assert.ok(plain(html).includes(line));
  }
  const restored=restoreHostState({hostLayoutVersion:11,currentStepId:'imagine-share'});
  assert.equal(restored.currentSubStepId,'imagine-share');
  assert.match(stepView(restored,'host',{}),/data-story-phase="imagine-share"/);
  assert.ok(stepView(restored,'host',{}).includes(steps[1].actions[0]));
  const echo=stepView({...restored,currentSubStepId:'story:echo'},'host',{});
  assert.ok(echo.includes('它让我想到了……'));
  assert.ok(echo.indexOf(steps[1].revisit)>echo.indexOf('它让我想到了……'));
  assert.equal(hostMoveTarget(restored,1).sub,'story:echo');
  assert.equal(hostMoveTarget(restored,-1).sub,'0');
  assert.equal(hostMoveTarget({currentStepId:'break'},-1).sub,'story:echo');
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
  d.currentStepId='future';assert.match(shell(d,'host',stepView(d,'host',{}),{}),/02:00/);
  d.currentStepId='wheel-observe';assert.match(stepView(d,'host',{}),/is-accent/);
});

test('V3 warm-up separates all guided text from projection and shares only after both drawings',()=>{
  const stages=hostSteps.filter(s=>s.kind.startsWith('warmup-'));assert.deepEqual(stages.map(s=>s.id),['sense','draw','meet']);
  const d={...restoreHostState(),currentStepId:'sense'},visible=plain(stepView(d,'host',{}));
  assert.match(visible,/在年末与自己相遇/);assert.doesNotMatch(visible,/感官觉察 · 直觉涂鸦 · 彼此认识|感知 · 慢慢抵达此刻|感知此刻：|周围的空间、/);assert.match(visible,/给自己一点时间，感受此刻/);assert.match(visible,/感受自己的呼吸与身体/);
  const sensing=stepView(d,'host',{});assert.ok(sensing.indexOf('</h1>')<sensing.indexOf('ye-screen-breath')&&sensing.indexOf('ye-screen-breath')<sensing.indexOf('ye-screen-core'));
  assert.doesNotMatch(visible,/双脚可以自然地放在地面上|轮流说出一件|物品/);
  d.currentStepId='draw';let html=stepView(d,'host',{});assert.match(html,/data-ye-time-content aria-hidden="false"/);assert.doesNotMatch(html,/data-ye-action="host-expression"/);assert.doesNotMatch(html,/type="file"|textarea|天晴代表|雨天代表/);
  d.hostExpressionRevealed=true;html=stepView(d,'host',{});assert.match(html,/ye-screen-expression is-revealed/);assert.match(html,/data-ye-time-content aria-hidden="false"/);
  d.currentStepId='meet';html=stepView(d,'host',{});for(const direction of stages[2].directions)for(const line of direction.description.split('\n'))assert.ok(plain(html).includes(line));assert.match(plain(html),/每人约2分钟以内/);assert.match(plain(html),/不打断、不解读、不评价、不提供建议/);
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

test('Annual recall pairs five memory prompts with their clues before timed sharing',()=>{
  const recall=hostSteps.filter(s=>s.group==='02');
  assert.deepEqual(recall.map(s=>s.id),['seasons','seasons-questions','memory-share']);
  const view=id=>stepView({...restoreHostState(),currentStepId:id},'host',{});
  assert.equal((view('seasons').match(/<image /g)||[]).length,4);
  assert.equal(recall[1].clues.length,5);
  for(const [question,words] of recall[1].clues){
    assert.ok(plain(view(recall[1].id)).includes(question));
    for(const word of words.split(' '))assert.ok(plain(view(recall[1].id)).includes(word));
  }
  assert.equal(recall[2].timerSeconds,180);
  const sequence=['exploration','projective-cards',...recall.map(s=>s.id)];
  const sharing={currentStepId:'memory-share'},echo={...sharing,currentSubStepId:'memory:echo'};
  assert.equal(hostMoveTarget(sharing,1).sub,'memory:echo');
  assert.equal(hostMoveTarget(echo,-1).sub,'0');
  assert.equal(hostMoveTarget(echo,1).id,'imagine-first');
  assert.equal(hostMoveTarget({currentStepId:'imagine-first'},-1).sub,'memory:echo');
  for(let i=1;i<sequence.length;i++){
    assert.equal(hostMoveTarget({currentStepId:sequence[i-1]},1).id,sequence[i]);
    assert.equal(hostMoveTarget({currentStepId:sequence[i]},-1).id,sequence[i-1]);
  }
});

test('Host uses two rounds of physical cards and closes with a blessing by drawing lots',()=>{
  const view=id=>plain(stepView({...restoreHostState(),currentStepId:id},'host',{}));
  assert.match(view('seasons'),/选择图卡/);
  assert.match(view('imagine-new'),/随机抽取5张.*其中2张依次翻开.*剩余3张/);
  assert.match(view('wheel-define'),/手上全部图卡/);
  assert.match(view('blessing'),/如果愿意.*名字或昵称.*抽签结果交换祝福/);
  for(const step of hostSteps)assert.doesNotMatch(view(step.id),/诗歌卡|抽卡补全|回望四季|天使卡|设计用意/);
});
