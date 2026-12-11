# 留一点时间给自己 · 2026 年度梳理

新增到原有网站，沿用原生 JavaScript、CSS、Hash Router 和既有静态目录。不建立新网站、不修改 Studio 云端存储、不部署生产或修改 Access。

## 入口

- Interactive Tools → 留一点时间给自己 → 主持人投屏。
- 主持人：`/#/workshop/year-end-2026/host`。
- 现场参加者：`/#/workshop/year-end-2026/participant`，可从主持人欢迎页或二维码打开。
- 线上体验：`/#/experience/year-end-2026`。
- 公开目录：原有 `/#/public/yiqiyihui/interactions`。

`site/year-end-config.js` 的 `eventConfig.publicEntryEnabled` 控制公开目录入口，默认 `false`，供线下活动后开放。目录还检查 `deckReady`，避免把开发牌库公开。直接地址可用于预览。独立地址不是身份认证；既有 Worker 的 Cloudflare Access 仍覆盖当前部署，未来公开发布须另行安排现有网站的公开托管策略，本次未放宽任何权限。

## 现场参加者手机Memo（当前）

已按最新Host流程改为六个Memo主环节，各阶段按屏幕高度分配输入区。首页与各环节可双向滑动，Logo可返回活动首页；照片可在环节末尾或最终整理页添加。Participant不提供离线准备入口，保存沿用原有IndexedDB；清除数据仅在手帐预览页提供。自定义维度、旧记录迁移与PDF映射详见[Participant实施说明](year-end-participant-memo.md)。公开体验保持原样，Host仅精简感知页展示。

最新调整：生命之轮分为维度填写与整体回看两个阶段，故事分为三个阶段；滑动后先前内容变为只读缩略，有本环节照片时优先显示约半屏的比例照片。记录仍共用原来的19个Memo。另将Host感知页标题精简为“在年末与自己相遇”，去掉副标题和“周围的空间、”，静态线条移至标题下方。其他Host页面与公开端不变。

## 文件

- `site/entry.js`：按路由选择体验入口或原 Studio。体验页不导入私有日历、Studio 同步、公开海报读取器；跨边界导航刷新入口。
- `site/year-end-config.js`：活动信息、完整提问、五组自由书写方向、四季／六维、牌库、随机规则、记录槽位。
- `site/year-end-view.js` / `site/year-end.css`：三个模式、四季分区、六等分轮盘、叠卡、信封、集中整理、纵向手帐。
- `site/year-end-app.js`：本机交互、实际保存状态、主持人整页展示、照片编辑、构图与导出操作。
- `site/year-end-store.js`：独立 IndexedDB；与 Studio 数据库完全分离。
- `site/year-end-photos.js`：本地解码、EXIF 方向、压缩、裁剪、旋转；不改变现有 CSP。
- `site/year-end-export.js`：共同 JournalData → A3 主手帐、完整 A4 附页、单个 PDF。
- `site/year-end-sw.js`：独立命名的静态资源缓存；不拦截 API、不缓存个人内容。
- `site/year-end-card-01.jpg` 至 `36.jpg`、`site/year-end-thumb-01.jpg` 至 `36.jpg`：正式图卡和缩略图。
- `site/year-end-pdf-lib.js` / `year-end-qrcode.js`：固定版本、同源、可离线的 pdf-lib 1.17.1 与 qrcode-generator 1.4.4；保留许可证说明。
- 修改 `index.html`、`app.js`、`pages.js`、`workshop-library-view.js`、`tokyo-view.js`、`tokyo.css` 接入原入口。
- `tests/year-end.test.js`：模式边界、牌库、迁移、空白手帐、转义、长文字保留。
- `scripts/year-end-browser-qa.js` / `scripts/year-end-storage-qa.js` / `scripts/year-end-touch-qa.js`：Playwright CLI 浏览器验收脚本，必须使用全新、隔离的测试会话，保留已有浏览器记录。

## 素材与文案

牌库按用户补充更正为 **36 张观系白卡**，不是最初附件中的 34 张。已在用户指定的 Common Resources 页面核对 W01–W36 的索引与正方形尺寸。浏览器不允许导出页面嵌入的 data 图片，因此使用本机已有的原始文件：

`/Users/zhangyi/Downloads/一期一会内观之路/04_观系游戏/观系游戏/w01.png` 至 `w36.png`。

