import { desktopControlNames } from "../../../cases/desktop-palette-data.ts";

export const showcaseCategories = [
  { id: "controls", title: ["通用", "General"] },
  { id: "flow", title: ["布局与滚动", "Layout & scrolling"] },
  { id: "grids", title: ["网格与自适应", "Grids & adaptive layout"] },
  { id: "fields", title: ["输入与选择", "Input & selection"] },
  { id: "datesAndTime", title: ["日期与时间", "Dates & time"] },
  { id: "colors", title: ["颜色选择", "Color controls"] },
  { id: "display", title: ["展示与反馈", "Display & feedback"] },
  { id: "navigation", title: ["导航与交互", "Navigation & interaction"] },
  { id: "layers", title: ["浮层与菜单", "Overlays & menus"] },
  { id: "carousel", title: ["轮播", "Carousels"] },
  { id: "layout", title: ["列表与数据", "Lists & data"] },
  { id: "design", title: ["主题与动效", "Theme & motion"] },
  { id: "plotCharts", title: ["图表组件", "Chart components"] },
  { id: "plotStats", title: ["分布与比较", "Distribution & comparison"] },
  { id: "plotShare", title: ["占比与层级", "Composition & hierarchy"] },
  { id: "plotGraphs", title: ["关系与地图", "Graphs & maps"] },
  { id: "plotMarks", title: ["绘图与图元", "Plot & marks"] },
  { id: "charts", title: ["图表与监控", "Charts & monitoring"] },
  { id: "content", title: ["编辑与媒体", "Editing & media"] },
  { id: "desktop", title: ["平台与原生控件", "Native controls"] },
  { id: "windows", title: ["窗口管理", "Window management"] },
  { id: "touchInput", title: ["拖放与刷新", "Drag & refresh"] },
  { id: "environmentScope", title: ["环境与主题", "Environment & theming"] },
  { id: "services", title: ["应用与服务", "Apps & services"] },
] as const;

export type ShowcaseCategory = typeof showcaseCategories[number]["id"];

