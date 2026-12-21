import { escapeHtml as esc } from './html.js';
import { participantSections, participantPhotoLimit, gallerySlot } from './year-end-participant-config.js';
import { participantName, galleryIds, participantJournalData } from './year-end-participant-model.js';
import { hostSteps } from './year-end-config.js';
const button=(label,action,extra='')=>`<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text=value=>esc(value??'').replaceAll('\n','<br>');
const paths={camera:'M4 6h3l2-3h6l2 3h3v14H4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',check:'m5 12 4 4L19 6',pencil:'m15 3 6 6-12 12H3v-6ZM12 6l6 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};
const icon=(name,extra='')=>`<svg class="yp-icon" ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
function saveStatus(){return `<span class="yp-status" role="status" data-ye-save>${icon('check','data-yp-status-icon="saved"')}${icon('pencil','data-yp-status-icon="editing"')}<span data-yp-status-text>已保存</span></span>`;}
const dimensionExample='<p class="yp-dimension-example" id="yp-dimension-example">可留空或自由命名，例如：身体、关系、工作、兴趣。</p>';
function memo(draft,field){
  const dimension=field.dimensionIndex!==undefined,content=draft.records[field.slot]?.memo??'';
  const label=dimension?`<label class="yp-sr-only" for="yp-name-${field.dimensionIndex}">${esc(field.title)}</label><input id="yp-name-${field.dimensionIndex}" class="yp-dimension-name" data-ye-participant-dimension="${field.dimensionIndex}" value="${esc(participantName(draft,field.dimensionIndex))}" placeholder="" aria-label="${esc(field.title)}，可留白" aria-describedby="yp-dimension-example" autocomplete="off">`:`<label class="yp-field-label" for="yp-memo-${esc(field.slot)}">${field.tone!==undefined?`<span class="yp-season-dot yp-season-${field.tone}" aria-hidden="true"></span>`:''}${esc(field.title)}</label>`;
  const hideLabel=['writing','future','year-review'].includes(field.slot);
  return `<div class="yp-field${dimension?' yp-dimension':''}${field.size?' yp-size-'+field.size:''}" data-ye-record="${esc(field.slot)}">${hideLabel?'':label}<textarea id="yp-memo-${esc(field.slot)}" data-ye-memo="${esc(field.slot)}" aria-label="${esc(field.title)} Memo" rows="${field.size==='writing'?9:field.size==='future'?6:dimension?1:2}" placeholder="Memo">${esc(content)}</textarea></div>`;
}
export function participantWelcome(){return `<section class="yp-welcome" data-yp-welcome><div class="yp-welcome-intro"><h1>留一点时间给自己</h1><p>活动时随手记下，<br>结束后再慢慢整理。</p></div><div class="yp-welcome-notes"><p>文字和照片默认只保存在这台设备。<br>只有主动勾选并发送的照片会交给主持人投屏。</p><p>关闭后再次进入，可以继续记录。<br>请使用同一设备和浏览器。</p><p>整理完成后，记得导出手帐。<br>清理浏览器数据会删除本机记录。</p></div>${button('<span>打开我的手帐</span><span aria-hidden="true">↓</span>','start','class="yp-start-cue"')}</section>`;}
export function participantShell(draft,content,state){
  const journal=state.view==='journal',section=participantSections.find(s=>s.id===draft.currentStepId),collection=!journal&&draft.started;
  const title=journal?'我的年度梳理手帐':collection?'整理我的年度手帐':section?.title??'留一点时间给自己';
  const nav=!draft.started?'':journal?`${button('← 返回修改','collection')}${button('导出 PDF','export','class="yp-primary"')}`:collection?button('预览我的年度手帐','journal','class="yp-primary"'):'';
  const logo=`<a href="#/workshop/year-end-2026/participant" data-ye-action="home" aria-label="返回活动首页"><img src="./yiqiyihui-web-logo-dark.svg" width="83" height="43" alt="一期一会 in Tokyo"></a>`;
  return `<div class="yp-shell ye-shell ye-participant${collection?' yp-is-collection':journal?' yp-is-journal':draft.started?' yp-is-step':' yp-is-welcome'}" data-ye-root><header class="yp-header"><div class="yp-brand"><div class="yp-brand-left">${logo}${collection?`<h1 class="yp-brand-title">${title}</h1>`:''}</div>${journal?button(icon('trash')+'<span>清除所有数据</span>','clear-all','class="yp-clear"'):draft.started?saveStatus():''}</div>${draft.started&&!collection?`<div class="yp-title yp-tone-${section?.id??'01'}"><h1>${esc(title)}</h1></div>`:''}</header><main id="main" class="yp-main" tabindex="-1">${content}</main><footer class="yp-footer">${nav?`<nav class="yp-bottom-nav" aria-label="手帐操作">${nav}</nav>`:''}<div class="yp-save-line">${button('重试保存','retry','class="yp-retry yp-quiet" hidden')}</div></footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog yp-dialog" data-ye-dialog></dialog></div>`;
}
function photos(draft){
  const section={photoSlot:gallerySlot,shortTitle:"现场"};
  const ids=galleryIds(draft);
  const tiles=ids.map((id,i)=>{
    const controls=`<div class="yp-photo-controls">${button('编辑','edit-photo',`data-photo="${esc(id)}"`)}${button('←','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="-1" aria-label="照片前移" ${i===0?'disabled':''}`)}${button('→','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="1" aria-label="照片后移" ${i===ids.length-1?'disabled':''}`)}${button('删除','delete-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}"`)}</div>`;
    return `<div class="yp-photo-tile"><button type="button" data-ye-photo="${esc(id)}" aria-label="预览${esc(section.shortTitle)}照片${i+1}"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的本机照片 ${i+1}"></button>${controls}<label class="yp-share"><input type="checkbox" data-wall-photo="${esc(id)}">允许投屏</label></div>`;
  }).join('');
  return `<div class="yp-photo-grid">${tiles}</div>
    ${ids.length<participantPhotoLimit?`<div class="yp-photo-add-row"><label>${icon('camera')} 拍照或从相册选择<input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${gallerySlot}"></label></div>`:''}
    ${ids.length?`<p>勾选并发送后，照片可在现场大屏展示和拍照。文字不会发送。结束展示后由主持人清除，最迟 6 小时后停止访问。</p>
    <button type="button" data-ye-action="wall-send" disabled>发送勾选的照片</button><p role="status" data-wall-status></p>`:''}`;
}
const prompts=items=>`<ul>${items.map(item=>`<li>${text(item)}</li>`).join('')}</ul>`;
function writingBlocks(draft){
  const step=id=>hostSteps.find(item=>item.id===id);
  const review=step('seasons-questions'),wheel=step('wheel-observe'),writing=step('writing'),future=step('future'),blessing=step('blessing');
  const more=body=>`<details class="yp-more"><summary>看看引导问题</summary>${body}</details>`;
  const blocks=[
    [review,'year-review',review.stage,more(prompts(review.clues.map(([q,words])=>q+'\n'+words)))],
    [wheel,'wheel-overall',wheel.optional[0],more(prompts([...wheel.actions,...wheel.optional.slice(1)]))],
    [writing,'writing',writing.lead,more(writing.topics.map(t=>`<strong>${text(t.title)}</strong>${prompts(t.optional)}`).join(''))],
    [future,'future',future.prompt,more(prompts(future.directions.map(d=>d.question))+text(future.hint))],
    [blessing,'blessing',blessing.actions[0],''],
  ];
  return blocks.map(([item,slot,lead,extra])=>`<details class="yp-note" data-yp-section="${item.group}">
    <summary>${esc(item.title)}<small>${draft.records[slot]?.memo?'已记录':item.timerSeconds?item.timerSeconds/60+' 分钟':''}</small></summary>
    <p>${text(lead)}</p>${extra}<textarea data-ye-memo="${slot}" aria-label="${esc(item.title)} Memo" rows="4" placeholder="Memo · 写下想留下的话">${esc(draft.records[slot]?.memo??'')}</textarea></details>`).join('');
}
export function participantCollectionView(draft){
  const past=participantJournalData(draft).records.filter(r=>!['year-review','wheel-overall','writing','future','blessing'].includes(r.id)&&(r.memo||r.name||r.cardId));
  return `<div class="yp-collection yp-book"><p>可以只留照片，也可以只写几句话。按自己喜欢的顺序来。</p>
    <section><h2>随手记</h2>${writingBlocks(draft)}</section>
    ${past.length?`<details class="yp-note"><summary>保留的旧记录</summary>${dimensionExample}${past.map(r=>memo(draft,{...r,slot:r.id})).join('')}</details>`:''}
    <section><h2>现场照片</h2><p>最多 ${participantPhotoLimit} 张，不用按环节整理。添加的照片都会收进手帐。</p>${photos(draft)}</section></div>`;
}
export const participantStepView=participantCollectionView;
export function participantJournalView(draft){
  const records=participantJournalData(draft).records.filter(r=>r.memo||r.name||r.cardId||r.photoIds.length);
  return `<div class="yp-journal">${records.length?records.map(r=>`<section class="yp-journal-section"><h2>${esc(r.title)}</h2><div class="yp-journal-photos">${r.photoIds.map(id=>`<button type="button" data-ye-photo="${esc(id)}"><img data-ye-photo-image="${esc(id)}" alt="现场照片"></button>`).join('')}</div><p class="ye-journal-memo">${text(r.memo)}</p></section>`).join(''):'<p>还没有记录。返回添加照片或写下几句话吧。</p>'}</div>${button('A3 打印预览','print-preview')}`;
}
