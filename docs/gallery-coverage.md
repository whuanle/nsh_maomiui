# Gallery 组件覆盖

由 `node scripts/check-gallery.mjs --write` 从实际目录生成。按公开组件去重，共 297 项。同名控件使用导入别名，多个入口对同一控件的重复导出只计一次。主题设计器和系统对话服务单列在[使用说明](gallery.md)中。

`maomi-ui` 的 135 个组件各有独立的菜单项和示例页面，共 168 个案例。

`maomi-ui-plot` 的 52 个组件各有独立的菜单项和示例页面，共 218 个案例。

「图表与监控」保留以下综合示例，组件数按独立页面统计。

[业务大屏与工业监控](../cases/plot-studio.tsx) · [专业图表与联动分析](../cases/plot-explorer.tsx) · [图元与多维图表](../cases/plot-marks.tsx) · [数据绘图](../cases/adapter-views.tsx)

| 包 | 组件数 |
| --- | ---: |
| `maomi-ui` | 135 |
| `maomi-ui-chat` | 13 |
| `maomi-ui-designs` | 79 |
| `maomi-ui-editor` | 5 |
| `maomi-ui-plot` | 52 |
| `maomi-ui-shader` | 5 |
| `maomi-ui-terminal` | 1 |
| `maomi-ui-video` | 3 |
| `maomi-ui-webview` | 4 |

## 展示位置

下表记录代码入口。各宿主的可用范围和独立启动方式见[运行说明](gallery.md)。