// Each entry gets a searchable page, a matching source module and a documentation link.
export const basicPages = [
  ["Icon", "图标", "controls"],
  ["Text", "文本", "controls"],
  ["Link", "链接", "controls"],
  ["Toggle", "切换按钮", "controls"],
  ["ToggleGroup", "切换按钮组", "controls"],
  ["View", "布局容器", "flow"],
  ["Spacer", "弹性间距", "flow"],
  ["Separator", "分隔线", "flow"],
  ["Scroll", "滚动容器", "flow"],
  ["SplitView", "分栏视图", "flow"],
  ["ResizablePanelGroup", "面板组", "flow"],
  ["ResizablePanel", "可调面板", "flow"],
  ["TextField", "文本框", "fields"],
  ["SearchBox", "搜索框", "fields"],
  ["NumberInput", "数字输入框", "fields"],
  ["Select", "选择器", "fields"],
  ["Checkbox", "复选框", "fields"],
  ["Radio", "单选按钮", "fields"],
  ["RadioGroup", "单选按钮组", "fields"],
  ["Switch", "开关", "fields"],
  ["Badge", "徽标", "display"],
  ["Avatar", "头像", "display"],
  ["AvatarGroup", "头像组", "display"],
  ["Progress", "进度条", "display"],
  ["Skeleton", "骨架屏", "display"],
  ["EmptyState", "空状态", "display"],
  ["Tooltip", "文字提示", "display"],
  ["Pagination", "分页", "display"],
  ["TextArea", "多行文本框", "fields"],
  ["OtpInput", "验证码输入", "fields"],
  ["Slider", "滑块", "fields"],
  ["Combobox", "组合框", "fields"],
  ["Form", "表单", "fields"],
  ["FormField", "表单字段", "fields"],
  ["TimeField", "时间输入", "datesAndTime"],
  ["DatePicker", "日期选择器", "datesAndTime"],
  ["Calendar", "日历", "datesAndTime"],
  ["Stack", "堆叠布局", "flow"],
  ["HStack", "水平堆叠", "flow"],
  ["VStack", "垂直堆叠", "flow"],
  ["Wrap", "自动换行", "flow"],
  ["Center", "居中布局", "flow"],
  ["Grid", "网格", "grids"],
  ["UniformGrid", "均分网格", "grids"],
  ["GridItem", "网格项", "grids"],
  ["AspectRatio", "宽高比", "grids"],
  ["Container", "限宽容器", "grids"],
  ["SafeArea", "安全区域", "flow"],
  ["AdaptiveLayout", "自适应布局", "grids"],
  ["MasterDetail", "主从视图", "grids"],
  ["Scaffold", "页面框架", "grids"],
  ["Tabs", "标签页", "navigation"],
  ["Toolbar", "工具栏", "navigation"],
  ["Accordion", "折叠面板", "navigation"],
  ["Collapsible", "折叠内容", "navigation"],
  ["HoverCard", "悬停卡片", "navigation"],
  ["Overlay", "浮层", "layers"],
  ["Popover", "气泡卡片", "layers"],
  ["Menu", "菜单", "layers"],
  ["ContextMenu", "上下文菜单", "layers"],
  ["Sheet", "抽屉面板", "layers"],
  ["BottomSheet", "底部面板", "layers"],
  ["ActionSheet", "操作面板", "layers"],
  ["Tree", "树形控件", "layout"],
  ["List", "列表", "layout"],
  ["Table", "表格", "layout"],
  ["DataTable", "数据表格", "layout"],
  ["FilterBar", "筛选栏", "layout"],
  ["Inspector", "检查器", "layout"],
  ["Toast", "轻提示", "display"],
  ["ToastStack", "提示堆栈", "display"],
  ["Message", "消息提示", "display"],
  ["Notify", "通知", "display"],
  ["FeedbackProvider", "反馈提供器", "display"],
  ["Image", "图片", "content"],
  ["CoreMotionView", "基础动效", "design"],
  ["I18nProvider", "国际化提供器", "environmentScope"],
  ["ThemeProvider", "主题提供器", "environmentScope"],
  ["PlatformProvider", "平台提供器", "environmentScope"],
  ["EnvironmentProvider", "环境提供器", "environmentScope"],
  ["ContextBridge", "上下文桥接", "environmentScope"],
  ["CommandScope", "命令作用域", "services"],
  ["UndoProvider", "撤销与重做", "services"],
  ["FocusScope", "焦点作用域", "services"],
  ["KeyboardAvoidingView", "键盘避让", "services"],
  ["OverlayProvider", "浮层提供器", "services"],
  ["AsyncBoundary", "异步边界", "services"],
  ["ErrorBoundary", "错误边界", "services"],
  ["TaskCenterView", "任务中心", "services"],
  ["ApplicationProvider", "应用提供器", "services"],
  ["ServiceProvider", "服务提供器", "services"],
  ["DiagnosticsProvider", "诊断提供器", "services"],
  ["DragDropProvider", "拖放提供器", "touchInput"],
  ["Draggable", "可拖动元素", "touchInput"],
  ["DropZone", "放置区域", "touchInput"],
  ["PullToRefresh", "下拉刷新", "touchInput"],
  ["Carousel", "轮播", "carousel", "maomi-ui/experimental"],
  ["CarouselContent", "轮播内容", "carousel", "maomi-ui/experimental"],
  ["CarouselItem", "轮播项", "carousel", "maomi-ui/experimental"],
  ["CarouselNext", "下一张", "carousel", "maomi-ui/experimental"],
  ["CarouselPrevious", "上一张", "carousel", "maomi-ui/experimental"],
  ["CarouselPagination", "轮播分页", "carousel", "maomi-ui/experimental"],
  ["CarouselPaginationItem", "轮播页码", "carousel", "maomi-ui/experimental"],
  ["ColorPicker", "颜色选择器", "colors", "maomi-ui/experimental"],
  ["ColorField", "颜色输入框", "colors", "maomi-ui/experimental"],
  ["ColorSlider", "颜色滑块", "colors", "maomi-ui/experimental"],
  ["ColorArea", "颜色区域", "colors", "maomi-ui/experimental"],
  ["ColorSwatch", "色块", "colors", "maomi-ui/experimental"],
  ["ColorEyeDropper", "屏幕取色器", "colors", "maomi-ui/experimental"],
  ["DockArea", "停靠区域", "layout", "maomi-ui/experimental"],
  ["EmojiPicker", "表情选择器", "fields", "maomi-ui/emoji"],
  ["NavStack", "导航栈", "desktop", "maomi-ui/platform"],
  ["NavPage", "导航页面", "desktop", "maomi-ui/platform"],
  ["Scrollbar", "滚动条", "desktop", "maomi-ui/platform"],
  ["MenuBar", "原生菜单栏", "desktop", "maomi-ui/platform"],
  ["PlatformGate", "平台能力判断", "desktop", "maomi-ui/platform"],
  ["Canvas", "画布", "desktop", "maomi-ui/platform"],
  ["Window", "原生窗口", "windows", "maomi-ui/platform"],
  ["TitleBar", "原生标题栏", "windows", "maomi-ui/platform"],
  ["CustomWindow", "自定义窗口", "windows", "maomi-ui/platform"],
  ["WindowAdapter", "窗口适配器", "windows", "maomi-ui/platform"],
  ["WindowTitleBar", "窗口标题栏", "windows", "maomi-ui/platform"],
  ["WindowHost", "窗口宿主", "windows", "maomi-ui/platform"],
  ["WindowManagerProvider", "窗口管理提供器", "windows", "maomi-ui/platform"],
  ["FloatingWindow", "悬浮窗", "windows", "maomi-ui/platform"],
  ["FloatingHandle", "悬浮拖动手柄", "windows", "maomi-ui/platform"],
  ["PlatformServicesProvider", "平台服务提供器", "environmentScope", "maomi-ui/platform"],
  ["SystemDialog", "系统弹窗", "layers", "maomi-ui/platform"],
] as const satisfies readonly (readonly [string, string, ShowcaseCategory, string?])[];
export type BasicPage = typeof basicPages[number][0];

