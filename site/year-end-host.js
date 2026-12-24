import { escapeHtml as esc } from './html.js';
import { hostSteps, dimensions, eventConfig } from './year-end-config.js';
import { hostGroups, hostWheelDefaults } from './year-end-host-config.js';
import { normalizeWritingSettings } from './year-end-host-player.js';
import { explorationView, explorationReviewView } from './year-end-exploration-view.js';

export const HOST_LAYOUT_VERSION = 14;
const phases={
  'memory-share':['0','memory:echo'],
  'imagine-new':['0','imagine-share','story:echo'],
  'wheel-define':['0','wheel:placement:0','wheel:placement:1'],
};
export function hostTimerStep(step,sub){
  if(sub==='imagine-share')return {id:sub,timerSeconds:240};
  return sub==='memory:echo'||!step?.timerSeconds?null:step;
}
export function restoreHostState(saved = {}) {
  const previous={'01':'welcome','02':'sense','03':'seasons','03-wheel':'wheel-open','04':'imagine-first','04-new':'imagine-new','05':'writing-start','06':'future','07':'poem'};
  const original={'00':'welcome','01':'sense','02':'seasons','03':'wheel-open','04':'imagine-first','05':'writing-start','06':'future','07':'poem'};
  const old=saved?.hostLayoutVersion>=5 ? saved.currentStepId : (saved?.hostLayoutVersion>=2 ? previous : original)[saved?.currentStepId??'00'];
  const replacements={
    'wheel-open':'wheel-define','wheel-review':'wheel-observe','wheel-reflect':'wheel-observe',
    'wheel-focus':'imagine-share','wheel-resonate':'imagine-share','wheel-echo':'wheel-share',
    'imagine-compose':'imagine-new','imagine-next':'imagine-new','seasons-echo':'seasons-questions',
    'writing-start':'writing','writing-all':'writing','poem':'blessing','exploration-review':'closing',
  };
  const topic=/^writing-([0-4])$/.exec(old??'');
  const previousId=old==='wheel-supplement'?'wheel-classify':topic?'writing':replacements[old]??old;
  const id=previousId==='wheel-classify'?'wheel-define':previousId==='imagine-share'?'imagine-new':previousId==='wheel-share'?'wheel-observe':previousId;
  const savedSub=previousId==='wheel-classify'?'wheel:placement:'+(old==='wheel-supplement'||saved?.hostWheelPhase===1?1:0):id===previousId?saved?.currentSubStepId:previousId;
  const phase=phases[id]?.includes(savedSub)?savedSub:'0';
  const names=Array.isArray(saved?.hostDimensionNames)&&(saved.hostLayoutVersion>=9||saved.hostDimensionNames.some(name=>typeof name==='string'&&name.trim()))?saved.hostDimensionNames:hostWheelDefaults;
  const timers={...saved?.hostTimers};
  if((saved?.hostLayoutVersion??0)<14){delete timers['wheel-observe'];delete timers['wheel-share'];}
  if(saved?.hostLayoutVersion<11)delete timers['memory-share'];
  return {started:true,currentStepId:hostSteps.some(s=>s.id===id)?id:'welcome',currentSubStepId:id==='draw'&&saved?.hostExpressionRevealed===true?'warmup:time':phase,hostLayoutVersion:HOST_LAYOUT_VERSION,
    hostExpressionRevealed:saved?.hostExpressionRevealed===true,
    hostWritingTopic:topic?Number(topic[1]):Math.max(0,Math.min(4,Math.trunc(Number(saved?.hostWritingTopic)||0))),
    hostWritingSettings:normalizeWritingSettings(saved?.hostWritingSettings),
    hostDimensionNames:Array.from({length:6},(_,i)=>typeof names[i]==='string'?names[i].slice(0,32):''),
    hostKeywordPositions:saved?.hostKeywordPositions&&typeof saved.hostKeywordPositions==='object'?saved.hostKeywordPositions:{},
    hostTimers:timers,
  };
}
// Both expression prompts are visible immediately; each navigation gesture changes page.
export function hostMoveTarget(draft,delta) {
  if(delta!==1&&delta!==-1)return null;
  const sequence=phases[draft.currentStepId];
  if(sequence){
    const sub=sequence[sequence.indexOf(draft.currentSubStepId??'0')+delta];
    if(sub)return {id:draft.currentStepId,sub};
  }
  const next=hostSteps[hostSteps.findIndex(step=>step.id===draft.currentStepId)+delta];
  return next?{id:next.id,...(phases[next.id]&&delta<0?{sub:phases[next.id].at(-1)}:{reveal:next.id==='draw'})}:null;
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
  if(count===3){
    const cards=[['sun','原有故事'],['sea','第一张随机卡'],['plant','第二张随机卡']];
    return `<div class="ye-host-story-trio" data-ye-card-count="3">${cards.map(([asset,label])=>`<figure><img src="./exploration/cards/${asset}.webp" alt=""><figcaption>${label}</figcaption></figure>`).join('')}</div>`;
  }
  const poses=count===1?[[120,125,-4]]:[[35,70,-7],[205,215,5]];
  return `<svg class="ye-screen-card-diagram" viewBox="0 0 500 680" role="img" aria-label="${poses.length}张抽象图卡的组合示意" data-ye-card-count="${poses.length}">${poses.map(([x,y,r],i)=>`<rect x="${x}" y="${y}" width="230" height="310" rx="18" transform="rotate(${r} ${x+115} ${y+155})" fill="${['#e4ebd9','#f2e7ce'][i]}" stroke="#d6ddd2" stroke-width="2"/>`).join('')}</svg>`;
}
const breath=()=>'<svg class="ye-screen-breath" viewBox="0 0 400 100" aria-hidden="true"><path d="M15 68C90 68 96 25 172 25s83 43 158 43h55" fill="none" stroke="#b8d0d1" stroke-width="3"/><path d="M15 83c75 0 81-43 157-43s83 43 158 43h55" fill="none" stroke="#e1d9ea" stroke-width="2"/></svg>';
function writingBody(step,draft) {
  const active=draft.hostWritingTopic??0;
  return `<div class="ye-screen-writing-origin"><p class="ye-screen-writing-lead">${esc(step.lead)}</p><p class="ye-screen-writing-guidance">${copy(step.guidance)}</p></div><div class="ye-screen-writing-topics" role="tablist" aria-label="自由选择书写方向">${step.topics.map((g,i)=>`<button type="button" id="ye-writing-tab-${i}" role="tab" class="ye-tone-${i}" data-ye-writing-topic="${i}" aria-controls="ye-writing-panel-${i}" aria-selected="${i===active}" tabindex="${i===active?0:-1}"><span>${String(i+1).padStart(2,'0')}</span>${esc(g.title)}</button>`).join('')}</div><div class="ye-screen-writing-panels">${step.topics.map((g,i)=>`<section id="ye-writing-panel-${i}" role="tabpanel" aria-labelledby="ye-writing-tab-${i}" class="ye-screen-writing-panel ye-tone-${i}${i===active?' is-current':''}" data-ye-writing-panel="${i}" ${i!==active?'inert aria-hidden="true"':''}><h2 class="ye-screen-topic-intro">${esc(g.intro)}</h2>${questions(g.optional,{writing:true})}</section>`).join('')}</div><div class="ye-screen-writing-playback"><div class="ye-screen-writing-progress" aria-hidden="true"><span data-ye-writing-progress></span></div><span data-ye-writing-status>自动轮播</span></div>`;
}
export function hostShell(draft,content) {
  const step=current(draft),first=id=>hostSteps.find(s=>s.group===id).id;
  const timer=hostTimerStep(step,draft.currentSubStepId);
  const menu=hostGroups.map(g=>`<div class="ye-screen-menu-group"><strong>${g.id} ${esc(g.title.split('：')[0])}</strong>${hostSteps.filter(s=>s.group===g.id).map((s,i)=>`<button type="button" data-ye-step="${s.id}" ${step.id===s.id?'aria-current="step"':''}><span>${String.fromCharCode(65+i)}</span>${esc(s.menuLabel??s.stage??g.title.split('：')[0])}</button>`).join('')}</div>`).join('');
  return `<div class="ye-shell ye-host ye-screen" data-ye-root><header class="ye-screen-header"><div class="ye-screen-brand"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="" width="52" height="32"><span>一期一会<small>in Tokyo</small></span></a></div><nav class="ye-screen-progress" aria-label="七个体验环节">${hostGroups.map(g=>`<button type="button" data-ye-step="${first(g.id)}" aria-label="${esc(g.id+' '+g.title)}" ${step.group===g.id?'aria-current="step"':''}>${g.id}</button>`).join('')}</nav><div class="ye-screen-header-actions"><button type="button" class="ye-screen-qr" data-ye-action="qr" aria-label="参加者入口二维码" title="参加者入口二维码">${qrIcon}</button><button type="button" data-ye-action="fullscreen">全屏</button></div></header><details class="ye-screen-menu" data-ye-host-menu><summary aria-label="打开活动环节">环节</summary><nav aria-label="环节与子阶段"><button type="button" data-ye-step="welcome" ${step.id==='welcome'?'aria-current="step"':''}>欢迎与入场</button>${menu}<button type="button" data-ye-step="journal" ${step.id==='journal'?'aria-current="step"':''}>整理我的年度手帐</button></nav></details><main id="main" class="ye-screen-main${step.kind==='arrival'?' ye-screen-main-welcome':''}" tabindex="-1">${content}</main>${timer?hostTimerMarkup(timer):''}<p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
function expressionBody(step){
  return `<div class="ye-screen-expression is-revealed" data-ye-expression><section class="ye-screen-expression-weather"><p class="ye-screen-expression-question">${copy(step.weather.prompt)}</p><p class="ye-screen-expression-action">${copy(step.weather.action)}</p></section><section class="ye-screen-expression-time"><div class="ye-screen-time-content" data-ye-time-content aria-hidden="false"><p class="ye-screen-expression-question">${copy(step.time.prompt)}</p><p class="ye-screen-expression-action">${copy(step.time.action)}</p></div></section></div>`;
}
function memoryLine(){
  const cards=[
    ['cards/sun',48,133,-9],['cards/sea',185,47,6],
    ['cards/plant',305,192,-4],['completed/dandelion',411,35,9],
  ];
  const drawings=cards.map(([asset,x,y,angle])=>`<g transform="translate(${x} ${y}) rotate(${angle} 42 57)">${asset.startsWith('completed/')?'<rect x="3" y="4" width="80" height="106" rx="6" fill="#faf4e7" stroke="#d1c5a9"/>':''}<image href="./exploration/${asset}.webp" width="85" height="115"/></g>`).join('');
  return `<figure class="memory-line"><svg viewBox="0 0 520 350" role="img" aria-label="四张图卡散放在起伏的线旁，其中一张独立放置"><path d="M6 220 C52 188 77 291 133 215 S189 89 239 139 S293 263 351 194 S427 142 499 179" fill="none" stroke="#9abaaa" stroke-width="4" stroke-linecap="round"/>${drawings}</svg><figcaption>随你摆放，这只是其中一种可能。</figcaption></figure>`;
}
function workshopBody(step,sub){
  const blocks=(style)=>`<div class="${style}">${step.groups.map(([title,...lines],i)=>`<section class="ye-tone-${i}"><h2>${esc(title)}</h2>${lines.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`).join('')}</div>`;
  const lead=step.lead?`<p class="ws-lead">${esc(step.lead)}</p>`:'';
  switch(step.kind){
    case 'memory-action': return `<div class="ws-action">${blocks('ws-stack')}${memoryLine()}</div>`;
    case 'memory-clues': return `<div class="ws-clues">${step.clues.map(([q,words],i)=>`<section><p>${esc(q)}</p><div>${words.split(' ').map((w,j)=>`<span class="ye-tone-${(i+j)%4}">${esc(w)}</span>`).join('')}</div></section>`).join('')}</div>`;
    case 'story-focus': return lead+'<p>对于这个故事，此刻的你……</p>'+blocks('ws-intents');
    case 'story-reveal': {
      return `<div class="ws-story" data-story-phase="${esc(sub??'0')}">
        <div class="ws-reveal"><div>${step.actions.map(p=>`<p>${esc(p)}</p>`).join('')}</div>${hostCards(3)}</div>
        <h2 class="ws-share-title">分享你的新发现</h2>
        ${blocks('ws-prompts')}
        <p class="ws-hint ws-initial-hint">${text(step.hint)}</p>
        <section class="ws-listen"><h2>听见他人的联想</h2><p>${esc(step.listening)}</p></section>
        <div class="ws-close">
          <section><p>${esc(step.closing)}</p><strong>「它让我想到了……」</strong></section>
          <section><p>${esc(step.revisit)}</p></section>
        </div>
        <p class="ws-hint ws-boundary">${esc(step.boundary)}</p>
      </div>`;
    }
    case 'pair-share': return lead+blocks('ws-pair');
    case 'wheel-overview': return `<div class="ws-wheel-overview">
      <div class="ws-whole">${questions(step.optional,{accent:true})}</div>
      <div class="ye-screen-wheel-visual">${hostWheel([], 'overview')}</div>
    </div>`;

  }
}
export function hostPage(draft) {
  const step=current(draft);
  if(step.kind==='arrival')return welcomePage(step);
  if (step.kind === 'projective-cards') return `
    <article class="ye-screen-page ye-card-guide" data-ye-host-page="${step.id}">
      <section>
        <h1>${esc(step.title)}<span lang="en">Projective Cards</span></h1>
        <ul>${step.decks.map(deck => `<li>${esc(deck)}</li>`).join('')}</ul>
        ${step.introduction.map(line => `<p>${esc(line)}</p>`).join('')}
        <h2>${esc(step.rulesTitle)}</h2>
        <dl>${step.rules.map(([name, rule]) => `<dt>${esc(name)}</dt><dd>${esc(rule)}</dd>`).join('')}</dl>
      </section>
      <aside>
        <img src="./year-end-projective-cards.png" alt="五张水彩与黑白图卡错落铺开">
        <strong>${esc(step.invitation)}</strong>
        <p>${esc(step.note)}</p>
      </aside>
    </article>`;
  if(step.kind==='exploration')return `<article class="ye-screen-page ye-screen-page-exploration" data-ye-host-page="${step.id}">${explorationView()}</article>`;
  const workshop=workshopBody(step,draft.currentSubStepId);
  const workshopHint=step.kind==='story-reveal'?'':step.hint;
  if(workshop)return `<article class="ye-screen-page ws-page" data-ye-host-page="${step.id}"><header class="ye-screen-heading"><h1>${esc(step.title)}</h1>${step.stage?`<p class="ye-screen-stage">${esc(step.stage)}</p>`:''}</header><div class="ye-screen-body ws-body">${workshop}${step.echo?`<p class="ws-echo" aria-hidden="${draft.currentSubStepId!=='memory:echo'}">${esc(step.echo)}</p>`:''}</div>${workshopHint?`<p class="ws-hint">${text(workshopHint)}</p>`:''}</article>`;
  if(step.id==='break')return `<article class="ye-screen-page ye-screen-page-closing" data-ye-host-page="break"><p class="ye-screen-core">${text(step.prompt)}</p></article>`;
  const core=step.prompt?`<p class="ye-screen-core">${text(step.prompt)}</p>`:'';
  if(step.id==='closing'||step.id==='blessing'){
    const closing=step.id==='closing';
    // Each viewBox isolates one card, excluding the white margins and centre gutter.
    const card=`<svg class="ye-greeting-card" viewBox="${closing?28:900} 16 845 855" role="img" aria-label="${closing?'日光下的帆船':'烟花下庆祝新年的人群'}">
      <image href="./year-end-closing-cards.png" width="1774" height="887"/>
    </svg>`;
    return `<article class="ye-screen-page ye-greeting" data-ye-host-page="${step.id}">
      <header class="ye-screen-heading"><h1>${esc(step.title)}</h1></header>
      ${closing?card+core:`<div class="ye-screen-body">${actions(step.actions)}<p class="ye-screen-hint">${text(step.hint)}</p></div>${card}`}
    </article>`;
  }
  let body='';
  if(step.kind==='exploration-review')body=explorationReviewView();
  if(step.kind==='warmup-sense')body=`<div class="ye-screen-warmup-sense">${step.lines.map(line=>`<p>${copy(line)}</p>`).join('')}</div>`;
  if(step.kind==='warmup-expression')body=expressionBody(step);
  if(step.kind==='warmup-meet')body=`<p class="ye-screen-warmup-lead">${esc(step.lead)}</p><div class="ye-screen-introductions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.question)}</h2><p>${copy(d.description)}</p></section>`).join('')}</div><p class="ye-screen-warmup-time">${esc(step.shareTime)}</p><div class="ye-screen-warmup-listening" aria-label="倾听提示">${step.listening.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`;
  if(step.kind==='wheel-define'){
    const phase=draft.currentSubStepId??'0';
    return `<article class="ye-screen-page ye-screen-page-wheel-define" data-ye-host-page="wheel-define" data-wheel-stage="${phase}">
      <header class="ye-screen-heading"><h1>${esc(step.title)}</h1>
        <p class="ye-screen-stage"><span class="wheel-setup">${esc(step.stage)}</span><span class="wheel-place">${esc(step.placementTitle)}</span></p>
      </header>
      <div class="ye-screen-body">
        <div class="ye-wheel-define-layout">
          <div class="ye-screen-wheel-visual">${hostWheel(draft.hostDimensionNames,'placement')}</div>
          <div class="ye-wheel-definition-copy wheel-setup">
            <div class="ye-wheel-definition-guidance">${step.actions.map(line=>`<p>${copy(line)}</p>`).join('')}</div>
            <div class="ye-wheel-dimensions" aria-label="六个可调整的默认维度">${draft.hostDimensionNames.map((name,i)=>`<label class="ye-tone-${i%5}"><span>${i+1}</span><input type="text" data-ye-host-dimension="${i}" value="${esc(name)}" maxlength="32" aria-label="自定义维度${i+1}，可留白" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
          </div>
          <div class="wheel-place">${actions(step.placement)}
            <div class="wheel-reflect">${actions(step.reflection)}
              <div class="wheel-measures">${step.measures.map(q=>`<p>${esc(q)}</p>`).join('')}</div>
              <p class="ye-screen-hint">${copy(step.connect)}</p>
            </div>
          </div>
        </div>
        <div class="ye-wheel-keywords wheel-setup" data-ye-keyword-cloud aria-label="可拖动的维度参考词">${step.keywords.map((word,i)=>`<button type="button" data-ye-wheel-keyword="${i}" class="ye-tone-${i%5}" aria-label="${esc(word)}，可拖动或用方向键移动">${esc(word)}</button>`).join('')}</div>
      </div>
    </article>`;
  }
  if(step.kind==='wheel-global')body=`<div class="ye-wheel-global-guidance">${step.actions.map(line=>`<p>${copy(line)}</p>`).join('')}</div>`;
  if(step.kind==='reflection')body=actions(step.actions)+questions(step.optional??[],{accent:true});
  if(step.kind==='sharing')body=`<div class="ye-screen-sharing"><div>${section('轮流向大家介绍',actions(step.actions))}<p class="ye-screen-share"><strong>${esc(step.shareTime)}</strong></p></div>${section('一起倾听',questions(step.listening))}</div>`;
  if(step.kind==='resonance')body=`<div class="ye-screen-resonance">${step.sources.map((s,i)=>`<section class="ye-tone-${i}"><h2>${esc(s.title)}</h2><p>${copy(s.action)}</p></section>`).join('')}</div><div class="ye-screen-resonance-questions">${questions(step.optional)}</div>`;
  if(step.kind==='wheel-reflection')body=`<p class="ye-screen-reflect-guidance">${copy(step.guidance)}</p><div class="ye-screen-reflect-regions">${step.exploration.map(g=>section(g.title,questions(g.questions,{accent:true}))).join('')}</div>`;
  if(step.kind==='writing')body=writingBody(step,draft);
  if(step.kind==='future')body=`<div class="ye-screen-future-directions">${step.directions.map((d,i)=>`<section class="ye-tone-${i}"><h2>${esc(d.title)}</h2><p>${copy(d.question)}</p></section>`).join('')}</div>`;
  if(step.kind==='journal')body=`${actions(step.actions)}
    <section class="ye-wall" hidden aria-label="参与者分享的照片">
      <header class="ye-wall-heading">
        <div class="ye-wall-brand"><img src="./yiqiyihui-web-logo-dark.svg" alt=""><span>一期一会<small>in Tokyo</small></span></div>
        <h2>${esc(eventConfig.title)}</h2>
        <span class="ye-wall-year">${esc(eventConfig.subtitle)}</span>
      </header>
      <div class="ye-wall-grid" tabindex="0" aria-label="按接收顺序排列的现场照片"></div>
      <div class="ye-wall-tools"><span role="status"></span><button type="button" data-ye-action="qr">上传照片二维码</button><button type="button" data-end>结束并清空</button></div>
    </section>`;
  const writing=step.group==='05';
  const hint=step.hint?`<p class="ye-screen-hint">${copy(step.hint)}</p>`:'';
  const article = `<article class="ye-screen-page ye-screen-page-${step.kind}${writing?' is-writing':''}" data-ye-host-page="${step.id}"><header class="ye-screen-heading">${step.subtitle?`<p class="ye-screen-form">${esc(step.subtitle)}</p>`:''}<h1>${esc(step.title)}</h1>${step.kind==='warmup-sense'?breath():''}${step.stage?`<p class="ye-screen-stage">${esc(step.stage)}</p>`:''}</header>${core}<div class="ye-screen-body">${body}</div>${hint}</article>`;
  return article;
}
function radarExample(names){
  const point=(i,radius)=>{
    const angle=(i-1)*Math.PI/3;
    return [200+radius*Math.cos(angle),200+radius*Math.sin(angle)];
  };
  const rings=[31,62,93,124,155].map(r=>
    `<circle class="wheel-ring" cx="200" cy="200" r="${r}" fill="none" stroke="${r===155?'#aec1b9':'#d6dfd9'}" stroke-width="1.1"/>`
  ).join('');
  const axes=dimensions.map((_,i)=>{
    const [x,y]=point(i,158),[tx,ty]=point(i,183);
    const label=names[i]??hostWheelDefaults[i];
    const orientation=i===1||i===4?'writing-mode="vertical-rl"':`transform="rotate(${[30,0,-30,30,0,-30][i]} ${tx} ${ty})"`;
    return `<line x1="200" y1="200" x2="${x}" y2="${y}" stroke="#bdccc4" stroke-width="1"/>
      <text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central" fill="#49605a" font-size="19" ${orientation} data-wheel-name="${i}">${esc(label.length>9?String(i+1):label)}</text>`;
  }).join('');
  const series=[[136,102,68,119,153,85],[85,136,119,68,102,136]];
  return `<svg class="wheel-radar" viewBox="0 0 400 400" role="img" aria-label="六个维度的雷达图示例，实线表示心力投入，虚线表示满意度">
    <circle cx="200" cy="200" r="200" fill="#fff"/>
    ${rings}${axes}
    ${series.map((radii,i)=>{
      const points=radii.map((r,j)=>point(j,r));
      return `<g class="wheel-series"><polygon points="${points.join(' ')}" fill="currentColor" fill-opacity=".065" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" ${i?'stroke-dasharray="6 4"':''}/>
        ${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="currentColor" stroke="#fffdf9" stroke-width="1.1"/>`).join('')}</g>`;
    }).join('')}
    <circle cx="200" cy="200" r="2.4" fill="#879d94"/>
  </svg>`;
}
export function hostWheel(names = [],variant='define') {
  const sectors = dimensions.map((d,i)=>{
    const a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;
    return `<path d="M200 200L${200+187*Math.cos(a)} ${200+187*Math.sin(a)}A187 187 0 0 1 ${200+187*Math.cos(b)} ${200+187*Math.sin(b)}Z" fill="${d.color}" stroke="#fffdf9" stroke-width="6"/>`;
  }).join('');
  const placement=variant==='placement';
  const positions=placement?[[0,-16,-7],[0,0,6],[2,0,-6],[4,-9,5],[0,16,-4],[4,9,-6]]:
    [[218,70,0,-6],[270,70,0,8],[245,267,2,-4],[83,177,4,7],[184,153,0,-8],[42,212,4,-5]];
  const waiting=placement?[[1,0,5],[3,0,-6],[5,0,4]]:[[292,172,1,5],[133,285,3,-6],[137,69,5,4]];
  const card=(pos,kind)=>{
    let [x,y,zone,r]=pos;
    const w=placement?27:40,h=placement?39:57;
    if(placement){
      const [sector,offset,rotation]=pos;
      zone=sector;r=rotation;
      const angle=(-60+zone*60+offset)*Math.PI/180;
      x=200+148*Math.cos(angle)-w/2;y=200+148*Math.sin(angle)-h/2;
    }
    return `<g class="ye-wheel-card-${kind}"><rect data-ye-wheel-card="${kind}" data-zone="${zone}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3" transform="rotate(${r} ${x+w/2} ${y+h/2})" fill="${kind==='existing'?'#fffdf9':'#f8f0df'}" stroke="#899f97" stroke-width="1.1"/></g>`;
  };
  const cards=variant==='define'?'':positions.map(p=>card(p,'existing')).join('')+waiting.map(p=>card(p,'waiting')).join('');
  const labels=dimensions.map((_,i)=>{const angle=(-60+i*60)*Math.PI/180;return `<text x="${200+(placement?148:112)*Math.cos(angle)}" y="${200+(placement?148:112)*Math.sin(angle)}" class="ye-wheel-zone-label" text-anchor="middle" dominant-baseline="middle">${i+1}</text>`;}).join('');
  return `<div class="ye-screen-wheel" data-ye-wheel-variant="${variant}"><svg class="wheel-cards" viewBox="0 0 400 400" role="img" aria-label="${variant==='define'?'六个可调整维度的生命之轮':'图卡落在生活维度中的摆放示意'}">${sectors}${labels}${cards}</svg>${variant==='placement'?radarExample(names):''}
    ${variant!=='placement'?'':'<div class="wheel-legend">示例　<span>心力投入</span><span>满意度</span></div>'}</div>`;
}

export function hostTimerMarkup(step){
  const value=String(Math.floor(step.timerSeconds/60)).padStart(2,'0')+':'+String(step.timerSeconds%60).padStart(2,'0');
  return `<aside class="ye-host-timer" aria-label="手动计时器"><svg class="ye-timer-clock" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg><output data-ye-host-timer aria-label="剩余时间">${value}</output><button type="button" data-ye-action="host-timer-toggle" data-running="false" aria-label="开始计时" title="开始计时"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ye-timer-play" d="m8 5 11 7-11 7Z"/><path class="ye-timer-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg></button><button type="button" data-ye-action="host-timer-reset" aria-label="重置计时" title="重置计时"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8a8 8 0 1 1-1 7M5 3v5h5"/></svg></button></aside>`;
}

function welcomePage(step) {
  const title=`<h1 class="ye-screen-welcome-title" aria-label="${esc(step.title)}"><svg viewBox="20 460 1050 640" aria-hidden="true" focusable="false"><defs><filter id="ye-welcome-navy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.0941 0 0 0 0 0.2314 0 0 0 0 0.4078 -0.2126 -0.7152 -0.0722 0 1"/></filter></defs><image filter="url(#ye-welcome-navy)" href="./year-end-welcome-title.png" width="1086" height="1448"/></svg></h1>`;
  return `<article class="ye-screen-page ye-screen-page-arrival" data-ye-host-page="welcome"><div class="ye-screen-copy"><header class="ye-screen-heading">${title}<p class="ye-screen-subtitle">${text(step.intro)}</p></header><section class="ye-screen-arrival">${actions(step.actions)}</section></div><aside class="ye-screen-welcome-poster"><img src="./year-end-welcome-poster.png" alt="活动海报：投射图卡DeepTalk，自由书写，自我对话" width="1086" height="1448"></aside></article>`;
}
