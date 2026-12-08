import { escapeHtml as esc } from './html.js';
import { hostSteps, steps, writingGroups, dimensions } from './year-end-config.js';

export const HOST_LAYOUT_VERSION = 3;
export function restoreHostState(saved = {}) {
  const legacy = { '00':'01', '01':'02', '02':'03', '03':'03', '04':'04', '05':'05', '06':'06', '07':'07' };
  const id = saved?.hostLayoutVersion >= 2 ? saved.currentStepId : legacy[saved?.currentStepId ?? '00'];
  return { started:true, currentStepId:hostSteps.some(s=>s.id===id) ? id : '01', currentSubStepId:'0',
    hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof saved?.hostDimensionNames?.[i] === 'string' ? saved.hostDimensionNames[i].slice(0,32) : ''),
  };
}
const questions = rows => `<ol class="ye-screen-questions">${rows.map(q=>`<li>${esc(q)}</li>`).join('')}</ol>`;
const instructions = (rows, className = '') => `<ol class="ye-screen-instructions ${className}">${rows.map(q=>`<li>${esc(q)}</li>`).join('')}</ol>`;
const prompt = value => `<p class="ye-screen-prompt">${esc(value)}</p>`;
const intro = value => value ? `<p class="ye-screen-intro ye-screen-note">${esc(value)}</p>` : '';
const share = (value, time = '') => `<aside class="ye-screen-share ye-screen-panel ye-screen-topic-4">${time ? `<strong>${esc(time)}</strong>` : ''}<p>${esc(value)}</p></aside>`;
function leafArt() {
  return '<svg class="ye-screen-leaves" viewBox="0 0 340 330" fill="none" aria-hidden="true"><path d="M61 186C-5 70 100 33 145 20c28 72 23 137-61 172" fill="#eaf1e5"/><path d="m48 95 37 110m-26-75 25 9m-12 27 20-22" stroke="#b0bca3"/><path d="M160 255c-33-103 49-173 111-181 32 96 17 163-83 192" fill="#f4eace"/><path d="m243 130-73 152m55-116-26 12m1 44 31-9" stroke="#c6b982"/><path d="M224 302c-17-79 32-111 86-123 20 70 2 110-64 131" fill="#eee5f4"/><path d="m284 215-53 109m38-77-21 7" stroke="#bcb0cc"/></svg>';
}
export function hostWheel(names = []) {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="5"/>`;
  }).join('');
  return `<div class="ye-screen-wheel"><svg viewBox="0 0 400 400" aria-hidden="true">${sectors}</svg>${Array.from({length:6},(_,i)=>`<input type="text" data-ye-host-dimension="${i}" value="${esc(names[i] ?? '')}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false">`).join('')}</div>`;
}
export function hostShell(draft, content) {
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="一期一会 inTokyo" width="76" height="40"></a><div><button type="button" data-ye-action="qr">参加者入口</button><button type="button" data-ye-action="fullscreen">全屏</button><button type="button" data-ye-action="settings" aria-label="更多设置">···</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开环节目录">目录</summary><nav aria-label="活动环节">${hostSteps.map(s=>`<button type="button" data-ye-step="${s.id}" ${draft.currentStepId===s.id ? 'aria-current="step"' : ''}><span>${esc(s.number ?? s.id)}</span>${esc(s.id==='01' ? '欢迎与入场' : s.title)}</button>`).join('')}</nav></details><main id="main" class="ye-screen-main" tabindex="-1">${content}</main><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function hostPage(draft) {
  const step=hostSteps.find(s=>s.id===draft.currentStepId) ?? hostSteps[0];
  let body='';
  if(step.kind==='arrival') body=intro(step.intro)+`<div class="ye-screen-arrival"><div class="ye-screen-panel">${instructions(step.instructions)}</div><div class="ye-screen-panel ye-screen-topic-1 ye-screen-leaf-panel">${leafArt()}</div></div>`;
  if(step.kind==='relax') body=intro(step.intro)+`<div class="ye-screen-relax">${step.guidance.map((q,i)=>`<p class="ye-screen-panel ye-screen-topic-${i}">${esc(q)}</p>`).join('')}</div>`+share(step.sharing);
  if(step.kind==='seasons') {
    const season=steps.find(s=>s.id==='02');
    body=intro(step.intro+' '+step.instructions)+`<p class="ye-screen-writing-start">${esc(season.prompt)}</p><div class="ye-screen-season-questions ye-screen-panel-grid">${season.optional.map((q,i)=>`<section class="ye-screen-panel ye-screen-question-card ye-screen-topic-${i}"><h2><span>0${i+1}</span></h2><p>${esc(q)}</p></section>`).join('')}</div>`;
  }
  if(step.kind==='wheel') {
    const wheel=steps.find(s=>s.id==='03');
    body=intro(step.intro)+`<div class="ye-screen-wheel-panels ye-screen-panel-grid"><section class="ye-screen-panel"><h2><span>01</span>摆放图卡</h2>${instructions(step.instructions)}</section><section class="ye-screen-panel ye-screen-topic-1"><h2><span>02</span>自己的维度</h2>${hostWheel(draft.hostDimensionNames)}</section><section class="ye-screen-panel ye-screen-topic-3"><h2><span>03</span>停下来看看</h2>${prompt(wheel.prompt)}${questions(wheel.optional)}</section></div>`+share(step.sharing,step.shareTime);
  }
  if(step.kind==='imagine') body=intro(step.intro)+`<div class="ye-screen-imagine">${step.parts.map((part,i)=>`<section class="ye-screen-panel ye-screen-topic-${i}"><h2><span>0${i+1}</span>${esc(part.title)}</h2><p class="ye-screen-operation">${esc(part.instructions)}</p><p class="ye-screen-purpose">${esc(part.purpose)}</p>${prompt(part.prompt)}${questions(part.optional)}</section>`).join('')}</div>`;
  if(step.kind==='writing') body=`<p class="ye-screen-writing-note ye-screen-note">${esc(step.instructions)}</p><p class="ye-screen-writing-start">${esc(step.prompt)}</p><div class="ye-screen-writing-groups">${writingGroups.map((group,i)=>`<section class="ye-screen-writing-topic ye-screen-panel ye-screen-topic-${i}"><h2><span>0${i+1}</span>${esc(group.title)}</h2>${questions(group.optional)}</section>`).join('')}</div>`;
  if(step.kind==='future' || step.kind==='closing') body=intro(step.intro)+`<div class="ye-screen-final ye-screen-panel ye-screen-topic-3">${prompt(step.prompt)}${step.optional ? questions(step.optional) : ''}</div>`;
  return `<article class="ye-screen-page ye-screen-page-${step.kind}" data-ye-host-page="${step.id}"><h1>${esc(step.title)}</h1>${body}</article>`;
}