原图 2362 × 2362 不改动。网站副本为 1400 × 1400 JPEG，缩略图为 320 × 320，两组总计约 2.3 MB。稳定 `cardId` 为 `reflection-01` 至 `reflection-36`，配置保留 `sourceFile` 对照。体验中不展示资源页的解释、标题或联想关键词。

替换图片时保持 cardId，更新 `deck.cards` 的 src、thumbnailSrc、width、height，并更新 Service Worker 静态图片白名单和缓存版本。四季、生命之轮、图像重组均引用同一 deck；默认组内随机不重复，跨环节可重复，`allowRedraw` 控制重新抽取。

提问统一在配置中修改。正文按附件 prompt 的已确认流程，和引导 PDF 的对应版本逐项核对；PDF 夹带的旧版图卡接龙／匿名纸条不纳入。五组自由书写只提供一个连续输入区。统一提问不作必填验证。

复用相同年度梳理模板时，可替换活动信息、步骤文案、生活维度、图卡和 Journal 标题；新的活动 ID 对应独立本机记录。若新活动改变环节结构或记录槽位，同时调整 `recordSlots`、视图和 Journal 模板，并保留旧活动入口与数据版本；没有建立通用流程编辑后台。

## 存储与隐私

数据库 `yiqiyihui-experience` 版本 1：

- `drafts`：主键 `eventId:mode:draftId`，包含模式、当前位置、schemaVersion、原始 Memo、照片 ID 顺序、选卡／抽卡、起点卡、当前与确认构图。
- `photos`：主键 photoId；draftKey 索引；保存压缩后的 Blob、thumbnailBlob、宽高、类型、归属、裁剪和旋转元数据。
- 主持人在 localStorage 保存当前环节与六个可选的自定义维度名称，不加载参加者记录。

Memo 每次输入发起 IndexedDB 保存；串行事务提交完成后才显示「已保存在本机」。保存失败保留页面内记录和待保存照片，设置中可重试，也可先导出。无自动过期时间。schema 迁移是增量合并；遇到更高版本拒绝写入，避免覆盖旧记录。照片与草稿在同一事务提交。手动清除需二次确认，范围仅当前活动／模式，包含照片、构图及生成 PDF 的内存引用，不影响其他模式或已导出的文件。

没有个人数据请求、分析、录屏、云端 PDF、OCR 或 AI 总结。所有文字照原样保留。浏览器的无痕、容量和站点数据清理仍可能影响保留，提供导出和持久化存储请求。

## 照片与构图

相册／相机输入逐张处理；浏览器解码时处理方向。长边压缩至 2000px；大于 40MB 拒绝处理。无法解码的 HEIC 等格式显示转换提示。所有处理都在本地 Canvas 中进行。裁剪以四边百分比设置并实时预览，90° 旋转、恢复、替换、删除和顺序调整均支持，原始压缩 Blob 保留以便重新裁剪。

构图保存 cardId、0–1 相对坐标、相对宽度、旋转和 zIndex。Pointer Events 支持触屏及鼠标；键盘方向键微调，Shift 加大步长。支持缩放、旋转、前置、移除、重置、确认。更换生命之轮起点影响已有构图时先确认，保留位置、其他图卡、文字与照片；重复卡会交换已有卡的位置。未选卡、未抽卡、空白记录均可继续。

## PDF

手机预览按板块纵向阅读，保留所有 Memo 和照片。A3 预览单独提供。PDF 使用浏览器本地 Canvas 和 pdf-lib，第一页为精确 **420 × 297 mm** 的横向主手帐，随后是 **210 × 297 mm** 的详细记录附页。主手帐的简短摘录均指向完整附页；附页逐行自动分页，保留原始换行、Unicode 顺序和全部照片。照片 contain 放置，不强行裁切；构图按同一相对坐标重建。空白手帐也可导出。现场版按六个主环节汇总，并保留已有的诗歌卡、收尾及纸质手帐历史记录。

PDF 以 3 倍逻辑分辨率在本机绘制，使用设备中文／日文字体，避免下载和分发系统字体。实际观感清晰，但正文是栅格图像，不能当作可选中文字的 PDF。大量高清照片会增加生成耗时与文件大小；浏览器处理失败可重试，记录不会自动删除。支持文件下载与浏览器可用时的文件分享。

