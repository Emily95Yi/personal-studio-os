import { customReviewTags, participantWelcome } from './year-end-participant-view.js';
import { roomLink, scanEntry, sendPhotos, watchWall } from './year-end-wall.js';
import { gallerySlot as photoAlbum, participantPhotoLimit, participantPages, participantPreviewEntry, participantMoveTarget } from './year-end-participant-config.js';
import { galleryIds, removeParticipantPhoto } from './year-end-participant-model.js';
import { createParticipantNavigation } from './year-end-participant-navigation.js';
import { createHostTimer } from './year-end-host-timer.js';
import { createWritingPlayer, writingWheelTarget } from './year-end-host-player.js';
import { restoreHostState, HOST_LAYOUT_VERSION, hostTimerMarkup, hostTimerStep, hostMoveTarget } from './year-end-host.js';
import { eventConfig, seasons, dimensions, deck, steps, hostSteps, availableSteps, experienceRoute, drawCard } from './year-end-config.js';
import { newDraft, loadDraft, saveDraft, loadPhotos, clearDraft, record, storageMessage } from './year-end-store.js';
import { importPhoto, photoCanvas, photoDisplayBlob } from './year-end-photos.js';
import { shell, welcome, stepView, collectionView, journalView, journalData, cardImage, privacyText, button } from './year-end-view.js';
import { escapeHtml as esc } from './html.js';
import { exportJournal, journalJpeg, mainJournalCanvas, loadScript } from './year-end-export.js';
import { mountExploration } from './year-end-exploration.js';

const app = document.querySelector('#app');
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = './year-end.css'; document.head.append(css);
const demo=window.parent!==window && app.hasAttribute('data-phone-demo');
let mode = demo?'participant':experienceRoute(location.hash).mode, draft, photos = new Map(), displayUrls = new Map();
if(mode==='host'){const explorationCSS=document.createElement('link');explorationCSS.rel='stylesheet';explorationCSS.href='./year-end-exploration.css';document.head.append(explorationCSS);}
const explorationPlayback={elapsed:0,paused:false,review:null,reviewElapsed:0};
let unmountExploration=()=>{};
if(mode==='participant'){const participantCSS=document.createElement('link');participantCSS.rel='stylesheet';participantCSS.href='./year-end-participant.css';document.head.append(participantCSS);}
let queue = Promise.resolve(), pending = 0, failed = false, busy = false, loadingError = null;
const dirtyPhotos = new Map(), deletedPhotos = new Set();
const state = { view: 'step', season: 'spring', dimension: 'body', wheelStage: 0, scene: 0, selectedComposition: 0 };
const participantNavigation=mode==='participant'?createParticipantNavigation({app,enabled:()=>!!draft&&state.view==='step'&&!busy,target:delta=>participantMoveTarget(draft,delta)?.key,navigate:key=>{const page=participantPages.find(item=>item.key===key);navigate(page.section,page.sub);},revision:()=>navigationRevision,onError:error=>toast(readableError(error),true)}):null;
let editingPhoto, gallerySlot, gallerySelection, lastPdfUrl, toastTimer, drag;
let navigationRevision = 0, hostTransitioning = false, hostWheelTotal = 0, lastHostWheelAt = 0, hostWheelNeedsRest = false;
let offlineMessage = '可提前准备离线资源';
let hostWritingPlayer, hostWritingProgress, hostTimer, hostTimerId=null, hostKeywordDrag=null, hostTimerSavedSecond=null;
const hostMotionPreference=matchMedia('(prefers-reduced-motion: reduce)');
hostMotionPreference.addEventListener('change',()=>{if(isHostWriting())updateHostWriting(hostWritingPlayer.snapshot());});
const isHostWriting=()=>mode==='host'&&draft?.currentStepId==='writing';
function updateHostWriting(playback) {
  if(!draft||mode!=='host')return;
  draft.hostWritingTopic=playback.topic;
  draft.hostWritingSettings={enabled:playback.enabled,durationSeconds:playback.durationSeconds};
  void persist();
  hostWritingProgress?.cancel();hostWritingProgress=null;
  if(!isHostWriting())return;
  for(const tab of app.querySelectorAll('[data-ye-writing-topic]')){const selected=Number(tab.dataset.yeWritingTopic)===playback.topic;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;}
  for(const panel of app.querySelectorAll('[data-ye-writing-panel]')){const selected=Number(panel.dataset.yeWritingPanel)===playback.topic;panel.classList.toggle('is-current',selected);panel.inert=!selected;panel.setAttribute('aria-hidden',String(!selected));}
  const line=app.querySelector('[data-ye-writing-progress]'),fraction=playback.elapsedMs/playback.durationMs;
  if(line){line.style.transform=`scaleX(${fraction})`;if(playback.running&&!hostMotionPreference.matches)hostWritingProgress=line.animate([{transform:`scaleX(${fraction})`},{transform:'scaleX(1)'}],{duration:playback.durationMs-playback.elapsedMs,easing:'linear',fill:'forwards'});}
  const status=app.querySelector('[data-ye-writing-status]');if(status)status.textContent=!playback.enabled?'手动选择':playback.paused?'轮播已暂停':playback.running?'自动轮播':'主持控制中';
}
function syncHostWriting(){
  if(mode!=='host'||!hostWritingPlayer)return;
  if(isHostWriting()){if(!hostWritingPlayer.snapshot().active){hostWritingPlayer.enter(draft.hostWritingTopic);}else updateHostWriting(hostWritingPlayer.snapshot());}
  else if(hostWritingPlayer.snapshot().active)hostWritingPlayer.leave();
}
function updateHostTimer(value){
  if(!hostTimerId||!draft)return;
  draft.hostTimers[hostTimerId]={remainingMs:value.remainingMs};
  const seconds=Math.ceil(value.remainingMs/1000),minute=Math.floor(seconds/60);
  const output=app.querySelector('[data-ye-host-timer]');
  if(output)output.textContent=String(minute).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  const toggle=app.querySelector('[data-ye-action="host-timer-toggle"]');
  if(toggle){const label=value.running?'暂停计时':value.remainingMs===value.durationMs?'开始计时':'继续计时';toggle.dataset.running=String(value.running);toggle.setAttribute('aria-label',label);toggle.title=label;toggle.disabled=value.remainingMs===0;}
  if(hostTimerSavedSecond!==seconds||!value.running){hostTimerSavedSecond=seconds;void persist();}
}
function syncHostTimer(){
  if(mode!=='host'||!hostTimer)return;
  const step=hostTimerStep(hostSteps.find(s=>s.id===draft.currentStepId),draft.currentSubStepId);
  const nextId=step?.id??null;
  if(nextId===hostTimerId){if(nextId)updateHostTimer(hostTimer.snapshot());return;}
  if(hostTimerId)hostTimer.leave();
  hostTimerId=nextId;hostTimerSavedSecond=null;
  if(nextId)hostTimer.enter(step.timerSeconds,draft.hostTimers[nextId]);
}
function moveWithinHostPage(next){
  if(!['wheel-define','imagine-new'].includes(next.id))return navigate(next.id,next.sub);
  navigationRevision++;
  draft.currentSubStepId=next.sub;
  if(next.id==='imagine-new')app.querySelector('[data-story-phase]').dataset.storyPhase=next.sub;
  else app.querySelector('[data-wheel-stage]').dataset.wheelStage=next.sub;
  const timer=hostTimerStep(hostSteps.find(s=>s.id===next.id),next.sub);
  app.querySelector('.ye-host-timer')?.remove();
  if(timer)app.querySelector('main').insertAdjacentHTML('afterend',hostTimerMarkup(timer));
  syncHostTimer();
  app.querySelector('main')?.focus({preventScroll:true});
  void persist();
}
function placeHostKeyword(key,x,y){
  const cloud=app.querySelector('[data-ye-keyword-cloud]'),el=app.querySelector(`[data-ye-wheel-keyword="${key}"]`);if(!cloud||!el)return;
  const px=Math.min(cloud.clientWidth-el.offsetLeft-el.offsetWidth,Math.max(-el.offsetLeft,(Number.isFinite(x)?x:0)*cloud.clientWidth));
  const py=Math.min(cloud.clientHeight-el.offsetTop-el.offsetHeight,Math.max(-el.offsetTop,(Number.isFinite(y)?y:0)*cloud.clientHeight));
  el.style.translate=`${px}px ${py}px`;draft.hostKeywordPositions[key]={x:px/cloud.clientWidth,y:py/cloud.clientHeight};
}
function syncHostKeywords(){if(mode!=='host')return;for(const [key,value] of Object.entries(draft?.hostKeywordPositions??{}))if(value&&typeof value==='object')placeHostKeyword(key,value.x,value.y);}
window.addEventListener('resize',syncHostKeywords);
document.addEventListener('fullscreenchange',()=>{
  if(mode!=='host')return;
  if(document.fullscreenElement){app.querySelector('main')?.focus({preventScroll:true});}
});
const readableError = e => e?.message || '操作未能完成，请保留页面后重试。';
function openScanEntry() {
  if (demo || mode !== 'participant' || !draft || busy || loadingError) return false;
  const [route, query] = location.hash.split('?');
  const params = new URLSearchParams(query);
  const entry = params.get('entry');
  if (entry !== 'welcome' && entry !== 'collection') return false;
  // Consume the shortcut once so refreshing later resumes the current step.
  params.delete('entry');
  history.replaceState(history.state, '', route + (params.size ? '?' + params : ''));
  navigate(entry);
  if (entry === 'collection') app.querySelector('.yp-album')?.scrollIntoView({block:'start'});
  return true;
}

