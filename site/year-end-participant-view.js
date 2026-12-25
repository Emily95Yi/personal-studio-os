import { escapeHtml as esc } from './html.js';
import { participantPages, participantPhotoLimit, gallerySlot } from './year-end-participant-config.js';
import { echoTopics, participantName, galleryIds, participantJournalData } from './year-end-participant-model.js';
import { hostSteps } from './year-end-config.js';
const button=(label,action,extra='')=>`<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text=value=>esc(value??'').replaceAll('\n','<br>');
const paths={camera:'M4 6h3l2-3h6l2 3h3v14H4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};
const icon=(name,extra='')=>`<svg class="yp-icon" ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
function saveStatus(){
  return '<span class="yp-status" role="status" data-ye-save><span data-yp-status-text></span></span>';
}
const dimensionExample='<p class="yp-dimension-example" id="yp-dimension-example">可留空或自由命名，例如：身体、关系、工作、兴趣。</p>';
function memo(draft,field){
  const dimension=field.dimensionIndex!==undefined,content=draft.records[field.slot]?.memo??'';
  const label=dimension?`<label class="yp-sr-only" for="yp-name-${field.dimensionIndex}">${esc(field.title)}</label><input id="yp-name-${field.dimensionIndex}" class="yp-dimension-name" data-ye-participant-dimension="${field.dimensionIndex}" value="${esc(participantName(draft,field.dimensionIndex))}" placeholder="" aria-label="${esc(field.title)}，可留白" aria-describedby="yp-dimension-example" autocomplete="off">`:`<label class="yp-field-label" for="yp-memo-${esc(field.slot)}">${field.tone!==undefined?`<span class="yp-season-dot yp-season-${field.tone}" aria-hidden="true"></span>`:''}${esc(field.title)}</label>`;
  const hideLabel=['writing','future','year-review'].includes(field.slot);
  return `<div class="yp-field${dimension?' yp-dimension':''}${field.size?' yp-size-'+field.size:''}" data-ye-record="${esc(field.slot)}">${hideLabel?'':label}<textarea id="yp-memo-${esc(field.slot)}" data-ye-memo="${esc(field.slot)}" aria-label="${esc(field.title)} Memo" rows="${field.size==='writing'?9:field.size==='future'?6:dimension?1:2}" placeholder="Memo">${esc(content)}</textarea></div>`;
}
export function participantWelcome(demo=false){return `<section class="yp-welcome" data-yp-welcome><div class="yp-welcome-intro"><h1>留一点时间给自己</h1><p>借助图卡、书写和分享，慢慢回望2026，<br>为新的一年留一点空间。</p><p>活动时随手记下，<br>结束后生成属于你的年末梳理手帐。</p></div><div class="yp-welcome-notes"><p>${demo?'演示内容仅在本次预览中可见。':'关闭后再次进入，可以继续记录。<br>请使用同一设备和浏览器。'}</p></div>${button('<span>向下滑动开始</span><span aria-hidden="true">↓</span>','start','class="yp-start-cue"')}</section>`;}
export function participantShell(draft,content,state){
  const journal=state.view==='journal',section=participantPages.find(s=>s.key===draft.currentStepId),collection=!journal&&draft.started&&draft.currentStepId==="collection";
  const title=journal?'我的年度梳理手帐':collection?'回看我的记录':section?.title??'留一点时间给自己';
  const nav=!draft.started?'':journal?`${button('← 返回修改','collection')}${button('预览我的年度手帐','print-preview','class="yp-primary"')}`:collection?(draft.demo?'':button(icon('trash')+'<span>清除记录</span>','clear-all','class="yp-clear"'))+button('预览我的年度手帐','print-preview','class="yp-primary"'):button('↓','next','class="yp-arrow" aria-label="继续向下"');
  const home = `<h1><a href="#/workshop/year-end-2026/participant" data-ye-action="home" aria-label="${esc(title)}，返回活动首页">${esc(title)}</a></h1>`;
  const header = draft.started ? `<header class="yp-header">
    <div class="yp-title yp-tone-${section?.id??'01'}">${home}</div>
    ${journal?button(icon('trash')+'<span>清除所有数据</span>','clear-all','class="yp-clear"'):saveStatus()}
  </header>` : '';
  return `<div class="yp-shell ye-shell ye-participant${collection?' yp-is-collection':journal?' yp-is-journal':draft.started?' yp-page':' yp-is-welcome'}" data-ye-root>${header}<main id="main" class="yp-main" tabindex="-1">${content}</main><footer class="yp-footer">${nav?`<nav class="yp-bottom-nav" aria-label="手帐操作">${nav}</nav>`:''}<div class="yp-save-line">${button('重试保存','retry','class="yp-retry yp-quiet" hidden')}</div></footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog yp-dialog" data-ye-dialog></dialog></div>`;
}
function photos(draft){
  const section={photoSlot:gallerySlot,shortTitle:"现场"};
  const ids=galleryIds(draft);
  const sent=new Set(draft.wallSent??[]),excluded=new Set(draft.wallExcluded??[]);
  const count=ids.filter(id=>!sent.has(id)&&!excluded.has(id)).length;
  const tiles=ids.map((id,i)=>{
    const controls=`<div class="yp-photo-controls">${button('编辑','edit-photo',`data-photo="${esc(id)}"`)}${button('删除','delete-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}"`)}</div>`;
    const status=draft.demo?'':sent.has(id)?'<span class="yp-sent">已发送</span>':`<label class="yp-share"><input type="checkbox" data-wall-photo="${esc(id)}" ${excluded.has(id)?'checked':''}>不投屏</label>`;
    return `<div class="yp-photo-tile"><button type="button" data-ye-photo="${esc(id)}" aria-label="预览照片 ${i+1}"><img data-ye-photo-image="${esc(id)}" alt="现场照片 ${i+1}"></button>${status}${controls}</div>`;
  }).join('');
  return `<div class="yp-album">
    ${ids.length<participantPhotoLimit?`<div class="yp-photo-add-row"><label>${icon('camera')} 拍照或从相册选择<input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${gallerySlot}"></label></div>`:''}
    <p>最多添加 ${participantPhotoLimit} 张照片，都会收进手帐。${draft.demo?'演示照片不会保存或发送。':'照片默认允许投屏。勾选不想展示的照片，它们仍会收进手帐。文字不会发送。'}</p>
    ${ids.length&&!draft.demo?`<div class="yp-wall-tools">${button('选择不投屏的照片','wall-select','aria-pressed="false"')}
    <button type="button" data-ye-action="wall-send" ${count?'':'disabled'}>发送 ${count} 张到大屏</button></div><p role="status" data-wall-status></p>`:''}
    <div class="yp-photo-grid">${tiles}</div>
    </div>`;
}
const prompts=items=>`<ul>${items.map(item=>`<li>${text(item)}</li>`).join('')}</ul>`;
export function customReviewTags(draft){
  return (draft.customReviewWords??[]).map((word,i)=>
    `<button type="button" data-remove-word="${i}" aria-label="移除${esc(word)}">${esc(word)}<span aria-hidden="true">×</span></button>`
  ).join('');
}
function keywordEditor(draft){
  return `<div class="yp-custom-words" aria-live="polite">${customReviewTags(draft)}</div>
    <form class="yp-keyword-editor" autocomplete="off">
      <input data-review-input aria-label="我的关键词或短语" placeholder="写下自己的关键词或短语" enterkeyhint="done" value="${esc(draft.reviewInput??'')}">
      <button type="submit" aria-label="添加关键词">＋</button>
    </form>`;
}
export function participantStepView(draft){
  if(draft.currentStepId==='collection')return participantCollectionView(draft);
  const step=id=>hostSteps.find(item=>item.id===id);
  const review=step('seasons-questions'),story=step('imagine-new'),wheel=step('wheel-observe'),writing=step('writing');
  if(draft.currentStepId==='05'){
    return `<section class="yp-paper" data-yp-step="05"><div class="yp-guidance yp-echo">
      <p>${text(writing.lead)}</p>
      ${echoTopics.map(({slot,title,optional})=>`<details name="echo-direction">
        <summary>${text(title)}</summary>
        ${prompts(optional)}
        <textarea data-ye-memo="${slot}" aria-label="${esc(title)} Memo" placeholder="写下想留下的话…">${esc(draft.records[slot]?.memo??'')}</textarea>
      </details>`).join('')}
    </div></section>`;
  }
  const mobileQuestions = {
    0: '如果向朋友讲述这一年，你最想从哪里说起？',
    2: '今年，你做了哪些从未试过或从前不会做的事？',
  };
  const clues = review.clues.map(([question, words], index) => {
    const choices = words.split(' ').map(word =>
      `<button type="button" data-yp-word aria-pressed="${draft.reviewWords?.includes(word) ?? false}">${esc(word)}</button>`
    ).join('');
    return `<div class="yp-clue"><span>${text(mobileQuestions[index] ?? question)}</span><div class="yp-words">${choices}</div></div>`;
  }).join('');
  const blocks={
    '02':[review,'year-review','有哪些属于你的故事，此刻浮现在脑海中？',clues],
    '03':[story,'story-memo',story.stage,story.groups.map(([title,...qs])=>`<strong>${text(title)}</strong>${prompts(qs)}`).join('')+text(story.revisit)],
    '04':[wheel,'wheel-overall',wheel.stage,prompts(wheel.optional)],
  };
  const [item,slot,lead,extra]=blocks[draft.currentStepId]??blocks['02'];
  const writingSeconds=item===wheel?null:item.timerSeconds;
  return `<section class="yp-paper" data-yp-step="${item.group}">
    <div class="yp-guidance" tabindex="0"><p>${text(lead)}</p>${extra}</div>
    ${item===review?keywordEditor(draft):''}
    ${writingSeconds?`<small class="yp-duration">${item===review?'点亮关键词 · ':''}自由书写 ${writingSeconds/60} 分钟</small>`:''}
    <textarea id="yp-entry" data-ye-memo="${slot}" aria-label="${esc(item.title)} Memo" placeholder="写下想留下的话…">${esc(draft.records[slot]?.memo??'')}</textarea>
  </section>`;
}
export function participantCollectionView(draft){
  const data=participantJournalData(draft);
  const headings=new Map([['year-review','回望2026'],['story-memo','图卡联想'],['wheel-overall','生命之轮'],['writing','内在回声'],
    ...echoTopics.map(t=>[t.slot,'内在回声 · '+t.title]),['future','心之所向'],['blessing','一期一会']]);
  const notes=data.records.filter(r=>headings.has(r.id)&&r.memo.trim());
  const past=data.records.filter(r=>!headings.has(r.id)&&(r.memo||r.name||r.cardId));
  return `<div class="yp-collection yp-book">
    <section class="yp-recap">${notes.map(r=>`<article><h2>${esc(headings.get(r.id))}</h2><p>${text(r.memo.trim())}</p></article>`).join('')}</section>
    ${past.length?`<details class="yp-note"><summary>保留的旧记录</summary>${dimensionExample}${past.map(r=>memo(draft,{...r,slot:r.id})).join('')}</details>`:''}
    <section><h2>现场照片</h2>${photos(draft)}</section></div>`;
}

export function participantJournalView(draft){
  const records=participantJournalData(draft).records;
  const ids=records.flatMap(r=>r.photoIds);
  const notes=records.filter(r=>r.memo?.trim());
  const photos=ids.map(id=>`<button type="button" data-ye-photo="${esc(id)}"><img data-ye-photo-image="${esc(id)}" alt="现场照片"></button>`).join('');
  return `<div class="yp-journal ${ids.length>4?'yp-many':''} ${ids.length&&notes.length?'yp-mixed':''}">
    ${ids.length?`<div class="yp-journal-photos">${photos}</div>`:''}
    ${notes.length?`<div class="yp-journal-notes">${notes.map(r=>`<section><h2>${esc(r.title)}</h2><p>${text(r.memo.trim())}</p></section>`).join('')}</div>`:''}
    ${!ids.length&&!notes.length?'<p>还没有记录。返回添加照片或写下几句话吧。</p>':''}
  </div>${button('A3 打印预览','print-preview')}`;
}
