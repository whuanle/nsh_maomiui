# NSH 原生能力与框架组件清单

本清单以当前本机的 Native Shell 壳类型定义为基线：`.nsh/types/nsh/base.d.ts`、`base/plot.d.ts`、`types.d.ts` 和 `desktop.d.ts`。

NSH 原生组件不等于框架组件。框架的职责是：只保留原生行为，统一视觉、受控语义、无障碍、状态和测试；不重新实现原生已经提供的焦点、Tab、滚动、选择和编辑逻辑。

## 稳定度分级

| 分级 | 含义 |
| --- | --- |
| Foundation | 第二阶段优先封装，可作为任何组件的依赖 |
| Stable | 有原生支持、状态机明确、适合生产使用 |
| Experimental | NSH 能力存在，但跨平台行为或 API 仍需验证 |
| Platform-specific | 平台能力明确，不承诺所有平台完全一致 |
| Framework-only | NSH 不提供，框架以组合或约定实现 |

## Host 与 Primitive

| 框架名 | NSH 原生能力 | 分类 | 稳定度 | 第一版策略 |
| --- | --- | --- | --- | --- |
| `View` / `Box` | `View` | Primitive | Stable | 可直接包装布局与原生状态样式 |
| `Text` | `Text`、`TextStyle` | Primitive | Stable | 封装语义字体级别，不绑定业务文案 |
| `Image` | `Image` | Primitive | Stable | 暴露加载状态、替代内容和资源生命周期 |
| `Svg` | `Image` | Primitive | Stable | 支持导入的 SVG、URL 和内联 XML，默认透明底、等比完整显示 |
| `Icon` | `Image` / 文本 glyph | Primitive | Stable | 优先模板图片或字体图标，不制造内置图标生态 |
| `Separator` | `View` | Framework-only | Stable | 用原生 View 按方向、密度和层级绘制 |
| `Spacer` | `View` | Framework-only | Stable | 保留布局语义，不把间距散落到组件实现中 |
| `Scroll` | `Scroll`、`ScrollRef` | Primitive | Stable | 页面禁止自行处理滚动容器，统一暴露键盘和位置契约 |
| `Overlay` | `Overlay`、`OverlayProps` | Primitive | Stable | 浮层定位基类，不能被业务页面直接定位像素 |

## 基础控件

| 框架名 | NSH 原生组件 | Native Props / 特点 | 控制语义 | 稳定度 |
| --- | --- | --- | --- | --- |
| `Button` | `Button` | `disabled`、`selected`、`busy`、`expanded`、`hasPopup`、`onPress` | 受控只需使用回调；状态由应用或 Store 注入 | Foundation |
| `Checkbox` | `Checkbox` | `checked`、`indeterminate`、`invalid`、`onChange` | `checked` + `onChange` | Foundation |
| `Switch` | `Switch` | `checked`、`trackStyle`、`thumbStyle`、`onChange` | `checked` + `onChange` | Foundation |
| `Radio` / `RadioGroup` | `Radio`、`RadioGroup` | 分组、选择、禁用、无障碍描述 | `value` + `onValueChange` | Foundation |
| `Toggle` / `ToggleGroup` | `Toggle`、`ToggleGroup` | 选中、禁用、工具栏组合 | `pressed` 或 `value` + 回调 | Stable |
| `Select` | `Select` | 搜索、分组、清除、受控 open/value/query、popup/list/item 状态 | `value/onChange/open/onOpenChange/query/onQueryChange` | Stable |
| `Combobox` | `Combobox` | 自由输入、候选、异步过滤、受控 query/value/open | `value/onChange/query/onQueryChange/open/onOpenChange` | Stable |
| `TextField` | NSH `Input` | `value`、`placeholder`、keyboard、selection、paste、disabled、invalid | `value/onChange`；草稿策略明确 | Foundation |
| `TextArea` | NSH `Input` 或原生扩展 | 多行、提交行为、换行、最大长度 | `value/onChange` | Stable |
| `NumberInput` | `NumberInput` | 最小值、最大值、步进、格式化、受控值 | `value/onChange`，并区分输入草稿和提交值 | Stable |
| `OtpInput` | `OtpInput` | 分格、长度、输入、完成、粘贴、禁用 | `value/onChange/onComplete` | Stable |
| `TimeField` | `TimeField` | 分段编辑、精度、受控值、时区语义 | `value/onChange` | Stable |
| `FileUpload` | `Picker.pickFiles`、`Button` | 单选、多选、扩展名与大小检查、移除、提交与重试 | `value/onChange/accept/maxFiles/maxSize/onUpload` | Preview |
| `DatePicker` | `DatePicker`、`Calendar` | 单选、范围、最小/最大、不可选日期、受控 open | `value/onChange/open/onOpenChange` | Stable |
| `Slider` | `Slider` | 数值、范围、步进、方向、键盘和无障碍值 | `value/onChange/onChangeEnd` | Stable |
| `Progress` | `Progress` | determinate/indeterminate、进度值、进度文本 | `value/max/status` | Stable |
| `Scrollbar` | `Scrollbar` | 可编程滚动条和原生滚动语义 | 外部只传受控位置；不模拟滚动 | Platform-specific |
| `Link` | `Link` | URL、按键激活、外部打开、禁用 | `href/onPress` | Stable |