export const plotPages = [
  ["TrendPlot", "趋势图", "plotCharts"],
  ["ComboPlot", "组合图", "plotCharts"],
  ["PlotEditor", "图表配置编辑器", "plotCharts"],
  ["TimeSeriesPlot", "时序图", "plotCharts"],
  ["BoxPlot", "箱线图", "plotCharts"],
  ["CandlestickPlot", "K 线图", "plotCharts"],
  ["GaugePlot", "仪表盘", "plotCharts"],
  ["NetworkPlot", "关系图", "plotCharts"],
  ["RegionMap", "区域地图", "plotCharts"],
  ["SignalPlot", "信号波形图", "plotCharts"],
  ["PlotNavigator", "时间范围导航器", "plotCharts"],
  ["PlotMetric", "指标卡片", "plotCharts"],
  ["PlotLegend", "交互图例", "plotCharts"],
  ["TinyPlot", "迷你图", "plotCharts"],
  ["HistogramPlot", "直方图", "plotStats"],
  ["WaterfallPlot", "瀑布图", "plotStats"],
  ["BidirectionalBarPlot", "对称条形图", "plotStats"],
  ["BulletPlot", "子弹图", "plotStats"],
  ["FunnelPlot", "漏斗图", "plotStats"],
  ["ViolinPlot", "小提琴图", "plotStats"],
  ["RosePlot", "玫瑰图", "plotShare"],
  ["RadialBarPlot", "玉珏图", "plotShare"],
  ["LiquidPlot", "水波图", "plotShare"],
  ["VennPlot", "韦恩图", "plotShare"],
  ["SunburstPlot", "旭日图", "plotShare"],
  ["CirclePackingPlot", "圆形打包图", "plotShare"],
  ["WordCloudPlot", "词云图", "plotShare"],
  ["MindMapPlot", "思维导图", "plotGraphs"],
  ["OrganizationPlot", "组织结构图", "plotGraphs"],
  ["IndentedTreePlot", "缩进树图", "plotGraphs"],
  ["DendrogramPlot", "生态树图", "plotGraphs"],
  ["FishbonePlot", "鱼骨图", "plotGraphs"],
  ["FlowPlot", "流程图", "plotGraphs"],
  ["FlowDirectionPlot", "流向图", "plotGraphs"],
  ["DotMap", "点地图", "plotGraphs"],
  ["Plot", "绘图容器", "plotMarks"],
  ["PlotAxis", "坐标轴", "plotMarks"],
  ["PlotGrid", "图表网格", "plotMarks"],
  ["PlotLabel", "图表标注", "plotMarks"],
  ["PlotAppearScope", "入场动效作用域", "plotMarks"],
  ["Bar", "柱状图", "plotMarks"],
  ["Line", "折线图", "plotMarks"],
  ["Area", "面积图", "plotMarks"],
  ["Dot", "散点图", "plotMarks"],
  ["Rule", "区间线", "plotMarks"],
  ["Cell", "热力图", "plotMarks"],
  ["Arc", "圆弧", "plotMarks"],
  ["Pie", "饼图", "plotMarks"],
  ["RadialGrid", "径向网格", "plotMarks"],
  ["RadialLine", "雷达图", "plotMarks"],
  ["Sankey", "桑基图", "plotMarks"],
  ["Treemap", "矩形树图", "plotMarks"],
] as const satisfies readonly (readonly [string, string, ShowcaseCategory])[];
export type PlotPage = typeof plotPages[number][0];
export const componentPages = [
  ...basicPages,
  ...plotPages.map(([name, label, category]) => [name, label, category, "maomi-ui-plot"] as const),
];

// The workbench hosts a full example. In Gallery, search opens the title bar tool.
export const themeStudioGroup = {
  id: "themeStudio", category: "design", title: ["主题设计器", "Theme studio"], names: ["ThemeStudio"],
  hint: ["预览组件、局部覆盖与动效。文件面板可导入现有主题或导出增量。", "Edit styles, overrides and motion. Import a theme or export a patch in Files."],
} as const;

