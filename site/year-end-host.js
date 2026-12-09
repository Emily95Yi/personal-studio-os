import { escapeHtml as esc } from './html.js';
import { hostSteps, steps, writingGroups, dimensions } from './year-end-config.js';

export const HOST_LAYOUT_VERSION = 4;
export function restoreHostState(saved = {}) {
  const legacy = { '00':'01', '01':'02', '02':'03', '03':'03', '04':'04', '05':'05', '06':'06', '07':'07' };
  const id = saved?.hostLayoutVersion >= 2 ? saved.currentStepId : legacy[saved?.currentStepId ?? '00'];
  return { started:true, currentStepId:hostSteps.some(s=>s.id===id) ? id : '01', currentSubStepId:'0',
    hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof saved?.hostDimensionNames?.[i] === 'string' ? saved.hostDimensionNames[i].slice(0,32) : ''),
  };
}
const questions = (rows, extra = '', colored = false) => `<ul class="ye-screen-questions ${extra}">${rows.map((q,i)=>`<li${colored ? ` class="ye-screen-question-card ye-screen-question-tone-${i}"` : ''}>${esc(q)}</li>`).join('')}</ul>`;
const instructions = rows => `<ul class="ye-screen-instructions">${rows.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`;
const prompt = value => `<p class="ye-screen-prompt">${esc(value)}</p>`;
const share = (value, time = '') => `<div class="ye-screen-share">${time ? `<strong>${esc(time)}</strong>` : ''}<p>${esc(value)}</p></div>`;
export function hostIllustration(kind) {
  if(kind==='seasons') return '<svg data-ye-illustration="seasons" viewBox="0 0 420 480" role="img" aria-label="纸质手帐的四季分区插图"><polygon points="0,0 185,0 210,240 0,270" fill="#edf4e9"/><polygon points="185,0 420,0 420,212 210,240" fill="#faf5e5"/><polygon points="210,240 420,212 420,480 240,480" fill="#faeee6"/><polygon points="0,270 210,240 240,480 0,480" fill="#f1edf8"/><g font-family="Kaiti SC,STKaiti,serif" font-size="32"><text x="30" y="58" fill="#78866f">春</text><text x="350" y="58" fill="#aa9458">夏</text><text x="350" y="438" fill="#b78a73">秋</text><text x="30" y="438" fill="#9387ac">冬</text></g></svg>';
  if(kind==='cards') return '<svg data-ye-illustration="cards" viewBox="0 0 460 620" role="img" aria-label="纸质手帐的三张图卡叠放插图"><rect x="22" y="20" width="215" height="255" rx="30" transform="rotate(-5 130 145)" fill="#edf4e9"/><rect x="124" y="190" width="215" height="255" rx="30" transform="rotate(4 230 320)" fill="#faf5e5"/><rect x="224" y="353" width="215" height="245" rx="30" transform="rotate(-4 330 475)" fill="#f1edf8"/></svg>';
  return '<svg data-ye-illustration="envelope" viewBox="0 0 360 330" fill="none" role="img" aria-label="写给自己的信封线条插图"><g stroke="#b6d3e2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M47 142 182 38 307 142 315 284 55 300Z"/><path d="m70 156-5-49 217-25 15 94"/><path d="m47 142 135 85 125-85M55 300l118-104q10-8 21-1l121 89"/></g></svg>';
}
export function hostWheel(names = []) {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="5"/>`;
  }).join('');
  return `<div class="ye-screen-wheel"><svg viewBox="0 0 400 400" aria-hidden="true">${sectors}</svg>${Array.from({length:6},(_,i)=>`<input type="text" data-ye-host-dimension="${i}" value="${esc(names[i] ?? '')}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false">`).join('')}</div>`;
}
export function hostShell(draft, content) {
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="一期一会 inTokyo" width="76" height="40"></a><div><button type="button" class="ye-screen-qr" data-ye-action="qr" aria-label="参加者入口二维码" title="参加者入口二维码"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3z"/></g><path fill="currentColor" d="M5 5h2v2H5zM17 5h2v2h-2zM5 17h2v2H5zM12 12h3v3h-3zM18 12h3v2h-3zM16 16h2v2h-2zM12 18h2v3h-2zM18 19h3v2h-3zM20 15h1v2h-1z"/></svg></button><button type="button" data-ye-action="fullscreen">全屏</button><button type="button" data-ye-action="settings" aria-label="更多设置">···</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开活动环节">环节</summary><nav aria-label="活动环节">${hostSteps.map(s=>`<button type="button" data-ye-step="${s.id}" ${draft.currentStepId===s.id ? 'aria-current="step"' : ''}><span>${esc(s.number ?? s.id)}</span>${esc(s.id==='01' ? '欢迎与入场' : s.menuTitle ?? s.title)}</button>`).join('')}</nav></details><main id="main" class="ye-screen-main" tabindex="-1">${content}</main><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function hostPage(draft) {
  const step=hostSteps.find(s=>s.id===draft.currentStepId) ?? hostSteps[0];
  const subtitle=step.kind==='imagine' ? '' : step.kind==='writing' ? step.instructions : step.intro;
  let body='',art='',footer='';
  if(step.kind==='arrival') {
    body=`<section class="ye-screen-section ye-screen-arrival">${instructions(step.instructions)}</section>`;
    art='<aside class="ye-screen-side-art ye-screen-welcome-poster"><img src="./year-end-welcome-poster.png" alt="留一点时间给自己活动海报，蓝色手绘人物、手帐与图卡" width="1086" height="1448" decoding="async"></aside>';
  }
  if(step.kind==='relax') body=`<section class="ye-screen-section">${instructions(step.guidance)}</section><section class="ye-screen-section">${share(step.sharing)}</section>`;
  if(step.kind==='seasons') {
    const season=steps.find(s=>s.id==='02');
    body=`<section class="ye-screen-section"><p class="ye-screen-operation">${esc(step.instructions)}</p>${questions(season.optional,'ye-screen-season-questions',true)}</section>`;
    art=`<aside class="ye-screen-side-art">${hostIllustration('seasons')}</aside>`;
  }
  if(step.kind==='wheel') {
    const wheel=steps.find(s=>s.id==='03');
    body=`<section class="ye-screen-section ye-screen-wheel-placement"><h2>摆放图卡</h2>${instructions(step.instructions)}</section>`;
    footer=`<section class="ye-screen-section ye-screen-wheel-reflection"><h2>停下来看看</h2>${questions(wheel.optional,'ye-screen-wheel-questions',true)}${share(step.sharing,step.shareTime)}</section>`;
    art=`<aside class="ye-screen-side-art ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames)}</aside>`;
  }
  if(step.kind==='imagine') {
    const part=step.part;
    body=`<section class="ye-screen-section ye-screen-imagine"><div class="ye-screen-action-lines">${part.instructions.map(line=>`<p>${esc(line)}</p>`).join('')}</div>${prompt(part.prompt)}${questions(part.optional)}</section>`;
    art=`<aside class="ye-screen-side-art">${hostIllustration('cards')}</aside>`;
  }
  if(step.kind==='writing') body=`<div class="ye-screen-writing-layout"><div class="ye-screen-writing-area"><p class="ye-screen-writing-start">${esc(step.prompt)}</p><div class="ye-screen-writing-groups">${writingGroups.map((group,i)=>`<section class="ye-screen-writing-topic ye-screen-question-tone-${i}"><h2>${esc(group.title)}</h2>${questions(group.optional)}</section>`).join('')}</div></div></div>`;
  if(step.kind==='future' || step.kind==='closing') body=`<section class="ye-screen-section ye-screen-final">${prompt(step.prompt)}${step.optional ? questions(step.optional) : ''}</section>`;
  const title=step.kind==='arrival' ? `<h1 class="ye-screen-welcome-title" aria-label="${esc(step.title)}"><svg viewBox="20 460 1050 640" aria-hidden="true" focusable="false"><defs><filter id="ye-welcome-navy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.0941 0 0 0 0 0.2314 0 0 0 0 0.4078 -0.2126 -0.7152 -0.0722 0 1"/></filter></defs><image filter="url(#ye-welcome-navy)" href="./year-end-welcome-title.png" width="1086" height="1448"/></svg></h1>` : `<h1>${esc(step.title)}</h1>`;
  const copy=`<header class="ye-screen-heading">${title}${subtitle ? `<p class="ye-screen-subtitle">${esc(subtitle)}</p>` : ''}</header><div class="ye-screen-body">${body}</div>`;
  return `<article class="ye-screen-page ye-screen-page-${step.kind}${art ? ' ye-screen-page-with-art' : ''}" data-ye-host-page="${step.id}">${art ? `<div class="ye-screen-copy">${copy}</div>${art}` : copy}${footer}</article>`;
}
