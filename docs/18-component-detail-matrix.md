# 剩余组件逐项规格矩阵

本矩阵是 09 清单和 10 模板的逐项收口页。每行组件都必须在实现前补一份实际 `.spec.ts` 或按模板展开的规格页。

## 选择与表单组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态与交互 | 无障碍与验收 |
| --- | --- | --- | --- | --- |
| Radio | `value`、`selected`、`disabled`、`onChange`、`role` | `value/onValueChange/items/disabled/invalid` | `none/single-selected/disabled`；Arrow move | radio/radiogroup、label、checked、invalid |
| RadioGroup | `value`、`orientation`、`disabled`、`onChange` | `value/onValueChange/options/orientation/name` | 分组选择，不允许多个选中 | radiogroup、group label、Arrow/Home/End |
| Toggle | `pressed`、`selected`、`disabled`、`onPress` | `pressed/onPressedChange/icon/label/disabled` | off/on/disabled/pressed | button、pressed、label、focus-visible |
| ToggleGroup | `value`/选择项、`disabled`、方向、回调 | `value/onValueChange/multiple/options/disabled` | none/single/multiple；方向键与选择分离 | radiogroup 或 toolbar；selected、disabled |
| TextArea | `value`、`placeholder`、`submitBehavior`、selection、paste、`onChange` | `value/onChange/onSubmit/rows/maxLength/invalid` | empty/editing/dirty/submitting/error | textbox、description、invalid、IME、caret |
| NumberInput | `value`、`min`、`max`、`step`、`format`、`onChange` | `value/onChange/onChangeEnd/min/max/step/invalid` | draft/validating/committed/invalid/boundary | spinbutton、min/max/now、Arrow、PageUp/PageDown |
| OtpInput | `length`、`value`、`disabled`、`onChange`、`onComplete` | `value/onChange/onComplete/length/invalid/autoSubmit` | empty/editing/complete/error/disabled | textbox、group label、每格位置信息、粘贴、退格 |
| TimeField | `value`、`segments`、`precision`、`disabled`、`onChange` | `value/onChange/min/max/precision/invalid` | draft/segment-edit/committed/invalid | spinbutton、segment label、Arrow、Tab、IME 不适用 |
| DatePicker | `value`、`open`、`range`、`disabled`、`onChange`、`onOpenChange` | `value/onChange/open/onOpenChange/min/max/disabledDate/invalid` | closed/open/opening/choosing/selected/cancelled | combobox 或 dialog 语义、日期名称、Escape、焦点恢复 |
| Calendar | `value`、`view`、`range`、`disabledDates`、`onChange`、`onViewChange` | `value/onChange/view/onViewChange/min/max/selectRange` | month/year/day/range-preview/selected/disabled | grid、date、today、range、Arrow、PageUp/PageDown、Home/End |
| Slider | `value`、`min`、`max`、`step`、`orientation`、`onChange`、`onChangeEnd` | `value/onChange/onChangeEnd/min/max/step/marks/invalid` | idle/dragging/keyboard-edit/committed/disabled | slider、min/max/now/text、Arrow、Home/End、Page keys |
| Progress | `value`、`indeterminate`、`busy`、`onLayout` | `value/max/status/label/indeterminate` | idle/running/completed/failed/indeterminate | progressbar、value min/max、label、live region 只在需要时 |
| Scrollbar | `value`、`orientation`、`thumb`、`onChange` | 框架几乎不包装；仅暴露 direction、controlledPosition、testID | idle/dragging/hover/focus/disabled | 原生 scrollbar；不手写焦点或滚动坐标 |

