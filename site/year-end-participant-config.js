import { hostGroups } from './year-end-host-config.js';

// These stable record IDs retain the original workshop Memos; labels follow the current Host.
export const participantDimensions = ['body','work','connection','daily','exploration','inner'];
const field=(slot,title)=>({slot,title});
export const participantSections = [
  {id:'01',shortTitle:'热身',fields:[field('present','此刻的天气'),field('warmup-timeline','时间的线条'),field('warmup-expectation','今天的期待')]},
  {id:'02',title:'回望这一年',shortTitle:'回望这一年',fields:[{...field('year-review','回望这一年'),size:'writing'}]},
  {id:'03',title:'图卡联想：听见故事里的自己',shortTitle:'生命之轮',fields:[...participantDimensions.map((id,i)=>({...field('wheel-'+id,'探索维度 '+(i+1)),dimensionIndex:i})),field('wheel-overall','回看自己的生命之轮，此刻的你想到了什么？')]},
  {id:'04',title:'生命之轮：看见更多的自己',shortTitle:'图卡探索',fields:['走进故事','迎接未知','想象下一幕'].map((title,i)=>field('scene-'+i,title))},
  {id:'05',shortTitle:'自由书写',fields:[{...field('writing','自由书写'),size:'writing'}]},
  {id:'06',shortTitle:'新年展望',fields:[{...field('future','新年期待'),size:'future'}]},
].map(section=>({...section,title:section.title??hostGroups.find(group=>group.id===section.id).title,photoSlot:'participant-photos-'+section.id}));
export const participantSteps=[...participantSections,{id:'collection',title:'整理我的年度手帐'}];
export const participantMemoVersion=3;
export const participantPhotoLimit=2;

// Presentation positions only. All stages retain their original section and Memo IDs.
export const participantPages=[
  {key:'welcome',section:'welcome',sub:'0'},
  {key:'01',section:'01',sub:'0'}, {key:'02',section:'02',sub:'0'},
  {key:'03',section:'03',sub:'0'}, {key:'03-reflection',section:'03',sub:'participant:wheel-reflection'},
  {key:'04',section:'04',sub:'0'}, {key:'04-1',section:'04',sub:'participant:story-1'}, {key:'04-2',section:'04',sub:'participant:story-2'},
  {key:'05',section:'05',sub:'0'}, {key:'06',section:'06',sub:'0'}, {key:'collection',section:'collection',sub:'0'},
];
export function participantSubStep(draft){return participantPages.some(page=>page.section===draft.currentStepId&&page.sub===draft.currentSubStepId)?draft.currentSubStepId:'0';}
export function participantPageKey(draft){if(!draft.started)return 'welcome';return participantPages.find(page=>page.section===draft.currentStepId&&page.sub===participantSubStep(draft))?.key??'01';}
export function participantMoveTarget(draft,delta){return participantPages[participantPages.findIndex(page=>page.key===participantPageKey(draft))+delta]??null;}
