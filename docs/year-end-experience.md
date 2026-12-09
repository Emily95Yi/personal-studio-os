# 留一点时间给自己 · 2026 年度梳理

新增到原有网站，沿用原生 JavaScript、CSS、Hash Router 和既有静态目录。不建立新网站、不修改 Studio 云端存储、不部署生产或修改 Access。

## 入口

- Interactive Tools → 留一点时间给自己 → 主持人投屏。
- 主持人：`/#/workshop/year-end-2026/host`。
- 现场参加者：`/#/workshop/year-end-2026/participant`，可从主持人欢迎页或二维码打开。
- 线上体验：`/#/experience/year-end-2026`。
- 公开目录：原有 `/#/public/yiqiyihui/interactions`。

`site/year-end-config.js` 的 `eventConfig.publicEntryEnabled` 控制公开目录入口，默认 `false`，供线下活动后开放。目录还检查 `deckReady`，避免把开发牌库公开。直接地址可用于预览。独立地址不是身份认证；既有 Worker 的 Cloudflare Access 仍覆盖当前部署，未来公开发布须另行安排现有网站的公开托管策略，本次未放宽任何权限。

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

手机预览按板块纵向阅读，保留所有 Memo 和照片。A3 预览单独提供。PDF 使用浏览器本地 Canvas 和 pdf-lib，第一页为精确 **420 × 297 mm** 的横向主手帐，随后是 **210 × 297 mm** 的详细记录附页。主手帐的简短摘录均指向完整附页；附页逐行自动分页，保留原始换行、Unicode 顺序和全部照片。照片 contain 放置，不强行裁切；构图按同一相对坐标重建。空白手帐也可导出。现场版额外保留诗歌卡、直觉涂鸦、收尾回声与整张纸质手帐。

PDF 以 3 倍逻辑分辨率在本机绘制，使用设备中文／日文字体，避免下载和分发系统字体。实际观感清晰，但正文是栅格图像，不能当作可选中文字的 PDF。大量高清照片会增加生成耗时与文件大小；浏览器处理失败可重试，记录不会自动删除。支持文件下载与浏览器可用时的文件分享。

## 离线

设置 → 准备离线资源。Service Worker 逐个检查并缓存同源、固定白名单的 HTML、JS、CSS、图卡、缩略图及两项导出／二维码依赖；确认全部存在后才提示可离线。缓存名只使用本模块前缀，升级仅清理该前缀的旧缓存。网络优先，不影响官网其他非白名单资源，不接管任何 `/api` 请求。请求失败不显示准备完成。

必须先联网打开并完成缓存，HTTPS 或 localhost 才能使用 Service Worker。浏览器清理数据仍会移除缓存。部署代码／牌库变化时提升缓存版本并再次准备资源。本模块的系统字体已在设备上，不需要额外字体请求。

## 验收与发布

运行 `npm test`；浏览器脚本通过 Playwright CLI 的 `run-code --filename scripts/year-end-browser-qa.js` 执行。脚本使用模拟文字和截图照片，只适用于隔离的全新浏览器环境，不能对真实参与者的页面运行。输出在忽略的 `output/playwright/`。

本次不进行生产部署或扩大 Access；当前链接为本机预览。正式现场前仍需真实 iPhone Safari、Android Chrome 的相册／相机、系统分享、内存和离线验收。现有 npm audit 的三项 high 均来自既有 wrangler → miniflare → ws 开发工具链，不是本次加入的 pdf-lib 或二维码库；未为此改变部署工具版本。

初版本机验收：108 项 Node 测试、24 项完整浏览器检查通过；补测本机容量失败／重试、随机合成记录的删除隔离、空白 A3 导出。桌面 1440 × 1000 与手机 390 × 844 无主要功能横向溢出。实际离线生成 9 页 PDF，第一页 420 × 297 mm，后续 8 页 210 × 297 mm；检查了 150 行混合中日英文、最后一行标记和完整构图。Network 130 次请求全为静态 GET，没有 `/api`、POST 或 Memo 内容；无未捕获浏览器错误。真实 iPhone Safari 与 Android Chrome 仍待设备验收。

