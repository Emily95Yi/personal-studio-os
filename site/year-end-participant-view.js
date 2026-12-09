import { escapeHtml as esc } from './html.js';
import { participantSections, participantPhotoLimit } from './year-end-participant-config.js';
import { participantName, participantPhotos, participantLegacyRecords, participantJournalData } from './year-end-participant-model.js';
const button=(label,action,extra='')=>`<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text=value=>esc(value??'').replaceAll('\n','<br>');
const privacy='记录仅保存在此设备。';
const sectionTitle=title=>title.split('：').map((part,index)=>`<span>${esc(part)}${index===0?'：':''}</span>`).join('');
const paths={camera:'M4 6h3l2-3h6l2 3h3v14H4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',check:'m5 12 4 4L19 6',pencil:'m15 3 6 6-12 12H3v-6ZM12 6l6 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};
const icon=(name,extra='')=>`<svg class="yp-icon" ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
function saveStatus(){return `<span class="yp-status" role="status" data-ye-save>${icon('check','data-yp-status-icon="saved"')}${icon('pencil','data-yp-status-icon="editing"')}<span data-yp-status-text>已保存</span></span>`;}
const offline=()=>`<div class="yp-offline">${button('准备离线使用','offline','class="yp-quiet"')}<span data-ye-offline></span></div>`;
const dimensionExamples=['例如：身体、休息、精力','例如：工作、学习、创造','例如：家人、朋友、关系','例如：日常、居住、生活节奏','例如：兴趣、探索、新的尝试','例如：心情、成长、内在感受'];
function memo(draft,field,{collection=false}={}){
  const dimension=field.dimensionIndex!==undefined,content=draft.records[field.slot]?.memo??'';
  const label=dimension?`<label class="yp-sr-only" for="yp-name-${field.dimensionIndex}">${esc(field.title)}</label><input id="yp-name-${field.dimensionIndex}" class="yp-dimension-name" data-ye-participant-dimension="${field.dimensionIndex}" value="${esc(participantName(draft,field.dimensionIndex))}" placeholder="" aria-label="${esc(field.title)}，可留白" aria-describedby="yp-example-${field.dimensionIndex}" autocomplete="off"><small class="yp-dimension-example" id="yp-example-${field.dimensionIndex}">${dimensionExamples[field.dimensionIndex]}（可留空）</small>`:`<label class="yp-field-label" for="yp-memo-${field.slot}">${field.tone!==undefined?`<span class="yp-season-dot yp-season-${field.tone}" aria-hidden="true"></span>`:''}${esc(field.title)}</label>`;
  const hideLabel=['writing','future'].includes(field.slot);
  return `<div class="yp-field${dimension?' yp-dimension':''}${field.size?' yp-size-'+field.size:''}" data-ye-record="${field.slot}">${hideLabel?'':label}<textarea id="yp-memo-${field.slot}" data-ye-memo="${field.slot}" aria-label="${esc(field.title)} Memo" rows="${field.size==='writing'?9:field.size==='future'?6:dimension?1:2}" placeholder="Memo">${esc(content)}</textarea></div>`;
}
export function participantWelcome(privacyText){return `<section class="yp-welcome"><h1>留一点时间给自己</h1><p>活动时随手记下，结束后再慢慢整理。</p><p class="yp-privacy">${esc(privacyText)}</p>${button('打开我的记录 →','start','class="yp-primary"')}${offline()}</section>`;}
export function participantShell(draft,content,state){
  const journal=state.view==='journal',section=participantSections.find(s=>s.id===draft.currentStepId),collection=!journal&&(draft.currentStepId==='collection'||state.view==='collection');
  const title=journal?'我的年度手帐':collection?'整理我的年度手帐':section?.title??'留一点时间给自己';
  const nav=!draft.started?'':journal?`${button('← 返回修改','collection')}${button('导出 PDF','export','class="yp-primary"')}`:collection?`${button('← 上一页','previous')}${button('预览我的年度手帐','journal','class="yp-primary"')}`:`${button('← 上一页','previous')}${button(draft.currentStepId==='06'?'整理手帐 →':'下一页 →','next','class="yp-primary"')}`;
  const logo=`<a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" width="83" height="43" alt="一期一会 in Tokyo"></a>`;
  return `<div class="yp-shell ye-shell ye-participant${collection?' yp-is-collection':''}" data-ye-root><header class="yp-header"><div class="yp-brand"><div class="yp-brand-left">${logo}${collection?`<h1 class="yp-brand-title">${title}</h1>`:''}</div>${collection?button(icon('trash')+'<span>清除所有数据</span>','clear-all','class="yp-clear"'):draft.started?saveStatus():''}</div>${draft.started&&!collection?`<div class="yp-title yp-tone-${section?.id??'01'}"><h1>${esc(title)}</h1></div>`:''}</header><main id="main" class="yp-main" tabindex="-1">${content}</main><footer class="yp-footer">${nav?`<nav class="yp-bottom-nav" aria-label="上一页和下一页">${nav}</nav>`:''}<div class="yp-save-line"><span>${privacy}</span>${collection?saveStatus():''}${button('重试保存','retry','class="yp-retry yp-quiet" hidden')}</div>${collection?offline():''}</footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog yp-dialog" data-ye-dialog></dialog></div>`;
}
function photoActions(draft,section,{compact=false}={}){
  if(participantPhotos(draft,section).length>=participantPhotoLimit)return '';
  return `<div class="yp-photo-add-row${compact?' yp-photo-add-compact':''}"><label>${icon('camera')}<span>拍照</span><input type="file" accept="image/*" capture="environment" data-ye-import="${section.photoSlot}" aria-label="拍摄${esc(section.shortTitle)}照片"></label><label>${icon('upload')}<span>${compact?'上传':'上传图片'}</span><input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${section.photoSlot}" aria-label="从相册添加${esc(section.shortTitle)}照片"></label></div>`;
}
function photos(draft,section,{actions=false}={}){
  const ids=participantPhotos(draft,section);
  return `<div class="yp-photos" data-yp-photos="${section.id}"><div class="yp-photo-grid">${ids.map((id,i)=>`<div class="yp-photo-tile"><button type="button" data-ye-photo="${esc(id)}" aria-label="预览${esc(section.shortTitle)}照片${i+1}"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的本机照片 ${i+1}"></button><div class="yp-photo-controls">${button('编辑','edit-photo',`data-photo="${esc(id)}"`)}${button('←','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="-1" aria-label="照片前移" ${i===0?'disabled':''}`)}${button('→','move-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}" data-direction="1" aria-label="照片后移" ${i===ids.length-1?'disabled':''}`)}${button('删除','delete-photo',`data-photo="${esc(id)}" data-slot="${section.photoSlot}"`)}</div></div>`).join('')}</div>${actions?photoActions(draft,section):''}${ids.length>participantPhotoLimit?`<p class="yp-legacy-note">保留了旧版的${ids.length}张照片。可替换或删除；少于两张时可添加新照片。</p>`:''}</div>`;
}
export function participantCollectionView(draft){
  return `<div class="yp-collection">${participantSections.map(section=>{const history=participantLegacyRecords(draft,section.id);return `<section class="yp-collection-section yp-tone-${section.id}" data-yp-section="${section.id}"><div class="yp-collection-heading"><h2>${sectionTitle(section.title)}</h2>${photoActions(draft,section,{compact:true})}</div>${photos(draft,section)}${section.fields.map(field=>memo(draft,field,{collection:true})).join('')}${history.length?`<div class="yp-legacy-records"><h3>保留的旧记录</h3>${history.map(record=>memo(draft,{slot:record.id,title:record.title},{collection:true})).join('')}</div>`:''}</section>`;}).join('')}</div>`;
}
export function participantStepView(draft){
  if(draft.currentStepId==='collection')return participantCollectionView(draft);
  const section=participantSections.find(s=>s.id===draft.currentStepId)??participantSections[0];
  return `<div class="yp-memos" data-yp-step="${section.id}">${section.fields.map(field=>memo(draft,field)).join('')}<div class="yp-step-photos">${photos(draft,section,{actions:true})}</div></div>`;
}
export function participantJournalView(draft){
  const data=participantJournalData(draft);
  return `<div class="yp-journal-actions">${button('A3 打印预览','print-preview')}${button('导出我的 PDF ↗','export','class="yp-primary"')}</div><p class="yp-export-note">PDF 包含 A3 主手帐和完整记录附页，文件在本机生成。</p><div class="yp-journal">${data.sections.map(section=>`<section class="yp-journal-section yp-tone-${section.id}"><h2>${esc(section.title)}</h2><div class="yp-journal-photos">${section.photos.photoIds.map(id=>`<button type="button" data-ye-photo="${esc(id)}" aria-label="预览本机照片"><img data-ye-photo-image="${esc(id)}" alt="${esc(section.shortTitle)}的照片"></button>`).join('')}</div>${[...section.records,...section.legacy].map(record=>`<article class="yp-journal-record"><h3>${esc(record.title)}</h3>${record.memo?`<p class="ye-journal-memo">${text(record.memo)}</p>`:''}</article>`).join('')}</section>`).join('')}</div>`;
}