// Composite chart examples stay in the menu but don't own component search results.
export const showcaseGroups = [
  {
    id: "buttons", category: "controls", title: ["Button 按钮", "Button"], keywords: ["按钮颜色与变体", "Button colors & variants"],
    names: ["Button"],
    hint: ["点击按钮选择要复制的组合，切换末行颜色对比其他配色。", "Select a button to copy its code. Change the last row to compare more colors."],
  },
  ...componentPages.map(([name, label, category, entry]) => ({
    id: name, category, title: [name + " " + label, name], names: [name], entry: entry ?? "maomi-ui",
  } as const)),
  {
    id: "dialogDemo", category: "navigation", title: ["Dialog 弹窗", "Dialog"], names: ["Dialog"],
    keywords: ["对话框", "弹窗", "弹出框", "modal"],
    hint: ["切换液态玻璃并尝试确认、取消或 Esc。", "Toggle glass, then confirm, cancel or press Esc."],
  },
  {
    id: "editorStudio", category: "content", title: ["文档编辑器", "Editor studio"], names: ["RichEditor", "EditorToolbar"],
    keywords: ["代码编辑", "所见即所得", "文档", "富文本", "自定义工具栏", "Markdown", "EditorStudio"],
    hint: ["打开 UTF-8 文件或新建图文文档，编辑后保存或审阅。", "Edit a local UTF-8 file or create a rich document."],
  },
  {
    id: "plotStudio", category: "charts", title: ["业务大屏与工业监控", "Dashboards & telemetry"],
    names: [],
    keywords: ["工业", "图表", "销售", "大屏", "监控", "曲线", "PlotStudio"],
    hint: ["点击趋势图筛选明细，或在实时曲线中注入尖峰。", "Filter details or inject a spike into the live signal."],
  },
  {
    id: "explorer", category: "charts", title: ["专业图表与联动分析", "Linked professional charts"],
    names: [],
    keywords: ["组合图", "双轴", "柱线", "堆叠", "仪表盘", "箱线", "K线", "地图", "关系图", "框选", "PlotExplorer"],
    hint: ["拖动框选日期并放大，或选择地图区域查看各图变化。", "Brush a date range to zoom or choose a region to update every chart."],
  },
  {
    id: "terminalStudio", category: "services", title: ["桌面终端", "Terminal studio"], names: ["Terminal"],
    keywords: ["终端", "命令行", "控制台", "PTY", "Shell"],
    hint: ["追加几行日志，查找关键字，或并排对照两个会话。", "Append log entries, find a keyword or compare two sessions side by side."],
  },
  {
    id: "desktopStudio", category: "desktop", title: ["桌面交互与传输", "Desktop & transfers"], names: ["TransferItem", "AsyncActionButton", "DesktopGauge", "DesktopConnectionPanel"],
    hint: ["拖入文件或添加样本，试用暂停、重试和撤销。", "Drop files or try the samples. Pause, retry or undo."],
  },
  {
    id: "desktopPalette", category: "design", title: ["桌面控件配色", "Desktop control colors"],
    names: desktopControlNames,
    hint: ["选择预览背景，在标题栏调整全局色板。", "Pick a surface and edit the palette in the title bar."],
  },
  {
    id: "chatStudio", category: "services", title: ["AI 对话与工具", "Chat & tools"], names: ["ChatPanel", "ChatMessage", "ChatTimeline", "ChatComposer", "MarkdownPart", "ToolCallCard", "ApprovalCard", "ThinkingDots", "ContextNotice", "ConversationList", "VersionPicker", "AttachmentTray", "SourceList"],
    hint: ["让助手调整图表，确认修改后再试试撤销。", "Ask the assistant to edit a chart, approve the change and try undoing it."],
  },
  {
    id: "shader", category: "design", title: ["着色器与屏幕转场", "Shader effects"], names: ["Shader", "ShaderEffect", "ShaderTransition", "ScreenEffect", "ScreenTransition"],
    hint: ["切换山色与整窗灰度。若宿主不支持 WGSL，回退 Canvas。", "Change scenes or apply grayscale. Hosts without WGSL fall back to Canvas."],
  },
  {
    id: "marks", category: "charts", title: ["图元与多维图表", "Plot marks"], names: [],
    hint: ["试用扇区、桑基、热力、矩形树与雷达图。PlotGrid 是 Grid 的导入别名。", "Explore heatmaps, Sankey flows, treemaps and polar charts. PlotGrid aliases Grid."],
  },
  {
    id: "browser", category: "content", title: ["网页与离线文档", "Browser & documents"], names: ["WebView"],
    hint: ["桌面端可打开文档站点，或用内置页面试验双向通信。", "Use desktop web views for live documentation or send messages to a local page."],
  },
  {
    id: "browserShell", category: "content", title: ["多标签浏览器", "Tabbed browser"],
    names: ["BrowserTabs", "BrowserAddressBar", "BrowserViewport"],
    keywords: ["网址", "地址栏", "前进", "后退", "标签页", "Maomi Browser"],
    hint: ["输入网址，再打开一个标签页，在两页之间切换。", "Enter a URL, open a new tab and switch between tabs."],
  },
  {
    id: "files", category: "fields", title: ["FileUpload 文件上传", "FileUpload"],
    names: ["FileUpload"],
    keywords: ["文件上传", "选择文件", "文件选择", "附件", "filepicker", "图片压缩", "图片裁剪", "compressimage"],
    hint: ["可混选 3 个文件，每个不超过 5 MiB。图片显示缩略图，其余显示类型图标。示例只在本地构建表单。", "Choose up to 3 files, 5 MiB each. Images show thumbnails and other files show type icons. Files stay local."],
  },
  {
    id: "kits", category: "design", title: ["桌面工具与设计套件", "Desktop tools & design kits"],
    names: ["ToolLauncher"],
    keywords: ["套件", "工具箱", "启动器", "个人工具", "desktop", "kits", "launcher"],
    hint: ["搜索并切换工具，打开结果弹窗查看玻璃材质。", "Search and switch tools, then open the result in a glass dialog."],
  },
  {
    id: "widgets", category: "design", title: ["设计集 · 极光与纸墨", "Designs · Aurora & Paper"],
    names: ["DesignProvider", "LikeButton", "FavoriteButton", "CopyButton", "Loader", "ProgressRing", "TypingIndicator",
      "Spin", "LoadingBar", "LoadingText"],
    keywords: ["创意", "复合组件", "风格", "加载动画", "设计集", "极光", "纸墨", "aurora", "paper", "widgets", "reactions"],
    hint: ["先点赞和收藏，再切换风格。拖动滑块调整进度。", "Like and save, then change the style. Drag the slider to adjust progress."],
  },
  {
    id: "glassStudio", category: "design", title: ["玻璃控制中心", "Glass control center"],
    names: ["GlassProvider", "GlassPanel", "GlassFan", "GlassFrame"],
    keywords: ["幻彩", "图集", "悬浮面板", "玻璃控制中心", "glass studio", "prism"],
    hint: ["拖动标题，切换图集，比较局部、独立窗口与全局套件。", "Drag the title, change scenes and compare kit scopes."],
  },
  {
    id: "glass", category: "design", title: ["玻璃拟态", "Glass surfaces"],
    names: ["GlassSurface", "GlassDock", "GlassSidebar", "GlassButton", "GlassSegmented"],
    keywords: ["玻璃", "毛玻璃", "磨砂", "胶囊导航", "玻璃侧栏", "分段选择", "液态", "glass", "blur", "frosted"],
    hint: ["切换底部导航和左侧菜单，调节背景模糊与填充不透明度。", "Switch between dock and sidebar, then adjust the tone, blur and tint opacity."],
  },
  {
    id: "motion", category: "design", title: ["组件动效与布局", "Motion & layout"],
    names: ["MotionView", "MotionSwitch", "MotionGroup"],
    keywords: ["动画", "过渡", "弹簧", "布局动画", "缩放", "淡入", "淡出", "入场", "退场", "切换", "animation", "transition", "spring", "stagger", "scale", "fade"],
    hint: ["选择动效切换卡片，试试缩放、连续进退场和列表依次出场。", "Choose an effect, switch cards, zoom, then hide and reveal the list."],
  },
  {
    id: "router", category: "navigation", title: ["RouterView 页面路由", "RouterView"],
    names: ["RouterView"],
    hint: ["打开订单并切换到物流，再后退、前进。这里的历史记录独立于工作台。", "Open an order, view shipping, then go back and forward. This example has its own history."],
  },
  {
    id: "bottom", category: "navigation", title: ["BottomNavigation 底部导航", "BottomNavigation"],
    names: ["BottomNavigation"],
    hint: ["切换平台样式，点按图标切换页面，标记已读后查看角标变化。", "Switch styles, choose a tab and mark messages as read to clear badges."],
  },
  {
    id: "commands", category: "navigation", title: ["Command 命令搜索", "Command"],
    names: ["Command"],
    hint: ["输入 save，方向键移动高亮，Enter 执行命令。", "Type save, move the highlight with arrow keys and press Enter to choose."],
  },
  {
    id: "svg", category: "content", title: ["Svg 矢量图", "Svg"],
    names: ["Svg"],
    keywords: ["矢量图形", "vector"],
    hint: ["左侧是本地 SVG 文件。切换日落，观察右侧的内联 SVG 更新。", "The timer is an SVG file. Toggle sunset to change the inline SVG."],
  },
  {
    id: "video", category: "content", title: ["视频播放", "Video playback"],
    names: ["Video", "VideoTimeline", "Danmaku"],
    keywords: ["视频播放", "播放器", "弹幕", "时间轴", "mp4", "mkv", "m3u", "音轨", "字幕", "rtsp"],
    hint: ["打开本地文件或输入播放地址，拖动进度条定位片段。", "Open a file or URL and drag the timeline to find a scene."],
  },
  {
    id: "editing", category: "content", title: ["文本编辑", "Text editing"],
    names: ["Editor", "TextView", "DiffView"],
    hint: ["输入草稿查看行列和差异，点击原稿链接或切换只读。", "Type a draft to inspect the caret and diff. Follow the original link or enable read-only mode."],
  },
  {
    id: "plot", category: "charts", title: ["数据绘图", "Plotting"],
    names: [],
    hint: ["悬停查看柱形数据，切换加载和空数据状态。", "Hover over a bar, then toggle loading and empty states."],
  },
  {
    id: "grid", category: "layout", title: ["DataGrid 可编辑表格", "DataGrid"],
    names: ["DataGrid"], keywords: ["数据源", "datasource", "可编辑表格"],
    hint: ["选择客户或城市后点编辑，或双击单元格。", "Select a customer or city and press Edit, or double-click a cell."],
  },
] as const;