触屏补充验收：独立移动上下文的真实 TouchEvent 拖动、刷新后恢复、375px 无横向溢出与 reduced-motion 停用呼吸动画均通过。浏览器检查合计 34 项。QA 脚本拒绝非 localhost 来源；主流程脚本发现已有个人记录会直接停止，不覆盖、不清除。截图位于 `deliverables/year-end-2026/`。

## 主持人页面（当前）

按用户本轮明确授权的完整Host优化附件实现。主线为七个体验环节、19个编号环节内状态，另保留欢迎与入场、独立手帐整理，共21个投屏状态。

| 主环节 | 投屏状态 |
|---|---|
| 01 感知此刻：回到当下的自己 | 感官练习、直觉涂鸦 |
| 02 回望四季：打捞一年的记忆 | 四季主动选卡，行动指引与五个常显探索问题左右分栏 |
| 03 展开生活：看见更多的自己 | 展开、整体回看、聚焦起点 |
| 04 进入想象：让新的可能发生 | 第一张卡、第二张卡、第三张卡；统一抽象卡牌组件逐步呈现1/2/3张卡 |
| 05 内在回声：与自己慢慢对话 | 共同书写起点、五个独立方向、全部方向概览；17个原始问题均保留 |
| 06 心之所向：写给未来的自己 | 核心问题、三个等宽思考区域与写给未来的行动说明 |
| 07 此刻回响：带着感受再出发 | 诗歌分享、独立结束语 |

欢迎页继续保留藏蓝手写标题、标题右侧三行说明、羽化海报，以及昵称卡、诗歌卡、树叶便签和白板的入场指示。手帐整理不计入七环节，只引导参加者在自己的记录页补充、预览、导出与保存PDF，不在Host读取或导出个人记录。

### 实现与交互

- `site/year-end-host-config.js`：单独管理七组标题/副标题、子阶段、核心问题、行动、探索方向、开放提示及主持备注。`year-end-config.js`调用工厂生成`hostSteps`，原参加者/公开体验配置、图卡、记录槽位和工具函数逐字保持不变。
- `site/year-end-host.js`：复用标题、行动列表、探索问题、图卡组合、生命之轮、书写切换等组件，使用不同layout variant。顶部显示品牌、当前环节编号和七个可跳转环节；右上角环节菜单可跳至每个子阶段。
- `site/year-end.css`：只重写Host样式区，前面的参加者/公开样式不变。1920宽下主标题约52px、核心问题约54–60px、正文约32–33px；通过响应字号与局部间距适配短屏，核心内容无需纵向滚动。书写方向使用大字号左对齐与宽行距，方向概览显示五个主题入口。
- `site/year-end-app.js`：保留方向键、F全屏、Q二维码与滚轮淡入淡出，新增空格下一页和ESC退出全屏。输入维度时不会切页。书写方向可以任意跳转或返回共同起点，不自动翻页。
- 全屏时管理控制自动隐藏，移动鼠标或点“控制”可显示/固定。七环节标识与环节菜单仍可使用。主持备注只在退出全屏后的设置中显式打开；进入全屏会关闭备注，全屏中不能重新打开。原页面无活动计时器，本轮未增加自动倒计时或强制翻页。
- 静态缓存版本为v11，包含新的Host配置模块与既有图片；不缓存API或个人内容。

### 保留的活动机制与附件差异

按附件“冲突时优先保留已经明确的活动机制”的要求：

