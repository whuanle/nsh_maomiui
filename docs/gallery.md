# Maomi UI 组件演练

## 启动

Windows 体验包解压到同一目录，双击 `Maomi UI Gallery.exe`，保留旁边的运行时与资源。基础组件和示例源码随应用一起分发。在线文档、远程媒体、模型和设备连接另需相应环境。这里的 Windows 包是便携版，未签名。首次运行建议断网试一次弹窗和代码复制，再联网试网页。

源码工程使用 NSH 0.11.1。在仓库根目录执行任一命令。

```sh
nsh run Gallery.tsx
nsh run App.tsx
```

## 在当前示例上调整主题

独立 Gallery 默认打开「Button 按钮」。将鼠标移到标题栏右侧的「主题设计器」，面板会向下展开。点「松绿」或调好主色后点「主色一键配色」，观察标题栏、侧栏和主色按钮的变化。点击「浅色」和「深色」切换预览。关闭「明暗双套」可以只生成当前模式。示例中单独指定颜色的按钮保留原有配色。

在「风格」页选择 **macOS**，当前配色、密度、控件输入和单独修改都会保留。试试编辑工作空间名称，切换到 Square 再切回来。调整「输入控件」的圆角，观察侧栏搜索框、下拉框和示例输入框。若想同时采用 macOS 配色和尺寸，在「颜色」页的「新建」行选择 macOS。这会建立新的项目基准，可以撤销。

在「颜色」页可以逐个调整或锁定 24 个颜色，检查并修复文字对比度。「组件」页默认跟随当前支持的示例，能为 64 个内置组件和已注册业务组件的不同部位设定固定颜色或关联色板。试试把 Switch 的「轨道」勾选背景关联到主色，再单独给「滑块」调色。

在「主题与动效」里打开「桌面控件配色」，可以在卡片、页面、浮层等六种背景上预览 44 个桌面控件。搜索 `QuantityStepper` 等组件名会将对应示例排在第一位。先操作控件，再切换背景或调整色板，控件会保留当前输入。此页复用[桌面示例](../apps/desktop-studio/Examples.tsx)，供检查全局配色。

移开鼠标即可收起。点击标题栏入口可让面板保持展开，再点一次、按 Esc 或点击面板外部即可关闭。窄窗口用标题栏的彩色色块打开。切换示例后再展开，可以继续调整上次选择的参数，撤销或重做之前的修改。

草稿自动保存在本机，下次启动会恢复。「恢复原始」回到当前基准，「默认」载入 Gallery 的初始主题。「文件」里可以修改主题名称、保存副本和导入导出。详见[主题设计器指南](theme-studio.md)。

## 浏览组件

独立 Gallery 按示例的分类自动生成两级菜单。点击左侧分类可展开或收起子菜单，数字表示该分类下的示例数。顶部可按包筛选，也可以搜索中文、英文菜单名或组件名。选择搜索结果会展开对应分类并高亮当前示例。窗口窄于 930 点时，点击「目录」打开同一侧栏。工作台通过「组件演练」访问这些示例。

基础包及其子入口和图表包的每个公开组件都有独立菜单和示例页。搜索组件时，中文名和英文名指向同一个页面。像 GridItem、CarouselPaginationItem 这样的子组件，示例会保留运行所需的父容器。要看多个组件配合的完整流程，请在工作台「组件演练」的分组选择器中打开「基础与状态」「表单与选择」等综合示例。

| 分类 | 可以动手试的案例 |
| --- | --- |
| 通用 | 在 Icon 中旋转图标，在 ToggleGroup 中切换对齐方式或多选提醒日期 |
| 布局与滚动 | 在 Scroll 中定位第 11 项，在 SplitView 中切换列，在 ResizablePanel 中折叠侧栏 |
| 网格与自适应 | 在 GridItem 中切换首项是否跨两列 |
| 输入与选择 | 在 Checkbox 中切换全选和半选，在 Select 中分组搜索城市，在 TextField 中验证邮箱 |
| 展示与反馈 | 在 Badge 中观察未读数超过上限，在 Skeleton 中切换加载状态，在 Pagination 中更改每页条数 |
| 轮播 | 在 Carousel 中循环翻页，在 CarouselPaginationItem 中选择页码并观察选中样式 |
| 窗口管理 | 在支持原生窗口的桌面端用 WindowManagerProvider 新建便笺，再关闭便笺，观察窗口数量 |

点击示例下方的「查看代码」，在原位展开该示例的代码。代码包含所选示例用到的导入、状态、事件处理和辅助函数。点击「收起代码」关闭，或直接查看另一个示例。