## 离线

Host／公开体验端：设置 → 准备离线资源。Service Worker 逐个检查并缓存同源、固定白名单的 HTML、JS、CSS、图卡、缩略图及两项导出／二维码依赖；确认全部存在后才提示可离线。缓存名只使用本模块前缀，升级仅清理该前缀的旧缓存。网络优先，不影响官网其他非白名单资源，不接管任何 `/api` 请求。请求失败不显示准备完成。Participant已移除该功能入口及提示，本地草稿保存与此机制独立。

必须先联网打开并完成缓存，HTTPS 或 localhost 才能使用 Service Worker。浏览器清理数据仍会移除缓存。部署代码／牌库变化时提升缓存版本并再次准备资源。本模块的系统字体已在设备上，不需要额外字体请求。

## 验收与发布

运行 `npm test`；浏览器脚本通过 Playwright CLI 的 `run-code --filename scripts/year-end-browser-qa.js` 执行。脚本使用模拟文字和截图照片，只适用于隔离的全新浏览器环境，不能对真实参与者的页面运行。输出在忽略的 `output/playwright/`。

本次不进行生产部署或扩大 Access；当前链接为本机预览。正式现场前仍需真实 iPhone Safari、Android Chrome 的相册／相机、系统分享、内存和离线验收。现有 npm audit 的三项 high 均来自既有 wrangler → miniflare → ws 开发工具链，不是本次加入的 pdf-lib 或二维码库；未为此改变部署工具版本。

初版本机验收：108 项 Node 测试、24 项完整浏览器检查通过；补测本机容量失败／重试、随机合成记录的删除隔离、空白 A3 导出。桌面 1440 × 1000 与手机 390 × 844 无主要功能横向溢出。实际离线生成 9 页 PDF，第一页 420 × 297 mm，后续 8 页 210 × 297 mm；检查了 150 行混合中日英文、最后一行标记和完整构图。Network 130 次请求全为静态 GET，没有 `/api`、POST 或 Memo 内容；无未捕获浏览器错误。真实 iPhone Safari 与 Android Chrome 仍待设备验收。

触屏补充验收：独立移动上下文的真实 TouchEvent 拖动、刷新后恢复、375px 无横向溢出与 reduced-motion 停用呼吸动画均通过。浏览器检查合计 34 项。QA 脚本拒绝非 localhost 来源；主流程脚本发现已有个人记录会直接停止，不覆盖、不清除。截图位于 `deliverables/year-end-2026/`。

## 主持人页面（当前，V3）

V3仅改造第01环节，感官觉察与天气／时间涂鸦连续进行，最后统一认识彼此。第02–07环节、欢迎页及个人记录功能延续修改前版本。七个主环节内共18个状态，加上独立欢迎与手帐整理，共20屏。

| 主环节 | 投屏状态 |
|---|---|
| 01 感知此刻：在年末与自己相遇 | A感知：慢慢抵达此刻；B表达：天气与时间的线条；C相遇：认识此刻的彼此 |
| 02 回望四季：打捞一年的记忆 | 四季主动选卡，精简区域标签 |
| 03 展开生活：看见更多的自己 | 定义、归类、补充、观察、分享、共鸣、回看，共七个子阶段 |
| 04 进入想象：故事还有另一种可能 | 第一幕走进故事、第二幕迎接未知、第三幕想象下一幕 |
| 05 内在回声：与自己慢慢对话 | 一页固定共同起点、五个常显Topic、按组轮播17个问题 |
| 06 心之所向：写给未来的自己 | 核心问题、三个等宽思考区域与行动说明 |
| 07 此刻回响：带着感受再出发 | 诗歌分享、独立结束语 |

欢迎页的藏蓝手写标题、右侧三行说明、羽化海报和昵称卡等指示不变。手帐整理仍只引导参加者在自己的记录页操作，不读取个人记录。

### 活动机制与视觉