// The workbench keeps its integration scenarios in the page picker only.
// They never take ownership of a component name, documentation link or search result.
export const workbenchGroups = [
  {
    id: "basics", category: "controls", title: ["基础与状态", "Basics & states"],
    names: ["CoreMotionView"],
    hint: ["悬停主要操作查看提示，或补全邮箱以清除错误。", "Hover over the primary action or finish the email address to clear its error."],
  },
  {
    id: "form", category: "fields", title: ["表单与选择", "Forms & choices"],
    names: ["Form", "FormField", "Combobox"],
    keywords: ["表单验证", "校验", "告警", "validation", "rules"],
    hint: ["清空城市或输入 0 会阻止提交。超过 20 件会显示告警，仍可提交。", "Clear the city or enter 0 to block submission. Quantities over 20 show a warning and can still be submitted."],
  },
  {
    id: "input", category: "fields", title: ["输入与进度", "Input & progress"],
    names: ["TextArea", "OtpInput", "Slider"],
    hint: ["移动滑块更新进度，再试试拒绝修改、禁用和错误状态。", "Move the slider to update progress, then try rejecting edits, disabling inputs or showing errors."],
  },
  {
    id: "dates", category: "fields", title: ["日期与时间", "Dates & time"],
    names: ["TimeField", "DatePicker", "Calendar"],
    hint: ["选择交付日，再在月历上选择预订起止日。灰色日期不可用。", "Choose a due date and a reservation range. Dimmed dates are unavailable."],
  },
  {
    id: "navigation", category: "navigation", title: ["导航与反馈", "Navigation & feedback"],
    names: ["Tabs", "Toolbar", "Accordion"],
    hint: ["切换结果状态，使用工具栏展开或收起说明。", "Switch result states and use the toolbar to expand or collapse the details."],
  },
  {
    id: "interaction", category: "navigation", title: ["链接与预览", "Links & preview"],
    names: ["Collapsible", "HoverCard", "Overlay"],
    hint: ["查看站内路径，展开详情，或用 Esc 关闭浮层。", "Follow a local link, expand the details or dismiss the overlay with Esc."],
  },
  {
    id: "overlays", category: "navigation", title: ["浮层与窗口", "Overlays & windows"],
    names: ["Popover", "Menu", "ContextMenu", "Sheet", "Toast", "ToastStack", "WindowAdapter", "FeedbackProvider", "Message", "Notify"],
    hint: ["点击「系统错误」体验必须确认的弹窗，或用 Message 和 Notify 查看非阻塞提示。", "Try System error for a required acknowledgment, or Message and Notify for non-blocking feedback."],
  },
  {
    id: "media", category: "content", title: ["图片与滚动", "Images & scrolling"],
    names: ["Image"],
    hint: ["切换损坏图片查看回退内容，滚动历史记录后回到顶部。", "Try a broken image to see its fallback, then scroll through history and return to the top."],
  },
  {
    id: "layout", category: "layout", title: ["树与分栏", "Tree & panels"],
    names: ["Tree", "List", "Table"],
    hint: ["拖动分隔条，展开树或更新最近订单。此对照案例保留部分中文文案。", "Drag a divider, expand the tree or refresh recent orders. Some comparison controls remain in Chinese."],
  },
  {
    id: "orders", category: "layout", title: ["订单工作台", "Order workspace"],
    names: ["FilterBar", "DataTable", "Inspector"],
    hint: ["进入订单页，搜索订单并选中一行查看详情，再重置筛选和翻页。", "Open Orders, search and select a row to inspect it, then reset filters and change pages."],
  },
  {
    id: "environment", category: "services", title: ["环境与上下文", "Environment"],
    names: ["EnvironmentProvider", "ThemeProvider", "I18nProvider", "PlatformProvider", "ContextBridge"],
    hint: ["使用上方开关与菜单，观察宿主信息、显示模式和数字格式。", "Use the controls above to inspect host details, appearance and number formatting."],
  },
  {
    id: "adaptive", category: "layout", title: ["自适应网格与主从视图", "Adaptive grid & detail"],
    names: ["AdaptiveLayout", "AspectRatio", "Center", "Container", "Grid", "GridItem", "HStack", "MasterDetail", "SafeArea", "Scaffold", "Stack", "UniformGrid", "VStack", "Wrap"],
    hint: ["切换窄屏预览，打开详情后再返回列表。", "Try the compact layout, open details and return to the list."],
  },
  {
    id: "actions", category: "services", title: ["命令与焦点", "Commands & focus"],
    names: ["CommandScope", "UndoProvider", "FocusScope", "KeyboardAvoidingView", "OverlayProvider"],
    hint: ["输入草稿，确认清空后可以撤销和重做。", "Clear a draft with confirmation, then undo or redo the change."],
  },
  {
    id: "touch", category: "desktop", title: ["拖放与移动操作", "Drag & mobile interactions"],
    names: ["DragDropProvider", "Draggable", "DropZone", "ActionSheet", "BottomSheet", "PullToRefresh"],
    hint: ["将第一项拖到队尾，或通过更多操作移动它。", "Drag the first item to the end or use the actions menu."],
  },
  {
    id: "tasks", category: "services", title: ["模块与后台任务", "Modules & background tasks"],
    names: ["AsyncBoundary", "ErrorBoundary", "TaskCenterView", "ApplicationProvider", "ServiceProvider", "DiagnosticsProvider"],
    hint: ["启动多个导出任务，观察队列、进度与耗时记录。", "Queue exports and inspect progress and timing events."],
  },
  {
    id: "native", category: "desktop", title: ["原生导航与窗口", "Native navigation"], names: ["NavStack", "NavPage", "TitleBar", "MenuBar", "WindowHost", "WindowManagerProvider", "Scrollbar", "Window", "PlatformServicesProvider"],
    hint: ["在桌面客户端试用导航、独立窗口和菜单栏。macOS 使用系统菜单。", "Try desktop navigation and popout windows. macOS uses the system menu."],
  },
  {
    id: "platform", category: "desktop", title: ["平台 · 画布与窗体", "Platform · Canvas & windows"],
    names: ["PlatformGate", "Canvas", "CustomWindow", "WindowTitleBar"],
    hint: ["启用画布绘制进度，或在桌面打开透明窗体调整边框和背景。", "Draw progress or open a desktop window to adjust its border and background."],
  },
  {
    id: "floating", category: "desktop", title: ["悬浮窗与桌面助手", "Floating panels"], names: ["FloatingWindow", "FloatingHandle"],
    hint: ["试用悬浮球、猫咪与工具栏。托盘及鼠标穿透使用 examples/floating。", "Try a desktop pet or assistant. Use examples/floating for the tray and click-through."],
  },
  {
    id: "experimental", category: "design", title: ["实验 · 选色", "Experimental · Color"],
    names: ["ColorPicker", "ColorSwatch"],
    hint: ["点击色块修改标记色。实验组件的接口可能变更。", "Choose a swatch to change the marker. Experimental APIs may change."],
  },
  {
    id: "lab", category: "design", title: ["实验 · 调色与轮播", "Experimental · color & carousel"], names: ["Carousel", "CarouselContent", "CarouselItem", "CarouselNext", "CarouselPagination", "CarouselPaginationItem", "CarouselPrevious", "ColorArea", "ColorEyeDropper", "ColorField", "ColorSlider", "DockArea", "EmojiPicker"],
    hint: ["实验组件。选颜色、表情，切换轮播与停靠布局，系统取色依赖宿主。", "Try the picker, emoji, carousel and dock. The eyedropper needs host support."],
  },
  themeStudioGroup,
  ...showcaseGroups,
] as const;