async function initialize() {
  loadingError = null;
  try {
    if (mode === 'host') {
      draft = newDraft(mode);
      let saved;
      try { saved = JSON.parse(localStorage.getItem('yiqiyihui-host-position') || 'null'); } catch {}
      Object.assign(draft, restoreHostState(saved));
      hostWritingPlayer?.destroy();
      hostWritingPlayer=createWritingPlayer({settings:draft.hostWritingSettings,onUpdate:updateHostWriting});
      hostTimer?.destroy();hostTimerId=null;hostTimer=createHostTimer({onUpdate:updateHostTimer});
    } else if(demo){
      draft={...newDraft('participant'),demo:true};
      const entry=app.dataset.phoneDemo;
      if(entry!=='welcome'){draft.started=true;draft.currentStepId=entry;}
    } else {
      draft = await loadDraft(mode); try { await saveDraft(draft); } catch { failed=true; } photos = new Map((await loadPhotos(mode)).map(p=>[p.photoId,p]));
      for (const photo of photos.values()) await updatePhotoUrl(photo);
    }
    const sub = String(draft.currentSubStepId).split(':');
    if (sub[0] === 'season' && seasons.some(s=>s.id === sub[1])) state.season = sub[1];
    if (sub[0] === 'wheel' && dimensions.some(d=>d.id === sub[1])) { state.dimension = sub[1]; state.wheelStage = Number(sub[2]) || 0; }
    if (sub[0] === 'scene') state.scene = Math.min(2, Math.max(0, Number(sub[1]) || 0));
    if (!openScanEntry()) render();
  } catch (e) {
    loadingError = e;
    app.innerHTML = `<main class="ye-load-error"><h1>暂时无法读取本机记录</h1><p>${esc(readableError(e))}</p><p>已保存的记录不会被覆盖。请确认浏览器允许本地存储。</p>${button('重新读取','reload')}</main>`;
  }
}
async function updatePhotoUrl(photo) {
  const blob = await photoDisplayBlob(photo);
  displayUrls.set(photo.photoId, await new Promise((resolve,reject)=>{ const r = new FileReader(); r.onload=()=>resolve(r.result); r.onerror=reject; r.readAsDataURL(blob); }));
}
let stopWall;
function render() {
  stopWall?.();stopWall=null;
  unmountExploration();
  const participantScroll=mode==='participant'?window.scrollY:null;
  document.title = mode === 'host' ? eventConfig.title : eventConfig.title + ' · 我的年度梳理';
  app.dataset.space = 'experience'; app.dataset.page = 'year-end';
  const content = mode === 'host' ? stepView(draft, mode, state) : !draft.started ? (demo?participantWelcome(true):welcome(mode)) : state.view === 'journal' ? journalView(draft) : state.view === 'collection' && mode === 'participant' ? collectionView(draft) : stepView(draft, mode, state);
  const expanded=[...app.querySelectorAll('.yp-note[open]')].map(el=>el.dataset.ypSection);
  app.innerHTML = shell(draft, mode, content, state);
  for(const note of app.querySelectorAll('.yp-note'))note.open=expanded.includes(note.dataset.ypSection);
  unmountExploration=mountExploration(app.querySelector('[data-echo-path]'),explorationPlayback);
  for (const img of app.querySelectorAll('[data-ye-photo-image]')) img.src = displayUrls.get(img.dataset.yePhotoImage) ?? '';
  app.querySelectorAll('[data-ye-tint]').forEach(el=>el.style.setProperty('--ye-tint',el.dataset.yeTint));
  syncCompositionStyles();
  updateSaveStatus();
  syncHostWriting();
  syncHostTimer();syncHostKeywords();
  if(mode==='host'&&draft.currentStepId==='journal'){
    stopWall=watchWall(app);
  }
  if(mode==='participant'){app.querySelectorAll('textarea[data-ye-memo]').forEach(growParticipantMemo);window.scrollTo(0,participantScroll);syncParticipantViewport();}
}
function growParticipantMemo(input){if(input.closest('.yp-page')){input.style.height='';return;}input.style.height='auto';input.style.height=(input.scrollHeight+2)+'px';}
function syncParticipantViewport() {
  if (mode !== 'participant') return;
  const viewport = window.visualViewport;
  const height = viewport?.height ?? innerHeight;
  const editing = !!app.querySelector('.yp-page :is(textarea,input):focus');
  const compact = editing && (innerHeight - height > 90 || height < 530);
  app.classList.toggle('yp-compact', compact);
  app.style.setProperty('--yp-viewport-height', height + 'px');
  app.style.setProperty('--yp-viewport-top', (viewport?.offsetTop ?? 0) + 'px');
}
if (mode === 'participant') {
  window.visualViewport?.addEventListener('resize', syncParticipantViewport);
  window.visualViewport?.addEventListener('scroll', syncParticipantViewport);
  window.addEventListener('resize', syncParticipantViewport);
}
app.addEventListener('toggle',event=>{
  if(event.target.matches('.yp-note[open]'))event.target.querySelectorAll('textarea').forEach(growParticipantMemo);
},true);
if (mode === 'participant') {
  app.addEventListener('focusin', syncParticipantViewport);
  app.addEventListener('focusout', () => requestAnimationFrame(syncParticipantViewport));
}
function updateSaveStatus() {
  for(const el of app.querySelectorAll('[data-ye-save]')){
    el.dataset.state=failed?'error':pending?'saving':'saved';
    if (mode === 'participant') el.querySelector('[data-yp-status-text]').textContent = failed ? '保存失败' : '';
    else el.textContent=pending?'保存中…':failed?'保存失败，请重试':'已保存在本机';
  }
  if(mode==='participant'){const retry=app.querySelector('.yp-retry');if(retry)retry.hidden=!failed;}
}
function persist() {
  if(demo){dirtyPhotos.clear();deletedPhotos.clear();return Promise.resolve();}
  if (mode === 'host') {
    try { localStorage.setItem('yiqiyihui-host-position', JSON.stringify({ started: draft.started, currentStepId: draft.currentStepId, currentSubStepId: draft.currentSubStepId, hostLayoutVersion: HOST_LAYOUT_VERSION, hostDimensionNames: draft.hostDimensionNames, hostWritingTopic:draft.hostWritingTopic, hostWritingSettings:draft.hostWritingSettings, hostExpressionRevealed:draft.hostExpressionRevealed,hostKeywordPositions:draft.hostKeywordPositions,hostTimers:draft.hostTimers })); } catch {}
    return Promise.resolve();
  }
  const snapshot = structuredClone(draft); pending++; updateSaveStatus();
  const job = queue.then(async () => {
    const dirty = [...dirtyPhotos.values()], deleted = [...deletedPhotos];
    await saveDraft(snapshot, { photos: dirty, deletePhotoIds: deleted });
    for (const p of dirty) if (dirtyPhotos.get(p.photoId) === p) dirtyPhotos.delete(p.photoId);
    for (const id of deleted) deletedPhotos.delete(id);
    failed = false;
  });
  queue = job.catch(e => { failed = true; toast(storageMessage(e), true); }).finally(() => { pending--; updateSaveStatus(); });
  return queue;
}
function toast(message, sticky = false) {
  clearTimeout(toastTimer); const el = app.querySelector('[data-ye-toast]');
  if (!el) return; el.textContent = message; el.hidden = false;
  if (!sticky) toastTimer = setTimeout(()=>{ el.hidden = true; }, 4200);
}
function dialog(html) {
  const el = app.querySelector('[data-ye-dialog]');
  el.classList.remove('ye-qr-dialog');
  el.innerHTML = `<div class="ye-dialog-top">${button('关闭 ×','close-dialog','class="ye-text-button"')}</div>` + html;
  if (!el.open) el.showModal();
  if(isHostWriting())hostWritingPlayer.setBlocked('dialog',true);
  return el;
}
function navigate(id, sub = '0') {
  if (busy) { toast('照片正在本机处理中，请稍等。'); return; }
  navigationRevision++;
  if(mode==='host'&&id==='draw')draft.hostExpressionRevealed=sub==='warmup:time';
  const participantHome=mode==='participant'&&id==='welcome';
  draft.started = !participantHome; draft.currentStepId = participantHome?'02':id; draft.currentSubStepId = sub; state.view = 'step';
  if (id === '04') state.scene = 0;
  void persist(); render(); window.scrollTo(0,0); app.querySelector('main')?.focus({preventScroll:true});
}
function setHostExpression(revealed) {
  if(mode!=='host'||draft.currentStepId!=='draw')return;
  navigationRevision++;
  draft.hostExpressionRevealed=revealed;draft.currentSubStepId=revealed?'warmup:time':'warmup:weather';void persist();
  app.querySelector('[data-ye-expression]')?.classList.toggle('is-revealed',revealed);
  const content=app.querySelector('[data-ye-time-content]');if(content){content.inert=!revealed;content.setAttribute('aria-hidden',String(!revealed));}
  const trigger=app.querySelector('[data-ye-action="host-expression"]');if(trigger){trigger.setAttribute('aria-expanded',String(revealed));if(revealed&&document.activeElement===trigger)app.querySelector('main')?.focus({preventScroll:true});trigger.hidden=revealed;}
}
function move(delta) {
  if(mode==='host'){
    const next=hostMoveTarget(draft,delta);if(!next)return;
    if(next.id===draft.currentStepId){return moveWithinHostPage(next);}
    if(isImaginationTransition(next.id)||isExplorationTransition(next.id)){if(!hostTransitioning)void moveHostWithFade(delta).catch(error=>toast(readableError(error),true));return;}
    navigate(next.id,next.sub??(next.reveal?'warmup:time':'0'));return;
  }
  const all = availableSteps(mode), index = all.findIndex(s=>s.id === draft.currentStepId);
  if(mode==='participant')return participantNavigation.move(delta);
  if (index+delta >= 0 && index+delta < all.length) navigate(all[index+delta].id);
}
const isImaginationTransition=id=>hostSteps.find(s=>s.id===draft?.currentStepId)?.group==='03'&&hostSteps.find(s=>s.id===id)?.group==='03';
const isExplorationTransition=id=>[draft?.currentStepId,id].some(id=>['exploration','exploration-review'].includes(id));
async function moveHostWithFade(delta,targetId=null) {
  const next=targetId?{id:targetId}:hostMoveTarget(draft,delta);
  if (!next || hostTransitioning) return;
  if(next.id===draft.currentStepId){return moveWithinHostPage(next);}
  hostTransitioning = true;
  const revision = navigationRevision, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, imagination=isImaginationTransition(next.id);
  const selector=imagination?'.ye-screen-body':'.ye-screen-main',axis=imagination?'X':'Y',distance=isExplorationTransition(next.id)?0:imagination?24:12;
  let outgoing, incoming;
  try {
    const main = app.querySelector(selector);
    main?.setAttribute('aria-busy','true');
    if (!reduced && main?.animate) {
      outgoing = main.animate([{opacity:1,transform:`translate${axis}(0)`},{opacity:0,transform:`translate${axis}(${-delta*distance}px)`}], {duration:180,easing:'ease-in',fill:'forwards'});
      await outgoing.finished.catch(()=>{});
    }
    // A menu or keyboard selection takes precedence over an unfinished wheel gesture.
    if (revision !== navigationRevision) return;
    if(next.id==='writing')draft.hostWritingTopic=delta>0?0:4;
    navigate(next.id,next.sub??(next.reveal?'warmup:time':'0'));
    const nextMain = app.querySelector(selector);
    nextMain?.setAttribute('aria-busy','true');
    if (!reduced && nextMain?.animate) {
      incoming = nextMain.animate([{opacity:0,transform:`translate${axis}(${delta*distance}px)`},{opacity:1,transform:`translate${axis}(0)`}], {duration:240,easing:'ease-out',fill:'both'});
      await incoming.finished.catch(()=>{});
    }
  } finally {
    outgoing?.cancel(); incoming?.cancel();
    app.querySelector(selector)?.removeAttribute('aria-busy');
    hostTransitioning = false;
  }
}
window.addEventListener('wheel', event=>{
  if(app.querySelector('.ye-wall:not([hidden])'))return;
  if (mode!=='host' || !draft?.started || event.ctrlKey || Math.abs(event.deltaX)>Math.abs(event.deltaY) || !event.deltaY) return;
  if (event.target.closest?.('[data-ye-host-menu], input, textarea, select') || app.querySelector('dialog[open]')) return;
  if(hostKeywordDrag){event.preventDefault();return;}
  const amount = event.deltaY * (event.deltaMode===1 ? 18 : event.deltaMode===2 ? innerHeight : 1), direction = Math.sign(amount);
  const now = performance.now(), rest = now-lastHostWheelAt;
  const scroller = document.scrollingElement ?? document.documentElement;
  const canScroll = direction>0 ? scroller.scrollTop+innerHeight<scroller.scrollHeight-3 : scroller.scrollTop>3;
  if (canScroll && !hostTransitioning && !isHostWriting()) {
    lastHostWheelAt=now; hostWheelTotal=0; hostWheelNeedsRest=true;
    return;
  }
  event.preventDefault();
  lastHostWheelAt=now;
  if (hostTransitioning) return;
  // One trackpad/mouse-wheel gesture advances once, including its inertial tail.
  if (hostWheelNeedsRest) { if (rest<220) return; hostWheelNeedsRest=false; }
  if (rest>220 || Math.sign(hostWheelTotal)!==direction) hostWheelTotal=0;
  hostWheelTotal+=amount;
  if (Math.abs(hostWheelTotal)<72) return;
  hostWheelTotal=0; hostWheelNeedsRest=true;
  const writing=isHostWriting();
  if(writing){
    const target=writingWheelTarget(hostWritingPlayer.snapshot(),direction);
    if(target.topic!==undefined){hostWritingPlayer.select(target.topic,{user:false});return;}
    // Hold a due autoplay tick while the boundary gesture leaves this page.
    hostWritingPlayer.setBlocked('wheel-navigation',true);
  }
  void moveHostWithFade(direction).catch(error=>toast(readableError(error),true)).finally(()=>{
    if(writing&&isHostWriting())hostWritingPlayer.setBlocked('wheel-navigation',false);
  });
}, {passive:false});
function changeSub(kind, value) {
  state[kind] = value;
  draft.currentSubStepId = kind === 'season' ? 'season:' + state.season : kind === 'scene' ? 'scene:' + state.scene : 'wheel:' + state.dimension + ':' + state.wheelStage;
  void persist(); render();
}
function syncCompositionStyles() {
  app.querySelectorAll('[data-ye-composed]').forEach(el=>{
    const item = draft.composition[Number(el.dataset.yeComposed)]; if (!item) return;
    Object.assign(el.style, { left: item.x*100+'%', top: item.y*100+'%', width: item.scale*100+'%', transform: `translate(-50%,-50%) rotate(${item.rotation}deg)`, zIndex: String(item.zIndex) });
    el.classList.toggle('is-selected', Number(el.dataset.yeComposed) === state.selectedComposition);
  });
}
const defaultPosition = (id,i) => ({ cardId:id, x:.26+i*.24, y:.39+i*.1, scale:.3, rotation:[-9,3,-5][i], zIndex:i+1 });
function compositionChanged() { draft.savedComposition = null; void persist(); }
function setWheelStart(dimension) {
  const cardId = draft.drawnCards['wheel-' + dimension] ?? null;
  if (mode === 'public' && !cardId) { toast('这里还没有图卡，可以先抽一张，或直接继续下一环节。'); return; }
  if (mode === 'public' && draft.composition.length && draft.composition[0].cardId !== cardId) {
    if (!confirm('更换起点图卡会替换构图中的第一张卡；位置、其他图卡、Memo 与照片均会保留。要替换吗？')) return;
  }
  draft.selectedWheelDimension = dimension; draft.selectedWheelCard = cardId;
  if (mode === 'public' && cardId) {
    if (draft.composition.length) { const duplicate = draft.composition.findIndex(c=>c.cardId === cardId); if(duplicate > 0) draft.composition[duplicate].cardId = draft.composition[0].cardId; draft.composition[0].cardId = cardId; }
    else draft.composition.push(defaultPosition(cardId,0));
    draft.savedComposition = null;
  }
  void persist(); render(); toast('已留作下一环节的起点。');
}
function openGallery(slot) {
  gallerySlot = slot; gallerySelection = draft.selectedCards[slot] ?? null;
  dialog(`<h2>让一张图像，回应这一季</h2><p>点开图卡放大，再确认选择。也可以不选。</p>${!eventConfig.deckReady ? '<p class="ye-dev-note">开发预览 · 以下 36 张为占位素材，待替换正式图卡。</p>' : ''}<div class="ye-gallery">${deck.cards.map(c=>`<button type="button" data-ye-gallery-card="${c.cardId}" aria-label="放大图卡 ${c.cardId}" aria-pressed="${c.cardId === gallerySelection}">${cardImage(c.cardId,'',true)}</button>`).join('')}</div><div data-ye-gallery-preview></div><div class="ye-inline-actions">${button('确认选择','confirm-card','class="ye-primary"')}${button('取消选卡','cancel-card')}</div>`);
}
async function openPhoto(id, edit = false) {
  const photo = photos.get(id); if (!photo) return;
  if (!edit) { dialog(`<img class="ye-full-photo" src="${displayUrls.get(id)}" alt="本机记录照片">${button('裁剪、旋转或替换','edit-photo',`data-photo="${id}"`)}`); return; }
  editingPhoto = structuredClone(photo);
  const el = dialog(`<h2>整理这张照片</h2><canvas class="ye-photo-editor" data-ye-photo-editor></canvas><div class="ye-crop-controls">${[['left','左侧'],['right','右侧'],['top','上侧'],['bottom','下侧']].map(([key,label])=>`<label>${label}裁去<input type="range" min="0" max="45" step="1" value="${photo.crop[key]}" data-ye-crop="${key}"></label>`).join('')}</div><div class="ye-inline-actions">${button('旋转 90°','rotate-photo')}${button('还原原图','reset-photo')}<label class="ye-photo-add">替换照片<input type="file" accept="image/*,.heic,.heif" data-ye-replace="${id}"></label>${mode==='participant'?`<label class="ye-photo-add">重新拍照<input type="file" accept="image/*" capture="environment" data-ye-replace="${id}"></label>`:''}${button(demo?'应用调整':'保存照片','save-photo','class="ye-primary"')}</div>`);
  await paintPhotoEditor(el);
}
let paintId = 0;
async function paintPhotoEditor(el = app.querySelector('[data-ye-dialog]')) {
  const id = ++paintId, canvas = await photoCanvas(editingPhoto); if (id !== paintId) return;
  const target = el.querySelector('[data-ye-photo-editor]'); if (!target) return;
  const ratio = Math.min(1, 850 / Math.max(canvas.width,canvas.height));
  target.width = canvas.width * ratio; target.height = canvas.height * ratio;
  target.getContext('2d').drawImage(canvas,0,0,target.width,target.height);
}
async function importFiles(files, slot) {
  if(mode==='participant'&&slot===photoAlbum&&!busy)record(draft,slot).photoIds=galleryIds(draft);
  if(mode==='participant'&&(slot!==photoAlbum||busy)){toast(busy?'照片正在处理中，请稍等。':'请在手帐整理页添加照片。');return;}
  const errors = [];
  busy = true; toast('正在本机处理照片…', true);
  try {
    for (const file of files) {
      if(mode==='participant'&&record(draft,slot).photoIds.length>=participantPhotoLimit){errors.push(`手帐最多添加 ${participantPhotoLimit} 张照片。已有照片均已保留，可先删除或替换。`);break;}
      try {
        const photo = await importPhoto(file); photos.set(photo.photoId,photo); dirtyPhotos.set(photo.photoId,photo);
        record(draft,slot).photoIds.push(photo.photoId); await updatePhotoUrl(photo); await persist();
      } catch(e) { errors.push(file.name + '：' + readableError(e)); }
    }
  } finally { busy = false; render(); if (errors.length) toast(errors.join('；'),true); else if (failed) toast(mode==='participant'?'照片保存失败，请点击页底“重试保存”。':'照片保存失败，请在设置中重试。',true); }
}
async function qrSvg(url){
  await loadScript('./year-end-qrcode.js','qrcode');
  const code=globalThis.qrcode(0,'M');code.addData(url);code.make();
  return code.createSvgTag({cellSize:5,margin:20,scalable:true});
}
async function showQr() {
  const step = hostSteps.find(item => item.id === draft.currentStepId);
  const upload = scanEntry(step) === 'collection';
  const el = dialog(`<div class="ye-qr-layout"><section><h2>${upload ? '整理我的年度手帐' : '给自己留一份记录'}</h2><p>${upload ? '请用之前的浏览器扫码，直接添加现场照片。' : '扫描二维码，在自己的手机上打开。'}</p><div class="ye-qr" role="status">正在准备二维码…</div></section>
    <iframe title="参与者手机端演示" class="ye-phone-demo"></iframe></div>`);
  const frame=el.querySelector('iframe');
  frame.srcdoc=`<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8">
    <script type="module" src="./year-end-app.js"></script></head>
    <body class="yp-demo-body"><div id="app" data-phone-demo="${participantPreviewEntry(step)}"></div></body></html>`;
  el.addEventListener('close',()=>frame.remove(),{once:true});
  el.classList.add('ye-qr-dialog');
  const target=el.querySelector('.ye-qr');
  try{
    const url=await roomLink(location.origin, step);
    const svg=await qrSvg(url);
    if(el.open&&target.isConnected)target.innerHTML=svg;
  }catch{
    target.textContent='二维码加载失败，请检查网络后重试。';
  }
}
function settings() {
  dialog(`${mode==='participant'&&draft.started?`${button('整理我的年度手帐','collection')}<hr>`:''}<h2>只留在你这里</h2><p>${esc(privacyText)}</p><hr><h3>本机保存</h3><p data-ye-retry-result>${failed ? '保存失败，请重试。' : '同一设备、浏览器与网站来源可以恢复记录。'}</p>${button('重试保存','retry')}${button('请求持久化存储','persist-storage')}<h3>离线体验</h3><p data-ye-offline>${esc(offlineMessage)}</p>${button('准备离线资源','offline')}<p class="ye-soft-note">仅缓存网站代码与图卡。个人记录和照片仍独立保存在 IndexedDB。浏览器清理站点数据时，两者都可能被删除。</p><hr>${button('清除本次体验全部记录','clear-all','class="ye-danger"')}`);
}
async function prepareOffline() {
  const el = app.querySelector('[data-ye-offline]');
  if (!('serviceWorker' in navigator)) { if(el) el.textContent='当前浏览器不支持离线缓存，仍可在线记录和导出。'; return; }
  if(el) el.textContent='正在准备静态资源…';
  try {
    await navigator.serviceWorker.register('./year-end-sw.js', { scope:'./' });
    const registration = await navigator.serviceWorker.ready;
    const channel = new MessageChannel();
    await new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(new Error('准备超时，请联网后重试。')),45000);
      channel.port1.onmessage=e=>{ clearTimeout(timer); e.data.ok ? resolve() : reject(new Error(e.data.error)); };
      registration.active.postMessage({ type:'CACHE_EXPERIENCE', cards:deck.cards.flatMap(c=>[c.src,c.thumbnailSrc].filter(Boolean)) },[channel.port2]);
    });
    offlineMessage='体验资源已加载完成，可以离线使用';
    if(el) el.textContent=offlineMessage;
  } catch(e) { offlineMessage='资源尚未全部缓存：' + readableError(e); if(el) el.textContent=offlineMessage; }
}
async function showParticipantJournal() {
  const modal = dialog(`<div class="yp-a3">
    <div data-preview>正在生成预览…</div>
    <div class="yp-a3-actions">
      ${button('关闭','close-dialog')}
      ${demo?'':'<a class="yp-save-image" hidden>保存图片</a>'}
    </div>
    <p class="yp-save-hint" role="status" hidden></p>
  </div>`);
  modal.querySelector('.ye-dialog-top').remove();
  const preview = modal.querySelector('[data-preview]');
  const link = modal.querySelector('.yp-save-image');
  const hint = modal.querySelector('.yp-save-hint');
  const canvas = await mainJournalCanvas(journalData(draft), photos);
  if(demo){
    canvas.className='ye-print-preview';
    canvas.setAttribute('aria-label','我的年度手帐预览');
    if(modal.open&&preview.isConnected)preview.replaceChildren(canvas);
    return;
  }
  const jpeg = await journalJpeg(canvas);
  canvas.width = canvas.height = 0;
  if (!modal.open || !preview.isConnected) return;

  const file = new File([jpeg], '2026_留一点时间给自己_线下手帐.jpg', { type: jpeg.type });
  const image = new Image();
  image.alt = '我的年度手帐';
  image.className = 'ye-print-preview';
  const url = URL.createObjectURL(file);
  modal.addEventListener('close', () => {
    URL.revokeObjectURL(url);
    preview.replaceChildren();
    link.remove();
  }, { once: true });
  image.src = url;
  preview.replaceChildren(image);
  link.href = url;
  link.download = file.name;
  link.hidden = false;

  // iOS needs a ready File when the user taps, before transient activation expires.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return;
  hint.hidden = false;
  hint.textContent = '也可以长按图片，选择“存储到照片”。';
  if (!navigator.share || !navigator.canShare?.({ files: [file] })) return;
  hint.textContent = '点“保存图片”后选“存储图像”，也可以直接长按图片。';
  link.addEventListener('click', async event => {
    event.preventDefault();
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== 'AbortError') hint.textContent = '请长按上方图片，选择“存储到照片”。';
    }
  });
}