## 导航与选择组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态与交互 | 无障碍与验收 |
| --- | --- | --- | --- | --- |
| Accordion | `open`、`items`、`multiple`、`onOpenChange` | `openKeys/onOpenChange/multiple/options/disabledKeys` | collapsed/expanding/expanded/collapsing/disabled | region、expanded、button trigger、Arrow 可选、测试展开数 |
| Collapsible | `open`、`disabled`、`onOpenChange` | `open/onOpenChange/disabled/trigger/content` | closed/opening/open/closing | expanded、trigger、panel、Escape 可选、焦点不丢失 |
| Pagination | `page`、`pageCount`、`pageSize`、`onPageChange`、`onPageSizeChange` | `page/pageSize/pageCount/onPageChange/onPageSizeChange` | first/middle/last/disabled/loading | navigation、当前页、上一页、下一页、页码焦点 |
| Tree | `items`、`expanded`、`selected`、`onExpandedChange`、`onSelectionChange`、`ref` | `items/getNodeId/expandedKeys/selectedKeys/on.../onActivate` | collapsed/expanded/highlighted/selected/contextMenu/disabled | tree/treeitem、expanded、selected、Arrow、Enter、*、拖拽回归 |
| NavStack | `routes`、`stack`、`onChange`、`onBack`、`onForward` | `routeKey/onRouteChange/routes/initialRoute` | idle/pushing/popping/restored | page/heading、标题、返回、前进、手势和键盘一致 |
| SplitView | `columns`、`visibility`、`displayMode`、`onVisibilityChange` | `visibility/onVisibilityChange/sidebar/detail/onLayoutChange` | compact/double/detailOnly/all/automatic | navigation split 语义、列隐藏、焦点入口和宽度约束 |
| Menu | `items`、`open`、`trigger`、`onOpenChange`、`onSelect` | `items/onSelect/open/onOpenChange/trigger/placement` | closed/opening/open/highlighted/selected/disabled/closing | menu/menuitem、shortcut、checked、Arrow、Home/End、Escape、焦点恢复 |
| MenuBar | `items`、`open`、`onSelect` | `items/onSelect/platformMenu` | idle/menu-open/item-highlight/closed | menubar、menu、快捷键、Windows/Linux/macOS 差异 |
| ContextMenu | `items`、`anchor`、`onSelect`、`onOpenChange` | `items/trigger/onContextMenu/onSelect` | closed/open/opening/highlighted/closing | menu role、pointer position、Escape、焦点返回锚点 |
| Toolbar | `items`、`disabled`、`orientation`、`onAction` | `items/value/onValueChange/onAction/orientation/overflow` | idle/hover/focus/pressed/selected/disabled | toolbar、button、roving Tab、Arrow、溢出菜单 |

## 浮层与反馈组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态与交互 | 无障碍与验收 |
| --- | --- | --- | --- | --- |
| Sheet | `open`、`detent`、`dismissable`、`onOpenChange`、`onClose` | `open/onOpenChange/onClose/detent/children/loading/destructive` | closed/opening/open/detent-drag/closing | dialog、标题、描述、Escape/backdrop/back、焦点和关闭原因 |
| Popover | `open`、`anchor`、`placement`、`align`、`offset`、`onOpenChange` | `open/onOpenChange/trigger/placement/align/offset` | closed/opening/open/focused/closing/dismissed | dialog 或 region、anchor、Escape、outside click、焦点恢复 |
| HoverCard | `open`、`delay`、`anchor`、`onOpenChange` | `open/onOpenChange/trigger/delay/placement` | closed/pending/open/preview/closing | 不承诺交互焦点；pointer/focus、取消延时、Escape |
| Tooltip | `content`、`anchor`、`delay`、`placement`、`onOpenChange` | `content/trigger/delay/placement/disabled` | closed/pending/open/closing | described-by、hover/focus、不可交互、Escape |
| Toast | `title`、`description`、`action`、`duration`、`onAction`、`onClose` | `tone/title/description/action/undo/duration/paused` | queued/opening/open/paused/closing/dismissed | status/alert、action、duration pause、焦点不抢占 |
| ToastStack | `toasts`、`anchor`、`maxVisible`、`onDismiss` | `items/position/maxVisible/dismissAll` | idle/enqueue/advance/pause/dismiss | live region、最新项、相邻项、清除和资源回收 |
| Command | `items`、`query`、`highlight`、`onQueryChange`、`onHighlightChange`、`onSelect` | `items/query/onQueryChange/highlight/onHighlightChange/onSelect/loading/empty` | idle/searching/highlighted/no-result/loading/selected | combobox/listbox/option、搜索 label、Arrow、Enter、Escape |