- 01-A采用居中、大面积留白和静态抽象线条，只展示核心邀请与三句简短指引。不要求平静、放松或积极，也不规定呼吸频率。
- 完整27段引导词位于A的主持备注，B备注保存从睁眼开始的后半段。A与B连续进行，没有中途集体分享。建议感官引导2–3分钟、天气符号与时间线条各约1分钟，均由主持人灵活控制。
- 01-B是一个左右并列页面，初始显示天气问题；按钮、右方向键、空格或一次滚轮手势先展开时间问题，保留天气内容，再次前进才进入C。左方向键可回到天气；从C返回B时保留两题。展开只淡入右侧400ms，主页面不重绘、尺寸不跳动，支持减少动态效果。
- 01-C始终同时展示昵称、天气与线条、期待三个方向，显示独立的“每人约2分钟以内”提示与倾听约定。当前没有逐人计时器，本轮不新增倒计时或自动切人。过渡到02的三段口头引导仅保存在C备注，不新增投屏页面。
- 已取消观察／轮流描述物品和无明确主题的独立涂鸦。没有天气情绪对应、线条心理解释或绘画范例，也不要求手机绘画。
- 03六区域可自定义命名、可留白，无评分。四季四张图卡进入六区域，示意中两张可进入同一区域；随后随机补足未放卡区域，每区至少一张，数量无需相同，替代上一版的固定补卡数量。
- 观察只显示可见细节的提问；分享把三个要点与倾听提示分开，改为每人4分钟。所有人分享后，再从自己和他人的图卡各选一张，分别用一句话描述感受。回看页同时展示六个可选问题，分为自己的生活、他人的表达两个区域，不自动切换。
- 04先选自己某一维度中的一张卡进入故事，再随机加一张卡。第三幕同时加入灵感卡／障碍卡（新的情境）与天使卡（内在品质），四个角色以抽象卡牌上下两层示意。允许开放结局，无强制摆放、旋转或重组，不暗示品质一定克服障碍。
- 05标题、共同问题与五个等宽Topic固定。每次显示一个Topic的副标题和全部3或4个问题；所有面板叠在同一个CSS网格区域，由最长内容决定高度，切题时标题、Topic和底部位置不变。只对问题区域做400ms淡入淡出，支持减少动态效果。
- `year-end-host-config.js`集中管理当前流程、备注与书写默认时长。旧子页和无效描述已从Host配置及渲染移除。预设维度示例仍只在主动打开的主持备注中出现。

### 轮播与主持控制

`year-end-host-player.js`独立管理Host书写轮播，仅持有一个可取消定时器。进入05默认自动播放，每组35秒，Topic 01→05循环。点击投屏文字、Topic或主持设置后立即暂停；Topic点击立即显示选中的整组问题，优先于自动切换。暂停保持到主持人明确点击“继续轮播”，不会因空闲恢复。鼠标移动、菜单悬停和滚动均不暂停。

设置中可开关自动播放、暂停／继续、上一组／下一组，调整每组时长（5–600秒）。已移除鼠标空闲恢复设置。手动切换Topic重置该组计时，继续后获得完整停留时间；普通文字点击保留当前进度。离开05取消定时器，再次进入按所存自动播放偏好启动。投屏正文只留细进度线和简短状态，无数字倒计时。

05滚轮留在当前页面，其他页面保留滚轮淡入淡出切换。方向键和空格可手动切换环节；焦点在Topic时左右键、Home／End选择题组并暂停。全屏控制隐藏、鼠标唤出、二维码和全屏备注保护不变。

正文用连续短语组织逗号后的可换行位置。较拥挤的第三幕改为右侧上下两组竖向列表，生命之轮回看的每个区域内也改为竖排；全屏新年期待改为三条横向整行区域。03引导问题取消底色，保留左侧色条。感官练习等重复副标题、四季区域标签及指定冗余指示已移除；诗歌卡行动改为“将卡牌背面的诗歌分享给大家”。

Host偏好版本为8，原Host专用localStorage键、位置、Topic、自定义维度名称继续保留。01-A/B沿用原sense/draw ID，新增meet；新增的hostExpressionRevealed只记录B页展开状态。刷新、离线可恢复。第01环节全部手动推进；第05环节保持原点击暂停轮播。静态缓存提升至v17。

### 公开体验端保留的结构差异

现场Participant已支持六个自定义名称、19个轻量Memo与六组照片，使用单独的迁移标记和PDF映射。公开体验仍保留原固定六维、在线选卡及三张卡构图机制，本轮未同步改造公开端。

### 验收

