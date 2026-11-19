# Event 模块工作空间

本次以 `050c695` 的 `main` 为基线实现。JSON 附件用于字段语义映射，没有引入新的内容集合、导入格式或主数据存储。旧 Event 无需迁移。

## 页面与操作

桌面宽度 ≥1024px 使用等宽双栏，两列独立纵向排列，高度无需对齐。窄屏按「左栏顺序 → 右栏顺序」稳定展示为单栏。初始布局：

| 左栏 | 右栏 |
| --- | --- |
| 初衷与期待 | Flow / 活动流程 |
| Overview / 活动信息 | Resources / 资源 |
| 活动介绍与招募 | Preparation / 执行准备 |
| 视觉与海报 | Records / 现场记录 |
| 设计演变 | Review / 复盘与延续 |

顶部沿用全站 Event 标题，只展示 Project、日期、状态、标签及编辑/更多入口。模块标题可折叠，桌面次要操作随 Hover 或键盘焦点出现，触屏操作常显。内容默认阅读；非 Flow 文档默认展开，Flow 默认仅显示环节名称与分钟数，展开后显示完整正文、主持提示、备注、资源引用和历史。总时长仅汇总 Flow 模块内已经填写的分钟数，并提示缺失时长。

编辑器移到对应模块下方，基础信息编辑留在页首。保存后退出编辑并更新预览。原有的同页草稿保留、失败提示、冲突后载入最新预览机制继续使用。未提交草稿保留在当前页面会话内，支持站内离开再返回；不承诺关页或刷新后的未提交草稿恢复。

模块移动只更新布局：

- 指针：从模块手柄开始拖动，实时显示新位置，松手保存；Escape 或指针取消可撤销。
- 键盘：聚焦手柄，空格/回车开始，方向键排序或跨栏，回车/空格保存，Escape 取消。
- 触屏或菜单：模块「更多」提供向上、向下、移到另一栏。单栏时仍可使用这套操作。
- Flow 内部继续使用既有环节排序与复制机制，与模块移动完全独立。

## 字段与模板映射

| 页面内容 | 实际保存位置 | 模板对应关系 |
| --- | --- | --- |
| 初衷与期待 | 可选 `event.intention` | 与模板 `intention` 路径一致 |
| 主题原点 | `intention.origin` 的 observation、personalStartingPoint、whyThisThemeNow、coreQuestion、initialHypothesis | 一一对应，无额外摘要字段 |
| 期待的觉察 | `intention.invitation.awareness[]`：id、possibility、questionToNotice | 一一对应，条目 ID 保持稳定 |
| 期待的实践 | `intention.invitation.practice[]`：id、action、whenOrWhere | 一一对应，条目 ID 保持稳定 |
| 体验质地与边界 | `intention.invitation.experienceQualities[]`、notPrescribedOutcomes | 一一对应，可选 |
| 结束时的回应 | `intention.closingEcho` 的 questionToReturnTo、messageToOffer、closingPrompt、smallTakeHomePractice | 一一对应 |
| 模块布局 | 可选 `event.workshopLayout.columns: [string[], string[]]` | 纯 UI 配置，模板无需复制内容 |
| 模块折叠 | `event.workshopLayout.collapsed: { [moduleId]: boolean }` | 与位置分别保存 |
| 设计记录关联 | 可选 `event.designRecordId`、`event.designRecordUrl` | 对应模板 `links.designRecordId`、`links.designRecordUrl` |

初衷编辑分为 Origin、Awareness、Practice、Closing 四段，各项可留空，较细的原点和结束问题折叠在编辑器内。只填写设计记录 ID 时仅显示关联信息，不生成链接；填写已有安全页面 URL 后才显示「设计演变 ↗」。没有新增设计演变路由或假页面。

既有内容只改变显示归属，保持原 ID、字段、版本和引用：

| 模块 | 现有字段 / Session section |
| --- | --- |
| Overview | 原 Event 元数据与 `overview` Sessions |
| 活动介绍与招募 | 原 `event.description`、`event.body` 及 `recruitment` Sessions |
| 视觉与海报 | 原封面/海报字段、asset ID 及 `visual` Sessions |
| Flow | `flow`、`facilitation`、`questions` Sessions |
| Resources | 原 cardUses、relations、workshopResources、附件引用、`artifact` Sessions |
| Preparation | 原 `preparation` Sessions |
| Records | 原 `notes`、`session` Sessions |
| Review | 原 `review` Sessions |

