# Maomi UI 组件演练

## 启动

Windows 体验包解压到同一目录，双击 `Maomi UI Gallery.exe`，保留旁边的运行时与资源。基础组件和示例源码随应用一起分发。在线文档、远程媒体、模型和设备连接另需相应环境。这里的 Windows 包是便携版，未签名。首次运行建议断网试一次弹窗和代码复制，再联网试网页。

源码工程使用 NSH 0.11.1。在仓库根目录执行任一命令。

```sh
nsh run Gallery.tsx
nsh run App.tsx
```

独立 Gallery 按示例的分类自动生成两级菜单。点击左侧分类可展开或收起子菜单，数字表示该分类下的示例数。顶部可按包筛选，也可以搜索中文、英文菜单名或组件名。选择搜索结果会展开对应分类并高亮当前示例。窗口窄于 930 点时，点击「目录」打开同一侧栏。工作台通过「组件演练」访问这些示例。

每个示例下方提供「查看代码」和「打开文档」。「查看代码」在右侧打开示例所在的完整源文件，包含状态、事件处理和依赖导入。多个案例共用文件时，编辑器会定位到当前案例，行号旁的蓝线标出对应代码。滚动后可点击文件路径旁的行号范围回到该段。顶部标签只列出示例源码及其导入的本地文件，离线也能复制。按 Esc 或点击右上角关闭。

在「按钮颜色与变体」中，「查看代码」展示整个按钮矩阵的实现。点击某个按钮，再点「复制所选按钮」，可单独复制所选颜色和变体的 JSX。