- 六个维度继续自定义且可留白，不改成六个预设生活维度。
- 先放入上一轮选择的卡，再随机抽取2–4张，不改成一次随机六张。每人3分钟的初轮分享只描述图卡和维度名称，暂不展开故事。
- 聚焦阶段可以先保留1–2张卡，第一张场景先聚焦其中一张；第三张可使用另一张已选图卡，或按既有方式再随机抽卡。
- 预设维度的备用问题只出现在主持备注中。此前确认的物品轮流分享、诗歌卡入场与收尾流程保留。

Host偏好版本为5。旧版位置映射到对应的新阶段，六个自定义维度名称保留；新版本保存具体子阶段。参加者/公开体验的IndexedDB、schema、照片、构图和导出机制均不变。

### 验收

- 112项Node测试通过，包含模式隔离、21页结构、旧位置迁移、自定义维度、全部17个书写问题和三阶段抽象图卡。
- 21页 × 1920×1080、1280×720、1366×768、1024×768，共84组显示检查全部通过，无横向或纵向溢出。
- 32项Host交互检查通过：七环节跳转、子阶段与空格/方向键、书写任意切换、维度恢复、输入不切页、全屏备注保护、控制隐藏/显示、ESC状态保留、滚轮过渡和减少动态效果。
- 7项离线/模式兼容检查通过，新配置、书写导航、维度名、标题与海报可离线恢复。
- 24项原体验端到端检查通过，覆盖公开体验、参加者隔离、36卡牌库、照片IndexedDB保存、构图恢复、长文字、生产CSP、离线PDF生成和下载；没有私有API、POST或个人内容网络请求。
- 最终逐页截图与书写/环节高亮检查已完成。真实投影设备的亮度、色彩与远距离可读性仍需现场确认。

浏览器脚本为`scripts/year-end-host-qa.js`、`scripts/year-end-host-offline-qa.js`和`scripts/year-end-browser-qa.js`，必须使用隔离测试会话。最终截图与检查摘要位于`deliverables/year-end-host-presentation/`。

### 欢迎页海报素材与处理提示词

- 标题图：`site/year-end-welcome-title.png`。原样复制用户提供的 `/Users/zhangyi/Downloads/一期一会内观之路/03_海报/2026-下/留一点时间给自己 (2).png`，保留原始笔触；页面中用SVG视窗 `20 460 1050 640` 显示标题区域，通过颜色矩阵将墨迹呈现为藏蓝色 `#183b68`，纸面亮度转为透明度，不重新生成文字。
- 海报图：`site/year-end-welcome-poster.png`。使用内置 **imagegen** 编辑工具（非CLI），在已去除重复大标题的海报上，把“投射图卡 DeepTalk／自由书写／自我对话”放大移到原标题位置，去除原小字副本；输出1086×1448。
- 羽化由CSS双向渐变遮罩完成，随海报比例缩放。原始附件不修改。

内置imagegen最终使用的提示词：

```text
Use case: text-localization / precise-object-edit. Edit target: this supplied event poster. The large original main headline was removed in a prior edit, leaving an empty upper-left area. Replace that empty area with the poster's existing activity-description text, enlarged and moved into a clear three-line headline block. Exact text, verbatim and in this order: line 1 “投射图卡 DeepTalk”; line 2 “自由书写”; line 3 “自我对话”. Use the same friendly bold, slightly angled blue lettering style as the existing smaller description, enlarged approximately 1.8–2×. Place the new block in the upper left around x=70–650, y=175–475 on the original 1086×1448 canvas, so it fills the former headline area while staying completely clear of the top-right event details. Remove the old smaller duplicate description currently at the upper-middle right, filling its former location with the same pale paper/collage background. Preserve the original two logos, event details (12.26 13:15–16:45, 2000日元/人, 人数上限7人, @月画廊), 年末梳理 cloud, blue person/cup/window/journal/pen line drawing, and all illustrated cards, their positions and original colors as closely as possible. Keep the original 3:4 portrait aspect ratio. Do not restore the “留一点时间给自己” headline. Do not add other text or elements. Keep the pale paper background; no frame or shadow.
```
