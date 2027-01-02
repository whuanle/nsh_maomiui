# Maomi UI

基于 Native Shell（NSH）的跨平台桌面应用框架。既可以在现有 TSX 页面中使用控件，也可以通过模块、路由、窗口和平台服务组织完整应用。当前为预览版，以 Windows 为主要验证平台。

从 [应用分层与生命周期](docs/adr/006-application-framework-layers.md) 了解框架边界。[工作台入口](src/App.tsx) 演示了如何注册工作区、订单和设置模块，共用路由、语言和应用服务。

## Maomi Studio 桌面案例库

在仓库根目录运行 **`nsh run apps`**，可按应用名、分类或功能查找 13 个桌面案例，预览界面、收藏并启动。案例库本身用基础组件搭建。详见[完整应用目录、独立测试与打包](apps/README.md)。

| 应用 | 单独启动 | 可以试什么 |
| --- | --- | --- |
| [Maomi Insights](apps/plot-studio) | `nsh run apps/plot-studio` | 点选能耗图表联动明细、测算移峰费用、回放设备告警 |
| [Maomi Player](apps/video-studio) | `nsh run apps/video-studio`（源码版需 Rust） | 播放本地视频、在线 HLS 和 MP4，拖动定位、发本地弹幕、做时间笔记 |
| [Maomi Browser](apps/webview-studio) | `nsh run apps/webview-studio` | 在地址栏搜索或跨站浏览，切换水平与垂直标签，管理历史和收藏 |
| [Maomi Terminal](apps/terminal-studio) | `node apps/terminal-studio/start.mjs` | 本地终端、SSH 收藏与重连、多标签分屏。只读日志用 `nsh run apps/terminal-studio` |
| [Maomi Transfer](apps/desktop-studio) | `nsh run apps/desktop-studio` | 浏览 73 个动效组件示例，直接交互、收藏和复制 TSX 代码 |
| [Maomi Glass](apps/glass-studio) | `nsh run apps/glass-studio` | 在左侧菜单切换任务、日程和专注记录，调整桌面玻璃材质 |
| [Maomi Prism](apps/shader-studio) | `nsh run apps/shader-studio` | 创作山湖壁纸、切换渲染方式、导出 SVG 和复制 TSX |

## 体验本地组件和主题

在仓库根目录选择要启动的应用。

