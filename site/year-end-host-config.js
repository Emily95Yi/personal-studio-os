// Host-only presentation copy. Record slots and participant/public configuration stay in year-end-config.js.
export const hostGroups = [
  { id:'01', title:'感知此刻：回到当下的自己', subtitle:'感官练习 × 直觉涂鸦' },
  { id:'02', title:'回望四季：打捞一年的记忆', subtitle:'时间维度 · 主动选卡' },
  { id:'03', title:'展开生活：看见更多的自己', subtitle:'生命之轮 · 随机抽卡' },
  { id:'04', title:'进入想象：让新的可能发生', subtitle:'图卡联想 · 场景重组' },
  { id:'05', title:'内在回声：与自己慢慢对话', subtitle:'自由书写 · 自我觉察' },
  { id:'06', title:'心之所向：写给未来的自己', subtitle:'新年期待 · 意愿确认' },
  { id:'07', title:'此刻回响：带着感受再出发', subtitle:'诗歌分享 · 活动收尾' },
];
export const writingReminder = '可以继续正在进行的书写，不必跟随屏幕切换。';
export function makeHostSteps({steps,writingGroups,dimensions}) {
  const page=(id,group,content)=>({...hostGroups.find(g=>g.id===group),id,group,...content});
  const source=id=>steps.find(s=>s.id===id);
  return [
    page('welcome',null,{kind:'arrival',title:'留一点时间给自己',intro:'借助图卡、书写和分享，\n慢慢回望2026，\n为新的一年留一点空间。',actions:[
      '在空白卡上写下自己的昵称。','抽取一张诗歌卡，先留在身边，最后再重新打开。',
      '拿一张树叶便签，选一个颜色，画一个图案，写下一句此刻对活动的期待。','把便签贴到白板上，让这些期待成为我们相遇的起点。',
    ],notes:['欢迎与入场准备保留在七个体验环节之前。','诗歌卡在收尾时重新打开；昵称卡、树叶便签与白板使用既有现场材料。']}),
    page('sense','01',{kind:'sense',stage:'感官练习',prompt:'此刻，你注意到了什么？',actions:[
      '找一个舒服的姿势，慢慢呼吸。','留意身体与周围的空间：声音、光线、温度、呼吸与身体的触感。',
    ],hint:'先不急着回想过去，慢慢把注意力带回此时、此地。',sharing:'结束后，轮流说出一件刚才注意到的物品。',notes:['按现场节奏停顿，不播放循环呼吸动画。','保留原活动中轮流说出一件现场物品的流程。']}),
    page('draw','01',{kind:'draw',stage:'直觉涂鸦',prompt:'此刻，你注意到了什么？',actions:['拿起笔，用颜色、线条或形状，将此刻的感受留在纸上。'],optional:[
      '此刻的身体，有怎样的感受？','此刻的你，带着怎样的心情来到这里？','如果此刻的自己是一种颜色、一条线或一个形状，会是什么？',
    ],hint:'不必画出具体的事物，也不必为画面赋予特别的意义。'}),
    page('seasons','02',{kind:'seasons',prompt:source('02').prompt,actions:[
      '凭借记忆，或翻看相册、日历，回想这一季的生活。','从眼前的图卡中，选择一张与你的记忆或感受有所呼应的卡。',
      '写下它唤起的生活片段、关键词或感受。','重复这个过程，为每个季节留下一张图卡。',
    ],optional:source('02').optional,hint:'可以为不同季节选择不同的问题。不必记得完整，也不必选出最重要的事情。',notes:['不规定季节的月份边界。','备用追问：'+source('02').backup]}),
    page('wheel-open','03',{kind:'wheel',stage:'展开 · 从六个维度回看生活',prompt:source('03').prompt,actions:[
      '为六个区域命名，维度由你自己决定，也可以留白。','把上一轮选择的图卡，放到你认为合适的位置。',
      '再从桌上的图卡中随机抽取2–4张，放入对应的维度。','依次观察图卡，结合所在维度，记录浮现的经历、感受、人物或关键词。',
    ],sharing:'轮流说出维度名称，并描述所选图卡。先不展开故事。',shareTime:'每人3分钟',hint:'暂时没有联想的区域，可以留白。',notes:[
      '沿用已确认机制：六维自定义且可留白；先摆上一轮图卡，再随机抽2–4张，不改成固定六维、随机六张。',
      '联想可以是某段经历、某种状态、一个人、一份感受，也可以是刚才没有想起的事情。',
      ...dimensions.map(d=>d.title+'：'+d.backup),
    ]}),
    page('wheel-review','03',{kind:'reflection',stage:'回看 · 当生活片段汇聚在一起',prompt:'当这些生活片段放在一起，你看见了什么？',actions:['将六个区域作为一个整体来观察，选择感兴趣的问题，记录浮现的新发现。'],optional:source('03').optional,hint:'不需要找出哪里不够好，也不需要让生活变得均衡。'}),
    page('wheel-focus','03',{kind:'focus',stage:'聚焦 · 选择一个继续探索的起点',prompt:source('03').linger,actions:[
      '再次观察眼前的图卡。','凭此刻的直觉，选择1–2张想继续探索的卡，留在面前。','先选择其中一张走进画面，作为下一环节的起点。',
    ],hint:'不一定是最重要的、最喜欢的，或者最需要改变的那张。',notes:['保留原活动可以先选1–2张卡的机制；场景联想先聚焦其中一张。']}),
    page('imagine-first','04',{kind:'imagine',stage:'第一张卡 · 走进画面',cardCount:1,prompt:'如果走进这张图卡，它会是一个怎样的场景？你在哪里？正在发生什么？',actions:[
      '观察刚才从生命之轮中选出的图卡。','暂时不去分析它的意义，试着想象自己身处其中。','描述一个正在发生的场景或故事。',
    ],optional:['你最先注意到了什么？','身处其中，你有怎样的感受？','这个场景与你的真实生活有什么联系？','此刻的你，有没有想做的事情？'],hint:'先在画面中停留，不必急着解释。'}),
    page('imagine-new','04',{kind:'imagine',stage:'第二张卡 · 迎接未知',cardCount:2,prompt:'当这张新的图卡进入刚才的场景，你想把它放在哪里？它的出现，让原来的场景发生了什么？',actions:[
      '随机抽取一张新的图卡，将它带入刚才的场景。','尝试改变两张图卡之间的位置、方向和距离。','观察并想象故事接下来会怎样发生。',
    ],optional:['两张卡之间产生了怎样的联系？','你想靠近它、远离它，还是与它保持现在的距离？','此刻的感受与刚才有什么不同？','有没有什么原本没有注意到的东西，现在被你看见了？'],hint:'随机图像带来新的联系与感受。图卡没有固定牌义，也不代表答案。'}),
    page('imagine-compose','04',{kind:'imagine',stage:'第三张卡 · 重构场景',cardCount:3,prompt:'现在，你想构建一个怎样的场景？',actions:[
      '将先前留在面前的另一张卡加入，或再随机抽取一张图卡。','自由移动、旋转、叠放三张图卡，改变它们之间的距离。','描述最终的场景与感受；可以拍下组合，留作书写和手帐素材。',
    ],optional:['有没有什么想增加、移走或改变的东西？','在这个场景中，你想做什么？','你希望什么继续发生？又希望什么有所不同？','此刻，你注意到了自己怎样的感受、需要或愿望？'],hint:'不必强求变化，不必构建一个更好的故事。保留原有场景也是一种选择。',notes:['第三张沿用活动已有的选卡或随机抽卡方式；不在屏幕上展示真实图卡，也不替参加者解释牌义。']}),
    page('writing-start','05',{kind:'writing-start',stage:'共同的书写起点',prompt:'回看刚才的图卡、文字与经历，\n有什么仍然停留在你的心里？',lead:'从那里开始写吧。',actions:[
      '回看刚才的记录，选择一个此刻想继续探索的片段。','不必组织完整的语言，不必考虑别人会怎样阅读。','顺着浮现的念头写下去，允许停顿、重复、跳跃，也允许暂时没有答案。',
    ],guidance:source('05').instructions,hint:writingReminder,notes:['五组问题都可以独立投屏和任意跳转，不自动翻页。','备用追问：'+source('05').backup,source('05').backupNote]}),
    ...writingGroups.map((g,i)=>page('writing-'+i,'05',{kind:'writing-topic',stage:g.title,topicIntro:g.intro,optional:g.optional,tone:i,hint:writingReminder})),
    page('writing-all','05',{kind:'writing-overview',stage:'全部书写方向',lead:'从此刻想停留的方向进入，也可以一直留在原来的书写里。',hint:writingReminder}),
    page('future','06',{kind:'future',prompt:source('06').prompt,actions:['将此刻的期待写下来，留给新一年中的自己。','它可以是一份愿望、一种生活方式、一件具体的小事，也可以是一个尚不清晰的方向。'],directions:[
      {title:'想体验什么？',question:source('06').optional[0]}, {title:'想怎样生活？',question:source('06').optional[1]}, {title:'想为它留出怎样的空间？',question:source('06').optional[2]},
    ],hint:'不必急于制定计划，也不必将期待变成承诺。'}),
    page('poem','07',{kind:'poem',stage:'诗歌分享',prompt:'再次打开入场时抽到的那张诗歌卡。\n此刻的你，有什么感受？',actions:[
      '慢慢读一遍卡上的文字。','留意有没有某个词语、某一句诗，让此刻的你想多停留一会儿。','愿意的话，可以分享诗句，也可以分享此刻的感受。',
    ],hint:'按照自己的意愿分享，也可以安静地倾听。'}),
    page('closing','07',{kind:'closing',stage:'结束语',prompt:'不必为今天寻找一个完整的答案。\n带着此刻的感受，继续走向自己的生活。'}),
    page('journal',null,{kind:'journal',title:'整理我的年度手帐',subtitle:'把今天留下的片段，带回自己的生活',actions:[
      '在自己的手机记录页，回看并补充文字与照片，保留想留下的内容。','进入“整理我的手帐”，再点击“查看我的手帐”进行预览。','选择“导出我的 PDF”，保存文件并确认已经保存在设备中。','之后按自己的意愿保留本机记录，或在设置中清除本次体验记录。',
    ],hint:'记录只保存在你自己的设备里，主持人无法查看。',notes:['投屏页只提供操作引导，不读取或导出参加者的个人内容。','PDF与本地记录互相独立；清除记录前提醒参加者确认已保存文件。']}),
  ];
}
