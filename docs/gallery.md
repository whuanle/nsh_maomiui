# Maomi UI 组件演练

## 启动

Windows 体验包解压到同一目录，双击 `Maomi UI Gallery.exe`，保留旁边的运行时与资源。基础组件、示例 TSX 和项目入口随应用一起分发。在线文档、远程媒体、模型和设备连接另需相应环境。这里的 Windows 包是便携版，未签名。首次运行建议断网试一次弹窗和代码复制，再联网试网页。

源码工程使用 NSH 0.11.1。在仓库根目录执行任一命令。

```sh
nsh run Gallery.tsx
nsh run App.tsx
```

独立 Gallery 在宽窗口显示侧栏，窄于 930 点时使用上方目录。工作台通过「组件演练」访问同一目录。客户端版本取自根清单，组件包版本在每组的代码按钮旁。仓库中的示例使用九个本地源码包。精确版本仍为 0.1.0-preview.6，新增 API 需用本次源码或由该源码生成的离线包。

## 从弹窗到独立工程

1. 在组件搜索框输入「弹窗」、Dialog 或 modal，点击 Dialog。也可以先按包或分类缩小范围。切换语言、密度和主题时，当前分组仍保留。
2. 打开弹窗，分别试确认、取消和 Esc。切换液态玻璃，再打开一次。用「样式调试」检查适配控件的样式来源，也可以用「重置示例」从头开始。离开有改动的文档前，先决定如何处理草稿。
3. 打开「查看代码」，在文件列表中按路径逐个复制，包括独立入口 `App.tsx`。框内的代码来自运行该示例的文件。条件分支保留在同一份源码中。切换分组会加载对应文件并丢弃旧的读取结果。多文件例子还要按提示准备位图等资源。
4. 在空 NSH 工程中配置页面列出的依赖，使用[本地源码包说明](packaging.md)和项目的 `theme.json`。复制各文件后执行 `nsh check`、`nsh build --release` 和 `nsh run App.tsx`。有特殊宿主能力的例子请对照独立工程的清单。外部文档和 GitHub 链接指向仓库 main，未同步的本地变更请先在本地查阅。
5. 可用 `node bench/gallery/replay.mjs` 重放[实际代码复制及独立启动](gallery-replay.md)。脚本使用隔离剪贴板，避免覆盖系统剪贴板。

## 选择示例和宿主

| 搜索词 | Gallery 内可操作的内容 | 宿主与独立入口 |
| --- | --- | --- |
| Dialog、GlassDock、玻璃控制中心 | 弹窗、拖动、壁纸、更多菜单中的悬浮工具栏、四种套件作用域 | [玻璃](glass.md)说明原生材质、Shader、Web 回退和窗口限制 |
| 主题设计器 | 预设、组件覆盖、渐变、动效、完整导出和差异合并 | [设计器与独立接入](theme-studio.md)使用本地 JSON |
| 悬浮窗 | 悬浮球、工具栏、宠物与助手 | [独立示例](floating-window.md)启用托盘和穿透。Web 仅页内体验 |
| ChatPanel | 离线工具审批、回滚、图表与对话 | [本机模型演示](../examples/ai-assistant/README.md)需支持 Apple Foundation Models 的 Mac |
| 文档编辑器、RichEditor | 源码、Markdown、查找替换、图文与审阅 | [独立编辑器](editor-studio.md)在桌面端使用系统文件框 |
| Plot、PlotGrid | 业务联动、图元、模拟设备、暂停和回放 | [图表与压测](plot-studio.md)使用本地数据 |
| Video | 选择文件、列表、网址、状态与重试 | [音视频](video-studio.md)按宿主解码能力播放，额外转码使用 `node examples/video/launch.mjs --fixtures` |
| WebView | 内置文档和在线浏览，支持的桌面端可双向通信 | [网页示例](webview-studio.md)需要宿主网页引擎。Windows 检查 WebView2 |
| Terminal | 日志、搜索与分屏 | [真实 Shell](terminal-studio.md)在独立工程用 `node examples/terminal/launch.mjs` 启动，需 Rust 与本机终端 |
| TransferItem、DesktopGauge | 本地分块传输、取消、失败恢复、草稿与动效 | [桌面微交互](desktop-studio.md)区分真实任务和演示读数 |
| 原生导航、实验、Shader | 阅读器、多窗口、调色、表情、轮播和着色器 | [平台说明](gallery-samples.md)涵盖系统菜单、取色、画布回退 |

终端进程、FFmpeg 转码、外部模型与桌面覆盖分别在独立示例中接入。Gallery 的清单不授予任意命令执行权限。切换页面时只挂载当前分组，独立启动器的进程由相应示例自行管理。

## 维护目录与打包

[组件清单](gallery-coverage.md)按包和公开入口列出 200 个不重复的 JSX 组件。包含实验组件和子组件，复合组件共享可操作的示例。主题设计器是应用工具，系统对话框是平台服务，均单列。PlotGrid 和 CoreMotionView 为消除同名冲突使用的展示别名。

用 Node.js 24 或更新版本运行目录脚本。在 [showcaseCatalog.ts](../src/workbench/pages/showcaseCatalog.ts) 维护名称、导入路径、别名和检索词，在 [gallery-examples.mjs](../scripts/gallery-examples.mjs) 绑定代码入口，并在 [ShowcaseExamples.tsx](../src/workbench/pages/ShowcaseExamples.tsx) 接入交互示例。修改后执行以下检查。

```sh
node scripts/check-gallery.mjs --write
node scripts/check-gallery.mjs --compile
node scripts/check-layers.mjs
nsh check
nsh test tests/gallery.test.tsx tests/gallery-coverage.test.tsx
nsh package --target windows --name "Maomi UI Gallery" --id org.maomi.gallery -o output/gallery-win Gallery.tsx
```

目录脚本收集示例的相对依赖与静态资源，用 `?url` 将实际源文件随包带上。编译检查为每组生成独立工程，只声明所需的本地包。覆盖测试对照九包公开入口，发现遗漏时在 CI 失败。Windows 打包需要对应架构的 NSH runtime，交叉打包后的可执行文件仍需在干净的 Windows 机器上实测。

## 连续浏览与宽度切换

在桌面宿主执行 `node bench/gallery/browse.mjs`。每轮按顺序进入编辑器、大屏、终端、网页、播放器、传输、玻璃、主题和弹窗。每步等待目标控件出现，检查上一组已经离开组件树。每轮将 1250 × 860 的窗口缩为 740 × 770 再恢复，确认侧栏折叠且当前组不变。终端输出每轮的 9 个耗时及 NSH 性能行，耗时从驱动按下导航到找到目标控件，含自动化同步等待。

macOS arm64 隐藏 AppKit 窗口、NSH 0.11.1 的一次测量中，27 次操作的中位数是 477 ms，范围 243–2028 ms。进入播放器及随后离开播放器的步骤最慢，约 1.9–2.0 秒。进程内存读数起点 64.9 MB，峰值 151.3 MB，结束 135.1 MB。第二轮与第三轮结束附近分别约 140、136 MB。运行时还有构建和回归任务。该短测检查卸载与交互连续性，无法排除长期内存增长。独立的网页进程及媒体解码器还需分别测量。
