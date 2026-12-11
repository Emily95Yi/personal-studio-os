import { escapeHtml as esc } from './html.js';
import { participantSections, participantPhotoLimit, participantSubStep, participantPageKey } from './year-end-participant-config.js';
import { participantName, participantPhotos, participantLegacyRecords, participantJournalData } from './year-end-participant-model.js';
const button=(label,action,extra='')=>`<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text=value=>esc(value??'').replaceAll('\n','<br>');
const sectionTitle=title=>title.split('：').map((part,index)=>`<span>${esc(part)}${index===0?'：':''}</span>`).join('');
const paths={camera:'M4 6h3l2-3h6l2 3h3v14H4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',check:'m5 12 4 4L19 6',pencil:'m15 3 6 6-12 12H3v-6ZM12 6l6 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};
const icon=(name,extra='')=>`<svg class="yp-icon" ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
function saveStatus(){return `<span class="yp-status" role="status" data-ye-save>${icon('check','data-yp-status-icon="saved"')}${icon('pencil','data-yp-status-icon="editing"')}<span data-yp-status-text>已保存</span></span>`;}
const dimensionExample='<p class="yp-dimension-example" id="yp-dimension-example">可留空或自由命名，例如：身体、关系、工作、兴趣。</p>';
function memo(draft,field){
  const dimension=field.dimensionIndex!==undefined,content=draft.records[field.slot]?.memo??'';
  const label=dimension?`<label class="yp-sr-only" for="yp-name-${field.dimensionIndex}">${esc(field.title)}</label><input id="yp-name-${field.dimensionIndex}" class="yp-dimension-name" data-ye-participant-dimension="${field.dimensionIndex}" value="${esc(participantName(draft,field.dimensionIndex))}" placeholder="" aria-label="${esc(field.title)}，可留白" aria-describedby="yp-dimension-example" autocomplete="off">`:`<label class="yp-field-label" for="yp-memo-${field.slot}">${field.tone!==undefined?`<span class="yp-season-dot yp-season-${field.tone}" aria-hidden="true"></span>`:''}${esc(field.title)}</label>`;
  const hideLabel=['writing','future','year-review'].includes(field.slot);
  return `<div class="yp-field${dimension?' yp-dimension':''}${field.size?' yp-size-'+field.size:''}" data-ye-record="${field.slot}">${hideLabel?'':label}<textarea id="yp-memo-${field.slot}" data-ye-memo="${field.slot}" aria-label="${esc(field.title)} Memo" rows="${field.size==='writing'?9:field.size==='future'?6:dimension?1:2}" placeholder="Memo">${esc(content)}</textarea></div>`;
}
export function participantWelcome(){return `<section class="yp-welcome" data-yp-welcome><div class="yp-welcome-intro"><h1>留一点时间给自己</h1><p>活动时随手记下，<br>结束后再慢慢整理。</p></div><div class="yp-welcome-notes"><p>你的文字和照片只保存在当前浏览器，<br>不会上传，主持人也无法查看。</p><p>关闭后再次进入，可以继续记录。<br>请使用同一设备和浏览器。</p><p>整理完成后，记得导出手帐。<br>清理浏览器数据会删除本机记录。</p></div>${button('<span>向下滑动开始</span><span aria-hidden="true">↓</span>','start','class="yp-start-cue"')}</section>`;}
export function participantShell(draft,content,state){
  const journal=state.view==='journal',section=participantSections.find(s=>s.id===draft.currentStepId),collection=!journal&&(draft.currentStepId==='collection'||state.view==='collection');
  const title=journal?'我的年度梳理手帐':collection?'整理我的年度手帐':section?.title??'留一点时间给自己';
  const nav=!draft.started?'':journal?`${button('← 返回修改','collection')}${button('导出 PDF','export','class="yp-primary"')}`:collection?button('预览我的年度手帐','journal','class="yp-primary"'):'';
  const logo=`<a href="#/workshop/year-end-2026/participant" data-ye-action="home" aria-label="返回活动首页"><img src="./yiqiyihui-web-logo-dark.svg" width="83" height="43" alt="一期一会 in Tokyo"></a>`;
  return `<div class="yp-shell ye-shell ye-participant${collection?' yp-is-collection':journal?' yp-is-journal':draft.started?' yp-is-step':' yp-is-welcome'}" data-ye-root><header class="yp-header"><div class="yp-brand"><div class="yp-brand-left">${logo}${collection?`<h1 class="yp-brand-title">${title}</h1>`:''}</div>${journal?button(icon('trash')+'<span>清除所有数据</span>','clear-all','class="yp-clear"'):draft.started?saveStatus():''}</div>${draft.started&&!collection?`<div class="yp-title yp-tone-${section?.id??'01'}"><h1>${esc(title)}</h1></div>${section?.id==='03'&&!journal&&participantSubStep(draft)==='0'?dimensionExample:''}`:''}</header><main id="main" class="yp-main" tabindex="-1">${content}</main><footer class="yp-footer">${nav?`<nav class="yp-bottom-nav" aria-label="手帐操作">${nav}</nav>`:''}<div class="yp-save-line">${button('重试保存','retry','class="yp-retry yp-quiet" hidden')}</div></footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog yp-dialog" data-ye-dialog></dialog></div>`;
}
function photoActions(draft,section,{compact=false}={}){
  if(participantPhotos(draft,section).length>=participantPhotoLimit)return '';
  return `<div class="yp-photo-add-row${compact?' yp-photo-add-compact':''}"><label>${icon('camera')}<span>拍照</span><input type="file" accept="image/*" capture="environment" data-ye-import="${section.photoSlot}" aria-label="拍摄${esc(section.shortTitle)}照片"></label><label>${icon('upload')}<span>${compact?'上传':'上传图片'}</span><input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${section.photoSlot}" aria-label="从相册添加${esc(section.shortTitle)}照片"></label></div>`;
}
function photos(draft,section,{actions=false}={}){
  const ids=participantPhotos(draft,section);
  const tiles=ids.map((id,i)=>{
    const controls=actions?'':`<div class="yp-photo-controls">${button('编辑','edit-photo',`data-photo="${esc(id)}"`)}${button('←','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="-1" aria-label="照片前移" ${i===0?'disabled':''}`)}${button('→','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="1" aria-label="照片后移" ${i===ids.length-1?'disabled':''}`)}${button('删除','delete-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}"`)}</div>`;
    return `<div class="yp-photo-tile"><button type="button" data-ye-photo="${esc(id)}" aria-label="预览${esc(section.shortTitle)}照片${i+1}"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的本机照片 ${i+1}"></button>${controls}</div>`;
  }).join('');
  return `<div class="yp-photos" data-yp-photos="${section.id}"><div class="yp-photo-grid">${tiles}</div>${actions?photoActions(draft,section):''}${ids.length>participantPhotoLimit?`<p class="yp-legacy-note">保留了旧版的${ids.length}张照片。可替换或删除；少于两张时可添加新照片。</p>`:''}</div>`;
}
export function participantCollectionView(draft){
  return `<div class="yp-collection">${participantSections.map(section=>{const history=participantLegacyRecords(draft,section.id);return `<section class="yp-collection-section yp-tone-${section.id}" data-yp-section="${section.id}"><div class="yp-collection-heading"><h2>${sectionTitle(section.title)}</h2>${photoActions(draft,section,{compact:true})}</div>${section.id==='03'?dimensionExample:''}${photos(draft,section)}${section.fields.map(field=>memo(draft,field)).join('')}${history.length?`<div class="yp-legacy-records"><h3>保留的旧记录</h3>${history.map(record=>memo(draft,{slot:record.id,title:record.title})).join('')}</div>`:''}</section>`;}).join('')}</div>`;
}
function referenceView(draft,section,records){
  const ids=participantPhotos(draft,section);
  if(ids.length)return `<section class="yp-reference yp-reference-photos" aria-label="前一部分的参考照片" data-yp-reference>${ids.map((id,i)=>`<button type="button" class="yp-reference-photo" data-ye-photo="${esc(id)}" aria-label="查看参考照片${i+1}"><img data-ye-photo-image="${esc(id)}" alt="本环节的参考照片 ${i+1}"></button>`).join('')}</section>`;
  const filled=records.filter(record=>record.title?.trim()||record.memo?.trim());
  if(!filled.length)return '';
  return `<section class="yp-reference yp-reference-notes" aria-label="此前填写的内容" data-yp-reference>${filled.map(record=>`<article class="yp-reference-note" data-yp-reference-slot="${record.slot}">${record.title?.trim()?`<h3>${esc(record.title)}</h3>`:''}${record.memo?.trim()?`<p>${text(record.memo)}</p>`:''}</article>`).join('')}</section>`;
}
export function participantStepView(draft){
  if(draft.currentStepId==='collection')return participantCollectionView(draft);
  const section=participantSections.find(s=>s.id===draft.currentStepId)??participantSections[0],sub=participantSubStep(draft),page=participantPageKey({...draft,started:true});
  if(section.id==='03'&&sub==='0')return `<div class="yp-memos yp-wheel-dimensions" data-yp-step="03" data-yp-page="03">${section.fields.slice(0,6).map(field=>memo(draft,field)).join('')}<div class="yp-step-photos">${photos(draft,section,{actions:true})}</div></div>`;
  if(section.id==='03'||section.id==='04'){
    const index=section.id==='03'?6:sub==='participant:story-1'?1:sub==='participant:story-2'?2:0;
    const records=section.fields.slice(0,index).map(field=>({slot:field.slot,title:field.dimensionIndex!==undefined?participantName(draft,field.dimensionIndex):field.title,memo:draft.records[field.slot]?.memo??''})).filter(record=>section.id==='03'||record.memo.trim());
    const reference=index?referenceView(draft,section,records):'';
    return `<div class="yp-progressive${reference?' yp-has-reference':''}${section.id==='03'?' yp-wheel-reflection':''}" data-yp-step="${section.id}" data-yp-page="${page}">${reference}${memo(draft,section.fields[index])}<div class="yp-step-photos">${index?photoActions(draft,section):photos(draft,section,{actions:true})}</div></div>`;
  }
  return `<div class="yp-memos" data-yp-step="${section.id}" data-yp-page="${page}">${section.fields.map(field=>memo(draft,field)).join('')}<div class="yp-step-photos">${photos(draft,section,{actions:true})}</div></div>`;
}
export function participantJournalView(draft){
  const data=participantJournalData(draft);
  return `<div class="yp-journal-actions">${button('A3 打印预览','print-preview')}${button('导出我的 PDF ↗','export','class="yp-primary"')}</div><p class="yp-export-note">PDF 包含 A3 主手帐和完整记录附页，文件在本机生成。</p><div class="yp-journal">${data.sections.map(section=>`<section class="yp-journal-section yp-tone-${section.id}"><h2>${esc(section.title)}</h2><div class="yp-journal-photos">${section.photos.photoIds.map(id=>`<button type="button" data-ye-photo="${esc(id)}" aria-label="预览本机照片"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的照片"></button>`).join('')}</div>${[...section.records,...section.legacy].map(record=>`<article class="yp-journal-record"><h3>${esc(record.title)}</h3>${record.memo?`<p class="ye-journal-memo">${text(record.memo)}</p>`:''}</article>`).join('')}</section>`).join('')}</div>`;
}