组件和样式通过文件标签切换。每个 TSX 文件旁边是配套的 CSS，只列出当前案例用到的规则。点击「复制 CSS」可取得样式源文件。在原生 NSH 工程中，点击「复制 NSH 样式」，将生成的样式按提示保存为同目录下的 `*.css.ts`。离线也能查看和复制。

在「Button 按钮」的「颜色与变体」案例中，「查看代码」展示整个按钮矩阵的实现。点击某个按钮，再点「复制所选按钮」，可单独复制所选颜色和变体的 JSX。

「打开文档」使用系统默认浏览器访问[Maomi UI 文档站](https://docs.whuanle.cn/zh/nsh__maomiui/)，根据 Gallery 语言打开对应组件或专题的中文或英文页面。中文的玻璃和设计集示例链接到 GitHub 上的专门指南。文档需要联网。打开文档时，Gallery 保留当前示例和输入内容。

在独立 Gallery 的标题栏可以切换主题、密度、语言和「减少动效」。窗口较窄时，点击「显示设置」或齿轮图标即可查看这四项设置。「减少动效」开关显示应用偏好。旁边出现「系统已开启」时，即使关闭应用开关，Gallery 也会遵循系统设置，继续减少动效。

## 逐个查看图表组件

在左侧「全部包」中选择 `maomi-ui-plot`，可浏览 52 个组件页、218 个独立示例和 4 个综合案例。按用途找图可查看[选图与交互指南](plot-gallery.md)。可搜索「桑基图」或 `Sankey` 找到组件。搜索「框选放大」「三集合」「站点聚合」或英文示例标题，在「图表示例」里直接打开对应案例，点「显示全部」回到该组件的所有示例。点图下方的「查看代码」，在同名的 TSX 和 CSS 标签间切换。示例代码包含数据和交互逻辑，图元示例还包含所需的绘图容器。「打开文档」进入共用的 Plot 指南。

| 分类 | 可以动手试的案例 |
| --- | --- |
| 图表组件（14 页） | 在 [PlotEditor](../cases/gallery/PlotEditor.tsx) 中编辑数据并生成 TSX，用 [TimeSeriesPlot](../cases/gallery/TimeSeriesPlot.tsx) 定位百万点中的峰值，在 [NetworkPlot](../cases/gallery/NetworkPlot.tsx) 中追溯上下游 |
| 分布与比较（6 页） | 调整 [HistogramPlot](../cases/gallery/HistogramPlot.tsx) 分箱，用 [WaterfallPlot](../cases/gallery/WaterfallPlot.tsx) 核对库存增减 |
| 占比与层级（7 页） | 切换 [RosePlot](../cases/gallery/RosePlot.tsx) 的面积和半径编码，在 [SunburstPlot](../cases/gallery/SunburstPlot.tsx) 中下钻部门 |
| 关系与地图（8 页） | 折叠 [MindMapPlot](../cases/gallery/MindMapPlot.tsx) 分支，按流量查看 [FlowDirectionPlot](../cases/gallery/FlowDirectionPlot.tsx)，缩放 [DotMap](../cases/gallery/DotMap.tsx) |
| 绘图与图元（17 页） | 在 [Pie](../cases/gallery/Pie.tsx) 中切换饼图和环形图，在 [PlotAppearScope](../cases/gallery/PlotAppearScope.tsx) 中隐藏、恢复图表或重播动效 |
| 图表与监控（4 个综合案例） | 打开数据绘图、图元与多维图表、专业图表与联动分析、业务大屏与工业监控，查看多个组件如何配合 |

图表网格在目录中叫 `PlotGrid`，示例使用 `import { Grid as PlotGrid } from "maomi-ui-plot"`。搜索 `Grid` 也会找到基础包的布局网格。

## 从弹窗到独立工程

1. 在侧栏搜索框输入「弹窗」、Dialog 或 modal，点击 Dialog。也可以展开「导航与交互」并点击「Dialog 弹窗」。切换语言、密度和主题时，当前分组仍保留。
2. 打开弹窗，分别试确认、取消和 Esc。切换液态玻璃，再打开一次。侧栏标题旁的「•••」可打开「样式调试」或「重置示例」。窄窗中，该菜单在「目录」同一行。离开有改动的文档前，先决定如何处理草稿。
3. 点击弹窗示例下方的「查看代码」，再点击「复制代码」，将内容保存为 `cases/dialog-gallery.tsx`。切换到 `dialog-gallery.css` 标签，点击「复制 NSH 样式」，保存为 `cases/dialog-gallery.css.ts`。多文件示例需要保留相对导入关系，按提示准备位图等资源。
4. 在已有的 NSH 工程里，可从 `cases/dialog-gallery.tsx` 导入 `DialogGallery`，在窗口内挂载 `<DialogGallery />`。依赖和主题配置见[本地源码包说明](packaging.md)。
5. 如需完整独立工程，首次使用时在仓库根目录执行 `npm ci --prefix scripts/gallery --ignore-scripts`，再运行 `node bench/gallery/replay.mjs dialogDemo`。脚本使用隔离剪贴板复制示例源码，补齐启动入口和工程配置，执行[编译和交互验证](gallery-replay.md)。在输出目录的 `dialogDemo` 子目录中运行 `nsh run App.tsx` 即可打开示例。

## 选择示例和宿主

| 搜索词 | Gallery 内可操作的内容 | 宿主与独立入口 |
| --- | --- | --- |
| Dialog、GlassDock、玻璃控制中心 | 弹窗、拖动、壁纸、更多菜单中的悬浮工具栏、四种套件作用域 | [玻璃](glass.md)说明原生材质、Shader、Web 回退和窗口限制 |
| 主题设计器 | 预设、组件覆盖、渐变、动效、完整导出和差异合并 | 用 `nsh run apps/theme-studio` [单独启动设计器](theme-studio.md) |
| FloatingWindow、FloatingHandle | 在窗口内移动悬浮面板，试用拖动手柄 | [独立示例](floating-window.md)启用托盘和穿透。Web 仅页内体验 |
| ChatPanel | 离线工具审批、回滚、图表与对话 | [本机模型演示](../examples/ai-assistant/README.md)需支持 Apple Foundation Models 的 Mac |
| 文档编辑器、RichEditor、EditorToolbar | 源码、Markdown、查找替换、图文、[工具栏](editor-toolbar.md)与审阅 | [独立编辑器](editor-studio.md)在桌面端使用系统文件框 |
| Plot、PlotGrid | 切换加载和空数据状态、调整网格密度与查看阈值线 | [图表与压测](plot-studio.md)使用本地数据 |
| Video、VideoTimeline、Danmaku | 选择文件、输入直链、拖动定位与显示弹幕 | [音视频](video-studio.md)按宿主解码能力播放，额外转码使用 `node examples/video/launch.mjs --fixtures` |
| WebView | 内置文档和在线浏览，支持的桌面端可双向通信 | [网页示例](webview-studio.md)需要宿主网页引擎。Windows 检查 WebView2 |
| BrowserTabs、BrowserAddressBar、BrowserViewport | 搜索「多标签浏览器」，输入网址后新建标签，再切回原网页 | [完整浏览器应用](../apps/webview-studio)另外演示必应搜索、收藏栏和会话历史 |
| Terminal | 日志、搜索与分屏 | [真实 Shell](terminal-studio.md)在独立工程用 `node examples/terminal/launch.mjs` 启动，需 Rust 与本机终端 |
| TransferItem、DesktopGauge | 本地分块传输、取消、失败恢复、草稿与动效 | [桌面微交互](desktop-studio.md)区分真实任务和演示读数 |
| NavStack、ColorPicker、EmojiPicker、Carousel、Shader | 页面导航、调色、表情、轮播和着色器 | [平台说明](gallery-samples.md)涵盖系统菜单、取色、画布回退 |

终端进程、FFmpeg 转码、外部模型与桌面覆盖分别在独立示例中接入。Gallery 的清单不授予任意命令执行权限。切换页面时只挂载当前分组，独立启动器的进程由相应示例自行管理。

## 独立组件与综合场景

| 在 Gallery 中搜索 | 单个组件的操作 | 工作台「组件演练」中的相关分组 |
| --- | --- | --- |
| UndoProvider | 点击「+1」再撤销、重做，观察计数 | 「命令与焦点」包含清空草稿、快捷键和输入焦点处理 |
| DropZone | 分别拖入 CSV 和图片，查看哪些类型可以放入 | 「拖放与移动操作」支持拖动订单、操作面板和下拉刷新 |
| TaskCenterView | 连续点「模拟导出」查看排队、进度和取消。示例不写入文件 | 「模块与后台任务」同时演示服务注入和耗时记录 |

## 维护目录与打包

[组件清单](gallery-coverage.md)按包和公开入口列出所有 JSX 组件。基础包和图表包的组件逐个对照菜单和案例检查。主题设计器是应用工具，系统对话框是平台服务，两者单列。PlotGrid 和 CoreMotionView 是区分同名导出的展示别名。

在 [showcaseCatalog.ts](../src/workbench/pages/showcaseCatalog.ts) 的 `basicPages` 或 `plotPages` 中填写组件名、中文名和分类。基础组件还可指定子入口，图表组件统一使用 `maomi-ui-plot`。在 [cases/gallery](../cases/gallery/) 下创建同名 TSX 和 CSS，参考 [GridItem.tsx](../cases/gallery/GridItem.tsx) 或 [PlotGrid.tsx](../cases/gallery/PlotGrid.tsx)。目录脚本会生成示例导出文件和源码索引。文档路径与组件名不同时，在 [galleryDocs.ts](../src/workbench/pages/galleryDocs.ts) 中配置对应指南。

同一个组件有多个案例时，在每段 JSX 前放置 `{/* @demo */}`，在段末调用 `{props.footer?.("Slider")}`，每段使用独立标识。脚本从这段 JSX 引用的符号追踪所需的声明和本地依赖。可选回调让独立工程也能直接挂载示例。已有的独立工程和工作台综合示例在 [gallery-examples.mjs](../scripts/gallery-examples.mjs) 绑定代码入口，在 [ShowcaseExamples.tsx](../src/workbench/pages/ShowcaseExamples.tsx) 接入交互示例。

用 Node.js 24 或更新版本运行目录脚本。首次执行目录检查时，用下面的 npm 命令安装 TypeScript 和 PostCSS。运行 Gallery 无需安装这两个开发工具。

### 编写示例样式

把布局、排版和颜色放到与组件同名的 CSS 文件中，例如 [BasicsExample.css](../src/workbench/pages/BasicsExample.css)。当前 NSH 构建器无法直接导入 CSS。[目录脚本](../scripts/check-gallery.mjs)会把 `*.css` 转换成同目录的 `*.css.ts`。只编辑 CSS，重新生成后将两个文件和索引一同提交。

```css
.identity { flex-direction: row; align-items: center; gap: 8px; }

.body {
  font-size: var(--type-body-font-size);
  line-height: var(--type-body-line-height);
  color: var(--theme-text);
}
```

```tsx
import * as css from "./BasicsExample.css.ts";

<View style={css.identity}>
  <Text style={css.body(theme)}>Alex Lee</Text>
</View>
```

[转换脚本](../scripts/gallery/styles.mjs)支持单个类选择器。类名用小写短横线，导入时转为小驼峰。每条规则生成一个独立的样式对象，`px` 对应原生布局数值。使用 `var(--theme-text)`、`var(--metric-panel)` 等值时传入 `useTheme()` 返回的 `theme`。引用 `var(--foreground)` 等 NSH 令牌时调用无参样式函数，切换主题时会重新读取令牌。仅含一条 `@apply` 的规则会生成供 `class` 使用的 NSH 工具类字符串。随数据、窗口尺寸或动效变化的值可在 TSX 里合并。

修改示例或 CSS 后重新生成并检查。

```sh
npm ci --prefix scripts/gallery --ignore-scripts
node scripts/check-gallery.mjs --write
node scripts/check-gallery.mjs --compile
node scripts/check-layers.mjs
nsh check
nsh test tests/gallery.test.tsx tests/gallery-theme.test.tsx tests/gallery-coverage.test.tsx tests/gallery-pages.test.tsx tests/gallery-basics.test.tsx tests/gallery-plots.test.tsx
nsh package --target windows --name "Maomi UI Gallery" --id org.maomi.gallery -o output/gallery-win Gallery.tsx
```

目录脚本收集示例的相对依赖与静态资源，用 `?url` 将实际源文件随包带上，按索引提取各个案例的代码。编译检查将每个案例的文件标签单独放在一个目录中进行类型检查，并为每组生成带启动入口的独立工程。覆盖测试对照九包公开入口，发现遗漏时在 CI 失败。Windows 打包需要对应架构的 NSH runtime，交叉打包后的可执行文件仍需在干净的 Windows 机器上实测。

## 连续浏览与宽度切换

在桌面宿主执行 `node bench/gallery/browse.mjs`。每轮依次进入编辑器、大屏、终端、网页、播放器、传输、玻璃和弹窗。每步等待目标控件出现，检查上一组已经离开组件树。最后悬停标题栏的主题设计器，检查弹窗示例仍在原位。每轮将 1250 × 860 的窗口缩为 740 × 770 再恢复，确认侧栏折叠且当前组不变。终端输出每轮的 9 个耗时及 NSH 性能行，耗时从点击导航或悬停入口到找到目标控件，含自动化同步等待。

macOS arm64 隐藏 AppKit 窗口、NSH 0.11.1 的一次测量中，27 次操作的中位数是 477 ms，范围 243–2028 ms。进入播放器及随后离开播放器的步骤最慢，约 1.9–2.0 秒。进程内存读数起点 64.9 MB，峰值 151.3 MB，结束 135.1 MB。第二轮与第三轮结束附近分别约 140、136 MB。运行时还有构建和回归任务。该短测检查卸载与交互连续性，无法排除长期内存增长。独立的网页进程及媒体解码器还需分别测量。
