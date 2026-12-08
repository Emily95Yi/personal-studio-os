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
- `site/year-end-app.js`：本机交互、实际保存状态、主持人分步投屏、照片编辑、构图与导出操作。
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
- 主持人仅在 localStorage 保存非个人的投屏位置，不加载参加者记录。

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

最终本机验收：108 项 Node 测试、24 项完整浏览器检查通过；补测本机容量失败／重试、随机合成记录的删除隔离、空白 A3 导出。桌面 1440 × 1000 与手机 390 × 844 无主要功能横向溢出。实际离线生成 9 页 PDF，第一页 420 × 297 mm，后续 8 页 210 × 297 mm；检查了 150 行混合中日英文、最后一行标记和完整构图。Network 130 次请求全为静态 GET，没有 `/api`、POST 或 Memo 内容；无未捕获浏览器错误。真实 iPhone Safari 与 Android Chrome 仍待设备验收。

触屏补充验收：独立移动上下文的真实 TouchEvent 拖动、刷新后恢复、375px 无横向溢出与 reduced-motion 停用呼吸动画均通过。浏览器检查合计 34 项。QA 脚本拒绝非 localhost 来源；主流程脚本发现已有个人记录会直接停止，不覆盖、不清除。截图位于 `deliverables/year-end-2026/`。
