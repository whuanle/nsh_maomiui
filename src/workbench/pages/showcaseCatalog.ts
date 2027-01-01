export const showcaseCategories = [
  { id: "controls", title: ["基础控件", "Basic controls"] },
  { id: "navigation", title: ["导航与交互", "Navigation & interaction"] },
  { id: "layout", title: ["布局与数据", "Layout & data"] },
  { id: "design", title: ["主题与动效", "Theme & motion"] },
  { id: "charts", title: ["图表与监控", "Charts & monitoring"] },
  { id: "content", title: ["编辑与媒体", "Editing & media"] },
  { id: "desktop", title: ["桌面与窗口", "Desktop & windows"] },
  { id: "services", title: ["应用与服务", "Apps & services"] },
] as const;

export type ShowcaseCategory = typeof showcaseCategories[number]["id"];

// Only component families go here. Provider values, helpers and types are not views.
export const showcaseGroups = [
  {
    id: "basics", category: "controls", title: ["基础与状态", "Basics & states"],
    names: ["View", "Text", "Icon", "Spacer", "Separator", "Badge", "Avatar",
      "Checkbox", "Switch", "Radio", "TextField", "Select", "Tooltip", "CoreMotionView"],
    hint: ["悬停主要操作查看提示，或补全邮箱以清除错误。", "Hover over the primary action or finish the email address to clear its error."],
  },
  {
    id: "dialogDemo", category: "navigation", title: ["弹窗", "Dialog"], names: ["Dialog"],
    keywords: ["对话框", "弹窗", "弹出框", "modal"],
    hint: ["切换液态玻璃并尝试确认、取消或 Esc。", "Toggle glass, then confirm, cancel or press Esc."],
  },
  {
    id: "editorStudio", category: "content", title: ["文档编辑器", "Editor studio"], names: ["RichEditor"],
    keywords: ["代码编辑", "所见即所得", "文档", "富文本", "Markdown", "EditorStudio"],
    hint: ["打开 UTF-8 文件或新建图文文档，编辑后保存或审阅。", "Edit a local UTF-8 file or create a rich document."],
  },
  {
    id: "plotStudio", category: "charts", title: ["业务大屏与工业监控", "Dashboards & telemetry"],
    names: ["PlotMetric", "TrendPlot", "SignalPlot", "PlotNavigator"],
    keywords: ["工业", "图表", "销售", "大屏", "监控", "曲线", "PlotStudio"],
    hint: ["点击趋势图筛选明细，或在实时曲线中注入尖峰。", "Filter details or inject a spike into the live signal."],
  },
  {
    id: "explorer", category: "charts", title: ["专业图表与联动分析", "Linked professional charts"],
    names: ["ComboPlot", "GaugePlot", "BoxPlot", "CandlestickPlot", "NetworkPlot", "RegionMap"],
    keywords: ["组合图", "双轴", "柱线", "堆叠", "仪表盘", "箱线", "K线", "地图", "关系图", "框选", "PlotExplorer"],
    hint: ["拖动框选日期并放大，或选择地图区域查看各图变化。", "Brush a date range to zoom or choose a region to update every chart."],
  },
  {
    id: "terminalStudio", category: "services", title: ["桌面终端", "Terminal studio"], names: ["Terminal"],
    keywords: ["终端", "命令行", "控制台", "PTY", "Shell"],
    hint: ["此处可试用日志、搜索和分屏。独立 Shell 入口为 node examples/terminal/launch.mjs。", "Try logs, search and split panes. For a real shell run node examples/terminal/launch.mjs."],
  },
  {
    id: "desktopStudio", category: "desktop", title: ["桌面交互与传输", "Desktop & transfers"], names: ["TransferItem", "AsyncActionButton", "DesktopGauge", "DesktopConnectionPanel"],
    hint: ["拖入文件或添加样本，试用暂停、重试和撤销。", "Drop files or try the samples. Pause, retry or undo."],
  },
  {
    id: "chatStudio", category: "services", title: ["AI 对话与工具", "Chat & tools"], names: ["ChatPanel", "ChatMessage", "ChatTimeline", "ChatComposer", "MarkdownPart", "ToolCallCard", "ApprovalCard", "ThinkingDots", "ContextNotice", "ConversationList", "VersionPicker", "AttachmentTray", "SourceList"],
    hint: ["本地示例可审批和撤销图表修改。Apple 本机模型请用 node examples/ai-assistant/run-foundation.mjs。", "Approve or undo a chart edit offline. For Apple models run node examples/ai-assistant/run-foundation.mjs."],
  },
  {
    id: "lab", category: "design", title: ["实验 · 调色与轮播", "Experimental · color & carousel"], names: ["Carousel", "CarouselContent", "CarouselItem", "CarouselNext", "CarouselPagination", "CarouselPaginationItem", "CarouselPrevious", "ColorArea", "ColorEyeDropper", "ColorField", "ColorSlider", "DockArea", "EmojiPicker"],
    hint: ["实验组件。选颜色、表情，切换轮播与停靠布局，系统取色依赖宿主。", "Try the picker, emoji, carousel and dock. The eyedropper needs host support."],
  },
  {
    id: "native", category: "desktop", title: ["原生导航与窗口", "Native navigation"], names: ["NavStack", "NavPage", "TitleBar", "MenuBar", "WindowHost", "WindowManagerProvider", "Scrollbar", "Window", "PlatformServicesProvider"],
    hint: ["在桌面客户端试用导航、独立窗口和菜单栏。macOS 使用系统菜单。", "Try desktop navigation and popout windows. macOS uses the system menu."],
  },
  {
    id: "floating", category: "desktop", title: ["悬浮窗与桌面助手", "Floating panels"], names: ["FloatingWindow", "FloatingHandle"],
    hint: ["试用悬浮球、猫咪与工具栏。托盘及鼠标穿透使用 examples/floating。", "Try a desktop pet or assistant. Use examples/floating for the tray and click-through."],
  },
  {
    id: "shader", category: "design", title: ["着色器与屏幕转场", "Shader effects"], names: ["Shader", "ShaderEffect", "ShaderTransition", "ScreenEffect", "ScreenTransition"],
    hint: ["切换山色与整窗灰度。若宿主不支持 WGSL，回退 Canvas。", "Change scenes or apply grayscale. Hosts without WGSL fall back to Canvas."],
  },
  {
    id: "marks", category: "charts", title: ["图元与多维图表", "Plot marks"], names: ["Arc", "Area", "Cell", "Dot", "PlotGrid", "Line", "Pie", "PlotAppearScope", "PlotLabel", "RadialGrid", "RadialLine", "Rule", "Sankey", "Treemap"],
    hint: ["试用扇区、桑基、热力、矩形树与雷达图。PlotGrid 是 Grid 的导入别名。", "Explore heatmaps, Sankey flows, treemaps and polar charts. PlotGrid aliases Grid."],
  },
  {
    id: "browser", category: "content", title: ["网页与离线文档", "Browser & documents"], names: ["WebView"],
    hint: ["桌面端可打开文档站点，或用内置页面试验双向通信。", "Use desktop web views for live documentation or send messages to a local page."],
  },
  {
    id: "themeStudio", category: "design", title: ["主题设计器", "Theme studio"], names: ["ThemeStudio"],
    hint: ["预览组件、局部覆盖与动效。文件面板可导入现有主题或导出增量。", "Edit styles, overrides and motion. Import a theme or export a patch in Files."],
  },
  {
    id: "buttons", category: "controls", title: ["按钮颜色与变体", "Button colors & variants"],
    names: ["Button"],
    hint: ["点击按钮选择要复制的组合，切换末行颜色对比其他配色。", "Select a button to copy its code. Change the last row to compare more colors."],
  },
  {
    id: "form", category: "controls", title: ["表单与选择", "Forms & choices"],
    names: ["Form", "FormField", "RadioGroup", "Combobox", "NumberInput"],
    keywords: ["表单验证", "校验", "告警", "validation", "rules"],
    hint: ["清空城市或输入 0 会阻止提交。超过 20 件会显示告警，仍可提交。", "Clear the city or enter 0 to block submission. Quantities over 20 show a warning and can still be submitted."],
  },
  {
    id: "files", category: "controls", title: ["文件选择与上传", "File selection & upload"],
    names: ["FileUpload"],
    keywords: ["文件上传", "选择文件", "文件选择", "附件", "filepicker", "图片压缩", "图片裁剪", "compressimage"],
    hint: ["可混选 3 个文件，每个不超过 5 MiB。图片显示缩略图，其余显示类型图标。示例只在本地构建表单。", "Choose up to 3 files, 5 MiB each. Images show thumbnails and other files show type icons. Files stay local."],
  },
  {
    id: "input", category: "controls", title: ["输入与进度", "Input & progress"],
    names: ["Toggle", "ToggleGroup", "TextArea", "OtpInput", "Slider", "Progress"],
    hint: ["移动滑块更新进度，再试试拒绝修改、禁用和错误状态。", "Move the slider to update progress, then try rejecting edits, disabling inputs or showing errors."],
  },
  {
    id: "dates", category: "controls", title: ["日期与时间", "Dates & time"],
    names: ["TimeField", "DatePicker", "Calendar"],
    hint: ["选择交付日，再在月历上选择预订起止日。灰色日期不可用。", "Choose a due date and a reservation range. Dimmed dates are unavailable."],
  },
  {
    id: "navigation", category: "navigation", title: ["导航与反馈", "Navigation & feedback"],
    names: ["Tabs", "Toolbar", "Accordion", "Skeleton", "EmptyState"],
    hint: ["切换结果状态，使用工具栏展开或收起说明。", "Switch result states and use the toolbar to expand or collapse the details."],
  },
  {
    id: "kits", category: "design", title: ["桌面工具与设计套件", "Desktop tools & design kits"],
    names: ["ToolLauncher"],
    keywords: ["套件", "工具箱", "启动器", "个人工具", "desktop", "kits", "launcher"],
    hint: ["搜索并切换工具，打开结果弹窗查看玻璃材质。", "Search and switch tools, then open the result in a glass dialog."],
  },
  {
    id: "widgets", category: "design", title: ["设计集 · 极光与纸墨", "Designs · Aurora & Paper"],
    names: ["DesignProvider", "LikeButton", "FavoriteButton", "CopyButton", "Loader", "ProgressRing", "TypingIndicator"],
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
    names: ["GlassSurface", "GlassDock"],
    keywords: ["玻璃", "毛玻璃", "磨砂", "胶囊导航", "液态", "glass", "blur", "frosted"],
    hint: ["切换时段和深浅色，调节背景模糊与填充不透明度。", "Change the time of day, then adjust the tone, blur and tint opacity."],
  },
  {
    id: "motion", category: "design", title: ["组件动效与布局", "Motion & layout"],
    names: ["MotionView", "MotionSwitch", "MotionGroup"],
    keywords: ["动画", "过渡", "弹簧", "布局动画", "缩放", "淡入", "淡出", "入场", "退场", "切换", "animation", "transition", "spring", "stagger", "scale", "fade"],
    hint: ["选择动效切换卡片，试试缩放、连续进退场和列表依次出场。", "Choose an effect, switch cards, zoom, then hide and reveal the list."],
  },
  {
    id: "router", category: "navigation", title: ["页面路由", "Page routing"],
    names: ["RouterView"],
    hint: ["打开订单并切换到物流，再后退、前进。这里的历史记录独立于工作台。", "Open an order, view shipping, then go back and forward. This example has its own history."],
  },
  {
    id: "bottom", category: "navigation", title: ["底部导航", "Bottom navigation"],
    names: ["BottomNavigation"],
    hint: ["切换平台样式，点按图标切换页面，标记已读后查看角标变化。", "Switch styles, choose a tab and mark messages as read to clear badges."],
  },
  {
    id: "interaction", category: "navigation", title: ["链接与预览", "Links & preview"],
    names: ["Link", "Collapsible", "HoverCard", "Overlay"],
    hint: ["查看站内路径，展开详情，或用 Esc 关闭浮层。", "Follow a local link, expand the details or dismiss the overlay with Esc."],
  },
  {
    id: "commands", category: "navigation", title: ["命令搜索", "Command search"],
    names: ["Command"],
    hint: ["输入 save，方向键移动高亮，Enter 执行命令。", "Type save, move the highlight with arrow keys and press Enter to choose."],
  },
  {
    id: "overlays", category: "navigation", title: ["浮层与窗口", "Overlays & windows"],
    names: ["Popover", "Menu", "ContextMenu", "Sheet", "Toast", "ToastStack", "WindowAdapter", "FeedbackProvider", "Message", "Notify"],
    hint: ["点击「系统错误」体验必须确认的弹窗，或用 Message 和 Notify 查看非阻塞提示。", "Try System error for a required acknowledgment, or Message and Notify for non-blocking feedback."],
  },
  {
    id: "media", category: "content", title: ["图片与滚动", "Images & scrolling"],
    names: ["AvatarGroup", "Image", "Scroll"],
    hint: ["切换损坏图片查看回退内容，滚动历史记录后回到顶部。", "Try a broken image to see its fallback, then scroll through history and return to the top."],
  },
  {
    id: "svg", category: "content", title: ["SVG 矢量图", "SVG images"],
    names: ["Svg"],
    keywords: ["矢量图形", "vector"],
    hint: ["左侧是本地 SVG 文件。切换日落，观察右侧的内联 SVG 更新。", "The timer is an SVG file. Toggle sunset to change the inline SVG."],
  },
  {
    id: "video", category: "content", title: ["视频播放", "Video playback"],
    names: ["Video"],
    keywords: ["视频播放", "播放器", "mp4", "mkv", "m3u", "音轨", "字幕", "rtsp"],
    hint: ["打开本地文件或输入播放地址。MKV、RTSP 请使用 node examples/video/launch.mjs 启动。", "Open a file or URL. For MKV or RTSP launch node examples/video/launch.mjs."],
  },
  {
    id: "layout", category: "layout", title: ["树与分栏", "Tree & panels"],
    names: ["Tree", "List", "Table", "SplitView", "ResizablePanelGroup", "ResizablePanel"],
    hint: ["拖动分隔条，展开树或更新最近订单。此对照案例保留部分中文文案。", "Drag a divider, expand the tree or refresh recent orders. Some comparison controls remain in Chinese."],
  },
  {
    id: "orders", category: "layout", title: ["订单工作台", "Order workspace"],
    names: ["SearchBox", "FilterBar", "DataTable", "Pagination", "Inspector"],
    hint: ["进入订单页，搜索订单并选中一行查看详情，再重置筛选和翻页。", "Open Orders, search and select a row to inspect it, then reset filters and change pages."],
  },
  {
    id: "environment", category: "services", title: ["环境与上下文", "Environment"],
    names: ["EnvironmentProvider", "ThemeProvider", "I18nProvider", "PlatformProvider", "ContextBridge"],
    hint: ["使用上方开关与菜单，观察宿主信息、显示模式和数字格式。", "Use the controls above to inspect host details, appearance and number formatting."],
  },
  {
    id: "editing", category: "content", title: ["文本编辑", "Text editing"],
    names: ["Editor", "TextView", "DiffView"],
    hint: ["输入草稿查看行列和差异，点击原稿链接或切换只读。", "Type a draft to inspect the caret and diff. Follow the original link or enable read-only mode."],
  },
  {
    id: "plot", category: "charts", title: ["数据绘图", "Plotting"],
    names: ["Plot", "PlotAxis", "Bar"],
    hint: ["悬停查看柱形数据，切换加载和空数据状态。", "Hover over a bar, then toggle loading and empty states."],
  },
  {
    id: "platform", category: "desktop", title: ["平台 · 画布与窗体", "Platform · Canvas & windows"],
    names: ["PlatformGate", "Canvas", "CustomWindow", "WindowTitleBar"],
    hint: ["启用画布绘制进度，或在桌面打开透明窗体调整边框和背景。", "Draw progress or open a desktop window to adjust its border and background."],
  },
  {
    id: "experimental", category: "design", title: ["实验 · 选色", "Experimental · Color"],
    names: ["ColorPicker", "ColorSwatch"],
    hint: ["点击色块修改标记色。实验组件的接口可能变更。", "Choose a swatch to change the marker. Experimental APIs may change."],
  },
  {
    id: "adaptive", category: "layout", title: ["自适应网格与主从视图", "Adaptive grid & detail"],
    names: ["AdaptiveLayout", "AspectRatio", "Center", "Container", "Grid", "GridItem", "HStack",
      "MasterDetail", "SafeArea", "Scaffold", "Stack", "UniformGrid", "VStack", "Wrap"],
    hint: ["切换窄屏预览，打开详情后再返回列表。", "Try the compact layout, open details and return to the list."],
  },
  {
    id: "grid", category: "layout", title: ["数据源与单元格编辑", "Editable data grid"],
    names: ["DataGrid"], keywords: ["数据源", "datasource", "可编辑表格"],
    hint: ["选择客户或城市后点编辑，或双击单元格。", "Select a customer or city and press Edit, or double-click a cell."],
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
] as const;

export type ShowcaseGroup = typeof showcaseGroups[number];
// Each example declares its parent once. The menu, search and package filters share this catalog.
export const galleryMenu = showcaseCategories.map(category => ({
  ...category, groups: showcaseGroups.filter(group => group.category === category.id),
}));

export const showcaseIndex = showcaseGroups.flatMap(group =>
  group.id === "themeStudio" ? [] : group.names.map(name => ({ name, group }))).sort((a, b) => a.name.localeCompare(b.name));

const componentKeywords: Record<string, string[]> = {
  Switch: ["开关"], Checkbox: ["复选框", "多选框"], Radio: ["单选框"], Select: ["下拉框", "选择器"],
  Avatar: ["头像"], Badge: ["徽标", "角标"], Tooltip: ["提示"], Text: ["文字", "文本"], Icon: ["图标"],
  Progress: ["进度条"], Tree: ["树形"], Table: ["表格"], DatePicker: ["日期选择器"], Calendar: ["日历"],
  Button: ["按钮"], TextField: ["输入框", "文本框"], Editor: ["编辑器"], Slider: ["滑块"],
  LikeButton: ["点赞", "爱心"], FavoriteButton: ["收藏", "星标"], CopyButton: ["复制"],
  TypingIndicator: ["正在输入"], ProgressRing: ["进度环"], Loader: ["加载器", "沙漏", "轨道"],
  systemDialog: ["系统弹窗", "系统错误", "系统提醒", "alertdialog"],
  Image: ["图片", "图像", "照片", "缩略图"],
};

// Services have demos but do not count as exported JSX components.
const searchable = [...showcaseIndex, {
  name: "ThemeStudio", group: showcaseGroups.find(group => group.id === "themeStudio")!,
}, {
  name: "systemDialog", group: showcaseGroups.find(group => group.id === "overlays")!,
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
  chatStudio: "maomi-ui-chat",
  lab: "maomi-ui/experimental",
  native: "maomi-ui/platform",
  floating: "maomi-ui/platform",
  shader: "maomi-ui-shader",
  marks: "maomi-ui-plot", explorer: "maomi-ui-plot",
  browser: "maomi-ui-webview",
  themeStudio: "maomi-ui",
  experimental: "maomi-ui/experimental", platform: "maomi-ui/platform",
  kits: "maomi-ui-designs/desktop", widgets: "maomi-ui-designs", motion: "maomi-ui-designs",
  glass: "maomi-ui-designs/glass", glassStudio: "maomi-ui-designs/glass",
  editing: "maomi-ui-editor", editorStudio: "maomi-ui-editor/rich",
  plot: "maomi-ui-plot", plotStudio: "maomi-ui-plot",
  terminalStudio: "maomi-ui-terminal", video: "maomi-ui-video",
};
export function galleryPath(group: ShowcaseGroup, name?: string) {
  if (name === "EmojiPicker") return "maomi-ui/emoji";
  if (name === "TextView") return "maomi-ui-editor/view";
  if (name === "WindowAdapter") return "maomi-ui/platform";
  return paths[group.id] ?? "maomi-ui";
}
export const galleryPackages = [...new Set(showcaseGroups.map(group => galleryPath(group).split("/")[0]))];