`preparation` 在底层继续保留旧 Flow 区域语义，以兼容原排序、采用、复制和归档逻辑；页面将其单独显示。编辑旧文档继续追加 Session 版本。Records / Review 可按需插入 Markdown 填写框架，追加到正文而不覆盖旧内容。

资源完整用途、选择依据、调整及反馈只在 Resources 显示；Flow 中显示同一资源的引用。Wiki 固定版本、Project 继承、卡组、文件与环节引用不复制到 intention。

## 保存与公开边界

新增字段通过 `saveEvent` 和 Studio 迁移校验检查。模块保存仍经过 `beginStudioEdit → studioStore.change → studioDelta → 原 Worker/R2 快照`；使用既有修订号与编辑锁。布局保存失败恢复原位置；内容保存失败保留编辑表单。仅由当前页面成功提交的 UI 配置变更可以推进当前草稿基线，远端内容冲突仍需核对。

没有修改 `studio-cloud.js`、`workshop-event-data.js`、`workshop-view.js` 的底层逻辑，也没有调整 Project、Event 画廊排序、Self-Board、Calendar、公开首页或发布筛选。现有白名单投影继续过滤 intention、workshopLayout 和设计记录字段。Worker 海报接口回归测试也覆盖新私有字段不会泄露。

## 验证

- `npm test`：100/100 通过（包含本次新增的 6 项测试，并扩展既有 Worker/R2 往返与公开海报测试）。
- Chromium 本地页面：34 项交互断言通过，包括 1440/1024px 双栏、390px 单栏和无溢出、跨栏拖动、键盘排序/取消、折叠与刷新恢复、每场布局隔离、内容字节保留、草稿与布局同时编辑、模拟保存失败/离开返回/重试、Flow 编辑/复制/排序、固定 Wiki 打开、设计记录 ID-only、触屏菜单和无重复资源。
- 保存失败通过替换隔离浏览器的 cloud-store 保存回调模拟；R2 往返通过测试用内存数据库与存储桩运行，没有写生产数据。
- `git diff --check` 通过。

复现浏览器验收：

```sh
npm run dev
# 在另一终端中（需安装 Playwright CLI）
playwright-cli --session event-workspace open http://127.0.0.1:4181 --headed
playwright-cli --session event-workspace run-code --filename scripts/check-event-workspace.cjs
```

也可通过 `~/.codex/skills/playwright/scripts/playwright_cli.sh` 调用相同命令。验收脚本每次创建全新的浏览器上下文，在本地静态预览写入合成数据，结束时关闭上下文；截图位于忽略版本控制的 `output/playwright/`。本地静态预览的 `/api/studio`、`/api/planner` 404 是进入现有预览模式的预期行为。

未覆盖真实手机硬件和生产 Cloudflare 网络环境；没有执行生产部署。

## 改动文件

- `site/workshop-event-view.js`：10 个模块、就近编辑槽、初衷表单、Flow 阅读和资源引用。
- `site/workshop-event-actions.js`：初衷/关联保存、编辑器定位、可选填写框架、布局保存与草稿基线协作。
- `site/workshop-event-layout.js`（新增）：稳定模块 ID、默认布局、位置/折叠操作、模板字段和校验。
- `site/workshop-event-modules.js`（新增）：模块专属指针、键盘和菜单交互。
- `site/style.css`：Event 限定的双栏、响应式、Hover 和触屏样式。
- `site/studio-data.js`、`site/studio-migration.js`：接入新增可选字段校验。
- `tests/workshop-event-layout.test.js`（新增）、`tests/studio-cloud.test.js`：兼容性和保存边界回归。
- `scripts/check-event-workspace.cjs`（新增）：可复现的隔离浏览器验收。
- `README.md`、本说明与 `.gitignore`：更新使用说明并排除测试截图和浏览器日志。

## 后续范围

本次未实现 JSON 批量导入/导出、完整 Design Evolution 工作台、AI 填写、布局模板和旧 Event 批量迁移。后续可以沿 `designRecordId + Event ID` 建立设计演变的双向关联，再独立实现带差异预览的 JSON 映射导入；继续复用既有增量保存与校验边界。