| 示例 | 公开导入路径 | 名称 |
| --- | --- | --- |
| [Button 按钮](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `Button` |
| [Icon 图标](../cases/gallery/Icon.tsx) | `maomi-ui` | `Icon` |
| [Text 文本](../cases/gallery/Text.tsx) | `maomi-ui` | `Text` |
| [Link 链接](../cases/gallery/Link.tsx) | `maomi-ui` | `Link` |
| [Toggle 切换按钮](../cases/gallery/Toggle.tsx) | `maomi-ui` | `Toggle` |
| [ToggleGroup 切换按钮组](../cases/gallery/ToggleGroup.tsx) | `maomi-ui` | `ToggleGroup` |
| [View 布局容器](../cases/gallery/View.tsx) | `maomi-ui` | `View` |
| [Spacer 弹性间距](../cases/gallery/Spacer.tsx) | `maomi-ui` | `Spacer` |
| [Separator 分隔线](../cases/gallery/Separator.tsx) | `maomi-ui` | `Separator` |
| [Scroll 滚动容器](../cases/gallery/Scroll.tsx) | `maomi-ui` | `Scroll` |
| [SplitView 分栏视图](../cases/gallery/SplitView.tsx) | `maomi-ui` | `SplitView` |
| [ResizablePanelGroup 面板组](../cases/gallery/ResizablePanelGroup.tsx) | `maomi-ui` | `ResizablePanelGroup` |
| [ResizablePanel 可调面板](../cases/gallery/ResizablePanel.tsx) | `maomi-ui` | `ResizablePanel` |
| [TextField 文本框](../cases/gallery/TextField.tsx) | `maomi-ui` | `TextField` |
| [SearchBox 搜索框](../cases/gallery/SearchBox.tsx) | `maomi-ui` | `SearchBox` |
| [NumberInput 数字输入框](../cases/gallery/NumberInput.tsx) | `maomi-ui` | `NumberInput` |
| [Select 选择器](../cases/gallery/Select.tsx) | `maomi-ui` | `Select` |
| [Checkbox 复选框](../cases/gallery/Checkbox.tsx) | `maomi-ui` | `Checkbox` |
| [Radio 单选按钮](../cases/gallery/Radio.tsx) | `maomi-ui` | `Radio` |
| [RadioGroup 单选按钮组](../cases/gallery/RadioGroup.tsx) | `maomi-ui` | `RadioGroup` |
| [Switch 开关](../cases/gallery/Switch.tsx) | `maomi-ui` | `Switch` |
| [Badge 徽标](../cases/gallery/Badge.tsx) | `maomi-ui` | `Badge` |
| [Avatar 头像](../cases/gallery/Avatar.tsx) | `maomi-ui` | `Avatar` |
| [AvatarGroup 头像组](../cases/gallery/AvatarGroup.tsx) | `maomi-ui` | `AvatarGroup` |
| [Progress 进度条](../cases/gallery/Progress.tsx) | `maomi-ui` | `Progress` |
| [Skeleton 骨架屏](../cases/gallery/Skeleton.tsx) | `maomi-ui` | `Skeleton` |
| [EmptyState 空状态](../cases/gallery/EmptyState.tsx) | `maomi-ui` | `EmptyState` |
| [Tooltip 文字提示](../cases/gallery/Tooltip.tsx) | `maomi-ui` | `Tooltip` |
| [Pagination 分页](../cases/gallery/Pagination.tsx) | `maomi-ui` | `Pagination` |
| [TextArea 多行文本框](../cases/gallery/TextArea.tsx) | `maomi-ui` | `TextArea` |
| [OtpInput 验证码输入](../cases/gallery/OtpInput.tsx) | `maomi-ui` | `OtpInput` |
| [Slider 滑块](../cases/gallery/Slider.tsx) | `maomi-ui` | `Slider` |
| [Combobox 组合框](../cases/gallery/Combobox.tsx) | `maomi-ui` | `Combobox` |
| [Form 表单](../cases/gallery/Form.tsx) | `maomi-ui` | `Form` |
| [FormField 表单字段](../cases/gallery/FormField.tsx) | `maomi-ui` | `FormField` |
| [TimeField 时间输入](../cases/gallery/TimeField.tsx) | `maomi-ui` | `TimeField` |
| [DatePicker 日期选择器](../cases/gallery/DatePicker.tsx) | `maomi-ui` | `DatePicker` |
| [Calendar 日历](../cases/gallery/Calendar.tsx) | `maomi-ui` | `Calendar` |
| [Stack 堆叠布局](../cases/gallery/Stack.tsx) | `maomi-ui` | `Stack` |
| [HStack 水平堆叠](../cases/gallery/HStack.tsx) | `maomi-ui` | `HStack` |
| [VStack 垂直堆叠](../cases/gallery/VStack.tsx) | `maomi-ui` | `VStack` |
| [Wrap 自动换行](../cases/gallery/Wrap.tsx) | `maomi-ui` | `Wrap` |
| [Center 居中布局](../cases/gallery/Center.tsx) | `maomi-ui` | `Center` |
| [Grid 网格](../cases/gallery/Grid.tsx) | `maomi-ui` | `Grid` |
| [UniformGrid 均分网格](../cases/gallery/UniformGrid.tsx) | `maomi-ui` | `UniformGrid` |
| [GridItem 网格项](../cases/gallery/GridItem.tsx) | `maomi-ui` | `GridItem` |
| [AspectRatio 宽高比](../cases/gallery/AspectRatio.tsx) | `maomi-ui` | `AspectRatio` |
| [Container 限宽容器](../cases/gallery/Container.tsx) | `maomi-ui` | `Container` |
| [SafeArea 安全区域](../cases/gallery/SafeArea.tsx) | `maomi-ui` | `SafeArea` |
| [AdaptiveLayout 自适应布局](../cases/gallery/AdaptiveLayout.tsx) | `maomi-ui` | `AdaptiveLayout` |
| [MasterDetail 主从视图](../cases/gallery/MasterDetail.tsx) | `maomi-ui` | `MasterDetail` |
| [Scaffold 页面框架](../cases/gallery/Scaffold.tsx) | `maomi-ui` | `Scaffold` |
| [Tabs 标签页](../cases/gallery/Tabs.tsx) | `maomi-ui` | `Tabs` |
| [Toolbar 工具栏](../cases/gallery/Toolbar.tsx) | `maomi-ui` | `Toolbar` |
| [Accordion 折叠面板](../cases/gallery/Accordion.tsx) | `maomi-ui` | `Accordion` |
| [Collapsible 折叠内容](../cases/gallery/Collapsible.tsx) | `maomi-ui` | `Collapsible` |
| [HoverCard 悬停卡片](../cases/gallery/HoverCard.tsx) | `maomi-ui` | `HoverCard` |
| [Overlay 浮层](../cases/gallery/Overlay.tsx) | `maomi-ui` | `Overlay` |
| [Popover 气泡卡片](../cases/gallery/Popover.tsx) | `maomi-ui` | `Popover` |
| [Menu 菜单](../cases/gallery/Menu.tsx) | `maomi-ui` | `Menu` |
| [ContextMenu 上下文菜单](../cases/gallery/ContextMenu.tsx) | `maomi-ui` | `ContextMenu` |
| [Sheet 抽屉面板](../cases/gallery/Sheet.tsx) | `maomi-ui` | `Sheet` |
| [BottomSheet 底部面板](../cases/gallery/BottomSheet.tsx) | `maomi-ui` | `BottomSheet` |
| [ActionSheet 操作面板](../cases/gallery/ActionSheet.tsx) | `maomi-ui` | `ActionSheet` |
| [Tree 树形控件](../cases/gallery/Tree.tsx) | `maomi-ui` | `Tree` |
| [List 列表](../cases/gallery/List.tsx) | `maomi-ui` | `List` |
| [Table 表格](../cases/gallery/Table.tsx) | `maomi-ui` | `Table` |
| [DataTable 数据表格](../cases/gallery/DataTable.tsx) | `maomi-ui` | `DataTable` |
| [FilterBar 筛选栏](../cases/gallery/FilterBar.tsx) | `maomi-ui` | `FilterBar` |
| [Inspector 检查器](../cases/gallery/Inspector.tsx) | `maomi-ui` | `Inspector` |
| [Toast 轻提示](../cases/gallery/Toast.tsx) | `maomi-ui` | `Toast` |
| [ToastStack 提示堆栈](../cases/gallery/ToastStack.tsx) | `maomi-ui` | `ToastStack` |
| [Message 消息提示](../cases/gallery/Message.tsx) | `maomi-ui` | `Message` |
| [Notify 通知](../cases/gallery/Notify.tsx) | `maomi-ui` | `Notify` |
| [FeedbackProvider 反馈提供器](../cases/gallery/FeedbackProvider.tsx) | `maomi-ui` | `FeedbackProvider` |
| [Image 图片](../cases/gallery/Image.tsx) | `maomi-ui` | `Image` |
| [CoreMotionView 基础动效](../cases/gallery/CoreMotionView.tsx) | `maomi-ui` | `MotionView as CoreMotionView` |
| [I18nProvider 国际化提供器](../cases/gallery/I18nProvider.tsx) | `maomi-ui` | `I18nProvider` |
| [ThemeProvider 主题提供器](../cases/gallery/ThemeProvider.tsx) | `maomi-ui` | `ThemeProvider` |
| [PlatformProvider 平台提供器](../cases/gallery/PlatformProvider.tsx) | `maomi-ui` | `PlatformProvider` |
| [EnvironmentProvider 环境提供器](../cases/gallery/EnvironmentProvider.tsx) | `maomi-ui` | `EnvironmentProvider` |
| [ContextBridge 上下文桥接](../cases/gallery/ContextBridge.tsx) | `maomi-ui` | `ContextBridge` |
| [CommandScope 命令作用域](../cases/gallery/CommandScope.tsx) | `maomi-ui` | `CommandScope` |
| [UndoProvider 撤销与重做](../cases/gallery/UndoProvider.tsx) | `maomi-ui` | `UndoProvider` |
| [FocusScope 焦点作用域](../cases/gallery/FocusScope.tsx) | `maomi-ui` | `FocusScope` |
| [KeyboardAvoidingView 键盘避让](../cases/gallery/KeyboardAvoidingView.tsx) | `maomi-ui` | `KeyboardAvoidingView` |
| [OverlayProvider 浮层提供器](../cases/gallery/OverlayProvider.tsx) | `maomi-ui` | `OverlayProvider` |
| [AsyncBoundary 异步边界](../cases/gallery/AsyncBoundary.tsx) | `maomi-ui` | `AsyncBoundary` |
| [ErrorBoundary 错误边界](../cases/gallery/ErrorBoundary.tsx) | `maomi-ui` | `ErrorBoundary` |
| [TaskCenterView 任务中心](../cases/gallery/TaskCenterView.tsx) | `maomi-ui` | `TaskCenterView` |
| [ApplicationProvider 应用提供器](../cases/gallery/ApplicationProvider.tsx) | `maomi-ui` | `ApplicationProvider` |
| [ServiceProvider 服务提供器](../cases/gallery/ServiceProvider.tsx) | `maomi-ui` | `ServiceProvider` |
| [DiagnosticsProvider 诊断提供器](../cases/gallery/DiagnosticsProvider.tsx) | `maomi-ui` | `DiagnosticsProvider` |
| [DragDropProvider 拖放提供器](../cases/gallery/DragDropProvider.tsx) | `maomi-ui` | `DragDropProvider` |
| [Draggable 可拖动元素](../cases/gallery/Draggable.tsx) | `maomi-ui` | `Draggable` |
| [DropZone 放置区域](../cases/gallery/DropZone.tsx) | `maomi-ui` | `DropZone` |
| [PullToRefresh 下拉刷新](../cases/gallery/PullToRefresh.tsx) | `maomi-ui` | `PullToRefresh` |
| [Carousel 轮播](../cases/gallery/Carousel.tsx) | `maomi-ui/experimental` | `Carousel` |
| [CarouselContent 轮播内容](../cases/gallery/CarouselContent.tsx) | `maomi-ui/experimental` | `CarouselContent` |
| [CarouselItem 轮播项](../cases/gallery/CarouselItem.tsx) | `maomi-ui/experimental` | `CarouselItem` |
| [CarouselNext 下一张](../cases/gallery/CarouselNext.tsx) | `maomi-ui/experimental` | `CarouselNext` |
| [CarouselPrevious 上一张](../cases/gallery/CarouselPrevious.tsx) | `maomi-ui/experimental` | `CarouselPrevious` |
| [CarouselPagination 轮播分页](../cases/gallery/CarouselPagination.tsx) | `maomi-ui/experimental` | `CarouselPagination` |
| [CarouselPaginationItem 轮播页码](../cases/gallery/CarouselPaginationItem.tsx) | `maomi-ui/experimental` | `CarouselPaginationItem` |
| [ColorPicker 颜色选择器](../cases/gallery/ColorPicker.tsx) | `maomi-ui/experimental` | `ColorPicker` |
| [ColorField 颜色输入框](../cases/gallery/ColorField.tsx) | `maomi-ui/experimental` | `ColorField` |
| [ColorSlider 颜色滑块](../cases/gallery/ColorSlider.tsx) | `maomi-ui/experimental` | `ColorSlider` |
| [ColorArea 颜色区域](../cases/gallery/ColorArea.tsx) | `maomi-ui/experimental` | `ColorArea` |
| [ColorSwatch 色块](../cases/gallery/ColorSwatch.tsx) | `maomi-ui/experimental` | `ColorSwatch` |
| [ColorEyeDropper 屏幕取色器](../cases/gallery/ColorEyeDropper.tsx) | `maomi-ui/experimental` | `ColorEyeDropper` |
| [DockArea 停靠区域](../cases/gallery/DockArea.tsx) | `maomi-ui/experimental` | `DockArea` |
| [EmojiPicker 表情选择器](../cases/gallery/EmojiPicker.tsx) | `maomi-ui/emoji` | `EmojiPicker` |
| [NavStack 导航栈](../cases/gallery/NavStack.tsx) | `maomi-ui/platform` | `NavStack` |
| [NavPage 导航页面](../cases/gallery/NavPage.tsx) | `maomi-ui/platform` | `NavPage` |
| [Scrollbar 滚动条](../cases/gallery/Scrollbar.tsx) | `maomi-ui/platform` | `Scrollbar` |
| [MenuBar 原生菜单栏](../cases/gallery/MenuBar.tsx) | `maomi-ui/platform` | `MenuBar` |
| [PlatformGate 平台能力判断](../cases/gallery/PlatformGate.tsx) | `maomi-ui/platform` | `PlatformGate` |
| [Canvas 画布](../cases/gallery/Canvas.tsx) | `maomi-ui/platform` | `Canvas` |
| [Window 原生窗口](../cases/gallery/Window.tsx) | `maomi-ui/platform` | `Window` |
| [TitleBar 原生标题栏](../cases/gallery/TitleBar.tsx) | `maomi-ui/platform` | `TitleBar` |
| [CustomWindow 自定义窗口](../cases/gallery/CustomWindow.tsx) | `maomi-ui/platform` | `CustomWindow` |
| [WindowAdapter 窗口适配器](../cases/gallery/WindowAdapter.tsx) | `maomi-ui/platform` | `WindowAdapter` |
| [WindowTitleBar 窗口标题栏](../cases/gallery/WindowTitleBar.tsx) | `maomi-ui/platform` | `WindowTitleBar` |
| [WindowHost 窗口宿主](../cases/gallery/WindowHost.tsx) | `maomi-ui/platform` | `WindowHost` |
| [WindowManagerProvider 窗口管理提供器](../cases/gallery/WindowManagerProvider.tsx) | `maomi-ui/platform` | `WindowManagerProvider` |
| [FloatingWindow 悬浮窗](../cases/gallery/FloatingWindow.tsx) | `maomi-ui/platform` | `FloatingWindow` |
| [FloatingHandle 悬浮拖动手柄](../cases/gallery/FloatingHandle.tsx) | `maomi-ui/platform` | `FloatingHandle` |
| [PlatformServicesProvider 平台服务提供器](../cases/gallery/PlatformServicesProvider.tsx) | `maomi-ui/platform` | `PlatformServicesProvider` |
| [TrendPlot 趋势图](../cases/gallery/TrendPlot.tsx) | `maomi-ui-plot` | `TrendPlot` |
| [ComboPlot 组合图](../cases/gallery/ComboPlot.tsx) | `maomi-ui-plot` | `ComboPlot` |
| [PlotEditor 图表配置编辑器](../cases/gallery/PlotEditor.tsx) | `maomi-ui-plot` | `PlotEditor` |
| [TimeSeriesPlot 时序图](../cases/gallery/TimeSeriesPlot.tsx) | `maomi-ui-plot` | `TimeSeriesPlot` |
| [BoxPlot 箱线图](../cases/gallery/BoxPlot.tsx) | `maomi-ui-plot` | `BoxPlot` |
| [CandlestickPlot K 线图](../cases/gallery/CandlestickPlot.tsx) | `maomi-ui-plot` | `CandlestickPlot` |
| [GaugePlot 仪表盘](../cases/gallery/GaugePlot.tsx) | `maomi-ui-plot` | `GaugePlot` |
| [NetworkPlot 关系图](../cases/gallery/NetworkPlot.tsx) | `maomi-ui-plot` | `NetworkPlot` |
| [RegionMap 区域地图](../cases/gallery/RegionMap.tsx) | `maomi-ui-plot` | `RegionMap` |
| [SignalPlot 信号波形图](../cases/gallery/SignalPlot.tsx) | `maomi-ui-plot` | `SignalPlot` |
| [PlotNavigator 时间范围导航器](../cases/gallery/PlotNavigator.tsx) | `maomi-ui-plot` | `PlotNavigator` |
| [PlotMetric 指标卡片](../cases/gallery/PlotMetric.tsx) | `maomi-ui-plot` | `PlotMetric` |
| [PlotLegend 交互图例](../cases/gallery/PlotLegend.tsx) | `maomi-ui-plot` | `PlotLegend` |
| [TinyPlot 迷你图](../cases/gallery/TinyPlot.tsx) | `maomi-ui-plot` | `TinyPlot` |
| [HistogramPlot 直方图](../cases/gallery/HistogramPlot.tsx) | `maomi-ui-plot` | `HistogramPlot` |
| [WaterfallPlot 瀑布图](../cases/gallery/WaterfallPlot.tsx) | `maomi-ui-plot` | `WaterfallPlot` |
| [BidirectionalBarPlot 对称条形图](../cases/gallery/BidirectionalBarPlot.tsx) | `maomi-ui-plot` | `BidirectionalBarPlot` |
| [BulletPlot 子弹图](../cases/gallery/BulletPlot.tsx) | `maomi-ui-plot` | `BulletPlot` |
| [FunnelPlot 漏斗图](../cases/gallery/FunnelPlot.tsx) | `maomi-ui-plot` | `FunnelPlot` |
| [ViolinPlot 小提琴图](../cases/gallery/ViolinPlot.tsx) | `maomi-ui-plot` | `ViolinPlot` |
| [RosePlot 玫瑰图](../cases/gallery/RosePlot.tsx) | `maomi-ui-plot` | `RosePlot` |
| [RadialBarPlot 玉珏图](../cases/gallery/RadialBarPlot.tsx) | `maomi-ui-plot` | `RadialBarPlot` |
| [LiquidPlot 水波图](../cases/gallery/LiquidPlot.tsx) | `maomi-ui-plot` | `LiquidPlot` |
| [VennPlot 韦恩图](../cases/gallery/VennPlot.tsx) | `maomi-ui-plot` | `VennPlot` |
| [SunburstPlot 旭日图](../cases/gallery/SunburstPlot.tsx) | `maomi-ui-plot` | `SunburstPlot` |
| [CirclePackingPlot 圆形打包图](../cases/gallery/CirclePackingPlot.tsx) | `maomi-ui-plot` | `CirclePackingPlot` |
| [WordCloudPlot 词云图](../cases/gallery/WordCloudPlot.tsx) | `maomi-ui-plot` | `WordCloudPlot` |
| [MindMapPlot 思维导图](../cases/gallery/MindMapPlot.tsx) | `maomi-ui-plot` | `MindMapPlot` |
| [OrganizationPlot 组织结构图](../cases/gallery/OrganizationPlot.tsx) | `maomi-ui-plot` | `OrganizationPlot` |
| [IndentedTreePlot 缩进树图](../cases/gallery/IndentedTreePlot.tsx) | `maomi-ui-plot` | `IndentedTreePlot` |
| [DendrogramPlot 生态树图](../cases/gallery/DendrogramPlot.tsx) | `maomi-ui-plot` | `DendrogramPlot` |
| [FishbonePlot 鱼骨图](../cases/gallery/FishbonePlot.tsx) | `maomi-ui-plot` | `FishbonePlot` |
| [FlowPlot 流程图](../cases/gallery/FlowPlot.tsx) | `maomi-ui-plot` | `FlowPlot` |
| [FlowDirectionPlot 流向图](../cases/gallery/FlowDirectionPlot.tsx) | `maomi-ui-plot` | `FlowDirectionPlot` |
| [DotMap 点地图](../cases/gallery/DotMap.tsx) | `maomi-ui-plot` | `DotMap` |
| [Plot 绘图容器](../cases/gallery/Plot.tsx) | `maomi-ui-plot` | `Plot` |
| [PlotAxis 坐标轴](../cases/gallery/PlotAxis.tsx) | `maomi-ui-plot` | `PlotAxis` |
| [PlotGrid 图表网格](../cases/gallery/PlotGrid.tsx) | `maomi-ui-plot` | `Grid as PlotGrid` |
| [PlotLabel 图表标注](../cases/gallery/PlotLabel.tsx) | `maomi-ui-plot` | `PlotLabel` |
| [PlotAppearScope 入场动效作用域](../cases/gallery/PlotAppearScope.tsx) | `maomi-ui-plot` | `PlotAppearScope` |
| [Bar 柱状图](../cases/gallery/Bar.tsx) | `maomi-ui-plot` | `Bar` |
| [Line 折线图](../cases/gallery/Line.tsx) | `maomi-ui-plot` | `Line` |
| [Area 面积图](../cases/gallery/Area.tsx) | `maomi-ui-plot` | `Area` |
| [Dot 散点图](../cases/gallery/Dot.tsx) | `maomi-ui-plot` | `Dot` |
| [Rule 区间线](../cases/gallery/Rule.tsx) | `maomi-ui-plot` | `Rule` |
| [Cell 热力图](../cases/gallery/Cell.tsx) | `maomi-ui-plot` | `Cell` |
| [Arc 圆弧](../cases/gallery/Arc.tsx) | `maomi-ui-plot` | `Arc` |
| [Pie 饼图](../cases/gallery/Pie.tsx) | `maomi-ui-plot` | `Pie` |
| [RadialGrid 径向网格](../cases/gallery/RadialGrid.tsx) | `maomi-ui-plot` | `RadialGrid` |
| [RadialLine 雷达图](../cases/gallery/RadialLine.tsx) | `maomi-ui-plot` | `RadialLine` |
| [Sankey 桑基图](../cases/gallery/Sankey.tsx) | `maomi-ui-plot` | `Sankey` |
| [Treemap 矩形树图](../cases/gallery/Treemap.tsx) | `maomi-ui-plot` | `Treemap` |
| [Dialog 弹窗](../cases/dialog-gallery.tsx) | `maomi-ui` | `Dialog` |
| [文档编辑器](../cases/editor-studio.tsx) | `maomi-ui-editor/rich` | `RichEditor` |
| [文档编辑器](../cases/editor-studio.tsx) | `maomi-ui-editor` | `EditorToolbar` |
| [桌面终端](../cases/terminal-studio.tsx) | `maomi-ui-terminal` | `Terminal` |
| [桌面交互与传输](../cases/desktop-studio.tsx) | `maomi-ui-designs/desktop` | `TransferItem` · `AsyncActionButton` · `DesktopGauge` · `DesktopConnectionPanel` |
| [桌面控件配色](../cases/desktop-palette.tsx) | `maomi-ui-designs/desktop` | `ThemeSwitch` · `BurstReaction` · `CartButton` · `AnimatedSubmit` · `LockSwitch` · `PlayToggle` · `UndoAction` · `CopyFeedback` · `DiscardTarget` · `TiltSlider` · `CheckTags` · `QuantityStepper` · `VolumeSlider` · `StarRating` · `PinDots` · `RevealField` · `StrengthField` · `ExpandingSearch` · `SlidingTabs` · `StepTrack` · `PageStepper` · `SlideDeck` · `CompactAccordion` · `ScrollCue` · `FlipCard` · `FlipCalendar` · `ChatTyping` · `NoticeStack` · `AvatarStack` · `InboxBadge` · `Presence` · `DecodeText` · `VoicePulse` · `SegmentedRing` · `TransferProgress` · `BatteryLevel` · `SignalStrength` · `FingerprintScan` · `TrendLine` · `RollingNumber` · `WaveMeter` · `Countdown` · `SweepClock` · `TableSkeleton` · `ListSkeleton` · `CardSkeleton` · `ArticleSkeleton` · `FormSkeleton` · `DashboardSkeleton` · `ChatSkeleton` · `GallerySkeleton` · `ProfileSkeleton` |
| [AI 对话与工具](../examples/ai-assistant/Studio.tsx) | `maomi-ui-chat` | `ChatPanel` · `ChatMessage` · `ChatTimeline` · `ChatComposer` · `MarkdownPart` · `ToolCallCard` · `ApprovalCard` · `ThinkingDots` · `ContextNotice` · `ConversationList` · `VersionPicker` · `AttachmentTray` · `SourceList` |
| [着色器与屏幕转场](../cases/shader-gallery.tsx) | `maomi-ui-shader` | `Shader` · `ShaderEffect` · `ShaderTransition` · `ScreenEffect` · `ScreenTransition` |
| [网页与离线文档](../cases/webview-studio.tsx) | `maomi-ui-webview` | `WebView` |
| [多标签浏览器](../cases/browser.tsx) | `maomi-ui-webview/browser` | `BrowserTabs` · `BrowserAddressBar` · `BrowserViewport` |
| [FileUpload 文件上传](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `FileUpload` |
| [桌面工具与设计套件](../cases/kits.tsx) | `maomi-ui-designs/desktop` | `ToolLauncher` |
| [设计集 · 极光与纸墨](../cases/widgets.tsx) | `maomi-ui-designs` | `DesignProvider` · `LikeButton` · `FavoriteButton` · `CopyButton` · `Loader` · `ProgressRing` · `TypingIndicator` · `Spin` · `LoadingBar` · `LoadingText` |
| [玻璃控制中心](../cases/glass-studio.tsx) | `maomi-ui-designs/glass` | `GlassProvider` · `GlassPanel` · `GlassFan` · `GlassFrame` |
| [玻璃拟态](../cases/glass.tsx) | `maomi-ui-designs/glass` | `GlassSurface` · `GlassDock` · `GlassSidebar` · `GlassButton` · `GlassSegmented` |
| [组件动效与布局](../cases/motion.tsx) | `maomi-ui-designs` | `MotionView` · `MotionSwitch` · `MotionGroup` |
| [RouterView 页面路由](../cases/router.tsx) | `maomi-ui` | `RouterView` |
| [BottomNavigation 底部导航](../src/workbench/pages/ControlExamples.tsx) | `maomi-ui` | `BottomNavigation` |
| [Command 命令搜索](../cases/controls-interaction.tsx) | `maomi-ui` | `Command` |
| [Svg 矢量图](../cases/controls-interaction.tsx) | `maomi-ui` | `Svg` |
| [视频播放](../cases/video-studio.tsx) | `maomi-ui-video` | `Video` · `VideoTimeline` · `Danmaku` |
| [文本编辑](../cases/adapter-views.tsx) | `maomi-ui-editor` | `Editor` · `DiffView` |
| [文本编辑](../cases/adapter-views.tsx) | `maomi-ui-editor/view` | `TextView` |
| [DataGrid 可编辑表格](../src/workbench/pages/FrameworkExamples.tsx) | `maomi-ui` | `DataGrid` |