## 选择、导航与层级

| 框架名 | NSH 原生组件 | 原生能力摘要 | 受控语义 | 稳定度 |
| --- | --- | --- | --- | --- |
| `Tabs` | `Tabs`、`Tab` | 水平/垂直、自动激活、方向键、指示器动画、单 Tab 停止点 | `value/onValueChange` 框架包装；原生不保存 value | Stable |
| `Accordion` | `Accordion`、Header、Item、Panel、Trigger | 多/单展开、受控 open | `openKeys/onOpenChange` | Stable |
| `Collapsible` | `Collapsible` | 单内容展开与收起 | `open/onOpenChange` | Stable |
| `Pagination` | `Pagination` | 页码、上一页、下一页、页大小、键盘 | `page/pageSize/onPageChange` | Stable |
| `Tree` | `Tree`、`TreeRef` | 展开、选择、拖拽、焦点、虚拟化、禁用节点 | `expanded/selected/onExpandedChange/onSelectionChange` | Stable |
| `NavStack` | `NavStack`、`NavPage` | 页面栈、返回、前进、状态保存 | Store 保存 route/key；原生负责栈转场 | Platform-specific |
| `SplitView` | `SplitView` | 侧栏/主栏/详情、列可见性、紧凑布局 | `visibility/onVisibilityChange` | Stable |
| `Menu` | `Menu`、`MenuItem`、`Submenu`、`Separator` | 菜单项、快捷键、勾选、子菜单、焦点恢复 | `open/onOpenChange/items/onSelect` 框架包装 | Stable |
| `MenuBar` | `MenuBar`、`MenuButton` | 应用菜单和工具栏菜单入口 | 菜单数据可由 Store 派生 | Platform-specific |
| `ContextMenu` | `ContextMenu` | 右键、锚点、上下文项、关闭原因 | `items/onSelect/onOpenChange` | Stable |
| `Toolbar` | `Toolbar`、`ToolbarGroup`、`Separator` | roving Tab、按钮、选择项、禁用组合 | items/value/onAction；布局由框架约定 | Stable |

## 浮层与反馈

