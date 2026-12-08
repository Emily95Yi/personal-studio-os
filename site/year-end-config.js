// Public editorial configuration only. Personal records never belong here.
export const eventConfig = {
  eventId: 'year-end-2026', schemaVersion: 1, title: '留一点时间给自己', subtitle: '2026 年度梳理',
  year: 2026, nextYear: 2027, enabledModes: ['host', 'participant', 'public'],
  publicEntryEnabled: false, // Open this directory entry after the workshop.
  deckId: 'guanxi-white-36', deckReady: true,
  deckRules: { uniqueWithinGroup: true, allowRedraw: true },
  journalTemplate: 'a3-landscape-with-a4-details',
};
export const seasons = [
  { id: 'spring', title: '春', color: '#edf4e9', ink: '#78866f' },
  { id: 'summer', title: '夏', color: '#faf5e5', ink: '#aa9458' },
  { id: 'autumn', title: '秋', color: '#faeee6', ink: '#b78a73' },
  { id: 'winter', title: '冬', color: '#f1edf8', ink: '#9387ac' },
];
export const dimensions = [
  { id: 'body', title: '身体与休息', color: '#edf4e9', backup: '这一年，你的身体经历了什么？有哪些感受值得被留意？' },
  { id: 'work', title: '工作与学习', color: '#faf5e5', backup: '有哪些投入、变化、积累或尚未完成的事情？' },
  { id: 'connection', title: '关系与连接', color: '#faeee6', backup: '有哪些相遇、陪伴、疏远或关系上的变化？' },
  { id: 'daily', title: '日常生活', color: '#f1edf8', backup: '你的日常是怎样度过的？有什么习以为常的事物？' },
  { id: 'exploration', title: '兴趣与探索', color: '#eaf3f6', backup: '有哪些事情曾经或正在吸引你的注意力？' },
  { id: 'inner', title: '内在感受', color: '#faeef5', backup: '有哪些情绪、想法或内在状态反复出现？' },
];
export const compositionStages = [
  { title: '进入原有场景', prompt: '如果走进这张图卡，它会是一个怎样的场景？你在哪里？正在发生什么？', optional: [
    '你最先注意到了什么？', '身处其中，你有怎样的感受？', '这个场景与你的真实生活有什么联系？', '此刻的你，有没有想做的事情？'] },
  { title: '引入新的元素', prompt: '当这张新的图卡进入刚才的场景，你想把它放在哪里？它的出现，让原来的场景发生了什么？', optional: [
    '两张卡之间产生了怎样的联系？', '你想靠近它、远离它，还是与它保持现在的距离？', '此刻的感受与刚才有什么不同？', '有没有什么原本没有注意到的东西，现在被你看见了？'] },
  { title: '重新构建场景', prompt: '现在，你可以自由移动这三张卡，重新安排它们之间的位置与关系。你想构建一个怎样的场景？', optional: [
    '有没有什么想增加、移走或改变的东西？', '在这个场景中，你想做什么？', '你希望什么继续发生？又希望什么有所不同？', '此刻，你注意到了自己怎样的感受、需要或愿望？'] },
];
export const writingGroups = [
  { title: '发生了什么', intro: '回到具体的经历。', optional: ['刚才有哪些记忆、图像或感受反复出现？', '有没有什么还没有被写出来，却是你想继续谈一谈的？', '有哪些如期发生、意料之外、已经实现和尚未实现的事？'] },
  { title: '我是如何回应的', intro: '从外部事件转向自己。', optional: ['面对这些经历，当时的我是怎样感受、思考和行动的？', '当时的我在意什么？又在试图满足什么样的需要？', '哪些时候，我主动改变了什么？哪些时候，我选择接受、等待或放下？'] },
  { title: '我的注意力在哪里', intro: '觉察自己的关注与思考方式。', optional: ['回看这一年的自己，我似乎总是在关注什么？', '有没有一些反复出现的感受、想法或行动方式？', '在关注这些的同时，有没有什么被我忽略了？', '有什么让我愿意持续投入，也有什么让我感到消耗？'] },
  { title: '我还可以怎样理解', intro: '重新认识自己、他人与世界。', optional: ['经历了刚才的图像重组，现在回看这些事情，有没有什么不同于以往的理解？', '如果暂时不从结果出发，这些经历对我还有怎样的意义？', '刚才的图卡与联想，让我重新看见了什么？', '有什么依然不确定，却值得继续保持好奇或激发创造力的部分？'] },
  { title: '我想留下什么', intro: '整合与过渡。', optional: ['有什么是我想留在这一年的？又有什么是我想带着走进下一年的？', '此刻，我还有什么想对自己说的话？', '有什么值得感谢、珍视的？'] },
];
export const steps = [
  { id: '00', title: '入场准备', subtitle: '一张诗歌卡，一次相遇', intro: '入场时，抽取一张实体诗歌卡。先把它留在身边，我们会在最后重新打开它。', prompt: '', slot: 'arrival', workshopOnly: true },
  { id: '01', title: '感官练习与直觉涂鸦', publicTitle: '感知此刻', subtitle: '感知当下', prompt: '此刻，你注意到了什么？', optional: ['此刻的身体，有怎样的感受？', '此刻的你，带着怎样的心情来到这里？', '如果用一种颜色、一条线或一个形状来表达此刻的自己，会是什么？'], instructions: '不必解释，也不必赋予它特别的意义，试着把此刻的感受留在纸上。', slot: 'present', publicIntro: '在开始之前，试着为自己找一个相对安静、舒适的空间。\n\n慢慢地呼吸几次，感受身体与周围的环境，留意此刻的自己。\n\n暂时不必急着回想过去，也不必急着寻找答案。\n\n接下来，留一点时间给自己。' },
  { id: '02', title: '四季回顾', subtitle: '这一年的片段', prompt: '回想2026年的这一季，有哪些生活片段浮现在你的脑海中？', optional: ['如果要向一个很久没见的朋友讲述这一季，你最想从哪件事说起？', '有没有特别喜欢的人、事物、地方，或至今仍有感受的某个瞬间？', '有没有一些第一次、新的尝试，或意料之外的发生？', '有没有哪个决定，是你现在依然庆幸自己做了的？', '如果可以回到这一季的某一天，什么都不改变，只是再体验一次，你会选择哪一天？'], instructions: '为每个季节选择一张图卡，记录你想留下的片段、关键词或感受。', backup: '那段时间你在哪里？和谁在一起？当时的生活是什么样子的？有没有一些很普通、却让你印象深刻的日常？', slot: 'seasons-overall' },
  { id: '03', title: '生命之轮', subtitle: '生活中的不同侧面', prompt: '当这张图卡出现在这个生活维度中，它让你联想到了这一年的什么？', intro: '可以是某段经历、某种状态、一个人、一份感受，也可以是刚才没有想起的事情。', optional: ['这一年，你把最多的时间、心力和注意力给了什么？', '有没有什么重要的人、事物或感受，没有出现在刚才的四季回顾中？', '有什么曾经对你很重要的东西，现在变得没那么重要了？又有什么变得更加重要了？'], linger: '看着眼前的六张图卡，此刻的你想在哪一张卡上多停留一会儿？', slot: 'wheel-overall' },
  { id: '04', title: '随机抽卡与图像重组', subtitle: '想象、感受与新的可能', instructions: '不必强求变化或正向结果；允许保留原有场景。最后只需描述自己看见和体验到的场景，不必立即解释。', slot: 'composition-overall' },
  { id: '05', title: '自由书写与自我对话', subtitle: '想象与倾听', prompt: '回看刚才的图卡、文字与经历，有什么仍然停留在你的心里？', intro: '从那里开始写吧。', instructions: '以下五组问题是可选的书写方向，不是五道必答题，也不是五段必须完成的文字。可以一直写下去，不必为了跟上节奏而切换。', backup: '有没有一段曾经不容易的经历，此刻的你想再回看一下？', backupNote: '不强制寻找最痛苦的经历，也不要求讲述自己如何克服它。', slot: 'writing' },
  { id: '06', title: '感受心之所向 · 新年期待', subtitle: '写给未来的自己', prompt: '你希望自己的2027年是怎样度过的？', optional: ['新的一年，有什么是你想继续体验、重新尝试或第一次尝试的？', '比起完成什么，你更希望自己以怎样的状态、怎样的方式生活？', '为了让这些期待有发生的可能，你想在生活中为它们留出怎样的空间？'], instructions: '将此刻的期待写下来，留给新一年中的自己。\n\n它可以是一份愿望、一种生活方式、一件具体的小事，也可以是一个尚不清晰的方向。', slot: 'future' },
  { id: '07', title: '诗歌分享', publicTitle: '留一点时间给此刻的自己', subtitle: '结束时的回声', prompt: '再打开入场时抽到的诗歌卡，此刻的你有什么感受？', publicPrompt: '回看刚才留下的图卡、文字和片段，此刻的你，有什么想为自己留下的感受？', slot: 'closing' },
];
// Screen copy has its own sequence; participant/public records and their slot IDs stay unchanged.
const hostImageExploration = { title: '图像里的新可能', parts: [
    { title: '先在熟悉的图像里停留', instructions: '选择刚才让你印象深刻的1–2张图卡，放在面前，展开描述你看见的场景。', purpose: '先让已有的经历、感受与联想，有被看见和说出来的空间。', prompt: '如果走进这张图卡，它会是一个怎样的场景？你在哪里？正在发生什么？', optional: compositionStages[0].optional },
    { title: '让一个新的元素进入', instructions: '再从桌上随机抽取一张图卡。先观察画面，再尝试把它放进刚才的场景；如果还想继续探索，可以再抽一张。', purpose: '随机图像邀请我们暂时离开惯常的思路，留意新的联系、不同的感受与可能性。它不代表答案，也没有固定牌义。', prompt: compositionStages[1].prompt, optional: [
      '两张卡之间产生了怎样的联系？',
      '你想靠近它、远离它，还是与它保持现在的距离？',
      '此刻的感受与刚才有什么不同？',
      '有没有什么原本没有注意到的东西，现在被你看见了？',
      '现在，你想怎样调整这些卡之间的位置与关系？',
      '此刻，你注意到了自己怎样的感受、需要或愿望？',
    ] },
  ] };
