# Maomi UI 变更记录

## 0.1.0-preview.7 · 2027-01-02

- 主包和八个扩展统一发布 `0.1.0-preview.7`，最低要求 NSH 0.11.1。升级时请同时更新主包和已安装的扩展，参见[安装说明](docs/packaging.md)。
- 主包新增桌面悬浮窗，完善 macOS、Fluent 和 Material 控件风格，支持组件族及局部样式。可在 Gallery 里实时调整主题并导出配置。
- 设计集新增桌面交互动效、骨架屏和玻璃控件。图表扩展新增分布图、关系图、地理图和时间序列，提供[选图与交互示例](docs/plot-gallery.md)。
- 更新聊天工具审批、编辑器工具栏、视频时间轴和终端配色。WebView 新增 `/browser` 和 `/bridge` 公开入口，分别提供多标签浏览和页面通信能力。
- 仓库新增 [Maomi Studio 案例库](apps/README.md)，可从仓库根目录运行 `nsh run apps`，浏览和启动 13 个桌面示例。

## 八个扩展 0.1.0-preview.6 · 2026-12-31

- [版本规则](docs/16-package-api-policy.md#版本策略)要求核心第三位固定为 0，子包的完整版本号不得低于核心。八个扩展统一升级至 `0.1.0-preview.6`，继续精确依赖同版本的核心包。已有项目可按[安装说明](docs/packaging.md#按需添加扩展)更新扩展版本，公开入口保持不变。

## maomi-ui 0.1.0-preview.6 · 2026-12-31

- 合并后已撤回 `maomi-ai`、`maomi-ui-emoji`、`maomi-ui-rich-editor` 和 `maomi-ui-text-view` 共七个版本。请按[迁移表](docs/packaging.md#从独立包迁移到合并版)更新依赖和导入。

- 此次按使用场景整合为九个包。设计集为 `0.1.0-preview.1`，图表、视频、着色器、WebView 和终端同步更新至 `0.1.0-preview.3`。

- 主包的 `ThemeProvider` 支持组合 `DesignKit`，按作用域设置已有控件样式、模板与过渡。设计集提供桌面工具、液态玻璃和淡入淡出三个套件。详见[九包架构与套件机制](docs/16-package-api-policy.md)。
- `maomi-ui 0.1.0-preview.6` 内置 `/emoji`，应用、运行时与平台模块仍随主包提供。
- `maomi-ui-editor 0.1.0-preview.3` 包含代码编辑、差异对比、`/rich` 富文本和 `/view` 文档展示。
- `maomi-ui-chat 0.1.0-preview.2` 合并 AI 引擎、协议、存储与默认聊天 UI。旧的独立包导入需要按[迁移表](docs/packaging.md#从独立包迁移到合并版)更新。
- 将复合组件、玻璃和高级动效统一到 `maomi-ui-designs`，极光、纸墨和玻璃具有独立入口。所有扩展精确依赖 `maomi-ui 0.1.0-preview.6`。

## v0.1.0-preview.6 · 2026-12-29

- 仓库标签标记首个 AI 版本。新增 `maomi-ai 0.1.0-preview.1` 和 `maomi-ui-chat 0.1.0-preview.1`，最低 NSH 0.11.1。主包仍为 `0.1.0-preview.5`，TextView 和 Plot 仍为 `0.1.0-preview.2`。
- 引擎支持流式协议适配、前端工具、本地计划、审批、执行回执和历史恢复。对话面板支持过程折叠、分支编辑、附件、Skills 和命令候选。
- 新增[仪表盘示例](examples/ai-assistant)和 [Rust 工具示例](examples/rust-interop/AiTool.tsx)。生产接入需要配置业务端点、文件服务和授权。

## 0.1.0-preview.5 · 2026-12-29

- 九个扩展包同步升至 `0.1.0-preview.2`，精确依赖 `maomi-ui 0.1.0-preview.5`。使用扩展的应用请一并升级主包和扩展。
- 新增窗口托管、系统对话框和运行时语言包导入，修复导入时意外跟踪语言变化的问题。
- 主包和九个扩展包的最低 NSH 版本升至 0.11.1。旧版 CLI 可用 `nsh update stable` 升级。两个 Rust 示例同步锁定 `nsh-core = "=0.11.1"`。
- 分栏示例显式指定侧栏的首选宽度和最小宽度。计算可用宽度时，每个可见分隔条占 1 点。

## 0.1.0-preview.4

- 编辑和文档阅读分别使用 `maomi-ui-editor`、`maomi-ui-text-view`，图表改用 `maomi-ui-plot`。`maomi-ui-plot 0.1.0-preview.1` 依赖 `maomi-ui 0.1.0-preview.4` 共享主题和语言上下文。
- 富文本、表情、视频和着色器各有独立包。默认平台入口保留 Canvas。Video 和 Shader 的守卫改传 `canMountVideo` 和 `canMountShader`。
- 旧入口集中保留在 `0.1.0-legacy.4`。详见[包清单与迁移](docs/packaging.md#按需添加扩展)。

## 0.1.0-preview.3

- 默认包移除了 `maomi-ui/platform` 的 WebView 和 Terminal 导出及字符串预检。需要它们时分别安装 `maomi-ui-webview` 和 `maomi-ui-terminal`，控件与 Props、Ref 一起迁移。
- `PlatformGate` 和 `canMount` 接受同步或异步探测函数。禁用时跳过探测，错误或拒绝进入降级分支。
- 旧导入可使用单独的 `0.1.0-legacy.3` 兼容包。查看[依赖配置与迁移示例](docs/packaging.md#按需添加扩展)。

## 0.1.0-preview.2 · 2026-12-26

- `TextField` 新增可选的 `autoFocus`，向 NSH 输入框传递挂载时的聚焦请求。原来的调用方式保持有效。
- 独立设置模板打开时聚焦经办人，空值直接按 Enter 会显示校验错误。消费项目新增无鼠标回归。
- 工作台订单编辑窗打开时请求激活，防止编辑按键误操作后台表格。工作台单独随仓库提供。

## 0.1.0-preview.1 · 2026-12-26

本地源码预览，首次提供可从独立 NSH 应用导入的 `maomi-ui` 包。未上传注册表，尚无稳定版本。工作台应用本身的 `1.0.0` 仍是应用版本。

- 核心入口显式列出组件、类型、主题、语言和环境工具。平台、编辑、绘图与实验能力分别使用 `maomi-ui/platform`、`maomi-ui/editing`、`maomi-ui/plot` 和 `maomi-ui/experimental`。
- **旧仓库导入需要调整。** 将 WindowAdapter、WindowAdapterProps 和 WindowCloseReason 从原框架根导入移至 `maomi-ui/platform`。组件的开关、关闭原因和回调保持原语义。旧源码的 composites 重导出已标记废弃，保留至 0.2.x 结束，最早在 0.3.0 移除。该内部路径没有注册为包入口。
- 新增本地打包脚本、最小计数窗口、设置表单与订单发货模板。交互测试在解压后的消费项目运行。安装、导入替换和验证命令见源码仓库的 `docs/packaging.md` 或压缩包内的 `README.md`。
- 当前覆盖 Windows 开发宿主、Headless 和 Web 测试后端。可选平台功能、真实读屏、系统输入法、多 DPI、macOS 和 Linux 仍需独立验收。移动端不在本次范围内。
