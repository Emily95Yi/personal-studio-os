import { escapeHtml as esc } from './html.js';
import { hostSteps, dimensions, seasons } from './year-end-config.js';
import { hostGroups } from './year-end-host-config.js';
import { normalizeWritingSettings } from './year-end-host-player.js';

export const HOST_LAYOUT_VERSION = 8;
export function restoreHostState(saved = {}) {
  const previous={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-open','04':'imagine-first','04-new':'imagine-new','05':'writing-start','06':'future','07':'poem'};
  const original={'00':'welcome','01':'sense','02':'seasons','03':'wheel-open','04':'imagine-first','05':'writing-start','06':'future','07':'poem'};
  const old=saved?.hostLayoutVersion>=5 ? saved.currentStepId : (saved?.hostLayoutVersion>=2 ? previous : original)[saved?.currentStepId??'00'];
  const replacements={'wheel-open':'wheel-define','wheel-review':'wheel-reflect','wheel-focus':'wheel-resonate','imagine-compose':'imagine-next','writing-start':'writing','writing-all':'writing'};
  const topic=/^writing-([0-4])$/.exec(old??'');
  const id=topic?'writing':replacements[old]??old;
  return {started:true,currentStepId:hostSteps.some(s=>s.id===id)?id:'welcome',currentSubStepId:id==='draw'&&saved?.hostExpressionRevealed===true?'warmup:time':'0',hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostExpressionRevealed:saved?.hostExpressionRevealed===true,
    hostWritingTopic:topic?Number(topic[1]):Math.max(0,Math.min(4,Math.trunc(Number(saved?.hostWritingTopic)||0))),
    hostWritingSettings:normalizeWritingSettings(saved?.hostWritingSettings),
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof saved?.hostDimensionNames?.[i]==='string'?saved.hostDimensionNames[i].slice(0,32):''),
  };
}
// Expression has two manual reveals inside one page; every other stage keeps its existing navigation.
export function hostMoveTarget(draft,delta) {
  if(delta!==1&&delta!==-1)return null;
  if(draft.currentStepId==='draw'&&((delta>0&&!draft.hostExpressionRevealed)||(delta<0&&draft.hostExpressionRevealed)))return {id:'draw',reveal:delta>0};
  const next=hostSteps[hostSteps.findIndex(step=>step.id===draft.currentStepId)+delta];
  return next?{id:next.id,reveal:next.id==='draw'&&delta<0}:null;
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
  ['原有故事图卡','故事起点'],['新抽取的图卡','新的联想'],['灵感卡／障碍卡','新的情境'],['天使卡','内在品质'],
].map(([name,role],i)=>`<div class="ye-screen-story-card ye-tone-${i}" data-ye-card-role="${i}"><strong>${name}</strong><span>${role}</span></div>`).join('')}</div>`;
const seasonSymbols=()=>`<div class="ye-screen-season-symbols" aria-label="春夏秋冬">${seasons.map((s,i)=>`<span class="ye-tone-${i}">${esc(s.title)}</span>`).join('')}</div>`;
const breath=()=>'<svg class="ye-screen-breath" viewBox="0 0 400 100" aria-hidden="true"><path d="M15 68C90 68 96 25 172 25s83 43 158 43h55" fill="none" stroke="#b8d0d1" stroke-width="3"/><path d="M15 83c75 0 81-43 157-43s83 43 158 43h55" fill="none" stroke="#e1d9ea" stroke-width="2"/></svg>';
function writingBody(step,draft) {
  const active=draft.hostWritingTopic??0;
  return `<div class="ye-screen-writing-origin"><p class="ye-screen-writing-lead">${esc(step.lead)}</p><p class="ye-screen-writing-guidance">${copy(step.guidance)}</p></div><div class="ye-screen-writing-topics" role="tablist" aria-label="自由选择书写方向">${step.topics.map((g,i)=>`<button type="button" id="ye-writing-tab-${i}" role="tab" class="ye-tone-${i}" data-ye-writing-topic="${i}" aria-controls="ye-writing-panel-${i}" aria-selected="${i===active}" tabindex="${i===active?0:-1}"><span>${String(i+1).padStart(2,'0')}</span>${esc(g.title)}</button>`).join('')}</div><div class="ye-screen-writing-panels">${step.topics.map((g,i)=>`<section id="ye-writing-panel-${i}" role="tabpanel" aria-labelledby="ye-writing-tab-${i}" class="ye-screen-writing-panel ye-tone-${i}${i===active?' is-current':''}" data-ye-writing-panel="${i}" ${i!==active?'inert aria-hidden="true"':''}><h2 class="ye-screen-topic-intro">${esc(g.intro)}</h2>${questions(g.optional,{writing:true})}</section>`).join('')}</div><div class="ye-screen-writing-playback"><div class="ye-screen-writing-progress" aria-hidden="true"><span data-ye-writing-progress></span></div><span data-ye-writing-status>自动轮播</span></div>`;
}
export function hostShell(draft,content) {
  const step=current(draft),first=id=>hostSteps.find(s=>s.group===id).id;
  const menu=hostGroups.map(g=>`<div class="ye-screen-menu-group"><strong>${g.id} ${esc(g.title.split('：')[0])}</strong>${hostSteps.filter(s=>s.group===g.id).map((s,i)=>`<button type="button" data-ye-step="${s.id}" ${step.id===s.id?'aria-current="step"':''}><span>${String.fromCharCode(65+i)}</span>${esc(s.menuLabel??s.stage??g.title.split('：')[0])}</button>`).join('')}</div>`).join('');
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><div class="ye-screen-brand"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="" width="52" height="32"><span>一期一会<small>in Tokyo</small></span></a><span class="ye-screen-position" aria-label="当前环节">${step.group?step.group+' / 07':step.id==='welcome'?'欢迎':'手帐整理'}</span></div><nav class="ye-screen-progress" aria-label="七个体验环节">${hostGroups.map(g=>`<button type="button" data-ye-step="${first(g.id)}" aria-label="${esc(g.id+' '+g.title)}" ${step.group===g.id?'aria-current="step"':''}>${g.id}</button>`).join('')}</nav><div class="ye-screen-header-actions"><button type="button" class="ye-screen-qr" data-ye-action="qr" aria-label="参加者入口二维码" title="参加者入口二维码">${qrIcon}</button><button type="button" data-ye-action="fullscreen">全屏</button><button type="button" data-ye-action="settings" aria-label="更多设置">···</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开活动环节">环节</summary><nav aria-label="环节与子阶段"><button type="button" data-ye-step="welcome" ${step.id==='welcome'?'aria-current="step"':''}>欢迎与入场</button>${menu}<button type="button" data-ye-step="journal" ${step.id==='journal'?'aria-current="step"':''}>整理我的年度手帐</button></nav></details><button type="button" class="ye-screen-control-toggle" data-ye-action="host-controls" aria-label="显示或隐藏主持控制">控制</button><main id="main" class="ye-screen-main${step.kind==='arrival'?' ye-screen-main-welcome':''}" tabindex="-1">${content}</main><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function hostNotes(draft) {
  const step=current(draft),notes=step.notes??['按参加者的节奏留出停顿。可以跳过不想回答的问题，不催促切换。'];
  const script=step.script?`<section class="ye-screen-script"><h3>连续引导词</h3>${step.script.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`:'';
  const transition=step.transition?`<section class="ye-screen-script"><h3>过渡到四季回顾</h3>${step.transition.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`:'';
  return `<h2>${esc(step.stage??step.title)} · 主持备注</h2><p>仅在退出全屏后查看。进入全屏时此面板会关闭。</p><ul class="ye-screen-notes">${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${script}${transition}`;
}
function expressionBody(step,draft) {
  const revealed=!!draft.hostExpressionRevealed;
  return `<div class="ye-screen-expression${revealed?' is-revealed':''}" data-ye-expression><section class="ye-screen-expression-weather"><h2>${esc(step.weather.title)}</h2><p class="ye-screen-expression-question">${copy(step.weather.prompt)}</p><p class="ye-screen-expression-action">${copy(step.weather.action)}</p></section><section class="ye-screen-expression-time"><h2>${esc(step.time.title)}</h2><div id="ye-warmup-time" class="ye-screen-time-content" data-ye-time-content aria-hidden="${!revealed}" ${revealed?'':'inert'}><p class="ye-screen-expression-question">${copy(step.time.prompt)}</p><p class="ye-screen-expression-action">${copy(step.time.action)}</p></div><button type="button" class="ye-screen-expression-reveal" data-ye-action="host-expression" aria-controls="ye-warmup-time" aria-expanded="${revealed}" ${revealed?'hidden':''}>展开时间的线条 →</button></section></div>`;
}
export function hostPage(draft) {
  const step=current(draft);
  if(step.kind==='arrival')return welcomePage(step);
  const core=step.prompt?`<p class="ye-screen-core">${text(step.prompt)}</p>`:'';
  let body='';
  if(step.kind==='warmup-sense')body=`<div class="ye-screen-warmup-sense">${step.lines.map(line=>`<p>${copy(line)}</p>`).join('')}</div>`;
  if(step.kind==='warmup-expression')body=expressionBody(step,draft);
  if(step.kind==='warmup-meet')body=`<p class="ye-screen-warmup-lead">${esc(step.lead)}</p><div class="ye-screen-introductions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2><span>${String(i+1).padStart(2,'0')}</span>${esc(d.keyword)}</h2><h3>${esc(d.question)}</h3><p>${copy(d.description)}</p></section>`).join('')}</div><p class="ye-screen-warmup-time">${esc(step.shareTime)}</p><div class="ye-screen-warmup-listening" aria-label="倾听提示">${step.listening.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`;
  if(step.kind==='seasons')body=`<div class="ye-screen-two-columns is-seasons">${section('',seasonSymbols()+actions(step.actions))}${section('',questions(step.optional,{colored:true}))}</div>`;
  if(step.kind==='wheel')body=`<div class="ye-screen-illustrated is-wheel"><div class="ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames,step.wheelVariant)}</div><div>${section(step.wheelVariant==='define'?'写下自己的维度':step.wheelVariant==='classify'?'重新归类四季图卡':'为留白带来新的图像',actions(step.actions))}${share(step)}</div></div>`;
  if(step.kind==='reflection')body=actions(step.actions)+questions(step.optional,{accent:true});
  if(step.kind==='sharing')body=`<div class="ye-screen-sharing"><div>${section('轮流向大家介绍',actions(step.actions))}<p class="ye-screen-share"><strong>${esc(step.shareTime)}</strong></p></div>${section('一起倾听',questions(step.listening))}</div>`;
  if(step.kind==='resonance')body=`<div class="ye-screen-resonance">${step.sources.map((s,i)=>`<section class="ye-tone-${i}"><h2>${esc(s.title)}</h2><p>${copy(s.action)}</p></section>`).join('')}</div><div class="ye-screen-resonance-questions">${questions(step.optional)}</div>`;
  if(step.kind==='wheel-reflection')body=`<p class="ye-screen-reflect-guidance">${copy(step.guidance)}</p><div class="ye-screen-reflect-regions">${step.exploration.map(g=>section(g.title,questions(g.questions,{accent:true}))).join('')}</div>`;
  if(step.kind==='imagine')body=`<div class="ye-screen-illustrated is-imagine">${hostCards(step.cardCount)}<div class="ye-screen-image-copy">${section('让场景慢慢展开',actions(step.actions))}${section('',questions(step.optional))}</div></div>`;
  if(step.kind==='story-next')body=`<p class="ye-screen-story-context">${copy(step.context)}</p><div class="ye-screen-story-layout">${storyRoles()}${section('',actions(step.actions))}${section('',questions(step.optional))}</div>`;
  if(step.kind==='writing')body=writingBody(step,draft);
  if(step.kind==='future')body=`<div class="ye-screen-future-directions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.title)}</h2><p>${copy(d.question)}</p></section>`).join('')}</div><div class="ye-screen-future-action">${step.actions.map(p=>`<p>${copy(p)}</p>`).join('')}</div>`;
  if(step.kind==='poem')body=`<div class="ye-screen-poem">${actions(step.actions)}</div>`;
  if(step.kind==='journal')body=`${actions(step.actions)}<div class="ye-screen-journal-entry"><button type="button" data-ye-action="qr">${qrIcon}<span>打开参加者二维码</span></button></div>`;
  const writing=step.group==='05';
  return `<article class="ye-screen-page ye-screen-page-${step.kind}${writing?' is-writing':''}" data-ye-host-page="${step.id}"><header class="ye-screen-heading">${step.subtitle?`<p class="ye-screen-form">${esc(step.subtitle)}</p>`:''}<h1>${esc(step.title)}</h1>${step.kind==='warmup-sense'?breath():''}${step.stage?`<p class="ye-screen-stage">${esc(step.stage)}</p>`:''}</header>${core}<div class="ye-screen-body">${body}</div>${step.hint?`<p class="ye-screen-hint">${copy(step.hint)}</p>`:''}</article>`;
}
export function hostWheel(names = [],variant='define') {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="6"/>`;
  }).join('');
  const positions=[[218,70,0,-6],[270,70,0,8],[245,267,2,-4],[83,177,4,7]];
  const waiting=[[320,170,1,5],[133,285,3,-6],[137,69,5,4]];
  const cards=variant==='define'?'':positions.map(([x,y,zone,r])=>`<rect data-ye-wheel-card="existing" data-zone="${zone}" x="${x}" y="${y}" width="40" height="57" rx="4" transform="rotate(${r} ${x+20} ${y+28})" fill="#fffdf9" stroke="#899f97" stroke-width="1.5"/>`).join('')+(variant==='supplement'?waiting.map(([x,y,zone,r])=>`<rect data-ye-wheel-card="waiting" data-zone="${zone}" x="${x}" y="${y}" width="40" height="57" rx="4" transform="rotate(${r} ${x+20} ${y+28})" fill="none" stroke="#708e85" stroke-width="1.5" stroke-dasharray="5 4"/>`).join(''):'');
  return `<div class="ye-screen-wheel" data-ye-wheel-variant="${variant}"><svg viewBox="0 0 400 400" role="img" aria-label="${variant==='define'?'可自由命名的六区域生命之轮':variant==='classify'?'四张四季图卡进入六个区域，同一区域可放入多张':'已有图卡与等待补充图卡的区域'}">${sectors}${cards}</svg>${variant==='define'?Array.from({length:6},(_,i)=>`<input type="text" data-ye-host-dimension="${i}" value="${esc(names[i] ?? '')}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false">`).join(''):''}</div>`;
}

function welcomePage(step) {
  const title=`<h1 class="ye-screen-welcome-title" aria-label="${esc(step.title)}"><svg viewBox="20 460 1050 640" aria-hidden="true" focusable="false"><defs><filter id="ye-welcome-navy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.0941 0 0 0 0 0.2314 0 0 0 0 0.4078 -0.2126 -0.7152 -0.0722 0 1"/></filter></defs><image filter="url(#ye-welcome-navy)" href="./year-end-welcome-title.png" width="1086" height="1448"/></svg></h1>`;
  return `<article class="ye-screen-page ye-screen-page-arrival" data-ye-host-page="welcome"><div class="ye-screen-copy"><header class="ye-screen-heading">${title}<p class="ye-screen-subtitle">${text(step.intro)}</p></header><section class="ye-screen-arrival">${actions(step.actions)}</section></div><aside class="ye-screen-welcome-poster"><img src="./year-end-welcome-poster.png" alt="活动海报：投射图卡DeepTalk，自由书写，自我对话" width="1086" height="1448"></aside></article>`;
}
