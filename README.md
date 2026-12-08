# 奕Studio

Workshop 用画廊浏览活动和海报。Self-Board 将个人内容和行动安排放在同一个桌面。项目使用原生 JavaScript、CSS 和 Hash Router，静态托管目录为 `site/`。

```sh
npm run dev
```

打开 http://127.0.0.1:4181。

- Home 页眉的日历图标进入 Calendar。Calendar 按东京时区显示，默认 Week，可在同页切换 Day / Week / Month。
- Workshop 默认显示全部 Events，可切换到 Project 分组。Event 详情默认阅读，桌面双栏模块可拖动、用键盘或菜单调整，每场活动独立保存布局。初衷、介绍、海报、Flow、Resources、准备、现场记录与复盘均可就近编辑。系列内容留在 Project，Wiki 位于 Common Resources。
- Self-Board 的主入口是 Writing、Reflections、Discover、Collections。Discover 分为 Workshop Wiki 和 Personal Explorations，Collections 用于快速保存与整理生活收藏。页眉图标打开浮动搜索、Quick Capture、Network 和设置。总览显示固定的本周日历。日历图标打开完整 Calendar；Calendar 页眉可搜索已同步的日程或打开 Auto；Self-Board 的搜索只查板内内容。
- Auto 支持单次计划、按日重复和周期目标。新计划到期后进入 Calendar 的独立提醒列表，可延后或删除当次。打开提醒可手动创建独立的 YiStudio 日程。完成计划会将计划移入回收站，已建日程保留。站内提醒不会发送系统通知。收藏上的 Auto 图标会打开已预选该收藏的计划表单。

配置私有 Worker 后，Workshop 和 Self-Board 通过修订号与编辑锁保存到 Cloudflare。独立静态预览使用当前浏览器的 IndexedDB，可从 Workshop 的数据迁移入口加载测试数据。本机静态预览的 Auto 和 Calendar 编辑仅保存在当前页面内存。私有 Worker 配置完成后可保存计划并连接 Apple 日历。选定私人只读 iCloud 日历后，设置页会隐藏公开 ICS 备用订阅。

- [信息架构、旧链接兼容与数据边界](docs/architecture.md)
- [Workshop 数据迁移](docs/workshop-migration.md)
- [Event 工作空间、字段映射与验收](docs/workshop-event-workspace.md)
- [年度梳理互动体验、图卡、隐私与导出](docs/year-end-experience.md)
- [后续 Roadmap](docs/roadmap.md)

Apple Calendar 的使用、私有部署和设备验收见 [集成指南](docs/apple-calendar-integration.md)。使用 Node.js 22.13 或更新版本执行 `npm ci` 和 `npm test`。

CalDAV 双日历测试步骤见 [测试与迁移](docs/icloud-caldav.md)。

Mobile Capture、iPhone 快捷指令和生产验收见 [Mobile Capture 指南](docs/mobile-capture.md)。