## 数据、布局与复杂组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态与交互 | 无障碍与验收 |
| --- | --- | --- | --- | --- |
| Table | `columns`、`rows`、`header`、`caption`、`footer` | `columns/rows/caption/footer/getRowId/rowKey` | static/loading/empty/error；不自动选择 | table、caption、row、cell、columnheader、rowheader |
| ResizablePanelGroup | `direction`、`panels`、`onLayoutChange` | `direction/layout/onLayoutChange/minSizes/persistKey` | idle/dragging/collapsed/restored/disabled | separator、Arrow resize、双向尺寸约束、持久化回归 |
| ResizablePanel | `defaultSize`、`minSize`、`maxSize`、`collapsible`、`onCollapse` | `size/onSizeChange/min/max/collapsed/onCollapsedChange` | idle/dragging/collapsed/resized | separator、collapsed、焦点进入折叠入口 |
| DockArea | `layout`、`panels`、`onLayoutChange`、`ref` | `layout/onLayoutChange/panels/allowedZones/persistKey` | idle/dock-target/docking/floating/closed/restored | region、焦点、drop zone、keyboard move、布局 schema 测试 |
| Carousel | `index`、`loop`、`orientation`、`onIndexChange` | `index/onIndexChange/items/loop/autoplay/paused` | idle/sliding/dragging/paused/disabled | region、aria-current、上一页、下一页、暂停、方向键 |
| Avatar | `src`、`fallback`、`status`、`onStatusChange` | `src/fallback/name/status/onStatusChange/loading/size` | idle/loading/loaded/error/fallback | image、label、fallback 文案、资源失败不阻塞 |
| AvatarGroup | `items`、`max`、`renderItem` | `items/max/size/overflowLabel` | normal/overflow/hover/focus | group、溢出计数、每个 avatar label 不重复 |
| List | `items`、`renderItem`、`virtualized`、`onItemPress` | `items/getItemKey/renderItem/selection/onActivate/loading/empty` | idle/loading/empty/highlighted/selected/disabled | list/listitem、稳定 key、selection 和 activation 分离 |
| Badge | 无原生独立 Host；由 View/Text组合 | `tone/label/count/size/appearance` | neutral/info/success/warning/danger/disabled | text、状态不能只靠色彩，count 读屏可读 |
| EmptyState | 无原生独立 Host；由 View/Text组合 | `icon/title/description/action/loading/error` | empty/loading/error/recovered | region、标题、动作、重试不重复读图标 |
| Skeleton | 无原生独立 Host；由 View组合 | `shape/count/size/animated/reducedMotion` | hidden/loading/present | loading 状态由父组件设置，不伪装为内容 |