| 应用 | 命令 | 用途 |
| --- | --- | --- |
| [Maomi Chat](apps/chat-studio) | `nsh run apps/chat-studio` | 流式对话、工具审批与撤销。在「模型连接」[添加远程 AI](apps/chat-studio/README.md#连接兼容网关) 后可[调节思考深度、粘贴图片并追问](apps/chat-studio/README.md#思考深度和视觉输入)。Mac 上用 `node apps/chat-studio/start.mjs --device` 启用本机模型 |
| [Maomi Editor](apps/editor-studio) | `nsh run apps/editor-studio` | 打开[多文档编辑器](docs/editor-studio.md)，试用图文、代码、Markdown、HTML 和差异审阅，查看各页源码 |
| [Maomi Theme Studio](apps/theme-studio) | `nsh run apps/theme-studio` | 直接打开主题设计器，编辑、预览、保存草稿及导入导出主题 |
| [Maomi UI Gallery](Gallery.tsx) | `nsh run Gallery.tsx` | 浏览[组件示例](docs/gallery-coverage.md)，悬停标题栏的主题设计器实时调色，复制示例源码 |
| [Maomi Floating](examples/floating) | `nsh run examples/floating` | 拖动桌面宠物，切换悬浮工具栏和助手，用托盘恢复交互 |
| [Maomi Workbench](App.tsx) | `nsh run App.tsx` | 用基础组件、路由和表格完成订单查询与编辑 |
| [主题接入示例](examples/theme-studio) | `nsh run examples/theme-studio` | 在另一个项目中核对完整主题和增量配置 |

当前新增 API 使用仓库本地包，安装已发布的同版本包时请留意差异。

[Gallery 运行与打包](docs/gallery.md) · [主题设计器](docs/theme-studio.md) · [桌面悬浮窗](docs/floating-window.md) · [玻璃材质](docs/glass.md) · [桌面交互与传输](docs/desktop-studio.md)

[文档编辑器](docs/editor-studio.md) · [大屏与遥测](docs/plot-studio.md) · [音视频](docs/video-studio.md) · [网页](docs/webview-studio.md) · [终端](docs/terminal-studio.md)

## 在独立项目中试用

使用 NSH 0.11.1 或更高版本。进入应用的  `nsh.json` 所在目录，从 [crates.io](https://crates.io/crates/maomi-ui) 安装主包。新项目可先运行 `nsh init Counter --template ts`，再进入 `Counter` 目录。

```sh
nsh add maomi-ui@=0.1.0-preview.7
```

将包内的 `theme.json` 复制或合并到应用目录，在 `nsh.json` 顶层设置 `"theme": "theme.json"`。以下入口都由主包提供。

```tsx
import { Button, Text, ThemeProvider } from "maomi-ui";
import { Window } from "maomi-ui/platform";
```

[完整配置与可运行的计数器](docs/packaging.md#从-cratesio-安装) · [扩展包与迁移](docs/packaging.md#按需添加扩展)

### 按需安装扩展

当前源码使用[一个主包和八个扩展包](docs/16-package-api-policy.md)。本次发布按[版本规则](docs/16-package-api-policy.md#版本策略)将九个包统一到 `0.1.0-preview.7`。安装主包后，按需选择以下命令。已有应用请同步更新清单中的精确版本。

```sh
nsh add maomi-ui-designs@=0.1.0-preview.7
nsh add maomi-ui-editor@=0.1.0-preview.7
nsh add maomi-ui-chat@=0.1.0-preview.7
```

在 TSX 中按公开入口导入。

```tsx
import { EmojiPicker } from "maomi-ui/emoji";
import { Editor, DiffView } from "maomi-ui-editor";
import { RichEditor } from "maomi-ui-editor/rich";
import { TextView } from "maomi-ui-editor/view";
import { createAgentRuntime } from "maomi-ui-chat/ai";
import { ChatPanel } from "maomi-ui-chat";
```

表情随主包提供。代码编辑、富文本与文档展示只需一个编辑器包。聊天包提供默认界面和独立引擎入口，自定义界面可以只导入引擎、协议与存储。

[包清单与迁移对照](docs/packaging.md#按需添加扩展) · [AI 接入指南](docs/ai-runtime.md) · [仪表盘与审批示例](examples/ai-assistant)

### 本地源码包

用 PowerShell 7 运行 `./scripts/verify-package.ps1 -Targets headless,windows,web`。验证成功后，解压 `output/verification/package/maomi-ui-0.1.0-preview.7.zip` 到仓库外的空目录，进入其中的 `consumer` 目录运行 `nsh run`。示例使用本地源码包，包含设置表单、订单搜索和确认发货。接入已有项目时请同时配置主题文件。

在打包命令后附加 `-Extensions` 可验证 8 个独立扩展、旧版兼容工程和八个单独使用部分能力的工程。还会生成[九包离线合集](docs/packaging.md#九包离线合集)，解压后可直接进入 `tools` 目录运行 `nsh run`。

### Maomi 设计集

核心包自带默认 UI、基础动效与布局过渡。安装 `maomi-ui-designs` 即可按需组合下列组件和系列，无需启用 Shader。通用组件从包根导入。套件可以提供专用控件，也能通过主包的 `ThemeProvider kits` 影响已有控件。

| 演示 | 主要组件 | 运行示例 |
| --- | --- | --- |
| [个人桌面工具箱](cases/kits.tsx) | ToolLauncher、玻璃弹窗与淡入淡出，组合三个套件 | `nsh run cases/kits-case.tsx` |
| [极光与纸墨](docs/widgets.md) | 点赞、收藏、复制、六种加载动画、进度环、输入指示器，支持局部换肤 | `nsh run cases/widgets-case.tsx` |
| [进退场与切换](docs/motion.md) | MotionView、MotionSwitch、MotionGroup | `nsh run cases/motion-case.tsx` |
| [玻璃系列](docs/glass.md) | GlassSurface、GlassDock、GlassSidebar、GlassButton、GlassSegmented | `nsh run cases/glass-case.tsx` |

[本地安装与组合](docs/packaging.md#视觉扩展本地预览) · [扩展边界与验证](docs/adr/008-design-extensions.md)

[安装和迁移](docs/packaging.md) · [示例源码](examples/consumer/App.tsx) · [变更记录](CHANGELOG.md)

## 用 Tailwind CSS 自定义组件

```tsx
<Button label="保存" class="h-10 rounded-full border-0 bg-indigo-600 px-6 hover:bg-indigo-700"
  labelClass="text-white font-bold" />
```

在组件演练中搜索 `TextField`，点击**样式调试**。切换颜色、变体、尺寸后，点**套用示例**或编辑 `class` 和 `labelClass`，按 Enter 应用。下面的属性文本可以选中复制。点击**清空类名**恢复预设，已输入的内容会保留。[动态样式和组件部位对照表](docs/packaging.md#tailwind-css)

## 运行工作台

本仓库和 CI 使用 [NSH 0.11.1](https://github.com/longbridge/nsh/releases/tag/v0.11.1)。已有旧版 CLI 时运行 `nsh update stable`，用 `nsh --version` 确认版本，再在项目根目录执行以下命令。

```powershell
nsh check
nsh run
```

在主窗口标题栏的**视图**菜单切换纯色、Mica、背景模糊或边框。双击标题栏空白处可最大化或还原。要试透明窗体，在**组件演练**中搜索 `CustomWindow`，点**打开透明窗体**，拖动滑块并切换边框和圆角。[自定义窗体接入示例](docs/adapters.md#自定义窗体)

- 点标题栏的**跳转**，输入“订单”或 `/orders` 后按 Enter。用 ←、→ 后退或前进。窄窗口从 **☰ → 跳转** 打开。搜索组件 `RouterView` 可试用带订单号的详情页。[页面路由与模块注册](docs/router.md)
- 搜索 `MotionView`、`MotionSwitch` 或 `MotionGroup`，也可以运行 `nsh run cases/motion-case.tsx`。切换卡片、放大缩小，再让列表依次退场。查看[动效预设与组合示例](docs/motion.md)。
- 在**组件演练**中搜索 `Slider`、`Command` 或 `DiffView`。编辑时切换语言、主题和密度，检查输入是否保留。
- 搜索 `FileUpload` 或“上传”，选择 PDF 或图片，移除一项后生成本地表单。[文件选择与上传](docs/controls-input.md#fileupload-文件选择与上传)
- 搜索 `Image` 切换整图与裁剪，搜索 `Svg` 对比文件和内联源码，搜索 `Video` 试用播放、跳转和失败恢复。[图片与 SVG](docs/controls-interaction.md#图片与-svg) · [视频扩展](docs/local-video.md)
- 搜索 `Button`，在**按钮颜色与变体**中切换配色，点击按钮查看对应的 TSX。[按钮属性与示例](docs/11-core-component-specs.md#button)
- 搜索 `BottomNavigation`，切换 iOS、Android 和通用样式，点按图标、清空未读角标。工作台宽度小于 600 点时，底栏的**更多**可打开性能页和组件演练。[底部导航接入示例](docs/bottom-navigation.md)
- 用 [WebView 与 Rust 双向调用](examples/webview-rust/README.md) 让网页发起统计，再由 Rust 读取、更新页面并等待回执。
- 在 [TSX 与 Rust 互操作](docs/rust-interop.md) 中运行可取消的 CSV 任务，观察进度回调、Rust 状态绑定和面板卸载。
- 搜索 `Message` 或 `Notify` 试用窗体内提示、通知和撤销操作。[Rust 发送窗口反馈](docs/20-overlay-window.md#窗体内的-message-和-notify)
- 搜索 `systemDialog`，点击「系统错误」体验必须确认的弹窗。[错误确认、重试和 Windows 启动失败示例](docs/20-overlay-window.md#需要用户确认的系统弹窗)
- 在**订单**按客户名筛选，单击查看详情，按 Enter 编辑，保存后刷新。53 条示例订单只在当前应用实例中修改。**设置**中的偏好另存于 NSH Storage。
- 在**设置 → 通知**选择免打扰、静音、隐藏内容、图标提醒和撤回时间。保存后点击**发送测试通知**，3 秒内切到其他应用，观察系统通知。[桌面通知接入与平台差异](docs/desktop-notifications.md)
- 在**概览**刷新一次，转到**分析**查看近 7 天的收入。两个页面共用本地样本。**性能**页展示已保存的 Windows 表格测量结果。

[工作台操作与预期结果](docs/26-workbench-trial.md) · [输入与日期](docs/controls-input.md) · [命令与媒体](docs/controls-interaction.md) · [表格基准](bench/README.md)

运行 `nsh run cases/rich-editor-case.tsx` 试用[富文本便笺](docs/adapters.md#富文本便笺)。输入一段文字，按 Ctrl+A 选中后加粗，保存快照。清空内容再恢复，检查正文和下方的 Markdown 是否一起恢复。快照在关闭窗口后失效。

运行 `nsh run cases/dock-area-case.tsx` 试用[稿件工作区](docs/adapters.md#稿件工作区)。点击“左右对照”并保存布局，输入新标题，切回默认布局再恢复。两栏位置应还原，标题仍为最新内容。

运行 `nsh run cases/window-host-case.tsx` 试用[虚拟窗体](docs/20-overlay-window.md#虚拟窗体与独立窗口)。在家庭温度看板中添加监视器、切换缩略和完整内容，或在桌面点击「独立打开」。关闭看板后，弹出的监视器仍能采样和暂停。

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
