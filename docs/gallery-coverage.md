# Gallery 组件覆盖

由 `node scripts/check-gallery.mjs --write` 从实际目录生成。按公开组件去重，共 208 项。同名控件使用导入别名，多个入口对同一控件的重复导出只计一次。主题设计器和系统对话服务单列在[使用说明](gallery.md)中。

| 包 | 组件数 |
| --- | ---: |
| `maomi-ui` | 135 |
| `maomi-ui-chat` | 13 |
| `maomi-ui-designs` | 21 |
| `maomi-ui-editor` | 4 |
| `maomi-ui-plot` | 27 |
| `maomi-ui-shader` | 5 |
| `maomi-ui-terminal` | 1 |
| `maomi-ui-video` | 1 |
| `maomi-ui-webview` | 1 |

## 展示位置

下表记录代码入口。各宿主的可用范围和独立启动方式见[运行说明](gallery.md)。

| 示例 | 公开导入路径 | 名称 |
| --- | --- | --- |
| [基础与状态](../src/workbench/pages/BasicsExample.tsx) | `maomi-ui` | `View` · `Text` · `Icon` · `Spacer` · `Separator` · `Badge` · `Avatar` · `Checkbox` · `Switch` · `Radio` · `TextField` · `Select` · `Tooltip` · `MotionView as CoreMotionView` |
| [弹窗](../cases/dialog-gallery.tsx) | `maomi-ui` | `Dialog` |
| [文档编辑器](../cases/editor-studio.tsx) | `maomi-ui-editor/rich` | `RichEditor` |
| [业务大屏与工业监控](../cases/plot-studio.tsx) | `maomi-ui-plot` | `PlotMetric` · `TrendPlot` · `SignalPlot` · `PlotNavigator` |
| [专业图表与联动分析](../cases/plot-explorer.tsx) | `maomi-ui-plot` | `ComboPlot` · `GaugePlot` · `BoxPlot` · `CandlestickPlot` · `NetworkPlot` · `RegionMap` |
| [桌面终端](../cases/terminal-studio.tsx) | `maomi-ui-terminal` | `Terminal` |
| [桌面交互与传输](../cases/desktop-studio.tsx) | `maomi-ui-designs/desktop` | `TransferItem` · `AsyncActionButton` · `DesktopGauge` · `DesktopConnectionPanel` |
| [AI 对话与工具](../cases/chat-studio.tsx) | `maomi-ui-chat` | `ChatPanel` · `ChatMessage` · `ChatTimeline` · `ChatComposer` · `MarkdownPart` · `ToolCallCard` · `ApprovalCard` · `ThinkingDots` · `ContextNotice` · `ConversationList` · `VersionPicker` · `AttachmentTray` · `SourceList` |
| [实验 · 调色与轮播](../cases/experimental-gallery.tsx) | `maomi-ui/experimental` | `Carousel` · `CarouselContent` · `CarouselItem` · `CarouselNext` · `CarouselPagination` · `CarouselPaginationItem` · `CarouselPrevious` · `ColorArea` · `ColorEyeDropper` · `ColorField` · `ColorSlider` · `DockArea` |
| [实验 · 调色与轮播](../cases/experimental-gallery.tsx) | `maomi-ui/emoji` | `EmojiPicker` |
| [原生导航与窗口](../cases/native-gallery.tsx) | `maomi-ui/platform` | `NavStack` · `NavPage` · `TitleBar` · `MenuBar` · `WindowHost` · `WindowManagerProvider` · `Scrollbar` · `Window` · `PlatformServicesProvider` |
| [悬浮窗与桌面助手](../cases/floating-studio.tsx) | `maomi-ui/platform` | `FloatingWindow` · `FloatingHandle` |
| [着色器与屏幕转场](../cases/shader-gallery.tsx) | `maomi-ui-shader` | `Shader` · `ShaderEffect` · `ShaderTransition` · `ScreenEffect` · `ScreenTransition` |
| [图元与多维图表](../cases/plot-marks.tsx) | `maomi-ui-plot` | `Arc` · `Area` · `Cell` · `Dot` · `Grid as PlotGrid` · `Line` · `Pie` · `PlotAppearScope` · `PlotLabel` · `RadialGrid` · `RadialLine` · `Rule` · `Sankey` · `Treemap` |
| [网页与离线文档](../cases/webview-studio.tsx) | `maomi-ui-webview` | `WebView` |
| [按钮颜色与变体](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `Button` |
| [表单与选择](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `Form` · `FormField` · `RadioGroup` · `Combobox` · `NumberInput` |
| [文件选择与上传](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `FileUpload` |
| [输入与进度](../cases/controls-input.tsx) | `maomi-ui` | `Toggle` · `ToggleGroup` · `TextArea` · `OtpInput` · `Slider` · `Progress` |
| [日期与时间](../cases/controls-input.tsx) | `maomi-ui` | `TimeField` · `DatePicker` · `Calendar` |
| [导航与反馈](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `Tabs` · `Toolbar` · `Accordion` · `Skeleton` · `EmptyState` |
| [桌面工具与设计套件](../cases/kits.tsx) | `maomi-ui-designs/desktop` | `ToolLauncher` |
| [设计集 · 极光与纸墨](../cases/widgets.tsx) | `maomi-ui-designs` | `DesignProvider` · `LikeButton` · `FavoriteButton` · `CopyButton` · `Loader` · `ProgressRing` · `TypingIndicator` |
| [玻璃控制中心](../cases/glass-studio.tsx) | `maomi-ui-designs/glass` | `GlassProvider` · `GlassPanel` · `GlassFan` · `GlassFrame` |
| [玻璃拟态](../cases/glass.tsx) | `maomi-ui-designs/glass` | `GlassSurface` · `GlassDock` |
| [组件动效与布局](../cases/motion.tsx) | `maomi-ui-designs` | `MotionView` · `MotionSwitch` · `MotionGroup` |
| [页面路由](../cases/router.tsx) | `maomi-ui` | `RouterView` |
| [底部导航](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `BottomNavigation` |
| [链接与预览](../cases/controls-interaction.tsx) | `maomi-ui` | `Link` · `Collapsible` · `HoverCard` · `Overlay` |
| [命令搜索](../cases/controls-interaction.tsx) | `maomi-ui` | `Command` |
| [浮层与窗口](../cases/overlay-window.tsx) | `maomi-ui` | `Popover` · `Menu` · `ContextMenu` · `Sheet` · `Toast` · `ToastStack` · `FeedbackProvider` · `Message` · `Notify` |
| [浮层与窗口](../cases/overlay-window.tsx) | `maomi-ui/platform` | `WindowAdapter` |
| [图片与滚动](../cases/controls-interaction.tsx) | `maomi-ui` | `AvatarGroup` · `Image` · `Scroll` |
| [SVG 矢量图](../cases/controls-interaction.tsx) | `maomi-ui` | `Svg` |
| [视频播放](../cases/video-studio.tsx) | `maomi-ui-video` | `Video` |
| [树与分栏](../cases/data-surfaces.tsx) | `maomi-ui` | `Tree` · `List` · `Table` · `SplitView` · `ResizablePanelGroup` · `ResizablePanel` |
| [订单工作台](../src/workbench/pages/Orders.tsx) | `maomi-ui` | `SearchBox` · `FilterBar` · `DataTable` · `Pagination` · `Inspector` |
| [环境与上下文](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `EnvironmentProvider` · `ThemeProvider` · `I18nProvider` · `PlatformProvider` · `ContextBridge` |
| [文本编辑](../cases/adapter-views.tsx) | `maomi-ui-editor` | `Editor` · `DiffView` |
| [文本编辑](../cases/adapter-views.tsx) | `maomi-ui-editor/view` | `TextView` |
| [数据绘图](../cases/adapter-views.tsx) | `maomi-ui-plot` | `Plot` · `PlotAxis` · `Bar` |
| [平台 · 画布与窗体](../cases/adapter-views.tsx) | `maomi-ui/platform` | `PlatformGate` · `Canvas` · `CustomWindow` · `WindowTitleBar` |
| [实验 · 选色](../cases/adapter-views.tsx) | `maomi-ui/experimental` | `ColorPicker` · `ColorSwatch` |
| [自适应网格与主从视图](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `AdaptiveLayout` · `AspectRatio` · `Center` · `Container` · `Grid` · `GridItem` · `HStack` · `MasterDetail` · `SafeArea` · `Scaffold` · `Stack` · `UniformGrid` · `VStack` · `Wrap` |
| [数据源与单元格编辑](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `DataGrid` |
| [命令与焦点](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `CommandScope` · `UndoProvider` · `FocusScope` · `KeyboardAvoidingView` · `OverlayProvider` |
| [拖放与移动操作](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `DragDropProvider` · `Draggable` · `DropZone` · `ActionSheet` · `BottomSheet` · `PullToRefresh` |
| [模块与后台任务](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `AsyncBoundary` · `ErrorBoundary` · `TaskCenterView` · `ApplicationProvider` · `ServiceProvider` · `DiagnosticsProvider` |