export const hostSteps = [
  { id: '01', title: '留一点时间给自己', kind: 'arrival', intro: '欢迎来到「留一点时间给自己」。今天，让我们借助图卡、书写和分享，慢慢回望2026，也为新的一年留一点空间。', instructions: [
    '抽取一张诗歌卡，先留在身边，最后再重新打开。',
    '拿一张树叶便签，选一个颜色，画一个图案，写下一句此刻对活动的期待。',
    '把便签贴到白板上，让这些期待成为我们相遇的起点。',
  ] },
  { id: '02', title: '平静放松', kind: 'relax', intro: '先让身体在这里安顿下来，按照自己的节奏，慢慢把注意力带回此时、此地。', guidance: [
    '找到一个舒服的姿势，轻轻调整肩膀、背部和双脚的位置。',
    '慢慢吸气，再缓缓呼气。做几次自然的深呼吸，不必勉强。',
    '感受身体与椅子、地面接触的地方，留意此刻身体的感觉。',
    '轻轻环顾四周，看看身边的人、光线、颜色与空间，观察今天的现场。',
  ], sharing: '接下来，请大家轮流说出一件刚才注意到的物品。' },
  { id: '03', number: '03.1', title: '四季回忆', kind: 'seasons', intro: '从四季里的生活片段出发，打捞这一年想留下的记忆。',
    instructions: '回看2026年的生活片段，为四个季节各选一张图卡，记录你想留下的片段、关键词或感受。' },
  { id: '03-wheel', number: '03.2', title: '生命之轮', kind: 'wheel', intro: '让图卡在不同的位置，带你看见这一年生活的不同侧面。',
    instructions: [
      '为生命之轮的六个位置命名，维度由你自己决定，也可以留白。',
      '把上一轮选择的图卡，放到你认为合适的位置。',
      '再从桌上的图卡中随机抽取2–4张，放入对应的维度。',
    ], sharing: '轮流说出你命名的维度，并描述你选择的图卡。此轮只描述卡牌和维度名称，先不展开故事。', shareTime: '每人3分钟' },
  ...hostImageExploration.parts.map((part,index)=>({
    id:index ? '04-new' : '04', number:index ? '04.2' : '04.1',
    title:hostImageExploration.title, menuTitle:part.title, kind:'imagine', intro:part.title, part,
  })),
  { id: '05', title: '自由书写与自我对话', kind: 'writing', instructions: '以下五组问题是可选的书写方向，不是五道必答题，也不是五段必须完成的文字。可以一直写下去，不必为了跟上节奏而切换。', prompt: '回看刚才的图卡、文字与经历，有什么仍然停留在你的心里？从那里开始写吧。' },
  { id: '06', title: '新年期待', kind: 'future', intro: '将此刻的期待写下来，留给新一年中的自己。它可以是一份愿望、一种生活方式、一件具体的小事，也可以是一个尚不清晰的方向。', prompt: steps.find(s => s.id === '06').prompt, optional: steps.find(s => s.id === '06').optional },
  { id: '07', title: '结束时的回声', kind: 'closing', intro: '重新打开入场时的诗歌卡，给这段共同度过的时间留下一点回声。愿意的话，和大家分享此刻的感受。', prompt: steps.find(s => s.id === '07').prompt },
];
export const deck = {
  deckId: eventConfig.deckId,
  cards: Array.from({ length: 36 }, (_, i) => ({ cardId: 'reflection-' + String(i + 1).padStart(2, '0'), src: './year-end-card-' + String(i + 1).padStart(2, '0') + '.jpg', thumbnailSrc: './year-end-thumb-' + String(i + 1).padStart(2, '0') + '.jpg', sourceFile: 'w' + String(i + 1).padStart(2, '0') + '.png', width: 1400, height: 1400, placeholder: false })),
};
export function availableSteps(mode) { if (mode === 'host') return hostSteps; return steps.filter(step => mode !== 'public' || !step.workshopOnly); }
export function experienceHref(mode = 'public') { return mode === 'public' ? '#/experience/year-end-2026' : '#/workshop/year-end-2026/' + mode; }
export function experienceRoute(hash) {
  const path = hash.split('?')[0];
  if (path === experienceHref('public')) return { mode: 'public' };
  for (const mode of ['host', 'participant']) if (path === experienceHref(mode)) return { mode };
  return null;
}
export function drawCard(excluded = [], random = Math.random) {
  const cards = deck.cards.filter(card => !eventConfig.deckRules.uniqueWithinGroup || !excluded.includes(card.cardId));
  return cards.length ? cards[Math.min(cards.length - 1, Math.floor(random() * cards.length))].cardId : null;
}
export function recordSlots(mode) {
  return [
    ...(mode === 'participant' ? [{ id: 'arrival', title: '入场诗歌卡' }, { id: 'present', title: '此刻的我／直觉涂鸦' }] : []),
    ...seasons.map(s => ({ id: 'season-' + s.id, title: s.title + ' · 这一年的片段', color: s.color })),
    { id: 'seasons-overall', title: '四季回顾 · 整体补充' },
    ...dimensions.map(s => ({ id: 'wheel-' + s.id, title: s.title, color: s.color })),
    { id: 'wheel-overall', title: '生命之轮 · 整体补充' },
    ...compositionStages.map((s, i) => ({ id: 'scene-' + i, title: '第' + (i + 1) + '张卡 · ' + s.title })),
    { id: 'composition-overall', title: '三张图卡的最终构图' },
    { id: 'writing', title: '自由书写' }, { id: 'future', title: '新年期待' },
    { id: 'closing', title: mode === 'public' ? '体验结束时的感想' : '结束时的回声' },
    ...(mode === 'participant' ? [{ id: 'paper', title: '整张纸质手帐' }] : []),
  ];
}
