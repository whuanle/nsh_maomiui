# Maomi UI

基于 Native Shell 的 TSX 桌面组件库和示例工作台。当前供本地试用，以 Windows 为主要验证平台。

## 在独立项目中试用

用 PowerShell 7 运行 `./scripts/verify-package.ps1 -Targets headless,windows,web`。验证成功后，解压 `output/verification/package/maomi-ui-0.1.0-preview.4.zip` 到仓库外的空目录，进入其中的 `consumer` 目录运行 `nsh run`。示例使用本地源码包，包含设置表单、订单搜索和确认发货。接入已有项目时请同时配置主题文件。

普通桌面应用只需 `maomi-ui`。编辑器、文档阅读、富文本、表情、图表、视频、Shader、WebView 和终端可从[九个扩展包](docs/packaging.md#按需添加扩展)中按需选择。打包时附加 `-Extensions` 可验证每个扩展的独立工程和旧版兼容工程。

[安装和迁移](docs/packaging.md) · [示例源码](examples/consumer/App.tsx) · [变更记录](CHANGELOG.md)

## 运行工作台

在装有 NSH 0.8.1 的项目根目录执行以下命令。

```powershell
nsh check
nsh run
```

在主窗口标题栏的**视图**菜单切换纯色、Mica、背景模糊或边框。双击标题栏空白处可最大化或还原。要试透明窗体，在**组件演练**中搜索 `CustomWindow`，点**打开透明窗体**，拖动滑块并切换边框和圆角。[自定义窗体接入示例](docs/adapters.md#自定义窗体)

- 在**组件演练**中搜索 `Slider`、`Command` 或 `DiffView`。编辑时切换语言、主题和密度，检查输入是否保留。
- 搜索 `BottomNavigation`，切换 iOS、Android 和通用样式，点按图标、清空未读角标。工作台宽度小于 600 点时，底栏的**更多**可打开性能页和组件演练。[底部导航接入示例](docs/bottom-navigation.md)
- 搜索 `Message` 或 `Notify` 试用窗体内提示、通知和撤销操作。[TSX 与 Rust 调用示例](docs/20-overlay-window.md#窗体内的-message-和-notify)
- 在**订单**按客户名筛选，单击查看详情，按 Enter 编辑，保存后刷新。53 条示例订单只在当前应用实例中修改。**设置**中的偏好另存于 NSH Storage。
- 在**设置 → 通知**选择免打扰、静音、隐藏内容、图标提醒和撤回时间。保存后点击**发送测试通知**，3 秒内切到其他应用，观察系统通知。[桌面通知接入与平台差异](docs/desktop-notifications.md)
- 在**概览**刷新一次，转到**分析**查看近 7 天的收入。两个页面共用本地样本。**性能**页展示已保存的 Windows 表格测量结果。

[工作台操作与预期结果](docs/26-workbench-trial.md) · [输入与日期](docs/controls-input.md) · [命令与媒体](docs/controls-interaction.md) · [表格基准](bench/README.md)

运行 `nsh run cases/rich-editor-case.tsx` 试用[富文本便笺](docs/adapters.md#富文本便笺)。输入一段文字，按 Ctrl+A 选中后加粗，保存快照。清空内容再恢复，检查正文和下方的 Markdown 是否一起恢复。快照在关闭窗口后失效。

运行 `nsh run cases/dock-area-case.tsx` 试用[稿件工作区](docs/adapters.md#稿件工作区)。点击“左右对照”并保存布局，输入新标题，切回默认布局再恢复。两栏位置应还原，标题仍为最新内容。

## 图形、视频与系统托盘

从源码根目录独立启动。以下案例随工作台源码提供，组件库的最小消费模板只包含设置与发货示例。

| 示例 | 启动命令 | 可以操作什么 |
| --- | --- | --- |
| [双热源分布](docs/graphics.md) | `nsh run cases/graphics-case.tsx` | 移动主热源、扩散和缩放。Windows 可对照 Shader 与 Canvas，Web 使用 Canvas |
| [山间日出](docs/local-video.md) | `nsh run cases/video-case.tsx` | 播放本地无声视频、暂停、从中点播放、切到无效片源并恢复 |
| [托盘计时器](docs/tray.md) | `nsh run cases/tray-case.tsx` | 主动启用图标、暂停、归零、临时隐藏。Web 保留页内计时器 |

## 开发验证

```powershell
nsh test
nsh build --release
# PowerShell 7，在 Windows 上运行
./scripts/verify.ps1 -Targets headless,windows,web -Screenshots
./scripts/check-order-focus.ps1
./scripts/check-window-chrome.ps1
./scripts/check-video-frame.ps1 -Target windows
./scripts/check-video-frame.ps1 -Target web
./scripts/check-tray.ps1
./scripts/bench-window-cycle.ps1 -Cycles 100
```

`verify.ps1` 会重新运行类型检查、构建和三个后端的回归，写入 `output/verification`。其中 `summary.json` 汇总各端计数，`environment.json` 记录环境，XML 为 JUnit 报告。截图脚本使用 1280 × 800 客户区，检查订单号所在单元格的明暗差异、密度、输入保留和图表更新。后续命令分别检查焦点框、播放画面、Explorer 中的图标和窗口资源。托盘检查需要交互式 Windows 桌面。

查看[交付记录](docs/25-delivery-roadmap.md)、[平台验证与发布清单](docs/release-candidate-checklist.md)及[设计文档](docs/README.md)。仓库未附带真实订单服务，宿主自动化也未覆盖系统读屏、完整输入法和多显示器场景。