V3通过121项Node测试、32组四尺寸普通／全屏显示检查和57项浏览器检查，涵盖分步展开、按键与滚轮、刷新恢复、全屏备注保护、二维码、后续15个阶段、原书写轮播、离线新页面／完整引导词及参加者／公开模式隔离。第02–07、欢迎与手帐整理的配置、正文HTML和备注与修改前逐字比对一致；共享数据、个人存储、照片、PDF和非Host CSS未改动。

最新截图和结果见`deliverables/year-end-host-v3/README.md`，专用脚本为`scripts/year-end-host-v3-qa.js`。通用Host脚本已同步新增相遇页与B的手动展开顺序。V2及后续文案修订截图保留在各自目录，仅供历史参考。浏览器检查使用隔离localhost会话，未部署生产。

### 欢迎页海报素材与处理提示词

- 标题图：`site/year-end-welcome-title.png`。原样复制用户提供的 `/Users/zhangyi/Downloads/一期一会内观之路/03_海报/2026-下/留一点时间给自己 (2).png`，保留原始笔触；页面中用SVG视窗 `20 460 1050 640` 显示标题区域，通过颜色矩阵将墨迹呈现为藏蓝色 `#183b68`，纸面亮度转为透明度，不重新生成文字。
- 海报图：`site/year-end-welcome-poster.png`。使用内置 **imagegen** 编辑工具（非CLI），在已去除重复大标题的海报上，把“投射图卡 DeepTalk／自由书写／自我对话”放大移到原标题位置，去除原小字副本；输出1086×1448。
- 羽化由CSS双向渐变遮罩完成，随海报比例缩放。原始附件不修改。

内置imagegen最终使用的提示词：

```text
Use case: text-localization / precise-object-edit. Edit target: this supplied event poster. The large original main headline was removed in a prior edit, leaving an empty upper-left area. Replace that empty area with the poster's existing activity-description text, enlarged and moved into a clear three-line headline block. Exact text, verbatim and in this order: line 1 “投射图卡 DeepTalk”; line 2 “自由书写”; line 3 “自我对话”. Use the same friendly bold, slightly angled blue lettering style as the existing smaller description, enlarged approximately 1.8–2×. Place the new block in the upper left around x=70–650, y=175–475 on the original 1086×1448 canvas, so it fills the former headline area while staying completely clear of the top-right event details. Remove the old smaller duplicate description currently at the upper-middle right, filling its former location with the same pale paper/collage background. Preserve the original two logos, event details (12.26 13:15–16:45, 2000日元/人, 人数上限7人, @月画廊), 年末梳理 cloud, blue person/cup/window/journal/pen line drawing, and all illustrated cards, their positions and original colors as closely as possible. Keep the original 3:4 portrait aspect ratio. Do not restore the “留一点时间给自己” headline. Do not add other text or elements. Keep the pale paper background; no frame or shadow.
```

## 投屏文案与年度回想更新（2026-12-11）

天气和时间指示默认同时显示，不再展开或播放淡入动画；左右方向键按页面切换。01–03的指定副标题已移除，自我介绍用三个提问作为标题。回顾页改为“回想2026年，有哪些生活片段、经历或感受，此刻浮现在你的脑海中？”，采用九个开放视角，不显示季节标识；保留四张回顾图卡以衔接生命之轮。本次不改参加者Memo结构与公开体验。

验证：136项Node测试与32个普通／全屏宽屏布局检查通过，截图及结果见`deliverables/year-end-host-v3/open-recall-validation.json`。

## 当前年度回想投屏流程

02包含三页：`seasons`逐行显示行动指示与浮动关键词；`seasons-questions`在上方保留完整的小字指示，下方列出九组关键词与提问；`seasons-echo`保留同一标题，邀请参加者补充听见故事后唤醒的记忆。由主持人滚轮／方向键手动推进。沿用原`seasons`入口与本机位置键，增加两页而不重置其他偏好。回顾选择3～4张图卡，生命之轮归类指示同步这一数量。

感知及天气／时间绘画文案已更新，绘画页移除重复小标题和选色指示。自我介绍重新平衡三栏，扩大昵称栏，期待说明按指定位置分为两行。年度回想首屏按八行段落显示，关键词与正文的距离增加；提问页上方完整指示压缩为四行，下方九组关键词与提问旁加入十二个延伸记忆线索，表格横线相应缩短。参加者记录、公开端和PDF机制不变。138项测试、48个宽屏普通／全屏布局检查通过，另检查说明两行、小字四行及关键词无重叠，见`deliverables/year-end-host-v3/recall-spacing-validation.json`。

