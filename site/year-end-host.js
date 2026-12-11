import { escapeHtml as esc } from './html.js';
import { hostSteps, dimensions } from './year-end-config.js';
import { hostGroups, hostWheelDefaults } from './year-end-host-config.js';
import { normalizeWritingSettings } from './year-end-host-player.js';
import { explorationView, explorationReviewView } from './year-end-exploration-view.js';

export const HOST_LAYOUT_VERSION = 9;
export function restoreHostState(saved = {}) {
  const previous={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-open','04':'imagine-first','04-new':'imagine-new','05':'writing-start','06':'future','07':'poem'};
  const original={'00':'welcome','01':'sense','02':'seasons','03':'wheel-open','04':'imagine-first','05':'writing-start','06':'future','07':'poem'};
  const old=saved?.hostLayoutVersion>=5 ? saved.currentStepId : (saved?.hostLayoutVersion>=2 ? previous : original)[saved?.currentStepId??'00'];
  const replacements={'wheel-open':'wheel-define','wheel-review':'wheel-reflect','wheel-focus':'wheel-resonate','imagine-compose':'imagine-next','writing-start':'writing','writing-all':'writing'};
  const topic=/^writing-([0-4])$/.exec(old??'');
  const id=old==='wheel-supplement'?'wheel-classify':topic?'writing':replacements[old]??old;
  const names=Array.isArray(saved?.hostDimensionNames)&&(saved.hostLayoutVersion>=9||saved.hostDimensionNames.some(name=>typeof name==='string'&&name.trim()))?saved.hostDimensionNames:hostWheelDefaults;
  const wheelPhase=old==='wheel-supplement'?1:saved?.hostWheelPhase===1?1:0;
  return {started:true,currentStepId:hostSteps.some(s=>s.id===id)?id:'welcome',currentSubStepId:id==='wheel-classify'?'wheel:placement:'+wheelPhase:id==='draw'&&saved?.hostExpressionRevealed===true?'warmup:time':'0',hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostExpressionRevealed:saved?.hostExpressionRevealed===true,
    hostWritingTopic:topic?Number(topic[1]):Math.max(0,Math.min(4,Math.trunc(Number(saved?.hostWritingTopic)||0))),
    hostWritingSettings:normalizeWritingSettings(saved?.hostWritingSettings),
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof names[i]==='string'?names[i].slice(0,32):''),
    hostWheelPhase:wheelPhase,
    hostKeywordPositions:saved?.hostKeywordPositions&&typeof saved.hostKeywordPositions==='object'?saved.hostKeywordPositions:{},
    hostTimers:saved?.hostTimers&&typeof saved.hostTimers==='object'?saved.hostTimers:{},
  };
}
// Both expression prompts are visible immediately; each navigation gesture changes page.
export function hostMoveTarget(draft,delta) {
  if(delta!==1&&delta!==-1)return null;
  if(draft.currentStepId==='wheel-classify'){
    if(delta===1&&draft.hostWheelPhase!==1)return {id:'wheel-classify',wheelPhase:1};
    if(delta===-1&&draft.hostWheelPhase===1)return {id:'wheel-classify',wheelPhase:0};
  }
  const next=hostSteps[hostSteps.findIndex(step=>step.id===draft.currentStepId)+delta];
  return next?{id:next.id,...(next.id==='wheel-classify'?{wheelPhase:delta<0?1:0}:{reveal:next.id==='draw'})}:null;
}
const text=value=>esc(value??'').replaceAll('\n','<br>');
// Keep clauses together when a column has room; only a clause wider than the column may wrap internally.
const copy=value=>String(value??'').split('\n').map(line=>(line.match(/[^，。？！；：]+[，。？！；：]?/gu)??[]).map(phrase=>`<span class="ye-screen-phrase">${esc(phrase)}</span>`).join('')).join('<br>');
const actions=rows=>`<ul class="ye-screen-actions">${rows.map(q=>`<li>${copy(q)}</li>`).join('')}</ul>`;
const questions=(rows,{colored=false,accent=false,writing=false}={})=>`<ul class="ye-screen-questions${colored?' is-colored':''}${accent?' is-accent':''}${writing?' is-writing':''}">${rows.map((q,i)=>`<li${colored||accent?` class="ye-tone-${i}"`:''}>${copy(q)}</li>`).join('')}</ul>`;
const section=(label,body)=>`<section class="ye-screen-section">${label?`<h2 class="ye-screen-label">${esc(label)}</h2>`:''}${body}</section>`;
const share=step=>step.sharing?`<p class="ye-screen-share">${step.shareTime?`<strong>${esc(step.shareTime)}</strong>`:''}${esc(step.sharing)}</p>`:'';
const current=draft=>hostSteps.find(s=>s.id===draft.currentStepId)??hostSteps[0];
const qrIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3z"/></g><path fill="currentColor" d="M5 5h2v2H5zM17 5h2v2h-2zM5 17h2v2H5zM12 12h3v3h-3zM18 12h3v2h-3zM16 16h2v2h-2zM12 18h2v3h-2zM18 19h3v2h-3z"/></svg>';
export function hostCards(count=1) {
  const poses=count===1?[[120,125,-4]]:[[35,70,-7],[205,215,5]];
  return `<svg class="ye-screen-card-diagram" viewBox="0 0 500 680" role="img" aria-label="${poses.length}张抽象图卡的组合示意" data-ye-card-count="${poses.length}">${poses.map(([x,y,r],i)=>`<rect x="${x}" y="${y}" width="230" height="310" rx="18" transform="rotate(${r} ${x+115} ${y+155})" fill="${['#e4ebd9','#f2e7ce'][i]}" stroke="#d6ddd2" stroke-width="2"/>`).join('')}</svg>`;
}
const storyRoles=()=>`<div class="ye-screen-story-roles" role="img" aria-label="原有故事与新图卡上方并列，新的情境与内在品质下方并列" data-ye-card-count="4">${[
  ['第一张图卡','故事起点'],['第二张图卡','新的联想'],['第三张图卡','灵感或阻碍'],['天使卡','内在品质'],
].map(([name,role],i)=>`<div class="ye-screen-story-card ye-tone-${i}" data-ye-card-role="${i}"><strong>${name}</strong><span>${role}</span></div>`).join('')}</div>`;
const breath=()=>'<svg class="ye-screen-breath" viewBox="0 0 400 100" aria-hidden="true"><path d="M15 68C90 68 96 25 172 25s83 43 158 43h55" fill="none" stroke="#b8d0d1" stroke-width="3"/><path d="M15 83c75 0 81-43 157-43s83 43 158 43h55" fill="none" stroke="#e1d9ea" stroke-width="2"/></svg>';
function writingBody(step,draft) {
  const active=draft.hostWritingTopic??0;
  return `<div class="ye-screen-writing-origin"><p class="ye-screen-writing-lead">${esc(step.lead)}</p><p class="ye-screen-writing-guidance">${copy(step.guidance)}</p></div><div class="ye-screen-writing-topics" role="tablist" aria-label="自由选择书写方向">${step.topics.map((g,i)=>`<button type="button" id="ye-writing-tab-${i}" role="tab" class="ye-tone-${i}" data-ye-writing-topic="${i}" aria-controls="ye-writing-panel-${i}" aria-selected="${i===active}" tabindex="${i===active?0:-1}"><span>${String(i+1).padStart(2,'0')}</span>${esc(g.title)}</button>`).join('')}</div><div class="ye-screen-writing-panels">${step.topics.map((g,i)=>`<section id="ye-writing-panel-${i}" role="tabpanel" aria-labelledby="ye-writing-tab-${i}" class="ye-screen-writing-panel ye-tone-${i}${i===active?' is-current':''}" data-ye-writing-panel="${i}" ${i!==active?'inert aria-hidden="true"':''}><h2 class="ye-screen-topic-intro">${esc(g.intro)}</h2>${questions(g.optional,{writing:true})}</section>`).join('')}</div><div class="ye-screen-writing-playback"><div class="ye-screen-writing-progress" aria-hidden="true"><span data-ye-writing-progress></span></div><span data-ye-writing-status>自动轮播</span></div>`;
}
export function hostShell(draft,content) {
  const step=current(draft),first=id=>hostSteps.find(s=>s.group===id).id;
  const menu=hostGroups.map(g=>`<div class="ye-screen-menu-group"><strong>${g.id} ${esc(g.title.split('：')[0])}</strong>${hostSteps.filter(s=>s.group===g.id).map((s,i)=>`<button type="button" data-ye-step="${s.id}" ${step.id===s.id?'aria-current="step"':''}><span>${String.fromCharCode(65+i)}</span>${esc(s.menuLabel??s.stage??g.title.split('：')[0])}</button>`).join('')}</div>`).join('');
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><div class="ye-screen-brand"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="" width="52" height="32"><span>一期一会<small>in Tokyo</small></span></a><span class="ye-screen-position" aria-label="当前环节">${step.group?step.group+' / 07':step.id==='welcome'?'欢迎':'手帐整理'}</span></div><nav class="ye-screen-progress" aria-label="七个体验环节">${hostGroups.map(g=>`<button type="button" data-ye-step="${first(g.id)}" aria-label="${esc(g.id+' '+g.title)}" ${step.group===g.id?'aria-current="step"':''}>${g.id}</button>`).join('')}</nav><div class="ye-screen-header-actions"><button type="button" class="ye-screen-qr" data-ye-action="qr" aria-label="参加者入口二维码" title="参加者入口二维码">${qrIcon}</button><button type="button" data-ye-action="fullscreen">全屏</button><button type="button" data-ye-action="settings" aria-label="更多设置">···</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开活动环节">环节</summary><nav aria-label="环节与子阶段"><button type="button" data-ye-step="welcome" ${step.id==='welcome'?'aria-current="step"':''}>欢迎与入场</button>${menu}<button type="button" data-ye-step="journal" ${step.id==='journal'?'aria-current="step"':''}>整理我的年度手帐</button></nav></details><main id="main" class="ye-screen-main${step.kind==='arrival'?' ye-screen-main-welcome':''}" tabindex="-1">${content}</main>${step.timerSeconds?hostTimer(step):''}<aside class="ye-screen-margin-art" aria-hidden="true">${hostOrnament(step)}</aside><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function hostNotes(draft) {
  const step=current(draft),notes=step.notes??['按参加者的节奏留出停顿。可以跳过不想回答的问题，不催促切换。'];
  const script=step.script?`<section class="ye-screen-script"><h3>连续引导词</h3>${step.script.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`:'';
  const transition=step.transition?`<section class="ye-screen-script"><h3>过渡到四季回顾</h3>${step.transition.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`:'';
  return `<h2>${esc(step.stage??step.title)} · 主持备注</h2><p>仅在退出全屏后查看。进入全屏时此面板会关闭。</p><ul class="ye-screen-notes">${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${script}${transition}`;
}
function expressionBody(step){
  return `<div class="ye-screen-expression is-revealed" data-ye-expression><section class="ye-screen-expression-weather"><p class="ye-screen-expression-question">${copy(step.weather.prompt)}</p><p class="ye-screen-expression-action">${copy(step.weather.action)}</p></section><section class="ye-screen-expression-time"><div class="ye-screen-time-content" data-ye-time-content aria-hidden="false"><p class="ye-screen-expression-question">${copy(step.time.prompt)}</p><p class="ye-screen-expression-action">${copy(step.time.action)}</p></div></section></div>`;
}
export function hostPage(draft) {
  const step=current(draft);
  if(step.kind==='arrival')return welcomePage(step);
  if(step.kind==='exploration')return `<article class="ye-screen-page ye-screen-page-exploration" data-ye-host-page="${step.id}">${explorationView()}</article>`;
  const imagination=step.group==='04';
  const core=step.prompt&&!imagination?`<p class="ye-screen-core">${text(step.prompt)}</p>`:'';
  let body='';
  if(step.kind==='exploration-review')body=explorationReviewView();
  if(step.kind==='warmup-sense')body=`<div class="ye-screen-warmup-sense">${step.lines.map(line=>`<p>${copy(line)}</p>`).join('')}</div>`;
  if(step.kind==='warmup-expression')body=expressionBody(step);
  if(step.kind==='warmup-meet')body=`<p class="ye-screen-warmup-lead">${esc(step.lead)}</p><div class="ye-screen-introductions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.question)}</h2><p>${copy(d.description)}</p></section>`).join('')}</div><p class="ye-screen-warmup-time">${esc(step.shareTime)}</p><div class="ye-screen-warmup-listening" aria-label="倾听提示">${step.listening.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`;
  if(step.kind==='year-instructions')body=`<div class="ye-year-instructions">${step.actions.map(line=>`<p>${esc(line)}</p>`).join('')}</div><div class="ye-year-keywords" aria-label="唤醒记忆的关键词">${step.perspectives.map(([label],i)=>`<span class="ye-year-keyword ye-tone-${i%4}">${esc(label)}</span>`).join('')}</div>`;
  if(step.kind==='year-questions')body=`<div class="ye-year-compact-instructions">${step.compact.map(line=>`<p>${esc(line)}</p>`).join('')}</div><div class="ye-year-question-layout"><div class="ye-screen-year-perspectives">${step.perspectives.map(([label,prompt])=>`<div class="ye-screen-year-row"><h2>${esc(label)}</h2><p>${copy(prompt)}</p></div>`).join('')}</div><aside class="ye-year-extensions" aria-label="更多记忆线索">${step.extensions.map((word,i)=>`<span class="ye-tone-${i%4}">${esc(word)}</span>`).join('')}</aside></div>`;
  if(step.kind==='wheel-define')body=`<div class="ye-wheel-define-layout"><div class="ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames,'define')}</div><div class="ye-wheel-definition-copy"><div class="ye-wheel-definition-guidance">${step.actions.map(line=>`<p>${copy(line)}</p>`).join('')}</div><div class="ye-wheel-dimensions" aria-label="六个可调整的默认维度">${draft.hostDimensionNames.map((name,i)=>`<label class="ye-tone-${i%5}"><span>${i+1}</span><input type="text" data-ye-host-dimension="${i}" value="${esc(name)}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false"></label>`).join('')}</div></div></div><div class="ye-wheel-keywords" data-ye-keyword-cloud aria-label="可拖动的维度参考词">${step.keywords.map((word,i)=>`<button type="button" data-ye-wheel-keyword="${i}" class="ye-tone-${i%5}" aria-label="${esc(word)}，可拖动或用方向键移动">${esc(word)}</button>`).join('')}</div>`;
  if(step.kind==='wheel-placement')body=`<div class="ye-wheel-placement-layout ${draft.hostWheelPhase===1?'is-supplement':''}" data-ye-wheel-placement data-phase="${draft.hostWheelPhase===1?1:0}"><div class="ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames,'placement')}</div><div>${actions(step.actions)}<div class="ye-wheel-phase-controls" aria-label="图卡放置示意"><button type="button" data-ye-action="host-wheel-phase" data-phase="0" aria-pressed="${draft.hostWheelPhase!==1}">放入上一轮的卡</button><button type="button" data-ye-action="host-wheel-phase" data-phase="1" aria-pressed="${draft.hostWheelPhase===1}">抽卡补全</button></div></div></div>`;
  if(step.kind==='wheel-global')body=`<div class="ye-wheel-global-guidance">${step.actions.map(line=>`<p>${copy(line)}</p>`).join('')}</div>`;
  if(step.kind==='reflection')body=actions(step.actions)+questions(step.optional??[],{accent:true});
  if(step.kind==='sharing')body=`<div class="ye-screen-sharing"><div>${section('轮流向大家介绍',actions(step.actions))}<p class="ye-screen-share"><strong>${esc(step.shareTime)}</strong></p></div>${section('一起倾听',questions(step.listening))}</div>`;
  if(step.kind==='resonance')body=`<div class="ye-screen-resonance">${step.sources.map((s,i)=>`<section class="ye-tone-${i}"><h2>${esc(s.title)}</h2><p>${copy(s.action)}</p></section>`).join('')}</div><div class="ye-screen-resonance-questions">${questions(step.optional)}</div>`;
  if(step.kind==='wheel-reflection')body=`<p class="ye-screen-reflect-guidance">${copy(step.guidance)}</p><div class="ye-screen-reflect-regions">${step.exploration.map(g=>section(g.title,questions(g.questions,{accent:true}))).join('')}</div>`;
  if(step.kind==='imagine')body=`<div class="ye-screen-illustrated is-imagine">${hostCards(step.cardCount)}<div class="ye-screen-image-copy">${section('',actions(step.actions))}${section('',questions(step.optional))}</div></div>`;
  if(step.kind==='story-next')body=`<div class="ye-screen-illustrated is-imagine is-story">${storyRoles()}<div class="ye-screen-image-copy">${step.context?`<p class="ye-screen-story-context">${copy(step.context)}</p>`:''}${section('',actions(step.actions))}${section('',questions(step.optional))}</div></div>`;
  if(step.kind==='writing')body=writingBody(step,draft);
  if(step.kind==='future')body=`<div class="ye-screen-future-directions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.title)}</h2><p>${copy(d.question)}</p></section>`).join('')}</div><div class="ye-screen-future-action">${step.actions.map(p=>`<p>${copy(p)}</p>`).join('')}</div>`;
  if(step.kind==='poem')body=`<div class="ye-screen-poem">${actions(step.actions)}</div>`;
  if(step.kind==='journal')body=`${actions(step.actions)}<div class="ye-screen-journal-entry"><button type="button" data-ye-action="qr">${qrIcon}<span>打开参加者二维码</span></button></div>`;
  const writing=step.group==='05';
  const hint=step.hint?`<p class="ye-screen-hint">${copy(step.hint)}</p>`:'';
  const article = `<article class="ye-screen-page ye-screen-page-${step.kind}${writing?' is-writing':''}${imagination?' is-imagination':''}" data-ye-host-page="${step.id}"><header class="ye-screen-heading">${imagination?'<p class="ye-screen-form">图卡联想 · 随机性与想象力</p>':step.subtitle?`<p class="ye-screen-form">${esc(step.subtitle)}</p>`:''}<h1>${esc(imagination?step.prompt:step.title)}</h1>${step.kind==='warmup-sense'?breath():''}${step.stage&&!imagination?`<p class="ye-screen-stage">${esc(step.stage)}</p>`:''}</header>${core}<div class="ye-screen-body">${body}${imagination?hint:''}</div>${!imagination?hint:''}</article>`;
  return article;
}
export function hostWheel(names = [],variant='define') {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="6"/>`;
  }).join('');
  const positions=[[218,70,0,-6],[270,70,0,8],[245,267,2,-4],[83,177,4,7]];
  const waiting=[[320,170,1,5],[133,285,3,-6],[137,69,5,4]];
  const card=([x,y,zone,r],kind)=>`<g class="ye-wheel-card-${kind}"><rect data-ye-wheel-card="${kind}" data-zone="${zone}" x="${x}" y="${y}" width="40" height="57" rx="4" transform="rotate(${r} ${x+20} ${y+28})" fill="${kind==='existing'?'#fffdf9':'#f8f0df'}" stroke="#899f97" stroke-width="1.5"/></g>`;
  const cards=variant==='define'?'':positions.map(p=>card(p,'existing')).join('')+waiting.map(p=>card(p,'waiting')).join('');
  const labels=dimensions.map((_,i)=>{const angle=(-60+i*60)*Math.PI/180;return `<text x="${200+112*Math.cos(angle)}" y="${200+112*Math.sin(angle)}" class="ye-wheel-zone-label" text-anchor="middle" dominant-baseline="middle">${i+1}</text>`;}).join('');
  return `<div class="ye-screen-wheel" data-ye-wheel-variant="${variant}"><svg viewBox="0 0 400 400" role="img" aria-label="${variant==='define'?'六个可调整维度的生命之轮':'先放入四张回顾图卡，再抽卡补全六个区域'}">${sectors}${labels}${cards}</svg></div>`;
}

