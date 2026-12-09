import { hostGroups } from './year-end-host-config.js';

// These stable record IDs retain the original workshop Memos; labels follow the current Host.
export const participantDimensions = ['body','work','connection','daily','exploration','inner'];
const field=(slot,title)=>({slot,title});
export const participantSections = [
  {id:'01',shortTitle:'热身',fields:[field('present','此刻的天气'),field('warmup-timeline','时间的线条'),field('warmup-expectation','今天的期待')]},
  {id:'02',shortTitle:'四季回顾',fields:['spring','summer','autumn','winter'].map((id,i)=>({...field('season-'+id,['春','夏','秋','冬'][i]),tone:i}))},
  {id:'03',shortTitle:'生命之轮',fields:[...participantDimensions.map((id,i)=>({...field('wheel-'+id,'探索维度 '+(i+1)),dimensionIndex:i})),field('wheel-overall','生活中的发现')]},
  {id:'04',shortTitle:'图卡探索',fields:['走进故事','迎接未知','想象下一幕'].map((title,i)=>field('scene-'+i,title))},
  {id:'05',shortTitle:'自由书写',fields:[{...field('writing','自由书写'),size:'writing'}]},
  {id:'06',shortTitle:'新年展望',fields:[{...field('future','新年期待'),size:'future'}]},
].map(section=>({...section,title:hostGroups.find(group=>group.id===section.id).title,photoSlot:'participant-photos-'+section.id}));
export const participantSteps=[...participantSections,{id:'collection',title:'整理我的年度手帐'}];
export const participantMemoVersion=2;
export const participantPhotoLimit=2;
