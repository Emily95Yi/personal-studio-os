import { escapeHtml as esc } from './html.js';
import { participantSections, participantPhotoLimit } from './year-end-participant-config.js';
import { participantName, participantPhotos, participantLegacyRecords, participantJournalData } from './year-end-participant-model.js';
const button=(label,action,extra='')=>`<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text=value=>esc(value??'').replaceAll('\n','<br>');
const privacy='记录仅保存在此设备。';
function memo(draft,field,{collection=false}={}){
  const dimension=field.dimensionIndex!==undefined,content=draft.records[field.slot]?.memo??'';
  const label=dimension?`<label class="yp-sr-only" for="yp-name-${field.dimensionIndex}">${esc(field.title)}</label><input id="yp-name-${field.dimensionIndex}" class="yp-dimension-name" data-ye-participant-dimension="${field.dimensionIndex}" value="${esc(participantName(draft,field.dimensionIndex))}" placeholder="${esc(field.title)}" aria-label="${esc(field.title)}，可留白" autocomplete="off">`:`<label class="yp-field-label" for="yp-memo-${field.slot}">${field.tone!==undefined?`<span class="yp-season-dot yp-season-${field.tone}" aria-hidden="true"></span>`:''}${esc(field.title)}</label>`;
  const hideLabel=!collection&&['writing','future'].includes(field.slot);
  return `<div class="yp-field${dimension?' yp-dimension':''}${field.size?' yp-size-'+field.size:''}" data-ye-record="${field.slot}">${hideLabel?'':label}<textarea id="yp-memo-${field.slot}" data-ye-memo="${field.slot}" aria-label="${esc(field.title)} Memo" rows="${field.size==='writing'?9:field.size==='future'?6:dimension?1:2}" placeholder="Memo">${esc(content)}</textarea></div>`;
}
export function participantWelcome(privacyText){return `<section class="yp-welcome"><h1>留一点时间给自己</h1><p>活动时随手记下，结束后再慢慢整理。</p><p class="yp-privacy">${esc(privacyText)}</p>${button('打开我的记录 →','start','class="yp-primary"')}</section>`;}
export function participantShell(draft,content,state){
  const journal=state.view==='journal',section=participantSections.find(s=>s.id===draft.currentStepId),collection=draft.currentStepId==='collection'||state.view==='collection';
  const title=journal?'我的年度手帐':collection?'整理我的年度手帐':section?.title??'留一点时间给自己';
  const nav=!draft.started?'':journal?`${button('← 返回修改','collection')}${button('导出 PDF','export','class="yp-primary"')}`:collection?`${button('← 上一页','previous')}${button('预览我的年度手帐','journal','class="yp-primary"')}`:`${button('← 上一页','previous')}${button(draft.currentStepId==='06'?'整理手帐 →':'下一页 →','next','class="yp-primary"')}`;
  return `<div class="yp-shell ye-shell ye-participant" data-ye-root><header class="yp-header"><div class="yp-brand"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" width="83" height="43" alt="一期一会 in Tokyo"></a>${button('···','settings','aria-label="隐私、离线与清除记录"')}</div>${draft.started?`<div class="yp-title">${!journal&&!collection?`<span>${section?.id??''}</span>`:''}<h1>${esc(title)}</h1></div>`:''}</header><main id="main" class="yp-main" tabindex="-1">${content}</main><footer class="yp-footer">${nav?`<nav class="yp-bottom-nav" aria-label="上一页和下一页">${nav}</nav>`:''}<div class="yp-save-line"><span>${privacy}</span><span role="status" data-ye-save>本机记录</span></div></footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog yp-dialog" data-ye-dialog></dialog></div>`;
}
function photos(draft,section){
  const ids=participantPhotos(draft,section),canAdd=ids.length<participantPhotoLimit;
  return `<div class="yp-photos" data-yp-photos="${section.id}"><div class="yp-photo-grid">${ids.map((id,i)=>`<div class="yp-photo-tile"><button type="button" data-ye-photo="${esc(id)}" aria-label="预览${esc(section.shortTitle)}照片${i+1}"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的本机照片 ${i+1}"></button><div class="yp-photo-controls">${button('编辑','edit-photo',`data-photo="${esc(id)}"`)}${button('←','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="-1" aria-label="照片前移" ${i===0?'disabled':''}`)}${button('→','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="1" aria-label="照片后移" ${i===ids.length-1?'disabled':''}`)}${button('删除','delete-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}"`)}</div></div>`).join('')}</div>${canAdd?`<div class="yp-photo-add-row"><label>＋ 添加照片<input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${section.photoSlot}" aria-label="从相册添加${esc(section.shortTitle)}照片"></label><label>拍照<input type="file" accept="image/*" capture="environment" data-ye-import="${section.photoSlot}" aria-label="拍摄${esc(section.shortTitle)}照片"></label></div>`:''}${ids.length>participantPhotoLimit?`<p class="yp-legacy-note">保留了旧版的${ids.length}张照片。可替换或删除；少于两张时可添加新照片。</p>`:''}</div>`;
}
export function participantCollectionView(draft){
  return `<div class="yp-collection">${participantSections.map(section=>{const history=participantLegacyRecords(draft,section.id);return `<section class="yp-collection-section" data-yp-section="${section.id}"><h2><span>${section.id}</span>${esc(section.shortTitle)}</h2>${photos(draft,section)}${section.fields.map(field=>memo(draft,field,{collection:true})).join('')}${history.length?`<div class="yp-legacy-records"><h3>保留的旧记录</h3>${history.map(record=>memo(draft,{slot:record.id,title:record.title},{collection:true})).join('')}</div>`:''}</section>`;}).join('')}</div>`;
}
export function participantStepView(draft){
  if(draft.currentStepId==='collection')return participantCollectionView(draft);
  const section=participantSections.find(s=>s.id===draft.currentStepId)??participantSections[0];
  return `<div class="yp-memos" data-yp-step="${section.id}">${section.fields.map(field=>memo(draft,field)).join('')}</div>`;
}
export function participantJournalView(draft){
  const data=participantJournalData(draft);
  return `<div class="yp-journal-actions">${button('A3 打印预览','print-preview')}${button('导出我的 PDF ↗','export','class="yp-primary"')}</div><p class="yp-export-note">PDF 包含 A3 主手帐和完整记录附页，文件在本机生成。</p><div class="yp-journal">${data.sections.map(section=>`<section class="yp-journal-section"><h2>${section.id} ${esc(section.shortTitle)}</h2><div class="yp-journal-photos">${section.photos.photoIds.map(id=>`<button type="button" data-ye-photo="${esc(id)}" aria-label="预览本机照片"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的照片"></button>`).join('')}</div>${[...section.records,...section.legacy].map(record=>`<article class="yp-journal-record"><h3>${esc(record.title)}</h3>${record.memo?`<p class="ye-journal-memo">${text(record.memo)}</p>`:''}</article>`).join('')}</section>`).join('')}</div>`;
}