async function action(name, el) {
  if(demo&&['wall-send','wall-select','clear-all','settings','export','share','persist-storage'].includes(name))return;
  if (name === 'reload') return initialize();
  if(mode==='participant'&&busy&&['edit-photo','delete-photo','save-photo'].includes(name)){toast('照片正在本机处理中，请稍等。');return;}
  if (loadingError) return;
  if (name === 'close-dialog') { app.querySelector('dialog').close(); if(isHostWriting())hostWritingPlayer.setBlocked('dialog',false); editingPhoto=null; return; }
  if (name === 'settings' && mode !== 'host') return settings();
  if(name==='host-timer-toggle'&&mode==='host'&&hostTimerId){hostTimer.snapshot().running?hostTimer.pause():hostTimer.start();return;}
  if(name==='host-timer-reset'&&mode==='host'&&hostTimerId){hostTimer.reset();return;}
  if(name==='host-expression'&&mode==='host'){setHostExpression(true);return;}
  if (name === 'home' && mode === 'host') return navigate('welcome');
  if (name === 'home' && mode === 'participant') return navigate('welcome');
  if (name === 'home') { draft.started=false; state.view='step'; await persist(); render(); return; }
  if (name === 'start') { if(mode==='participant')return participantNavigation.move(1);draft.started=true; await persist(); render(); return; }
  if (name === 'next' || name === 'previous') return move(name === 'next' ? 1 : -1);
  if (name === 'return-step') { state.view='step'; render(); return; }
  if (name === 'journal' || name === 'collection') {
    if (mode === 'host') return;
    if (busy) { toast('照片正在本机处理中，请稍等。'); return; }
    if(mode==='participant'&&name==='collection')return navigate('collection');
    if(mode==='participant'&&name==='journal')draft.currentStepId='collection';
    draft.started=true; await persist(); state.view=name; render(); window.scrollTo(0,0); return;
  }
  if (name === 'fullscreen') { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { toast('当前浏览器不支持全屏，可使用浏览器全屏功能。'); } return; }
  if(name==='wall-select'&&mode==='participant'&&!busy){
    const selecting=el.closest('.yp-album').classList.toggle('yp-selecting');
    el.setAttribute('aria-pressed',String(selecting));
    el.textContent=selecting?'完成选择':'选择不投屏的照片';
    syncWallSelection();
    return;
  }
  if(name==='wall-send'&&mode==='participant'&&!busy){
    busy=true;
    try{
      await sendPhotos(app,photos,el,id=>{(draft.wallSent??=[]).push(id);void persist();});
    }finally{busy=false;syncWallSelection();}
    return;
  }
  if (name === 'qr') return showQr();
  if (mode === 'host') return;
  if (name === 'offline') return mode==='participant'?undefined:prepareOffline();
  if (name === 'persist-storage') { const granted=await navigator.storage?.persist?.(); toast(granted ? '浏览器已允许持久化存储，仍建议及时导出。' : '浏览器尚未允许持久化存储，建议完成后及时导出。'); return; }
  if (name === 'retry') { await persist(); const result=app.querySelector('[data-ye-retry-result]'); if(result)result.textContent=failed?'保存失败，请重试。':'已保存在本机'; return; }
  if (name === 'clear-all') {
    if (busy || pending) { toast('正在保存或处理照片，请稍后再清除。'); return; }
    if (!confirm(mode==='participant'?'清除这份年度手帐在此设备上的全部记录？文字和照片会被删除，已经保存的 PDF 不受影响。':'清除当前活动、当前模式的全部本机记录？Memo、照片、图卡和构图都将被删除。其他模式和已导出的 PDF 不受影响。')) return;
    await clearDraft(mode); photos.clear(); displayUrls.clear(); dirtyPhotos.clear(); deletedPhotos.clear();
    if(lastPdfUrl)URL.revokeObjectURL(lastPdfUrl); lastPdfUrl=null; delete globalThis.__yearEndPdf; editingPhoto=null;
    draft=newDraft(mode); failed=false; state.view='step'; render(); toast('本次体验记录已清除。'); return;
  }
  if (name === 'clear-memo') { record(draft,el.dataset.slot).memo=''; await persist(); const textarea=app.querySelector(`[data-ye-memo="${el.dataset.slot}"]`); if(textarea)textarea.value=''; return; }
  if (name === 'wheel-stage') return changeSub('wheelStage',Number(el.dataset.index));
  if (name === 'scene') return changeSub('scene',Number(el.dataset.index));
  if (name === 'wheel-start') return setWheelStart(el.dataset.dimension);
  if (name === 'gallery') return openGallery(el.dataset.slot);
  if (name === 'confirm-card' || name === 'cancel-card') {
    if (name === 'confirm-card' && !gallerySelection) { toast('可以先点开一张图卡，或选择取消选卡。'); return; }
    if (name === 'cancel-card') delete draft.selectedCards[gallerySlot]; else draft.selectedCards[gallerySlot]=gallerySelection;
    await persist(); render(); return;
  }
  if (name === 'draw') {
    const slot=el.dataset.slot, previous=draft.drawnCards[slot];
    if (previous && !eventConfig.deckRules.allowRedraw) return;
    if (draft.selectedWheelCard===previous && draft.composition.length && !confirm('这张起点卡已在构图中。重新抽卡会更新生命之轮，已有构图与记录会保留；要继续吗？')) return;
    const excluded=Object.entries(draft.drawnCards).filter(([key])=>key!==slot).map(([,id])=>id);
    draft.drawnCards[slot]=drawCard(excluded);
    if(draft.selectedWheelDimension===slot.slice(6)) { draft.selectedWheelCard=null; draft.selectedWheelDimension=null; }
    await persist(); render(); return;
  }
  if (name === 'remove-card') {
    const key=el.dataset.kind==='choose'?'selectedCards':'drawnCards';
    if(draft.selectedWheelDimension===el.dataset.slot.slice(6)) { draft.selectedWheelDimension=null; draft.selectedWheelCard=null; }
    delete draft[key][el.dataset.slot]; await persist(); render(); return;
  }
  if (name === 'scene-draw') {
    const idx=Number(el.dataset.index); if(idx!==draft.composition.length || idx>2)return;
    const id=idx===0 && draft.selectedWheelCard ? draft.selectedWheelCard : drawCard(draft.composition.map(c=>c.cardId));
    draft.composition.push(defaultPosition(id,idx)); state.selectedComposition=idx; compositionChanged(); render(); return;
  }
  if (name === 'bring-front') { const c=draft.composition[state.selectedComposition]; if(c)c.zIndex=Math.max(0,...draft.composition.map(c=>c.zIndex))+1; compositionChanged(); syncCompositionStyles(); return; }
  if (name === 'remove-scene-card') { draft.composition.splice(state.selectedComposition,1); state.selectedComposition=Math.max(0,state.selectedComposition-1); compositionChanged(); render(); return; }
  if (name === 'reset-composition') { draft.composition=draft.composition.map((c,i)=>defaultPosition(c.cardId,i)); compositionChanged(); render(); return; }
  if (name === 'save-composition') { draft.savedComposition=structuredClone(draft.composition); await persist(); toast(failed?'保存失败，请重试。':'最终构图已保存在本机。'); return; }
  if (name === 'edit-photo') return openPhoto(el.dataset.photo,true);
  if (name === 'rotate-photo') { editingPhoto.rotation=(editingPhoto.rotation+90)%360; return paintPhotoEditor(); }
  if (name === 'reset-photo') { editingPhoto.rotation=0; editingPhoto.crop={left:0,right:0,top:0,bottom:0}; app.querySelectorAll('[data-ye-crop]').forEach(el=>el.value='0'); await paintPhotoEditor(); return; }
  if (name === 'save-photo') {
    const saved=editingPhoto;
    if(mode==='participant'){busy=true;el.disabled=true;el.textContent='保存中…';}
    try{photos.set(saved.photoId,saved);dirtyPhotos.set(saved.photoId,saved);await updatePhotoUrl(saved);await persist();editingPhoto=null;render();}
    finally{if(mode==='participant'){busy=false;if(el.isConnected){el.disabled=false;el.textContent='保存照片';}}}
    return;
  }
  if (name === 'delete-photo') {
    if(!confirm('删除这张本机照片？'))return;
    const rec=record(draft,el.dataset.slot);
    const deleteBlob=mode==='participant'?removeParticipantPhoto(draft,el.dataset.slot,el.dataset.photo):(rec.photoIds=rec.photoIds.filter(id=>id!==el.dataset.photo),true);
    if(deleteBlob){photos.delete(el.dataset.photo);displayUrls.delete(el.dataset.photo);dirtyPhotos.delete(el.dataset.photo);deletedPhotos.add(el.dataset.photo);}
    await persist(); render(); return;
  }
  if (name === 'move-photo' && mode!=='participant') { const ids=record(draft,el.dataset.slot).photoIds, i=ids.indexOf(el.dataset.photo), next=i+Number(el.dataset.direction); if(next<0||next>=ids.length)return; [ids[i],ids[next]]=[ids[next],ids[i]]; await persist(); render(); return; }
  if (name === 'print-preview') {
    if(busy)return;
    if(mode==='participant'){
      busy=true;
      try {
        await showParticipantJournal();
      } catch (error) {
        const preview = app.querySelector('[data-preview]');
        if (preview) preview.textContent = readableError(error);
      } finally {
        busy = false;
      }
      return;
    }
    const canvas=await mainJournalCanvas(journalData(draft),photos);
    dialog(`<h2>A3 横向主手帐</h2><p>420 × 297 mm · 完整文字与照片在详细记录附页中保留。</p><img class="ye-print-preview" src="${canvas.toDataURL('image/png')}" alt="A3 主手帐打印排版预览">`); return;
  }
  if (name === 'export' && mode !== 'participant') {
    if (busy) { toast('请等待照片处理完成。'); return; }
    el.disabled=true; el.textContent='正在本机生成…'; await queue;
    try {
      const blob = await exportJournal(journalData(draft), photos);
      if(lastPdfUrl)URL.revokeObjectURL(lastPdfUrl); lastPdfUrl=URL.createObjectURL(blob);
      const filename = '2026_留一点时间给自己_线上手帐.pdf';
      dialog(`<h2>手帐已经整理好了</h2><p>请保存文件，并确认它已出现在设备中。本机体验记录仍会保留。</p><div class="ye-inline-actions"><a class="ye-primary" href="${lastPdfUrl}" download="${filename}">保存 PDF ↗</a>${button('分享 / 保存到文件','share-pdf')}</div><p>如果浏览器限制直接下载，可以使用分享菜单保存。</p>`);
      globalThis.__yearEndPdf=blob; // In-memory only; released on clear or page exit.
    } finally { el.disabled=false; el.textContent='导出我的 PDF ↗'; }
    return;
  }
  if (name === 'share-pdf') {
    const blob=globalThis.__yearEndPdf; if(!blob)return;
    const file=new File([blob],'2026_我的年度梳理.pdf',{type:'application/pdf'});
    if(navigator.canShare?.({files:[file]})) { try {await navigator.share({files:[file],title:'我的年度梳理'});}catch(e){if(e.name!=='AbortError')throw e;} }
    else { const a=document.createElement('a');a.href=lastPdfUrl;a.download=file.name;a.click(); } return;
  }
}
function refreshCustomWords(){
  const tags=app.querySelector('.yp-custom-words');
  tags.innerHTML=customReviewTags(draft);
  tags.scrollTop=tags.scrollHeight;
  void persist();
}
app.addEventListener('submit',e=>{
  if(!e.target.matches('.yp-keyword-editor'))return;
  e.preventDefault();
  const input=e.target.querySelector('input'),word=input.value.trim();
  if(!word)return;
  const preset=[...app.querySelectorAll('[data-yp-word]')].find(b=>b.textContent===word);
  if(preset){
    if(preset.getAttribute('aria-pressed')!=='true')preset.click();
  }else{
    const custom=draft.customReviewWords??=[];
    if(!custom.includes(word))custom.push(word);
  }
  draft.reviewInput=input.value='';
  refreshCustomWords();
  input.focus({preventScroll:true});
});
app.addEventListener('click', e => {
  const remove=e.target.closest('[data-remove-word]');
  if(remove){
    draft.customReviewWords.splice(Number(remove.dataset.removeWord),1);
    refreshCustomWords();return;
  }
  // A mouse entering the summary already opened the menu. Keep it open on the first click.
  const summary=e.target.closest('[data-ye-host-menu] > summary');
  if(summary&&e.detail&&summary.parentElement.open&&summary.parentElement.hasAttribute('data-hover-open')){
    e.preventDefault();summary.parentElement.removeAttribute('data-hover-open');return;
  }
  const word = e.target.closest('[data-yp-word]');
  if (mode === 'participant' && word) {
    word.setAttribute('aria-pressed', String(word.getAttribute('aria-pressed') !== 'true'));
    draft.reviewWords = [...app.querySelectorAll('[data-yp-word][aria-pressed="true"]')].map(el => el.textContent);
    void persist();
    return;
  }
  const actionEl=e.target.closest('[data-ye-action]');
  if(isHostWriting()&&actionEl?.dataset.yeAction!=='close-dialog')hostWritingPlayer.pause();
  if(actionEl) { e.preventDefault(); void action(actionEl.dataset.yeAction,actionEl).catch(error=>toast(readableError(error),true)); return; }
  const topic=e.target.closest('[data-ye-writing-topic]');if(topic&&isHostWriting()){hostWritingPlayer.select(Number(topic.dataset.yeWritingTopic));return;}
  const step=e.target.closest('[data-ye-step]'); if(step) {const id=step.dataset.yeStep;if(mode==='host'&&id!==draft.currentStepId&&(isImaginationTransition(id)||isExplorationTransition(id))&&!hostTransitioning){const delta=Math.sign(hostSteps.findIndex(s=>s.id===id)-hostSteps.findIndex(s=>s.id===draft.currentStepId));void moveHostWithFade(delta,id).catch(error=>toast(readableError(error),true));}else navigate(id);return;}
  if(mode==='host')return;
  const season=e.target.closest('[data-ye-season]'); if(season)return changeSub('season',season.dataset.yeSeason);
  const dimension=e.target.closest('[data-ye-dimension]'); if(dimension)return changeSub('dimension',dimension.dataset.yeDimension);
  const photo=e.target.closest('[data-ye-photo]'); if(photo) {
    const tile=photo.closest('.yp-selecting .yp-photo-tile');
    if(tile){tile.querySelector('[data-wall-photo]')?.click();return;}
    void openPhoto(photo.dataset.yePhoto);return;
  }
  const preview=e.target.closest('[data-ye-card-preview]'); if(preview) { dialog(cardImage(preview.dataset.yeCardPreview,'ye-card-large')); return; }
  const gallery=e.target.closest('[data-ye-gallery-card]');
  if(gallery) { gallerySelection=gallery.dataset.yeGalleryCard; app.querySelector('[data-ye-gallery-preview]').innerHTML=cardImage(gallerySelection,'ye-card-large'); app.querySelectorAll('[data-ye-gallery-card]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.yeGalleryCard===gallerySelection)); }
  const composed=e.target.closest('[data-ye-composed]'); if(composed && state.selectedComposition!==Number(composed.dataset.yeComposed)) { state.selectedComposition=Number(composed.dataset.yeComposed); render(); }
});
app.addEventListener('pointerover',e=>{ const menu=e.target.closest('[data-ye-host-menu]'); if(menu && e.pointerType==='mouse'&&!menu.contains(e.relatedTarget)&&!menu.open){menu.setAttribute('data-hover-open','');menu.open=true;} });
app.addEventListener('pointerout',e=>{ const menu=e.target.closest('[data-ye-host-menu]'); if(menu && e.pointerType==='mouse' && !menu.contains(e.relatedTarget)){menu.removeAttribute('data-hover-open');menu.open=false;} });
app.addEventListener('focusout',e=>{ const menu=e.target.closest('[data-ye-host-menu]'); if(menu && !menu.contains(e.relatedTarget)){menu.removeAttribute('data-hover-open');menu.open=false;} });
app.addEventListener('close',e=>{if(e.target.matches('[data-ye-dialog]')&&isHostWriting())hostWritingPlayer.setBlocked('dialog',false);},true);
window.addEventListener('pagehide',event=>{hostWritingPlayer?.destroy();hostTimer?.leave();hostTimer?.destroy();if(!event.persisted)participantNavigation?.destroy();});
app.addEventListener('input',e=>{
  const el=e.target;
  if(mode==='host' && el.matches('[data-ye-host-dimension]')) { const i=Number(el.dataset.yeHostDimension);
    draft.hostDimensionNames[i]=el.value;
    const label=app.querySelector(`[data-wheel-name="${i}"]`);
    if(label)label.textContent=el.value.length>9?String(i+1):el.value;
    void persist();return; }
  if(mode==='participant'&&el.matches('[data-ye-participant-dimension]')){draft.participantDimensionNames[Number(el.dataset.yeParticipantDimension)]=el.value;void persist();return;}
  if(el.matches('[data-review-input]')){draft.reviewInput=el.value;void persist();return;}
  if(el.matches('[data-ye-memo]')){
    if(mode==='participant')growParticipantMemo(el);
    record(draft,el.dataset.yeMemo).memo=el.value;
    void persist();
  }
  if(el.matches('[data-ye-transform]')) { const c=draft.composition[state.selectedComposition]; if(c){c[el.dataset.yeTransform]=Number(el.value); draft.savedComposition=null; syncCompositionStyles();} }
  if(el.matches('[data-ye-crop]') && editingPhoto) { editingPhoto.crop[el.dataset.yeCrop]=Number(el.value); void paintPhotoEditor().catch(e=>toast(readableError(e))); }
});
function syncWallSelection(){
  const send=app.querySelector('[data-ye-action="wall-send"]');
  if(!send)return;
  const count=app.querySelectorAll('[data-wall-photo]:not(:checked)').length;
  send.disabled=busy||!count||!!app.querySelector('.yp-selecting');
  send.textContent=`发送 ${count} 张到大屏`;
}
app.addEventListener('change',async e=>{
  const el=e.target;
  if(el.matches('[data-ye-transform]')) void persist();
  if(el.matches('[data-wall-photo]')){
    draft.wallExcluded=[...app.querySelectorAll('[data-wall-photo]:checked')].map(input=>input.dataset.wallPhoto);
    void persist();
    syncWallSelection();
    return;
  }
  if(el.matches('[data-ye-import]')) await importFiles([...el.files],el.dataset.yeImport);
  if(el.matches('[data-ye-replace]') && el.files[0]) {
    if(mode==='participant'&&busy){toast('照片正在处理中，请稍等。');return;}
    const saveButton=app.querySelector('[data-ye-action="save-photo"]');
    if(mode==='participant'){busy=true;if(saveButton)saveButton.disabled=true;}
    try { const p=await importPhoto(el.files[0]); p.photoId=el.dataset.yeReplace; editingPhoto=p; await paintPhotoEditor(); } catch(e){toast(readableError(e),true);}
    finally{if(mode==='participant'){busy=false;if(saveButton)saveButton.disabled=false;}}
  }
});
app.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-ye-wheel-keyword]');if(mode!=='host'||!el||e.button!==0)return;
  const key=el.dataset.yeWheelKeyword,cloud=el.closest('[data-ye-keyword-cloud]'),value=draft.hostKeywordPositions[key]??{x:0,y:0};
  hostKeywordDrag={id:e.pointerId,el,key,cloud,startX:e.clientX,startY:e.clientY,x:value.x,y:value.y};
  el.classList.add('is-dragging');el.setPointerCapture(e.pointerId);el.focus({preventScroll:true});e.preventDefault();
});
app.addEventListener('pointermove',e=>{
  if(!hostKeywordDrag||hostKeywordDrag.id!==e.pointerId)return;
  const d=hostKeywordDrag;placeHostKeyword(d.key,d.x+(e.clientX-d.startX)/d.cloud.clientWidth,d.y+(e.clientY-d.startY)/d.cloud.clientHeight);
});
function endHostKeywordDrag(e){if(!hostKeywordDrag||e.pointerId!==hostKeywordDrag.id)return;const {el,id}=hostKeywordDrag;hostKeywordDrag=null;el.classList.remove('is-dragging');if(el.hasPointerCapture(id))el.releasePointerCapture(id);void persist();}
app.addEventListener('pointerup',endHostKeywordDrag);app.addEventListener('pointercancel',endHostKeywordDrag);
app.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-ye-composed]'); if(!el || mode!=='public' || !el.closest('.is-editable'))return;
  const idx=Number(el.dataset.yeComposed), canvas=el.closest('[data-ye-canvas]');
  state.selectedComposition=idx;
  const c=draft.composition[idx], rect=canvas.getBoundingClientRect();
  drag={id:e.pointerId,el,startX:e.clientX,startY:e.clientY,x:c.x,y:c.y,rect,idx,moved:false};
  el.setPointerCapture(e.pointerId); syncCompositionStyles();
});
app.addEventListener('pointermove',e=>{
  if(!drag || e.pointerId!==drag.id)return;
  const c=draft.composition[drag.idx]; if(!c)return;
  c.x=Math.min(.9,Math.max(.1,drag.x+(e.clientX-drag.startX)/drag.rect.width));
  c.y=Math.min(.85,Math.max(.15,drag.y+(e.clientY-drag.startY)/drag.rect.height));
  drag.moved ||= Math.abs(e.clientX-drag.startX)+Math.abs(e.clientY-drag.startY)>3;
  syncCompositionStyles();
});
function endDrag(e) { if(!drag||e.pointerId!==drag.id)return; const {el,id}=drag; drag=null;if(el.hasPointerCapture(id))el.releasePointerCapture(id); compositionChanged(); render(); }
app.addEventListener('pointerup',endDrag); app.addEventListener('pointercancel',endDrag);
window.addEventListener('keydown',e=>{
  if(e.target.closest('dialog[open], textarea, input, select'))return;
  const keyword=e.target.closest('[data-ye-wheel-keyword]');
  if(mode==='host'&&keyword&&e.key.startsWith('Arrow')){e.preventDefault();const key=keyword.dataset.yeWheelKeyword,value=draft.hostKeywordPositions[key]??{x:0,y:0};placeHostKeyword(key,value.x+(e.key==='ArrowRight'?.015:e.key==='ArrowLeft'?-.015:0),value.y+(e.key==='ArrowDown'?.08:e.key==='ArrowUp'?-.08:0));void persist();return;}
  const composed=e.target.closest('[data-ye-composed]');
  if(composed && mode==='public' && e.key.startsWith('Arrow')) {
    e.preventDefault();const c=draft.composition[Number(composed.dataset.yeComposed)], d=e.shiftKey ? .05 : .01;
    if(e.key==='ArrowLeft')c.x=Math.max(.1,c.x-d); if(e.key==='ArrowRight')c.x=Math.min(.9,c.x+d);
    if(e.key==='ArrowUp')c.y=Math.max(.15,c.y-d); if(e.key==='ArrowDown')c.y=Math.min(.85,c.y+d);
    compositionChanged();syncCompositionStyles();return;
  }
  const dim=e.target.closest('[data-ye-dimension]'); if(dim && ['Enter',' '].includes(e.key)) {e.preventDefault();changeSub('dimension',dim.dataset.yeDimension);return;}
  if(mode!=='host'||!draft.started)return;
  if(e.key==='Escape'&&app.querySelector('.ye-wall-grid .ye-enlarged')){
    app.querySelector('.ye-wall-grid .ye-enlarged').classList.remove('ye-enlarged');return;
  }
  const topic=e.target.closest('[data-ye-writing-topic]');
  if(topic&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const current=Number(topic.dataset.yeWritingTopic),next=e.key==='Home'?0:e.key==='End'?4:(current+(e.key==='ArrowRight'?1:4))%5;hostWritingPlayer.select(next);app.querySelector(`[data-ye-writing-topic="${next}"]`).focus();return;}
  if(e.key==='Escape') { const menu=app.querySelector('[data-ye-host-menu]'); if(menu?.open){menu.open=false;menu.querySelector('summary').focus();} if(document.fullscreenElement)void document.exitFullscreen(); return; }
  if(e.key===' '&&!e.target.closest('button,summary,a')){e.preventDefault();move(1);return;}
  if(['ArrowRight','ArrowLeft'].includes(e.key)) {e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
  if(e.key.toLowerCase()==='f')void action('fullscreen'); if(e.key.toLowerCase()==='q')void showQr();
});
window.addEventListener('beforeunload',e=>{if(demo)return;if(pending||failed||busy){e.preventDefault();e.returnValue='';}});
window.addEventListener('hashchange',()=>{
  const next = experienceRoute(location.hash);
  if (next && next.mode !== mode) location.reload();
  else if (next && mode === 'participant') openScanEntry();
});
await initialize();