「打开文档」使用系统默认浏览器访问[Maomi UI 文档站](https://docs.whuanle.cn/zh/nsh__maomiui/)，根据 Gallery 语言打开对应组件或专题的中文或英文页面。中文的玻璃和设计集示例链接到 GitHub 上的专门指南。文档需要联网。打开文档时，Gallery 保留当前示例和输入内容。

在独立 Gallery 的标题栏可以切换主题、密度、语言和「减少动效」。窗口较窄时，点击「显示设置」或齿轮图标即可查看这四项设置。「减少动效」开关显示应用偏好。旁边出现「系统已开启」时，即使关闭应用开关，Gallery 也会遵循系统设置，继续减少动效。

## 从弹窗到独立工程

1. 在侧栏搜索框输入「弹窗」、Dialog 或 modal，点击 Dialog。也可以展开「导航与交互」并点击「弹窗」。切换语言、密度和主题时，当前分组仍保留。
2. 打开弹窗，分别试确认、取消和 Esc。切换液态玻璃，再打开一次。侧栏标题旁的「•••」可打开「样式调试」或「重置示例」。窄窗中，该菜单在「目录」同一行。离开有改动的文档前，先决定如何处理草稿。
3. 点击弹窗示例下方的「查看代码」，点击「复制文件」，按标签下方的路径保存 `cases/dialog-gallery.tsx`。多文件示例可依次切换标签，按提示准备位图等资源。
4. 在已有的 NSH 工程里，可从该文件导入 `DialogGallery`，在窗口内挂载 `<DialogGallery />`。依赖和主题配置见[本地源码包说明](packaging.md)。
5. 如需完整独立工程，在仓库根目录运行 `node bench/gallery/replay.mjs dialogDemo`。脚本使用隔离剪贴板复制示例源码，补齐启动入口和工程配置，执行[编译和交互验证](gallery-replay.md)。在输出目录的 `dialogDemo` 子目录中运行 `nsh run App.tsx` 即可打开示例。

## 选择示例和宿主

| 搜索词 | Gallery 内可操作的内容 | 宿主与独立入口 |
| --- | --- | --- |
| Dialog、GlassDock、玻璃控制中心 | 弹窗、拖动、壁纸、更多菜单中的悬浮工具栏、四种套件作用域 | [玻璃](glass.md)说明原生材质、Shader、Web 回退和窗口限制 |
| 主题设计器 | 预设、组件覆盖、渐变、动效、完整导出和差异合并 | 用 `nsh run apps/theme-studio` [单独启动设计器](theme-studio.md) |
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

## 命令与焦点

在输入框中编辑草稿，点击「清空」并确认，再用「撤销」和「重做」切换两次。手动输入新内容会清空这段操作历史。

`CommandScope` 在示例获得焦点时启用命令。`UndoProvider` 提供历史记录，`useUndoManager` 通过 `execute` 和 `undo` 分别保存清空和恢复的动作。快捷键使用 `when: "notEditing"`，编辑文本时由输入框处理撤销。

## 拖放与移动操作

将首个订单拖到「队尾」，或从「更多操作」打开操作面板完成相同操作。使用「恢复顺序」重置列表。

`DragDropProvider` 让 `Draggable` 和 `DropZone` 共享拖放状态。拖动项的 `type` 与目标的 `accept` 都设为 `order`。`DropZone.onDrop` 和 `ActionSheet.onSelect` 调用同一个移动函数，`PullToRefresh.onRefresh` 恢复初始顺序。

## 模块与后台任务

点「模拟导出」观察进度，再点一次查看排队状态。任务结束后，示例会显示最近一次耗时。该示例只模拟进度，不写入磁盘。

`ApplicationProvider` 提供报表模块，`ServiceProvider` 注入报表名。`useTaskCenter({ concurrency: 1 })` 让任务逐个执行，任务回调检查取消信号并调用 `reportProgress`。`TaskCenterView` 读取队列状态，`DiagnosticsProvider` 记录导出耗时。

## 维护目录与打包

[组件清单](gallery-coverage.md)按包和公开入口列出 208 个不重复的 JSX 组件。包含实验组件和子组件，复合组件共享可操作的示例。主题设计器是应用工具，系统对话框是平台服务，均单列。PlotGrid 和 CoreMotionView 为消除同名冲突使用的展示别名。

用 Node.js 24 或更新版本运行目录脚本。在 [showcaseCatalog.ts](../src/workbench/pages/showcaseCatalog.ts) 维护名称、导入路径、别名和检索词，在 [gallery-examples.mjs](../scripts/gallery-examples.mjs) 绑定代码入口，在 [galleryDocs.ts](../src/workbench/pages/galleryDocs.ts) 配置示例对应的文档链接，并在 [ShowcaseExamples.tsx](../src/workbench/pages/ShowcaseExamples.tsx) 接入交互示例。单个案例自动在末尾显示操作。多个案例共用页面时，在各段 JSX 前放置 `{/* @demo */}`，在段末调用 `{props.footer?.("Slider")}`。要从状态或辅助函数开始定位，可在对应声明前放置 `/* @demo */`。这些标记只控制定位和行号标注，文件正文保持原样。可选回调让独立工程也能直接挂载示例。修改示例后执行以下检查。

```sh
node scripts/check-gallery.mjs --write
node scripts/check-gallery.mjs --compile
node scripts/check-layers.mjs
nsh check
nsh test tests/gallery.test.tsx tests/gallery-coverage.test.tsx
nsh package --target windows --name "Maomi UI Gallery" --id org.maomi.gallery -o output/gallery-win Gallery.tsx
```

目录脚本收集示例的相对依赖与静态资源，用 `?url` 将实际源文件随包带上。编译检查另外为每组生成独立工程，补齐启动入口与启动时使用的依赖。覆盖测试对照九包公开入口，发现遗漏时在 CI 失败。Windows 打包需要对应架构的 NSH runtime，交叉打包后的可执行文件仍需在干净的 Windows 机器上实测。

## 连续浏览与宽度切换

在桌面宿主执行 `node bench/gallery/browse.mjs`。每轮按顺序进入编辑器、大屏、终端、网页、播放器、传输、玻璃、主题和弹窗。每步等待目标控件出现，检查上一组已经离开组件树。每轮将 1250 × 860 的窗口缩为 740 × 770 再恢复，确认侧栏折叠且当前组不变。终端输出每轮的 9 个耗时及 NSH 性能行，耗时从驱动按下导航到找到目标控件，含自动化同步等待。

macOS arm64 隐藏 AppKit 窗口、NSH 0.11.1 的一次测量中，27 次操作的中位数是 477 ms，范围 243–2028 ms。进入播放器及随后离开播放器的步骤最慢，约 1.9–2.0 秒。进程内存读数起点 64.9 MB，峰值 151.3 MB，结束 135.1 MB。第二轮与第三轮结束附近分别约 140、136 MB。运行时还有构建和回归任务。该短测检查卸载与交互连续性，无法排除长期内存增长。独立的网页进程及媒体解码器还需分别测量。