function hostTimer(step){
  const value=String(Math.floor(step.timerSeconds/60)).padStart(2,'0')+':'+String(step.timerSeconds%60).padStart(2,'0');
  return `<aside class="ye-host-timer" aria-label="手动计时器"><svg class="ye-timer-clock" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg><output data-ye-host-timer aria-label="剩余时间">${value}</output><button type="button" data-ye-action="host-timer-toggle" data-running="false" aria-label="开始计时" title="开始计时"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ye-timer-play" d="m8 5 11 7-11 7Z"/><path class="ye-timer-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg></button><button type="button" data-ye-action="host-timer-reset" aria-label="重置计时" title="重置计时"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8a8 8 0 1 1-1 7M5 3v5h5"/></svg></button></aside>`;
}

// Small hand-drawn motifs stay in the empty left gutter, outside all reading columns.
function hostOrnament(step){
  const motifs={
    '01':'<path d="M22 67c-10-16 1-30 17-25 7-22 35-18 38 1 20-5 29 19 13 30H28M26 95l-6 14m31-13-5 15m32-16-5 15"/><circle cx="78" cy="23" r="12"/>',
    '02':'<path d="M21 21h66v76H21zM21 39h66M36 13v17m34-17v17M32 53h10m13 0h10m-33 14h10m13 0h10M18 112c18-12 42 13 67 0"/>',
    '03':'<path d="M53 111V62M54 89C27 89 22 70 24 55c20 0 34 10 30 34ZM55 72c0-24 16-35 31-34 2 20-11 35-31 34ZM37 110h35"/><circle cx="44" cy="25" r="12"/><path d="m46 37 5 13m9-26 15-7M23 27l-12 3"/>',
    '04':'<path d="m20 30 45-8 15 70-45 8ZM41 19l42 4-6 43M31 64l12-18 18 19M44 79l17-4"/><circle cx="54" cy="40" r="5"/><path d="m76 112 4-9 4 9 9 4-9 4-4 9-4-9-9-4Z"/>',
    '05':'<path d="m22 91 4-20 43-48 14 13-43 48-18 7ZM26 71l14 13M62 31l14 13M15 110c18-9 30 7 45-2s21 6 32-1"/>',
    '06':'<path d="M17 104c15-7 25-20 28-37M44 68c-27-3-28-24-24-37 23 1 32 19 24 37ZM45 67c1-28 21-40 37-35 0 23-16 37-37 35ZM53 105l11-13 10 6 15-24M76 74h13v13"/>',
    '07':'<path d="M15 33c16-7 30-4 40 5 11-9 25-12 40-5v66c-16-5-29-3-40 5-11-8-24-10-40-5ZM55 38v66M27 51l15 2m-15 13 15 2m28-15 13-2m-13 17 13-2"/>',
  };
  return `<svg viewBox="0 0 110 145" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${motifs[step.group]??motifs['05']}<path d="M15 133c24-5 55 5 82-2" stroke="#d9cfb6"/></svg>`;
}

function welcomePage(step) {
  const title=`<h1 class="ye-screen-welcome-title" aria-label="${esc(step.title)}"><svg viewBox="20 460 1050 640" aria-hidden="true" focusable="false"><defs><filter id="ye-welcome-navy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.0941 0 0 0 0 0.2314 0 0 0 0 0.4078 -0.2126 -0.7152 -0.0722 0 1"/></filter></defs><image filter="url(#ye-welcome-navy)" href="./year-end-welcome-title.png" width="1086" height="1448"/></svg></h1>`;
  return `<article class="ye-screen-page ye-screen-page-arrival" data-ye-host-page="welcome"><div class="ye-screen-copy"><header class="ye-screen-heading">${title}<p class="ye-screen-subtitle">${text(step.intro)}</p></header><section class="ye-screen-arrival">${actions(step.actions)}</section></div><aside class="ye-screen-welcome-poster"><img src="./year-end-welcome-poster.png" alt="活动海报：投射图卡DeepTalk，自由书写，自我对话" width="1086" height="1448"></aside></article>`;
}