## 当前生命之轮投屏流程（V4）

03保持七页：可调整的六个默认维度 → 同页归类／抽卡补全 → 观察单张图卡 → 每人4分钟分享 → 第一次互动 → 全局观察与自由书写 → 第二次互动。

默认维度在生命之轮右侧显示为六个输入栏，支持改名或清空；下方16个参考词支持拖动与键盘方向键移动。名称和参考词位置保存在Host本机状态。原有自定义名称保留；新版主动留白会在刷新后保持空白。旧的`wheel-supplement`位置迁移到`wheel-classify`的补全阶段。

归类和补全合并为`wheel-classify`一页，滚轮及方向键切换`hostWheelPhase`，只更新图卡示意，不重建页面、不触发整页淡出淡入；再次前进才进入观察页。年度回想选卡同步为4张。

完整生活图景的五段引导放在第一次互动之后，以整体观察自然过渡到书写。分享计时4分钟，两次互动各1分钟，整体观察与书写10分钟；均由主持人手动开始、暂停、继续或重置。离页及刷新后暂停并保留剩余时间；归零不发声、不闪烁、不自动换人或翻页。计时状态与个人Memo分开。

6人70分钟的主持安排见[时间分配与操作说明](year-end-wheel-70-minutes.md)。141项Node测试、64个宽屏布局检查及最后两页16个断行布局复核通过；另通过22项流程及8项隔离检查。截图与结果见`deliverables/year-end-host-wheel-v4/README.md`，浏览器脚本为`scripts/year-end-host-wheel-v4-qa.js`及`scripts/year-end-wheel-isolation-qa.js`。旧V2/V3脚本与截图用于历史版本参考。

## 投屏视觉与图卡联想更新（V5）

计时器固定在页面右下角，独立于正文动画，只显示剩余时间和开始／暂停、重置图标；移除“每人”“尚未开始”“计时中”“已暂停”等计时状态文字。原“控制”按钮、全屏显隐与固定显示的相关逻辑已删除，顶部全屏、设置和二维码入口始终可用。

所有Host页面在空白左边距加入按环节变化的轻量SVG线描，不占阅读列；标题与正文增加约两行间距。图卡联想三页仅显示“图卡联想 · 随机性与想象力”和当前提问标题，保持标题区域位置一致。正文统一为左侧图卡示意、右侧指示与问题；滚轮、方向键及环节菜单切换时，仅正文做轻微横移和淡入淡出。减少动态偏好下直接切换。

图卡联想第一页改用用户新提供的三段选卡邀请，直接选择此刻想停留的一张图卡。三页原有引导问题均保留。上一轮生命之轮的问题变化已单独记录在[逐句删改对照](year-end-wheel-question-changes.md)，本轮不再删减03的问题。

141项Node测试通过。22页×四种尺寸×普通／全屏共176组布局检查通过；固定计时器另做32组布局与正文过渡检查。截图与结果见`deliverables/year-end-host-polish-v5/README.md`。

## 引导文案与自由书写滚轮更新（V6）

全局书写页在“记下此刻有所觉察的内容。”之前恢复时间与心力、重要性变化、不同观察角度三个问题。图卡联想第二、第三页分别采用用户新提供的两条指示及四个问题，第三页不再显示旧的背景段落，图示改为第一张、第二张、第三张图卡与天使卡。

自由书写页的滚轮立即切换上一／下一Topic，并将新Topic的停留时间从头计算，取消旧的自动播放回调；保留当前播放、暂停或关闭自动播放的状态。第一个Topic向上滚进入上一页，最后一个Topic向下滚进入下一页；反向滚回书写页时，分别进入首个／末个Topic。沿用滚轮惯性防连跳逻辑，点击画面或Topic仍会暂停播放。

原故障来自Host滚轮处理对自由书写页直接拦截并返回。现在书写页在统一的滚轮阈值与防连跳处理后分流到Topic切换；离开首尾时短暂阻止临界自动播放回调，翻页完成后清理。

144项Node测试、64组四尺寸普通／全屏布局、20项文案与滚轮交互、8项隔离回归检查通过。截图及验收结果见`deliverables/year-end-host-writing-v6/README.md`，浏览器脚本为`scripts/year-end-host-writing-wheel-v6-qa.js`。