| 框架名 | NSH 原生组件 | 原生能力摘要 | 状态机 | 稳定度 |
| --- | --- | --- | --- | --- |
| `Dialog` | `Dialog` | 窗内模态、关闭原因、焦点、自定义内容 | `closed/opening/open/closing` | Stable |
| [`systemDialog`](./20-overlay-window.md#需要用户确认的系统弹窗) | `AlertDialog` | 平台服务，等待错误确认或用户选择 | `confirmed/cancelled/failed` | Preview |
| `Sheet` | `Sheet` | 从边缘或底部展示、detent、返回和关闭原因 | `closed/opening/open/closing` | Stable |
| `Popover` | `Popover` | 锚点、placement、align、open、dismiss、焦点恢复 | `closed/open/opening/closing` | Stable |
| `HoverCard` | `HoverCard` | 指针悬停、延时、避免闪烁、关闭与锚点 | `closed/preview/open/closing` | Stable |
| `Tooltip` | `Tooltip` | 延时、pointer/focus、键盘提示、锚点 | `closed/pending/open/closing` | Stable |
| `Toast` / `ToastStack` | `Toast`、`ToastStack`、`ToastManager` | 时长、动作、暂停、堆叠、进场退场、撤销 | `queued/opening/open/paused/closing/dismissed` | Stable |
| `Command` | `Command`、`CommandRef` | 搜索、分组、快捷键、highlight、选择、键盘导航 | `idle/active/loading/no-result/selected` | Stable |

## 数据表面与复杂组件

| 框架名 | NSH 原生组件 | 原生能力摘要 | 核心受控语义 | 稳定度 |
| --- | --- | --- | --- | --- |
| `DataTable` | `DataTable`、`DataTableRef` | 排序、列拖拽、列宽、固定列、虚拟化、选择、range、导出、context menu | `sort/selection/columns/scrollRange` + 回调 | Stable |
| `Table` | `Table`及其子组件 | 静态表格、标题、页脚、行和单元格 | 数据由应用传入；无虚拟化选择状态 | Stable |
| `ResizablePanelGroup` / `Panel` | `ResizablePanelGroup`、`ResizablePanel` | 分组、拖拽尺寸、折叠和方向 | `layout/onLayoutChange` | Stable |
| `DockArea` | `DockArea`、`DockAreaRef` | 停靠面板、分割、布局 | `layout/onLayoutChange` | Experimental |
| `Carousel` | `Carousel`及子组件 | 页、上一页、下一页、分页、滚动和键盘 | `index/onIndexChange` | Experimental |
| `Avatar` / `AvatarGroup` | `Avatar`、`AvatarGroup` | 图片状态、回退、分组 | `status`由资源决定 | Stable |
| `Badge` | 框架组合 | 状态点、计数、文本、颜色和密度 | 无受控状态；为展示组件 | Foundation |
| `EmptyState` / `Skeleton` | 框架组合 | 空数据、加载占位、错误重试 | `state/resource` 派生展示 | Foundation |
| `SearchBox` | Combobox + Button | 搜索文本、清除、提交、最近项、异步资源 | `query/onQueryChange/onSubmit` | Stable |
| `FilterBar` | 框架组合 | 多筛选、重置、脏值、折叠 | Store 派生；不直接操作筛选控件 DOM | Framework-only |

## 编辑、媒体与平台组件

| 框架名 | NSH 原生组件 | 原生能力摘要 | 控制语义 | 稳定度 |
| --- | --- | --- | --- | --- |
| `Video` | `Video`、`VideoRef` | `maomi-ui-video` 提供海报、播放、跳转和进度事件 | `paused`、`ref.seek(seconds)`、`fallback`、`retryKey` | Platform-specific |
| `Editor` | `Editor`、`EditorRef` | 文本编辑、语法、补全、诊断、选择、滚动、Ref 命令 | `value/onChange`或文档版本；保存由 Store 管理 | Stable |
| `RichEditor` | `RichEditor`、Session、Schema、Plugin | 富文本内容、marks、nodes、history、表格、markdown、建议、粘贴 | `document/onChange/selection/onSelectionChange` | Experimental |
| `TextView` | `TextView`、`TextViewRef` | 富文本文本、链接、选择、目录、图片和复制 | 展示为主；交互回调受控 | Stable |
| `Terminal` | `Terminal`、`TerminalRef` | 输出、输入、滚动、复制、终端语义 | output/input/ref 由 Store 或服务控制 | Platform-specific |
| `DiffView` | `DiffView`、`DiffViewRef` | diff、折叠、选择、重排、只读 | `before/after/options/onSelectionChange` | Stable |
| `ColorPicker` | `ColorPicker`及 ColorArea/Field/Slider/Swatch | 色彩空间、色道、格式、透明度、吸管 | `value/onChange/open/onOpenChange` | Experimental |
| `EmojiPicker` | `EmojiPicker` | emoji 查询、分组、选择、最近项 | `open/onOpenChange/onSelect` | Experimental |
| `Calendar` | `Calendar` | 单值、范围、月份、年份、今天、预览、键盘 | `value/onChange/view/onViewChange` | Stable |
| `TitleBar` | `TitleBar` | 隐藏标题栏、窗口控制、拖拽区域 | 平台属性和窗口 Store 注入 | Platform-specific |
| `Window` | `Window`、`WindowRef` | 窗口生命周期、模式、bounds、modal、menu、快捷键 | App Store 管理 `open/state/placement` | Platform-specific |

## 绘图与媒体

| 桌面框架名 | NSH 原生能力 | 分类 | 注意事项 |
| --- | --- | --- | --- |
| `Plot`、`Arc`、`Area`、`Bar`、`Dot`、`Grid`、`Line`、`Pie`、`Rule`、`Sankey`、`Treemap` | `nsh/base/plot.d.ts` | Composite / Application | 数据和无障碍由数据层生成，不在组件内执行副作用 |
| `ChartAxis`、`ChartLabel`、`RadialGrid`、`RadialLine` | plot 子组件 | Application | 保持图表 scale、domain、range 可测试 |
| `Canvas` / `Shader` | `Canvas`、`Shader`、`ShaderEffect`、`ScreenEffect` | Platform-specific | 只允许重数据绘制和平台能力包使用；禁止在状态更新里重建 shader |
| `Image` / `Video` / `WebView` | 原生宿主组件 | Platform-specific | 按 capability 检查能力；资源、错误和卸载必须受控 |

