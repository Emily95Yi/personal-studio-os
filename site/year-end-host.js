import { escapeHtml as esc } from './html.js';
import { hostSteps, dimensions, seasons, writingGroups } from './year-end-config.js';
import { hostGroups } from './year-end-host-config.js';

export const HOST_LAYOUT_VERSION = 5;
export function restoreHostState(saved = {}) {
  const previous={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-open','04':'imagine-first','04-new':'imagine-new','05':'writing-start','06':'future','07':'poem'};
  const original={'00':'welcome','01':'sense','02':'seasons','03':'wheel-open','04':'imagine-first','05':'writing-start','06':'future','07':'poem'};
  const id=saved?.hostLayoutVersion>=5 ? saved.currentStepId : (saved?.hostLayoutVersion>=2 ? previous : original)[saved?.currentStepId??'00'];
  return {started:true,currentStepId:hostSteps.some(s=>s.id===id)?id:'welcome',currentSubStepId:'0',hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof saved?.hostDimensionNames?.[i]==='string'?saved.hostDimensionNames[i].slice(0,32):''),
  };
}
const text=value=>esc(value??'').replaceAll('\n','<br>');
const actions=rows=>`<ul class="ye-screen-actions">${rows.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`;
const questions=(rows,{colored=false,writing=false}={})=>`<ul class="ye-screen-questions${colored?' is-colored':''}${writing?' is-writing':''}">${rows.map((q,i)=>`<li${colored?` class="ye-tone-${i}"`:''}>${esc(q)}</li>`).join('')}</ul>`;
const section=(label,body)=>`<section class="ye-screen-section"><h2 class="ye-screen-label">${esc(label)}</h2>${body}</section>`;
const share=step=>step.sharing?`<p class="ye-screen-share">${step.shareTime?`<strong>${esc(step.shareTime)}</strong>`:''}${esc(step.sharing)}</p>`:'';
const current=draft=>hostSteps.find(s=>s.id===draft.currentStepId)??hostSteps[0];
const qrIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3z"/></g><path fill="currentColor" d="M5 5h2v2H5zM17 5h2v2h-2zM5 17h2v2H5zM12 12h3v3h-3zM18 12h3v2h-3zM16 16h2v2h-2zM12 18h2v3h-2zM18 19h3v2h-3z"/></svg>';
export function hostCards(count=3) {
  const poses=count===1?[[120,125,-4]]:count===2?[[35,70,-7],[205,215,5]]:[[30,70,-10],[225,130,7],[125,330,-3]];
  return `<svg class="ye-screen-card-diagram" viewBox="0 0 500 680" role="img" aria-label="${count}张抽象图卡的组合示意" data-ye-card-count="${count}">${poses.map(([x,y,r],i)=>`<rect x="${x}" y="${y}" width="230" height="310" rx="18" transform="rotate(${r} ${x+115} ${y+155})" fill="${['#e4ebd9','#f2e7ce','#e7e1f0'][i]}" stroke="#d6ddd2" stroke-width="2"/>`).join('')}</svg>`;
}
const seasonSymbols=()=>`<div class="ye-screen-season-symbols" aria-label="春夏秋冬">${seasons.map((s,i)=>`<span class="ye-tone-${i}">${esc(s.title)}</span>`).join('')}</div>`;
const breath=()=>'<svg class="ye-screen-breath" viewBox="0 0 400 100" aria-hidden="true"><path d="M15 68C90 68 96 25 172 25s83 43 158 43h55" fill="none" stroke="#b8d0d1" stroke-width="3"/><path d="M15 83c75 0 81-43 157-43s83 43 158 43h55" fill="none" stroke="#e1d9ea" stroke-width="2"/></svg>';
const writingNav=step=>`<nav class="ye-screen-writing-nav" aria-label="自由选择书写方向">${[{id:'writing-start',label:'共同起点'},...writingGroups.map((g,i)=>({id:'writing-'+i,label:g.title})),{id:'writing-all',label:'全部方向'}].map(s=>`<button type="button" data-ye-step="${s.id}" ${step.id===s.id?'aria-current="page"':''}>${esc(s.label)}</button>`).join('')}</nav>`;
export function hostShell(draft,content) {
  const step=current(draft),first=id=>hostSteps.find(s=>s.group===id).id;
  const menu=hostGroups.map(g=>`<div class="ye-screen-menu-group"><strong>${g.id} ${esc(g.title.split('：')[0])}</strong>${hostSteps.filter(s=>s.group===g.id).map((s,i)=>`<button type="button" data-ye-step="${s.id}" ${step.id===s.id?'aria-current="step"':''}><span>${String.fromCharCode(65+i)}</span>${esc(s.stage??g.title.split('：')[0])}</button>`).join('')}</div>`).join('');
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><div class="ye-screen-brand"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="" width="52" height="32"><span>一期一会<small>in Tokyo</small></span></a><span class="ye-screen-position" aria-label="当前环节">${step.group?step.group+' / 07':step.id==='welcome'?'欢迎':'手帐整理'}</span></div><nav class="ye-screen-progress" aria-label="七个体验环节">${hostGroups.map(g=>`<button type="button" data-ye-step="${first(g.id)}" aria-label="${esc(g.id+' '+g.title)}" ${step.group===g.id?'aria-current="step"':''}>${g.id}</button>`).join('')}</nav><div class="ye-screen-header-actions"><button type="button" class="ye-screen-qr" data-ye-action="qr" aria-label="参加者入口二维码" title="参加者入口二维码">${qrIcon}</button><button type="button" data-ye-action="fullscreen">全屏</button><button type="button" data-ye-action="settings" aria-label="更多设置">···</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开活动环节">环节</summary><nav aria-label="环节与子阶段"><button type="button" data-ye-step="welcome" ${step.id==='welcome'?'aria-current="step"':''}>欢迎与入场</button>${menu}<button type="button" data-ye-step="journal" ${step.id==='journal'?'aria-current="step"':''}>整理我的年度手帐</button></nav></details><button type="button" class="ye-screen-control-toggle" data-ye-action="host-controls" aria-label="显示或隐藏主持控制">控制</button><main id="main" class="ye-screen-main${step.kind==='arrival'?' ye-screen-main-welcome':''}" tabindex="-1">${content}</main><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function hostNotes(draft) {
  const step=current(draft),notes=step.notes??['按参加者的节奏留出停顿。可以跳过不想回答的问题，不催促切换。'];
  return `<h2>${esc(step.stage??step.title)} · 主持备注</h2><p>仅在退出全屏后查看。进入全屏时此面板会关闭。</p><ul class="ye-screen-notes">${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`;
}
export function hostPage(draft) {
  const step=current(draft);
  if(step.kind==='arrival')return welcomePage(step);
  const core=step.prompt?`<p class="ye-screen-core">${text(step.prompt)}</p>`:'';
  let body='';
  if(step.kind==='sense')body=`<div class="ye-screen-sense">${breath()}${actions(step.actions)}${share(step)}</div>`;
  if(step.kind==='draw')body=`<div class="ye-screen-two-columns">${section('把感受留在纸上',actions(step.actions))}${section('可以往这里感受',questions(step.optional))}</div>`;
  if(step.kind==='seasons')body=`<div class="ye-screen-two-columns is-seasons">${section('为四季留下片段',seasonSymbols()+actions(step.actions))}${section('可选的探索方向',questions(step.optional,{colored:true}))}</div>`;
  if(step.kind==='wheel')body=`<div class="ye-screen-illustrated is-wheel"><div class="ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames)}</div><div>${section('摆放图卡，展开联想',actions(step.actions))}${share(step)}</div></div>`;
  if(step.kind==='reflection')body=section('整体回看',actions(step.actions))+questions(step.optional,{colored:true});
  if(step.kind==='focus')body=`<div class="ye-screen-illustrated">${hostCards(1)}${section('留住想停留的画面',actions(step.actions))}</div>`;
  if(step.kind==='imagine')body=`<div class="ye-screen-illustrated is-imagine">${hostCards(step.cardCount)}<div class="ye-screen-image-copy">${section('让场景慢慢展开',actions(step.actions))}${section('可选的探索方向',questions(step.optional))}</div></div>`;
  if(step.kind==='writing-start')body=`<div class="ye-screen-writing-start"><p class="ye-screen-writing-lead">${esc(step.lead)}</p><div class="ye-screen-writing-invitation">${step.actions.map(p=>`<p>${esc(p)}</p>`).join('')}</div><p class="ye-screen-writing-guidance">${esc(step.guidance)}</p></div>`;
  if(step.kind==='writing-topic')body=`<div class="ye-screen-writing-focus ye-tone-${step.tone}"><p class="ye-screen-topic-intro">${esc(step.topicIntro)}</p>${questions(step.optional,{writing:true})}</div>`;
  if(step.kind==='writing-overview')body=`<p class="ye-screen-lead">${esc(step.lead)}</p><div class="ye-screen-writing-overview">${writingGroups.map((g,i)=>`<button type="button" class="ye-tone-${i}" data-ye-step="writing-${i}"><h2>${esc(g.title)}</h2><p>${esc(g.intro)}</p><span>进入这个方向 ↗</span></button>`).join('')}</div>`;
  if(step.kind==='future')body=`<div class="ye-screen-future-directions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.title)}</h2><p>${esc(d.question)}</p></section>`).join('')}</div><div class="ye-screen-future-action">${step.actions.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`;
  if(step.kind==='poem')body=`<div class="ye-screen-poem">${actions(step.actions)}</div>`;
  if(step.kind==='journal')body=`${actions(step.actions)}<div class="ye-screen-journal-entry"><button type="button" data-ye-action="qr">${qrIcon}<span>打开参加者二维码</span></button></div>`;
  const writing=step.group==='05';
  return `<article class="ye-screen-page ye-screen-page-${step.kind}${writing?' is-writing':''}" data-ye-host-page="${step.id}"><header class="ye-screen-heading"><p class="ye-screen-form">${esc(step.subtitle)}</p><h1>${esc(step.title)}</h1>${step.stage?`<p class="ye-screen-stage">${esc(step.stage)}</p>`:''}</header>${core}<div class="ye-screen-body">${body}</div>${writing?writingNav(step):''}${step.hint?`<p class="ye-screen-hint">${esc(step.hint)}</p>`:''}</article>`;
}
export function hostWheel(names = []) {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="5"/>`;
  }).join('');
  return `<div class="ye-screen-wheel"><svg viewBox="0 0 400 400" aria-hidden="true">${sectors}</svg>${Array.from({length:6},(_,i)=>`<input type="text" data-ye-host-dimension="${i}" value="${esc(names[i] ?? '')}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false">`).join('')}</div>`;
}

function welcomePage(step) {
  const title=`<h1 class="ye-screen-welcome-title" aria-label="${esc(step.title)}"><svg viewBox="20 460 1050 640" aria-hidden="true" focusable="false"><defs><filter id="ye-welcome-navy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.0941 0 0 0 0 0.2314 0 0 0 0 0.4078 -0.2126 -0.7152 -0.0722 0 1"/></filter></defs><image filter="url(#ye-welcome-navy)" href="./year-end-welcome-title.png" width="1086" height="1448"/></svg></h1>`;
  return `<article class="ye-screen-page ye-screen-page-arrival" data-ye-host-page="welcome"><div class="ye-screen-copy"><header class="ye-screen-heading">${title}<p class="ye-screen-subtitle">${text(step.intro)}</p></header><section class="ye-screen-arrival">${actions(step.actions)}</section></div><aside class="ye-screen-welcome-poster"><img src="./year-end-welcome-poster.png" alt="活动海报：投射图卡DeepTalk，自由书写，自我对话" width="1086" height="1448"></aside></article>`;
}
