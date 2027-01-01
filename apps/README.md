# Maomi Studio 桌面案例库

从仓库根目录执行 `nsh run apps`。使用 NSH 0.11.1，确保 `nsh` 在 PATH 中。输入应用名、中文场景、包名或 issue 编号，例如 `#4`，选择案例后可看界面预览、收藏、复制命令或直接启动。窄窗口点列表项打开详情。收藏保存在本机。

[案例库界面](Studio.tsx) 只依赖主包。源码入口通过固定的[应用目录](catalog.ts)运行各自的 NSH 工程，每个工程有独立的窗口和权限。请在信任的仓库根目录启动，退出源码版案例库前先退出它打开的应用。

## 从场景选应用

| 应用 | 从仓库根目录直接运行 | 可以动手试的流程 | 需求 |
| --- | --- | --- | --- |
| [Maomi Workbench](../docs/26-workbench-trial.md) | `nsh run App.tsx` | 筛选订单、编辑、保存、切换设置 | 基础组件 |
| [Maomi UI Gallery](../docs/gallery.md) | `nsh run Gallery.tsx` | 按包查组件、操作变体、复制 TSX 和样式 | [#8](https://github.com/whuanle/nsh_maomiui/issues/8) |
| [Maomi Floating](../docs/floating-window.md) | `nsh run examples/floating` | 桌面宠物、工具栏、悬浮助手与托盘 | [#1](https://github.com/whuanle/nsh_maomiui/issues/1) |
| [Maomi Chat](chat-studio) | `nsh run apps/chat-studio` | 多轮对话、工具审批、图表与撤销 | [#2](https://github.com/whuanle/nsh_maomiui/issues/2) |
| [Maomi Editor](../docs/editor-studio.md) | `nsh run apps/editor-studio` | 图文、代码、分栏阅读与差异审阅 | [#3](https://github.com/whuanle/nsh_maomiui/issues/3) |
| [Maomi Insights](plot-studio) | `nsh run apps/plot-studio` | 能耗分析、移峰测算、模拟设备与告警回放 | [#4](https://github.com/whuanle/nsh_maomiui/issues/4) |
| [Maomi Player](video-studio) | `nsh run apps/video-studio` | 打开媒体、按时间做笔记、定位片段、导入播放列表 | [#5](https://github.com/whuanle/nsh_maomiui/issues/5) |
| [Maomi Browser](webview-studio) | `nsh run apps/webview-studio` | 内置页双向消息、本机便签、网页收藏和多标签 | [#6](https://github.com/whuanle/nsh_maomiui/issues/6) |
| [Maomi Terminal](terminal-studio) | `nsh run apps/terminal-studio` | 只读日志导入、分屏回放、筛选与搜索 | [#7](https://github.com/whuanle/nsh_maomiui/issues/7) |
| [Maomi Theme Studio](../docs/theme-studio.md) | `nsh run apps/theme-studio` | 编辑主题、预览覆盖与导出配置 | [#9](https://github.com/whuanle/nsh_maomiui/issues/9) |
| [Maomi Transfer](desktop-studio) | `nsh run apps/desktop-studio` | 本地分块写入与校验、暂停、断线重试和撤销 | [#10](https://github.com/whuanle/nsh_maomiui/issues/10) |
| [Maomi Glass](glass-studio) | `nsh run apps/glass-studio` | 专注时钟、拖动面板、切换材质与多窗口作用域 | [#11](https://github.com/whuanle/nsh_maomiui/issues/11) |
| [Maomi Prism](shader-studio) | `nsh run apps/shader-studio` | 创作山湖壁纸、调整构图、比较 WGSL 与静态预览、导出 SVG | 着色器扩展 |

## 需要本机工具的模式

- **真实终端**　安装 Node.js、Cargo 和 Rust，运行 `node apps/terminal-studio/start.mjs`。点击「启动 Shell」后，命令以当前用户权限执行。只读日志工程没有启动进程的权限。
- **多音轨与 RTSP**　安装 Node.js、FFmpeg 和 ffprobe，运行 `node examples/video/launch.mjs run Player.tsx`。在 `run` 前加 `--fixtures` 可生成多轨和字幕样片。
- **模型与网页**　Chat 可先用本地样例，再配置自己的模型连接。Browser 内置离线页，访问外部站点需要网络和系统网页引擎。Windows 请检查 WebView2。

## 验证和打包

在仓库根目录使用 Node.js 24 或更新版本。第一条命令检查清单、入口、依赖、搜索映射，独立构建应用并运行无头交互。第二条在 macOS 隐藏窗口中运行，Windows 和 Linux 可换成对应的目标名。真实 PTY 与转码流程按各应用说明单独运行。

```sh
node scripts/check-apps.mjs
node scripts/check-apps.mjs macos
node scripts/package-apps.mjs macos
node scripts/package-apps.mjs windows
```

[打包脚本](../scripts/package-apps.mjs)使用 NSH 的目标运行时，在 `output/studio-平台-随机后缀/Maomi Studio` 中生成独立应用和说明。macOS 包使用本地临时签名，Windows 为便携目录。对外发布前请在目标系统验证并按发布渠道签名。

体验版可直接运行 `Maomi Studio.app` 或 `Maomi Studio\Maomi Studio.exe`。首次点击「启动应用」时，选择解压目录中包含 `README.txt` 和全部案例的文件夹。本次会话复用该目录的读取授权。也可直接双击单个应用，Windows 需保留同目录的 DLL、许可证和 nsh 文件夹。体验版不要求安装 NSH，不包含 PTY、FFmpeg 与模型服务。

## 添加案例

在 `apps/<名称>-studio` 下新建清单、入口、图标和 `smoke.steps`，只声明所用组件包及宿主权限。在 [catalog.ts](catalog.ts) 添加说明，在 [assets.ts](assets.ts) 关联图标和 [previews](previews) 中的无个人信息截图。用 [smoke.steps](smoke.steps) 验证搜索、选择、收藏和窄窗。专业扩展通过公开入口使用，业务状态和文件权限由各应用管理。
