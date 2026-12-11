// One narrative clock. Finish fading the current illustration before entering the next.
export const explorationColors = ['#8DD7F9', '#BDA6F6', '#A1E4B8', '#FFDA95', '#FFC1D2', '#A1E7DF'];
export const explorationStages = [
  { title: '打捞', description: '暂时放下分类与判断，拾起散落在生活中的记忆碎片。', x: .08 },
  { title: '拓展', description: '进入不同的生活领域，让更多细节逐渐浮现。', x: .23 },
  { title: '连接', description: '退后一步，看见碎片之间的联系与呼应。', x: .36 },
  { title: '聚焦', description: '循着此刻的感受，选择一个想要多停留一会儿的地方。', x: .46 },
  { title: '联想', description: '借助随机性与想象力，打开原有思考之外的可能。', x: .61 },
  { title: '整合', description: '通过书写与自我对话，逐渐理解自己的感受、需要与愿望。', x: .77 },
  { title: '生长', description: '带着新的觉察与期待，回到自己的生活。', x: .93 },
];
export const explorationLayers = [
  { title: '经验的重构', stages: '打捞 · 拓展 · 连接', description: '从未经整理的生活经验中，看见细节与整体关系。', intention: '先自由打捞，再借助生活维度拓展与连接，让经验从细节走向整体，避免过早分类与判断。' },
  { title: '意义的探索', stages: '聚焦 · 联想', description: '从已有的认知结构中选取一个切入点，再借助随机性打开新的视角。', intention: '先循着感受聚焦，再引入随机图卡与想象力，让熟悉的思路有机会松动。' },
  { title: '觉察的内化', stages: '整合 · 生长', description: '将探索重新带回自己，并与未来的生活建立联系。', intention: '通过书写与自我对话整理感受、需要与愿望，再带着觉察和期待回到生活。' },
];
const definitions = [
  { stages: [0], entering: 380, actions: [950], holding: 460, fading: 660 },
  { stages: [1, 2], entering: 360, actions: [900, 950], holding: 520, fading: 700 },
  { stages: [3, 4], entering: 360, actions: [900, 950], holding: 520, fading: 700 },
  { stages: [5], entering: 360, actions: [1200], holding: 480, fading: 700 },
  { stages: [6], entering: 360, actions: [1350], holding: 600, fading: 740 },
];
let cursor = 0;
export const explorationGroups = definitions.map((group, index) => {
  const duration = group.entering + group.actions.reduce((a, b) => a + b, 0) + group.holding + group.fading;
  const result = { ...group, index, start: cursor, duration, end: cursor + duration,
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
  const fadeStart = evolutionEnd + group.holding;
  const state = elapsed < 0 ? 'waiting' : elapsed < group.entering ? 'entering' : elapsed < evolutionEnd ? 'evolving' : elapsed < fadeStart ? 'holding' : elapsed < group.duration ? 'fading' : 'settled';
  let actionStart = group.entering;
  const actions = group.actions.map(duration => {
    const progress = clamp((elapsed - actionStart) / duration);
    actionStart += duration;
    return progress;
  });
  const substage = group.stages.length === 2 && elapsed >= group.entering + group.actions[0] ? 1 : 0;
  return { state, stage: group.stages[substage], entering: clamp(elapsed / group.entering), actions,
    fading: clamp((elapsed - fadeStart) / group.fading), elapsed: Math.max(0, elapsed) };
}

export function explorationAt(time) {
  const group = explorationGroups.find(group => time < group.end) ?? explorationGroups.at(-1);
  return { group, ...explorationFrame(time, group), complete: time >= explorationDuration };
}