export type ShowcaseGroup = typeof workbenchGroups[number];
// Each example declares its parent once. The menu, search and package filters share this catalog.
export const galleryMenu = showcaseCategories.map(category => ({
  ...category, groups: showcaseGroups.filter(group => group.category === category.id),
}));

export const showcaseIndex = showcaseGroups.flatMap(group =>
  group.id === "SystemDialog" ? [] : group.names.map(name => ({ name, group }))).sort((a, b) => a.name.localeCompare(b.name));

const componentKeywords: Record<string, string[]> = {
  View: ["容器", "布局容器"], Spacer: ["间距", "弹性间距", "占位"], Separator: ["分隔线", "分割线"],
  Scroll: ["滚动", "滚动容器"], SplitView: ["分栏", "分栏视图"], ResizablePanel: ["可调面板", "调整大小"],
  Link: ["链接", "超链接"], Toggle: ["切换按钮"], ToggleGroup: ["切换按钮组"], RadioGroup: ["单选框组"],
  NumberInput: ["数字输入框", "数值", "步进器"], SearchBox: ["搜索框", "搜索栏"], Pagination: ["分页", "页码"],
  Form: ["表单", "表单验证", "validation"], FormField: ["表单字段", "规则", "校验", "rules"],
  Tabs: ["标签页", "选项卡"], Carousel: ["轮播", "轮播图"], DatePicker: ["日期选择器"],
  Window: ["窗口", "原生窗口"], Grid: ["网格", "网格布局"], OtpInput: ["验证码", "otp"],
  Bar: ["柱形图", "条形图", "横向条形图", "区间柱", "比较", "column"], Dot: ["气泡图", "分布", "scatter"],
  Line: ["趋势", "双线", "比较"], Area: ["区间", "趋势"], BoxPlot: ["分布"], Cell: ["分布", "heatmap"],
  Rule: ["差值线"], Pie: ["环形图", "圆环图", "占比"], Sankey: ["流程", "流量"],
  DotMap: ["地理", "坐标点", "气泡地图"], OrganizationPlot: ["组织架构图", "organizationchart"],
  DendrogramPlot: ["聚类树", "树状图"], FlowPlot: ["流程图", "flowgraph"], FlowDirectionPlot: ["流向图", "flowdirectiongraph"],
  MindMapPlot: ["思维导图", "脑图"], FishbonePlot: ["因果图"], IndentedTreePlot: ["目录树"],
  PlotLegend: ["图例", "图例筛选", "多图联动"], TinyPlot: ["微型图", "sparkline", "趋势"],
  HistogramPlot: ["分箱", "频数", "分布"], ViolinPlot: ["核密度", "分布"], BidirectionalBarPlot: ["双向条形图", "对比"],
  WaterfallPlot: ["增减", "桥接图"], FunnelPlot: ["转化率", "转化漏斗"], BulletPlot: ["目标", "比较"],
  RosePlot: ["南丁格尔", "风向"], RadialBarPlot: ["环形柱状图", "径向柱状图"], LiquidPlot: ["水球图", "水位"],
  VennPlot: ["维恩图", "集合", "交集"], WordCloudPlot: ["关键词"], CirclePackingPlot: ["捆绑图", "圆形树图"],
  SunburstPlot: ["层级", "下钻", "占比"], PlotAxis: ["刻度"], PlotGrid: ["网格线"], PlotLabel: ["标签标注"], PlotAppearScope: ["入场动画", "进入动效"],
  RadialGrid: ["极坐标网格"], RadialLine: ["径向折线", "比较", "radar"], Treemap: ["树状图", "占比"],
  PlotEditor: ["图表设计", "图表编辑器", "图表配置", "CSV", "JSON", "TSX", "配置预览"],
  TimeSeriesPlot: ["百万点", "时序数据", "大数据", "时序曲线", "峰谷", "million"],
  ComboPlot: ["双轴", "柱线", "堆叠", "时间轴", "对数轴", "占比", "缩放", "百分比", "导出图片", "png", "dualaxes"], CandlestickPlot: ["k线", "k线图", "蜡烛图"], NetworkPlot: ["网络图", "力导向", "关系网络", "分层布局", "循环依赖", "上游", "下游"],
  SignalPlot: ["信号图", "波形"], PlotMetric: ["指标卡"], PlotNavigator: ["时间窗口", "时间轴"],
  CoreMotionView: ["基础动效", "基础动画"], EmojiPicker: ["表情", "表情选择器"],
  Switch: ["开关"], Checkbox: ["复选框", "多选框"], Radio: ["单选框"], Select: ["下拉框", "选择器"],
  Avatar: ["头像"], Badge: ["徽标", "角标"], Tooltip: ["提示"], Text: ["文字", "文本"], Icon: ["图标"],
  Progress: ["进度条"], Tree: ["树形"], Table: ["表格"], Calendar: ["日历"],
  Button: ["按钮"], TextField: ["输入框", "文本框"], Editor: ["编辑器"], Slider: ["滑块"],
  LikeButton: ["点赞", "爱心"], FavoriteButton: ["收藏", "星标"], CopyButton: ["复制"],
  TypingIndicator: ["正在输入"], ProgressRing: ["进度环"], Loader: ["加载器", "沙漏", "轨道"],
  systemDialog: ["系统弹窗", "系统错误", "系统提醒", "alertdialog"],
  Image: ["图片", "图像", "照片", "缩略图"],
};