## 编辑、媒体与平台组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态与交互 | 无障碍与验收 |
| --- | --- | --- | --- | --- |
| Editor | `value`、`language`、`selection`、`diagnostics`、`onChange`、`onSelectionChange`、`ref` | `value/onChange/selection/onSelectionChange/readOnly/language/diagnostics/commands` | idle/editing/selection/completing/diagnostic/saving | textbox、language、line/column、快捷键、复制粘贴、资源和撤销 |
| RichEditor | `value/document`、`schema`、`plugins`、`selection`、`onChange`、`ref` | `document/onChange/selection/onSelectionChange/schema/plugins/readOnly/toolbar` | idle/editing/selection/history/markdown/suggestion/saving | textbox、toolbar、heading/list/table/link、键盘命令、粘贴、撤销 |
| TextView | `content`、`links`、`selection`、`styles`、`onLinkPress`、`onSelectionChange` | `content/style/links/onLinkPress/selectable/onSelectionChange` | idle/selecting/link-hover/link-active/invalid-link | document/region、heading、table、link、text selection、copy |
| Terminal | `output`、`input`、`scroll`、`onInput`、`onContextMenu`、`ref` | `output/onInput/readonly/scrollPosition/onScroll/commands/capabilities` | idle/running/waiting-input/error/scrolling/copying | terminal、output live region、输入 label、Escape、Ctrl/Meta 快捷键不冲突 |
| DiffView | `before`、`after`、`mode`、`selection`、`onSelectionChange`、`ref` | `before/after/viewMode/collapsedLines/onSelectionChange/readOnly` | unchanged/added/removed/modified/selected/collapsed | text/grid 或 region、行号、折叠、左右差异和屏幕阅读器摘要 |
| ColorPicker | `value`、`format`、`space`、`open`、`onChange`、`onOpenChange` | `value/onChange/open/onOpenChange/format/alpha/disabled/palette` | closed/open/editing-preview/committed/cancelled/disabled | slider、text field、swatch、格式、透明度、吸管平台说明 |
| ColorArea / Field / Slider / Swatch | 对应 `value`、`channel`、`format`、`disabled`、`onChange` | 与父 ColorPicker 共享受控 value；不允许子组件自行持久化正式值 | idle/dragging/editing/invalid/disabled | adjustable/textbox/slider/swatches、label、ARIA value 和色彩文本 |
| EmojiPicker | `items`、`query`、`open`、`onSelect`、`onOpenChange` | `items/query/onQueryChange/open/onOpenChange/onSelect/recent/skinTone` | closed/searching/highlighted/selecting/closed | grid/option、emoji name、Arrow、Enter、Escape、最近项和肤色说明 |
| TitleBar | `title`、`height`、`controlsOffset`、`windowControl`、`desktop` | 框架只组合窗口属性和 controls，不直接处理平台像素 | normal/dragging/minimized/maximized/full-screen | window title、button role、系统窗口控制和 keyboard shortcut |
| Window | `open`、`kind`、`modal`、`attributes`、`onOpenChange`、`onBoundsChange` | `open/onOpenChange/id/parent/modal/defaultSize/restoreBounds/windowStore` | closed/opening/open/focused/minimized/maximized/full-screen/closing | window title、modal、焦点、关闭原因、placement 和平台菜单 |

## 绘图与媒体组件

| 组件 | 原生关键 Props | 框架包装关键 Props | 状态、交互与验收 |
| --- | --- | --- | --- |
| Plot/Arc/Area/Bar/Dot/Line/Pie/Rule | `data`、`scale`、`domain`、`range`、`accessibility`、`motion` | `data/axes/tooltip/legend/accessibility/motion/empty/loading` | 数据派生由 Store/computed；无渲染副作用；图表值可读和 tooltip 可关闭 |
| Grid/Axis/Label/Sankey/Treemap | `data`、`scale`、`placement`、`sort`、`label`、`accessibility` | `data/options/labelFormatter/a11ySummary/onSelect` | scale/domain/range 可测试；空数据、分组、排序和选择状态明确 |
| Canvas | `draw`、`size`、`onLayout`、`ref` 或平台 host | `commands/resource/width/height/onReady/onError` | ready/dirty/rendering/error/disposed；不在每次 signal 更新重建全部命令 |
| Shader/ShaderEffect/ScreenEffect | `source`、`uniforms`、`transition`、`fallback`、`reducedMotion` | `source/ uniforms/ onError/reducedMotion/paused` | compiling/ready/rendering/error/disposed；shader 源和 uniform 由配置管理 |
| Image | `src`、`status`、`size`、`objectFit`、`onLoad`、`onError` | `src/alt/fallback/loading/onStatusChange/aspectRatio` | idle/loading/loaded/error；资源卸载、失败替代和屏幕阅读器 label |
| Video | `src`、`controls`、`playback`、`on...`、`ref` | `src/controls/preview/poster/autoplay/loop/onStatusChange` | idle/loading/playing/paused/ended/error/disposed；平台自动播放和资源规则 |
| WebView | `src`、`navigation`、`evaluate`、`onError`、`onNavigation`、`ref` | `src/title/onNavigation/onError/capabilities/onReady` | idle/loading/ready/error/unavailable/disposed；capability、网络和卸载必须受控 |

