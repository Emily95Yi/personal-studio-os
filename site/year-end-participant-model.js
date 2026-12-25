import { dimensions, recordSlots, hostSteps } from './year-end-config.js';
import { participantSections, participantDimensions, participantMemoVersion, gallerySlot } from './year-end-participant-config.js';

const canonicalFields=new Set(participantSections.flatMap(section=>section.fields.map(field=>field.slot)));
export const echoTopics=hostSteps.find(s=>s.id==='writing').topics.map((topic,i)=>({...topic,slot:'echo-'+i}));
for(const topic of echoTopics)canonicalFields.add(topic.slot);
const photoSlots=new Set(participantSections.map(section=>section.photoSlot));
const cleanIds=ids=>Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'))]:[];
export function participantDefaults(){return {participantMemoVersion,participantDimensionNames:Array(6).fill(''),currentStepId:'02'};}
export function participantGroupForSlot(slot){
  if(photoSlots.has(slot))return slot.slice(-2);
  if(['arrival','closing','present'].includes(slot)||slot.startsWith('warmup-'))return '01';
  if(slot.startsWith('season')||slot==='year-review')return '02';
  if(slot.startsWith('wheel-'))return '03';
  if(slot.startsWith('scene-')||slot==='composition-overall')return '04';
  if(slot==='writing'||slot.startsWith('writing-'))return '05';
  return '06';
}
// Only participant drafts migrate. Keep every original record and unknown property.
export function migrateParticipantDraft(value){
  if(value.participantMemoVersion>participantMemoVersion)throw new Error('这份现场记录来自较新版本，请更新页面后再打开。');
  const draft=structuredClone(value),legacy=!value.participantMemoVersion||value.participantMemoVersion<2;
  draft.records??={};
  draft.participantDimensionNames=Array.from({length:6},(_,i)=>{
    const explicit=value.participantDimensionNames?.[i];if(typeof explicit==='string')return explicit;
    if(!legacy)return '';
    const old=draft.records['wheel-'+participantDimensions[i]];
    return typeof old?.name==='string'?old.name:typeof old?.dimensionName==='string'?old.dimensionName:dimensions[i].title;
  });
  if(legacy){
    for(const section of participantSections){
      const existing=draft.records[section.photoSlot]??{slotId:section.photoSlot,memo:'',photoIds:[]};
      existing.photoIds=cleanIds([...cleanIds(existing.photoIds),...Object.entries(draft.records).filter(([slot])=>!photoSlots.has(slot)&&participantGroupForSlot(slot)===section.id).flatMap(([,record])=>cleanIds(record.photoIds))]);
      draft.records[section.photoSlot]=existing;
    }
    draft.participantMergedSlots??=[];
    for(const target of ['writing','future']){
      const sources=Object.entries(draft.records).filter(([slot,record])=>slot.startsWith(target+'-')&&!photoSlots.has(slot)&&typeof record.memo==='string'&&record.memo);
      if(!sources.length)continue;
      const record=draft.records[target]??={slotId:target,memo:'',photoIds:[]};
      const pieces=record.memo?[record.memo]:[];
      for(const [slot,source] of sources){pieces.push((source.title||('旧版'+(target==='writing'?'自由书写':'新年期待')+' · '+slot))+'\n'+source.memo);draft.participantMergedSlots.push(slot);}
      record.memo=pieces.join('\n\n');
    }
  }
  if(!value.participantMemoVersion||value.participantMemoVersion<3){
    const sources=['season-spring','season-summer','season-autumn','season-winter','seasons-overall'];
    const pieces=typeof draft.records['year-review']?.memo==='string'&&draft.records['year-review'].memo!==''?[draft.records['year-review'].memo]:[];
    for(const slot of sources){const memo=draft.records[slot]?.memo;if(typeof memo==='string'&&memo!=='')pieces.push(memo);}
    if(pieces.length){draft.records['year-review']={...draft.records['year-review'],slotId:'year-review',memo:pieces.join('\n\n'),photoIds:draft.records['year-review']?.photoIds??[]};}
    draft.participantMergedSlots=[...new Set([...(draft.participantMergedSlots??[]),...sources])];
  }
  draft.participantMemoVersion=participantMemoVersion;
  if(['00','01'].includes(draft.currentStepId))draft.currentStepId='02';
  if(['06','07'].includes(draft.currentStepId)||!participantSections.some(section=>section.id===draft.currentStepId)&&draft.currentStepId!=='collection')draft.currentStepId='collection';
  draft.currentSubStepId='0';
  return draft;
}
export function participantName(draft,index){return draft.participantDimensionNames?.[index]??'';}
export function participantPhotos(draft,section){return cleanIds(draft.records[section.photoSlot]?.photoIds);}
export function participantLegacyRecords(draft,group){
  const merged=new Set(draft.participantMergedSlots??[]),labels=new Map(recordSlots('participant').map(slot=>[slot.id,slot.title]));
  const ids=new Set([...Object.keys(draft.records),...Object.keys(draft.selectedCards??{}),...Object.keys(draft.drawnCards??{})]);
  return [...ids].filter(slot=>slot!==gallerySlot&&slot!=='blessing'&&slot!=='story-memo'&&!canonicalFields.has(slot)&&!photoSlots.has(slot)&&participantGroupForSlot(slot)===group).map(slot=>({id:slot,title:draft.records[slot]?.title||labels.get(slot)||slot,memo:merged.has(slot)?'':draft.records[slot]?.memo??'',photoIds:[],cardId:draft.selectedCards?.[slot]??draft.drawnCards?.[slot]??null})).filter(record=>record.memo||record.cardId);
}
export function removeParticipantPhoto(draft,slot,id){
  const group=participantGroupForSlot(slot);
  for(const [key,record] of Object.entries(draft.records))if((slot===gallerySlot||participantGroupForSlot(key)===group)&&Array.isArray(record.photoIds))record.photoIds=record.photoIds.filter(photoId=>photoId!==id);
  return !Object.values(draft.records).some(record=>record.photoIds?.includes(id));
}
export function galleryIds(draft){
  return cleanIds([...cleanIds(draft.records[gallerySlot]?.photoIds),...participantSections.flatMap(s=>participantPhotos(draft,s))]);
}
export function reviewKeywords(draft){
  return [...new Set([...(draft.reviewWords??[]),...(draft.customReviewWords??[]),draft.reviewInput??'']
    .map(word=>word.trim()).filter(Boolean))];
}
export function participantJournalData(draft){
  const sections=participantSections.map(section=>{
    const records=section.fields.map(field=>({id:field.slot,title:field.dimensionIndex!==undefined?(participantName(draft,field.dimensionIndex)||'探索区域 '+(field.dimensionIndex+1)):field.title,name:field.dimensionIndex!==undefined?participantName(draft,field.dimensionIndex):undefined,dimensionIndex:field.dimensionIndex,memo:draft.records[field.slot]?.memo??'',photoIds:[],cardId:draft.selectedCards?.[field.slot]??draft.drawnCards?.[field.slot]??null}));
    const review=records.find(r=>r.id==='year-review');
    if(review){
      const words=reviewKeywords(draft);
      if(words.length)review.memo=[words.join(' · '),review.memo].filter(Boolean).join('\n');
    }
    const legacy=participantLegacyRecords(draft,section.id);
    const photos={id:section.photoSlot,title:section.shortTitle+' · 照片',memo:'',photoIds:participantPhotos(draft,section),cardId:null};
    return {id:section.id,title:section.title,shortTitle:section.shortTitle,records,legacy,photos};
  });
  for(const {slot,title} of echoTopics){
    sections[4].records.push({id:slot,title,memo:draft.records[slot]?.memo??'',photoIds:[]});
  }
  const gallery={id:gallerySlot,title:'现场照片',memo:'',photoIds:galleryIds(draft)};
  const blessing={id:'blessing',title:'一期一会：为此刻的相遇留下祝福',memo:draft.records.blessing?.memo??'',photoIds:[]};
  const story={id:'story-memo',title:sections[3].title,memo:draft.records['story-memo']?.memo??'',photoIds:[]};
  const records=[gallery,...[0,1,3,2,4,5].flatMap(i=>[...(i===3?[story]:[]),...sections[i].records,...sections[i].legacy]),blessing];
  return {title:'留一点时间给自己',mode:'participant',participantMemoVersion,sections,records,composition:draft.savedComposition??draft.composition??[]};
}