// Services have demos but do not count as exported JSX components.
const searchable = [...showcaseIndex, {
  name: "ThemeStudio", group: themeStudioGroup,
}, {
  name: "systemDialog", group: showcaseGroups.find(group => group.id === "SystemDialog")!,
}];

export function findComponents(query: string) {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  return searchable.filter(({ name, group }) => name.toLowerCase().includes(key)
    || group.title.some(label => label.toLowerCase().includes(key))
    || componentKeywords[name]?.some(word => word.includes(key))
    || ("keywords" in group && group.keywords.some(word => word.toLowerCase().includes(key))))
    .sort((a, b) => Number(b.name.toLowerCase() === key) - Number(a.name.toLowerCase() === key)
      || Number(!!componentKeywords[b.name]?.includes(key)) - Number(!!componentKeywords[a.name]?.includes(key))
      || a.name.length - b.name.length);
}

const paths: Partial<Record<ShowcaseGroup["id"], string>> = {
  desktopStudio: "maomi-ui-designs/desktop",
  desktopPalette: "maomi-ui-designs/desktop",
  chatStudio: "maomi-ui-chat",
  lab: "maomi-ui/experimental",
  native: "maomi-ui/platform",
  floating: "maomi-ui/platform",
  shader: "maomi-ui-shader",
  marks: "maomi-ui-plot", explorer: "maomi-ui-plot",
  browser: "maomi-ui-webview",
  browserShell: "maomi-ui-webview/browser",
  themeStudio: "maomi-ui",
  experimental: "maomi-ui/experimental", platform: "maomi-ui/platform",
  kits: "maomi-ui-designs/desktop", widgets: "maomi-ui-designs", motion: "maomi-ui-designs",
  glass: "maomi-ui-designs/glass", glassStudio: "maomi-ui-designs/glass",
  editing: "maomi-ui-editor", editorStudio: "maomi-ui-editor/rich",
  plot: "maomi-ui-plot", plotStudio: "maomi-ui-plot",
  terminalStudio: "maomi-ui-terminal", video: "maomi-ui-video",
};
export function galleryPath(group: ShowcaseGroup, name?: string) {
  if ("entry" in group) return group.entry;
  if (name === "EditorToolbar") return "maomi-ui-editor";
  if (name === "TextView") return "maomi-ui-editor/view";
  return paths[group.id] ?? "maomi-ui";
}
export const galleryPackages = [...new Set(showcaseGroups.map(group => galleryPath(group).split("/")[0]))];
