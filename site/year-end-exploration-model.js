import { hostGroups } from './year-end-host-config.js';

// One narrative clock. Complete the current group and its shared-layer docking before the next enters.
export const explorationColors = ['#8DD7F9', '#BDA6F6', '#A1E4B8', '#FFDA95', '#FFC1D2', '#A1E7DF'];
export const explorationStages = [
  { title: hostGroups[0].title, description: '从呼吸、身体和此刻的感受出发，用颜色与线条认识彼此', x: .07 },
  { title: hostGroups[1].title, description: '从图卡出发，拾起散落在这一年里的记忆碎片', x: .20 },
  { title: hostGroups[2].title, description: '跟着图像展开联想，听听故事里的自己在意什么', x: .31 },
  { title: hostGroups[3].title, description: '进入不同的生活领域，让更多细节逐渐浮现', x: .42 },
  { title: hostGroups[3].title, description: '将不同领域的经历放在一起，看见生活的整体与彼此之间的呼应', x: .54 },
  { title: hostGroups[4].title, description: '通过书写与自我对话，逐渐理解自己的感受、需要与愿望', x: .66 },
  { title: hostGroups[5].title, description: '将此刻浮现的愿望与可能，轻轻交给未来', x: .80 },
  { title: hostGroups[6].title, description: '交换一份祝福，带着新的觉察与期待回到自己的生活', x: .94 },
];
export const explorationLayers = [
  { title: '经验的重构', stages: '打捞 · 拓展 · 连接', description: '从未经整理的生活经验中，看见细节与整体关系。', intention: '先自由打捞，再借助生活维度拓展与连接，让经验从细节走向整体，避免过早分类与判断。' },
  { title: '意义的探索', stages: '聚焦 · 联想', description: '从已有的认知结构中选取一个切入点，再借助随机性打开新的视角。', intention: '先循着感受聚焦，再引入随机图卡与想象力，让熟悉的思路有机会松动。' },
  { title: '觉察的内化', stages: '整合 · 生长', description: '将探索重新带回自己，并与未来的生活建立联系。', intention: '通过书写与自我对话整理感受、需要与愿望，再带着觉察和期待回到生活。' },
];
const definitions = [
  { stages: [0], entering: 600, holding: 900, docking: 900 },
  { stages: [1, 2], entering: 600, holding: 900, docking: 900 },
  { stages: [3, 4], entering: 600, holding: 900, docking: 900 },
  { stages: [5], entering: 600, holding: 900, docking: 900 },
  { stages: [6, 7], entering: 600, holding: 1100, docking: 1000 },
];
// Give each caption time to settle, then pace the animation by the length of the text.
function readingTime(stage) {
  return Math.max(5200, 1580 + Array.from(stage.description).length * 190);
}
let cursor = 0;
export const explorationGroups = definitions.map((group, index) => {
  const actions = group.stages.map(stage => readingTime(explorationStages[stage]));
  const duration = group.entering + actions.reduce((a, b) => a + b, 0) + group.holding + group.docking;
  const result = { ...group, actions, index, start: cursor, duration, end: cursor + duration,
    x: group.stages.reduce((sum, stage) => sum + explorationStages[stage].x, 0) / group.stages.length };
  cursor += duration;
  return result;
});
export const explorationDuration = cursor;
export const clamp = n => Math.max(0, Math.min(1, n));
export const ease = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
export const mix = (a, b, n) => a + (b - a) * n;

export function explorationFrame(time, group) {
  const elapsed = time - group.start;
  const evolutionEnd = group.entering + group.actions.reduce((a, b) => a + b, 0);
  const dockStart = evolutionEnd + group.holding;
  const state = elapsed < 0 ? 'waiting' : elapsed < group.entering ? 'entering' : elapsed < evolutionEnd ? 'evolving' : elapsed < dockStart ? 'holding' : elapsed < group.duration ? 'docking' : 'settled';
  let actionStart = group.entering;
  const actions = group.actions.map(duration => {
    const progress = clamp((elapsed - actionStart) / duration);
    actionStart += duration;
    return progress;
  });
  const substage = group.stages.length === 2 && elapsed >= group.entering + group.actions[0] ? 1 : 0;
  return { state, stage: group.stages[substage], entering: clamp(elapsed / group.entering), actions,
    docking: clamp((elapsed - dockStart) / group.docking), elapsed: Math.max(0, elapsed) };
}

export function explorationAt(time) {
  const group = explorationGroups.find(group => time < group.end) ?? explorationGroups.at(-1);
  return { group, ...explorationFrame(time, group), complete: time >= explorationDuration };
}
