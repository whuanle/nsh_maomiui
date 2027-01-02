# 组件归档清单 · Component page inventory

[中文方案](README.md) · [English plan](README.en.md) · [指南与应用 / Guides and apps](guides.md)

按安装包和导入路径查找目标页面。文件名在中英文目录相同，分类编号沿用 `map.json` 的 `order`。同一包的二次导出只算一次。下表按现有页面和拟增页面分开，链接指向可提取示例的仓库源码。

Look up each target by package and import path. The two locales share filenames and the numbered categories use the current `map.json` order. Each component counts once across re-exports. Source links point to working examples in this repository.

| 编号 / ID | 分类 / Category | 原有 / Current | 新增 / Add | 合计 / Total |
| --- | --- | ---: | ---: | ---: |
| 10 | 通用 · General | 6 | 14 | 20 |
| 11 | 布局与滚动 · Layout and scrolling | 7 | 33 | 40 |
| 12 | 导航 · Navigation | 8 | 26 | 34 |
| 13 | 表单与输入 · Forms and input | 19 | 17 | 36 |
| 14 | 数据展示 · Data display | 13 | 41 | 54 |
| 15 | 反馈与浮层 · Feedback and overlays | 14 | 35 | 49 |
| 16 | 环境与主题 · Environment and themes | 4 | 19 | 23 |
| 17 | 编辑与绘图 · Editors and graphics | 7 | 34 | 41 |
| | **合计 / Total** | **78** | **219** | **297** |

**读表方法**　旧页按原路径核对，P0 表示已有修订草案。P1 至 P3 表示新增批次。复用栏列出一处已有具名导入的页面。横线表示没有查到这样的导入，正文仍可能提到该组件。404 表示 Gallery 的中英文目标均在预览站返回 404。GitHub 表示中文版当前跳到仓库。

**Reading the table**　Keep existing paths. P0 means a draft edit exists. P1 through P3 identify new pages. Reuse lists one article with a matching named import. A dash means no such import was found, although the prose may mention the component. A 404 means both Gallery links returned 404 on the preview server. GitHub indicates a Chinese link to the repository.

`MotionView` 来自主包。`DesignMotionView` 是设计集 `MotionView` 的文档别名，`PlotGrid` 是绘图包 `Grid` 的别名。请按导入列使用 `as`。页面标题、代码和搜索词都要保留真实导出名。

The core package owns `MotionView`. The design and plotting packages use the documentation aliases `DesignMotionView` and `PlotGrid`. Use `as` in imports and retain the real names in headings, code and search terms.

## maomi-ui

135 个组件 / components · 73 页保留 / existing · 62 页新增 / new

### `maomi-ui`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| 保留 / Keep | `Button` | `Button.md` | 10 | 本页 / Same | `Button` | [按钮](../../src/workbench/pages/ControlExamples.tsx) |
| 保留 / Keep | `Icon` | `Icon.md` | 10 | 本页 / Same | `Icon` | [图标](../../cases/gallery/Icon.tsx) |
| 保留 / Keep | `Link` | `Link.md` | 10 | 本页 / Same | `Link` | [链接](../../cases/gallery/Link.tsx) |
| 保留 / Keep | `Text` | `Text.md` | 10 | 本页 / Same | `Text` | [文本](../../cases/gallery/Text.tsx) |
| 保留 / Keep | `Toggle` | `Toggle.md` | 10 | 本页 / Same | `Toggle` | [切换按钮](../../cases/gallery/Toggle.tsx) |
| 保留 / Keep | `ToggleGroup` | `ToggleGroup.md` | 10 | 本页 / Same | `ToggleGroup` | [切换按钮组](../../cases/gallery/ToggleGroup.tsx) |
| 保留 / Keep | `ResizablePanel` | `ResizablePanel.md` | 11 | 本页 / Same | `ResizablePanel` | [可调面板](../../cases/gallery/ResizablePanel.tsx) |
| 保留 / Keep | `ResizablePanelGroup` | `ResizablePanelGroup.md` | 11 | 本页 / Same | `ResizablePanelGroup` | [面板组](../../cases/gallery/ResizablePanelGroup.tsx) |
| 保留 / Keep | `Scroll` | `Scroll.md` | 11 | 本页 / Same | `Scroll` | [滚动容器](../../cases/gallery/Scroll.tsx) |
| 保留 / Keep | `Separator` | `Separator.md` | 11 | 本页 / Same | `Separator` | [分隔线](../../cases/gallery/Separator.tsx) |
| 保留 / Keep | `Spacer` | `Spacer.md` | 11 | 本页 / Same | `Spacer` | [弹性间距](../../cases/gallery/Spacer.tsx) |
| 保留 / Keep | `SplitView` | `SplitView.md` | 11 | 本页 / Same | `SplitView` | [分栏视图](../../cases/gallery/SplitView.tsx) |
| 保留 / Keep | `View` | `View.md` | 11 | 本页 / Same | `View` | [布局容器](../../cases/gallery/View.tsx) |
| 保留 / Keep | `BottomNavigation` | `BottomNavigation.md` | 12 | 本页 / Same | `BottomNavigation` | [底部导航](../../src/workbench/pages/ControlExamples.tsx) |
| 保留 / Keep | `Command` | `Command.md` | 12 | 本页 / Same | `Command` | [命令面板](../../cases/controls-interaction.tsx) |
| 保留 / Keep | `ContextMenu` | `ContextMenu.md` | 12 | 本页 / Same | `ContextMenu` | [右键菜单](../../cases/gallery/ContextMenu.tsx) |
| 保留 / Keep | `Menu` | `Menu.md` | 12 | 本页 / Same | `Menu` | [下拉菜单](../../cases/gallery/Menu.tsx) |
| 保留 / Keep | `Pagination` | `Pagination.md` | 12 | 本页 / Same | `Pagination` | [分页](../../cases/gallery/Pagination.tsx) |
| 保留 / Keep | `RouterView` | `RouterView.md` | 12 | 本页 / Same | `RouterView` | [页面路由](../../cases/router.tsx) |
| 保留 / Keep | `Tabs` | `Tabs.md` | 12 | 本页 / Same | `Tabs` | [选项卡](../../cases/gallery/Tabs.tsx) |
| 保留 / Keep | `Toolbar` | `Toolbar.md` | 12 | 本页 / Same | `Toolbar` | [工具栏](../../cases/gallery/Toolbar.tsx) |
| 保留 / Keep | `Calendar` | `Calendar.md` | 13 | 本页 / Same | `Calendar` | [日历](../../cases/gallery/Calendar.tsx) |
| 保留 / Keep | `Checkbox` | `Checkbox.md` | 13 | 本页 / Same | `Checkbox` | [复选框](../../cases/gallery/Checkbox.tsx) |
| 保留 / Keep | `Combobox` | `Combobox.md` | 13 | 本页 / Same | `Combobox` | [组合输入框](../../cases/gallery/Combobox.tsx) |
| 保留 / Keep | `DatePicker` | `DatePicker.md` | 13 | 本页 / Same | `DatePicker` | [日期选择器](../../cases/gallery/DatePicker.tsx) |
| 保留 / Keep | `FileUpload` | `FileUpload.md` | 13 | 本页 / Same | `FileUpload` | [文件选择与上传](../../src/workbench/pages/ControlExamples.tsx) |
| 保留 / Keep | `FilterBar` | `FilterBar.md` | 13 | 本页 / Same | `FilterBar` | [筛选栏](../../cases/gallery/FilterBar.tsx) |
| 保留 / Keep | `Form` | `Form.md` | 13 | 本页 / Same | `Form` | [表单](../../cases/gallery/Form.tsx) |
| 保留 / Keep | `FormField` | `FormField.md` | 13 | 本页 / Same | `FormField` | [表单字段](../../cases/gallery/FormField.tsx) |
| 保留 / Keep | `NumberInput` | `NumberInput.md` | 13 | 本页 / Same | `NumberInput` | [数字输入框](../../cases/gallery/NumberInput.tsx) |
| 保留 / Keep | `OtpInput` | `OtpInput.md` | 13 | 本页 / Same | `OtpInput` | [验证码](../../cases/gallery/OtpInput.tsx) |
| 保留 / Keep | `Radio` | `Radio.md` | 13 | 本页 / Same | `Radio` | [单选框](../../cases/gallery/Radio.tsx) |
| 保留 / Keep | `RadioGroup` | `RadioGroup.md` | 13 | 本页 / Same | `RadioGroup` | [单选组](../../cases/gallery/RadioGroup.tsx) |
| 保留 / Keep | `SearchBox` | `SearchBox.md` | 13 | 本页 / Same | `SearchBox` | [搜索框](../../cases/gallery/SearchBox.tsx) |
| 保留 / Keep | `Select` | `Select.md` | 13 | 本页 / Same | `Select` | [选择器](../../cases/gallery/Select.tsx) |
| 保留 / Keep | `Slider` | `Slider.md` | 13 | 本页 / Same | `Slider` | [滑块](../../cases/gallery/Slider.tsx) |
| 保留 / Keep | `Switch` | `Switch.md` | 13 | 本页 / Same | `Switch` | [开关](../../cases/gallery/Switch.tsx) |
| 保留 / Keep | `TextArea` | `TextArea.md` | 13 | 本页 / Same | `TextArea` | [多行输入框](../../cases/gallery/TextArea.tsx) |
| 保留 / Keep | `TextField` | `TextField.md` | 13 | 本页 / Same | `TextField` | [文本输入框](../../cases/gallery/TextField.tsx) |
| 保留 / Keep | `TimeField` | `TimeField.md` | 13 | 本页 / Same | `TimeField` | [时间输入框](../../cases/gallery/TimeField.tsx) |
| 保留 / Keep | `Accordion` | `Accordion.md` | 14 | 本页 / Same | `Accordion` | [手风琴](../../cases/gallery/Accordion.tsx) |
| 保留 / Keep | `Avatar` | `Avatar.md` | 14 | 本页 / Same | `Avatar` | [头像](../../cases/gallery/Avatar.tsx) |
| 保留 / Keep | `AvatarGroup` | `AvatarGroup.md` | 14 | 本页 / Same | `AvatarGroup` | [头像组](../../cases/gallery/AvatarGroup.tsx) |
| 保留 / Keep | `Badge` | `Badge.md` | 14 | 本页 / Same | `Badge` | [徽标](../../cases/gallery/Badge.tsx) |
| 保留 / Keep | `Collapsible` | `Collapsible.md` | 14 | 本页 / Same | `Collapsible` | [折叠面板](../../cases/gallery/Collapsible.tsx) |
| 保留 / Keep | `DataTable` | `DataTable.md` | 14 | 本页 / Same | `DataTable` | [数据表格](../../cases/gallery/DataTable.tsx) |
| 保留 / Keep | `Image` | `Image.md` | 14 | 本页 / Same | `Image` | [图片](../../cases/gallery/Image.tsx) |
| 保留 / Keep | `Inspector` | `Inspector.md` | 14 | 本页 / Same | `Inspector` | [详情面板](../../cases/gallery/Inspector.tsx) |
| 保留 / Keep | `List` | `List.md` | 14 | 本页 / Same | `List` | [虚拟列表](../../cases/gallery/List.tsx) |
| 保留 / Keep | `Svg` | `Svg.md` | 14 | 本页 / Same | `Svg` | [矢量图](../../cases/controls-interaction.tsx) |
| 保留 / Keep | `Table` | `Table.md` | 14 | 本页 / Same | `Table` | [静态表格](../../cases/gallery/Table.tsx) |
| 保留 / Keep | `Tree` | `Tree.md` | 14 | 本页 / Same | `Tree` | [树形目录](../../cases/gallery/Tree.tsx) |
| 保留 / Keep | `Dialog` | `Dialog.md` | 15 | 本页 / Same | `Dialog` | [对话框](../../cases/dialog-gallery.tsx) |
| 保留 / Keep | `EmptyState` | `EmptyState.md` | 15 | 本页 / Same | `EmptyState` | [空状态](../../cases/gallery/EmptyState.tsx) |
| 保留 / Keep | `FeedbackProvider` | `FeedbackProvider.md` | 15 | 本页 / Same | `FeedbackProvider` | [窗口反馈](../../cases/gallery/FeedbackProvider.tsx) |
| 保留 / Keep | `HoverCard` | `HoverCard.md` | 15 | 本页 / Same | `HoverCard` | [悬停卡片](../../cases/gallery/HoverCard.tsx) |
| 保留 / Keep | `Message` | `Message.md` | 15 | 本页 / Same | `Message` | [全局提示](../../cases/gallery/Message.tsx) |
| 保留 / Keep | `Notify` | `Notify.md` | 15 | 本页 / Same | `Notify` | [通知提醒](../../cases/gallery/Notify.tsx) |
| 保留 / Keep | `Overlay` | `Overlay.md` | 15 | 本页 / Same | `Overlay` | [锚点浮层](../../cases/gallery/Overlay.tsx) |
| 保留 / Keep | `Popover` | `Popover.md` | 15 | 本页 / Same | `Popover` | [气泡卡片](../../cases/gallery/Popover.tsx) |
| 保留 / Keep | `Progress` | `Progress.md` | 15 | 本页 / Same | `Progress` | [进度条](../../cases/gallery/Progress.tsx) |
| 保留 / Keep | `Sheet` | `Sheet.md` | 15 | 本页 / Same | `Sheet` | [抽屉](../../cases/gallery/Sheet.tsx) |
| 保留 / Keep | `Skeleton` | `Skeleton.md` | 15 | 本页 / Same | `Skeleton` | [骨架屏](../../cases/gallery/Skeleton.tsx) |
| 保留 / Keep | `Toast` | `Toast.md` | 15 | 本页 / Same | `Toast` | [轻提示](../../cases/gallery/Toast.tsx) |
| 保留 / Keep | `ToastStack` | `ToastStack.md` | 15 | 本页 / Same | `ToastStack` | [提示队列](../../cases/gallery/ToastStack.tsx) |
| 保留 / Keep | `Tooltip` | `Tooltip.md` | 15 | 本页 / Same | `Tooltip` | [文字提示](../../cases/gallery/Tooltip.tsx) |
| 保留 / Keep | `EnvironmentProvider` | `EnvironmentProvider.md` | 16 | 本页 / Same | `EnvironmentProvider` | [应用环境](../../cases/gallery/EnvironmentProvider.tsx) |
| 保留 / Keep | `I18nProvider` | `I18nProvider.md` | 16 | 本页 / Same | `I18nProvider` | [多语言](../../cases/gallery/I18nProvider.tsx) |
| 保留 / Keep | `PlatformProvider` | `PlatformProvider.md` | 16 | 本页 / Same | `PlatformProvider` | [平台环境](../../cases/gallery/PlatformProvider.tsx) |
| 保留 / Keep | `ThemeProvider` | `ThemeProvider.md` | 16 | 本页 / Same | `ThemeProvider` | [主题配置](../../cases/gallery/ThemeProvider.tsx) |
| P1 | `AdaptiveLayout` | `AdaptiveLayout.md` | 11 | — | **404** | [自适应布局](../../cases/gallery/AdaptiveLayout.tsx) |
| P1 | `AspectRatio` | `AspectRatio.md` | 11 | — | **404** | [宽高比](../../cases/gallery/AspectRatio.tsx) |
| P1 | `Center` | `Center.md` | 11 | — | **404** | [居中布局](../../cases/gallery/Center.tsx) |
| P1 | `Container` | `Container.md` | 11 | — | **404** | [限宽容器](../../cases/gallery/Container.tsx) |
| P1 | `DragDropProvider` | `DragDropProvider.md` | 11 | `drag-drop.md` | **404** | [拖放提供器](../../cases/gallery/DragDropProvider.tsx) |
| P1 | `Draggable` | `Draggable.md` | 11 | `drag-drop.md` | **404** | [可拖动元素](../../cases/gallery/Draggable.tsx) |
| P1 | `DropZone` | `DropZone.md` | 11 | `drag-drop.md` | **404** | [放置区域](../../cases/gallery/DropZone.tsx) |
| P1 | `Grid` | `Grid.md` | 11 | `adaptive-layout.md` | **404** | [网格](../../cases/gallery/Grid.tsx) |
| P1 | `GridItem` | `GridItem.md` | 11 | `adaptive-layout.md` | **404** | [网格项](../../cases/gallery/GridItem.tsx) |
| P1 | `HStack` | `HStack.md` | 11 | — | **404** | [水平堆叠](../../cases/gallery/HStack.tsx) |
| P1 | `KeyboardAvoidingView` | `KeyboardAvoidingView.md` | 11 | `commands-focus.md` | **404** | [键盘避让](../../cases/gallery/KeyboardAvoidingView.tsx) |
| P1 | `MasterDetail` | `MasterDetail.md` | 11 | `adaptive-layout.md` | **404** | [主从视图](../../cases/gallery/MasterDetail.tsx) |
| P1 | `PullToRefresh` | `PullToRefresh.md` | 11 | `mobile-interactions.md` | **404** | [下拉刷新](../../cases/gallery/PullToRefresh.tsx) |
| P1 | `SafeArea` | `SafeArea.md` | 11 | — | **404** | [安全区域](../../cases/gallery/SafeArea.tsx) |
| P1 | `Scaffold` | `Scaffold.md` | 11 | — | **404** | [页面框架](../../cases/gallery/Scaffold.tsx) |
| P1 | `Stack` | `Stack.md` | 11 | — | **404** | [堆叠布局](../../cases/gallery/Stack.tsx) |
| P1 | `UniformGrid` | `UniformGrid.md` | 11 | — | **404** | [均分网格](../../cases/gallery/UniformGrid.tsx) |
| P1 | `VStack` | `VStack.md` | 11 | — | **404** | [垂直堆叠](../../cases/gallery/VStack.tsx) |
| P1 | `Wrap` | `Wrap.md` | 11 | `data-grid.md` | **404** | [自动换行](../../cases/gallery/Wrap.tsx) |
| P1 | `CommandScope` | `CommandScope.md` | 12 | `commands-focus.md` | **404** | [命令作用域](../../cases/gallery/CommandScope.tsx) |
| P1 | `DataGrid` | `DataGrid.md` | 14 | `data-grid.md` | `data-grid` | [可编辑表格](../../src/workbench/pages/FrameworkExamples.tsx) |
| P1 | `ActionSheet` | `ActionSheet.md` | 15 | `mobile-interactions.md` | **404** | [操作面板](../../cases/gallery/ActionSheet.tsx) |
| P1 | `BottomSheet` | `BottomSheet.md` | 15 | `mobile-interactions.md` | **404** | [底部面板](../../cases/gallery/BottomSheet.tsx) |
| P1 | `OverlayProvider` | `OverlayProvider.md` | 15 | `overlay-manager.md` | **404** | [浮层提供器](../../cases/gallery/OverlayProvider.tsx) |
| P1 | `TaskCenterView` | `TaskCenterView.md` | 15 | `async-tasks.md` | **404** | [任务中心](../../cases/gallery/TaskCenterView.tsx) |
| P1 | `ApplicationProvider` | `ApplicationProvider.md` | 16 | `application-modules.md` | **404** | [应用提供器](../../cases/gallery/ApplicationProvider.tsx) |
| P1 | `AsyncBoundary` | `AsyncBoundary.md` | 16 | `async-tasks.md` | **404** | [异步边界](../../cases/gallery/AsyncBoundary.tsx) |
| P1 | `ContextBridge` | `ContextBridge.md` | 16 | `context.md` | **404** | [上下文桥接](../../cases/gallery/ContextBridge.tsx) |
| P1 | `DiagnosticsProvider` | `DiagnosticsProvider.md` | 16 | `diagnostics.md` | **404** | [诊断提供器](../../cases/gallery/DiagnosticsProvider.tsx) |
| P1 | `ErrorBoundary` | `ErrorBoundary.md` | 16 | `async-tasks.md` | **404** | [错误边界](../../cases/gallery/ErrorBoundary.tsx) |
| P1 | `FocusScope` | `FocusScope.md` | 16 | `commands-focus.md` | **404** | [焦点作用域](../../cases/gallery/FocusScope.tsx) |
| P1 | `MotionView` | `MotionView.md` | 16 | `motion.md` | **404** | [基础动效](../../cases/gallery/CoreMotionView.tsx) |
| P1 | `ServiceProvider` | `ServiceProvider.md` | 16 | `application-modules.md` | **404** | [服务提供器](../../cases/gallery/ServiceProvider.tsx) |
| P1 | `UndoProvider` | `UndoProvider.md` | 16 | — | **404** | [撤销与重做](../../cases/gallery/UndoProvider.tsx) |

### `maomi-ui/emoji`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | `EmojiPicker` | `EmojiPicker.md` | 13 | — | **404** | [表情选择器](../../cases/gallery/EmojiPicker.tsx) |

### `maomi-ui/experimental`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| 保留 / Keep | `ColorPicker` | `ColorPicker.md` | 17 | 本页 / Same | `ColorPicker` | [颜色选择器](../../cases/gallery/ColorPicker.tsx) |
| P1 | `DockArea` | `DockArea.md` | 11 | — | **404** | [停靠区域](../../cases/gallery/DockArea.tsx) |
| P1 | `Carousel` | `Carousel.md` | 12 | — | **404** | [轮播](../../cases/gallery/Carousel.tsx) |
| P1 | `CarouselContent` | `CarouselContent.md` | 12 | — | **404** | [轮播内容](../../cases/gallery/CarouselContent.tsx) |
| P1 | `CarouselItem` | `CarouselItem.md` | 12 | — | **404** | [轮播项](../../cases/gallery/CarouselItem.tsx) |
| P1 | `CarouselNext` | `CarouselNext.md` | 12 | — | **404** | [下一张](../../cases/gallery/CarouselNext.tsx) |
| P1 | `CarouselPagination` | `CarouselPagination.md` | 12 | — | **404** | [轮播分页](../../cases/gallery/CarouselPagination.tsx) |
| P1 | `CarouselPaginationItem` | `CarouselPaginationItem.md` | 12 | — | **404** | [轮播页码](../../cases/gallery/CarouselPaginationItem.tsx) |
| P1 | `CarouselPrevious` | `CarouselPrevious.md` | 12 | — | **404** | [上一张](../../cases/gallery/CarouselPrevious.tsx) |
| P1 | `ColorArea` | `ColorArea.md` | 13 | `ColorPicker.md` | **404** | [颜色区域](../../cases/gallery/ColorArea.tsx) |
| P1 | `ColorEyeDropper` | `ColorEyeDropper.md` | 13 | — | **404** | [屏幕取色器](../../cases/gallery/ColorEyeDropper.tsx) |
| P1 | `ColorField` | `ColorField.md` | 13 | `ColorPicker.md` | **404** | [颜色输入框](../../cases/gallery/ColorField.tsx) |
| P1 | `ColorSlider` | `ColorSlider.md` | 13 | `ColorPicker.md` | **404** | [颜色滑块](../../cases/gallery/ColorSlider.tsx) |
| P1 | `ColorSwatch` | `ColorSwatch.md` | 13 | `ColorPicker.md` | **404** | [色块](../../cases/gallery/ColorSwatch.tsx) |

### `maomi-ui/platform`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| 保留 / Keep | `Canvas` | `Canvas.md` | 17 | 本页 / Same | `Canvas` | [画布](../../cases/gallery/Canvas.tsx) |
| 保留 / Keep | `PlatformGate` | `PlatformGate.md` | 17 | 本页 / Same | `PlatformGate` | [平台能力检测](../../cases/gallery/PlatformGate.tsx) |
| P1 | `CustomWindow` | `CustomWindow.md` | 11 | `component-styles.md` | **404** | [自定义窗口](../../cases/gallery/CustomWindow.tsx) |
| P1 | `FloatingHandle` | `FloatingHandle.md` | 11 | — | **404** | [悬浮拖动手柄](../../cases/gallery/FloatingHandle.tsx) |
| P1 | `FloatingWindow` | `FloatingWindow.md` | 11 | — | **404** | [悬浮窗](../../cases/gallery/FloatingWindow.tsx) |
| P1 | `Scrollbar` | `Scrollbar.md` | 11 | — | **404** | [滚动条](../../cases/gallery/Scrollbar.tsx) |
| P1 | `TitleBar` | `TitleBar.md` | 11 | — | **404** | [原生标题栏](../../cases/gallery/TitleBar.tsx) |
| P1 | `Window` | `Window.md` | 11 | `app-links.md` | **404** | [原生窗口](../../cases/gallery/Window.tsx) |
| P1 | `WindowAdapter` | `WindowAdapter.md` | 11 | `application-modules.md` | **404** | [窗口适配器](../../cases/gallery/WindowAdapter.tsx) |
| P1 | `WindowHost` | `WindowHost.md` | 11 | `window-host.md` | **404** | [窗口宿主](../../cases/gallery/WindowHost.tsx) |
| P1 | `WindowManagerProvider` | `WindowManagerProvider.md` | 11 | `window-host.md` | **404** | [窗口管理提供器](../../cases/gallery/WindowManagerProvider.tsx) |
| P1 | `WindowTitleBar` | `WindowTitleBar.md` | 11 | — | **404** | [窗口标题栏](../../cases/gallery/WindowTitleBar.tsx) |
| P1 | `MenuBar` | `MenuBar.md` | 12 | — | **404** | [原生菜单栏](../../cases/gallery/MenuBar.tsx) |
| P1 | `NavPage` | `NavPage.md` | 12 | — | **404** | [导航页面](../../cases/gallery/NavPage.tsx) |
| P1 | `NavStack` | `NavStack.md` | 12 | — | **404** | [导航栈](../../cases/gallery/NavStack.tsx) |
| P1 | `PlatformServicesProvider` | `PlatformServicesProvider.md` | 16 | `platform-services.md` | **404** | [平台服务提供器](../../cases/gallery/PlatformServicesProvider.tsx) |

## maomi-ui-designs

79 个组件 / components · 0 页保留 / existing · 79 页新增 / new

### `maomi-ui-designs`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P2 | `CopyButton` | `CopyButton.md` | 10 | — | GitHub | [复制按钮](../../cases/widgets.tsx) |
| P2 | `FavoriteButton` | `FavoriteButton.md` | 10 | — | GitHub | [收藏按钮](../../cases/widgets.tsx) |
| P2 | `LikeButton` | `LikeButton.md` | 10 | — | GitHub | [点赞按钮](../../cases/widgets.tsx) |
| P2 | `Loader` | `Loader.md` | 15 | — | GitHub | [加载动画](../../cases/widgets.tsx) |
| P2 | `LoadingBar` | `LoadingBar.md` | 15 | — | GitHub | [加载条](../../cases/widgets.tsx) |
| P2 | `LoadingText` | `LoadingText.md` | 15 | — | GitHub | [加载文字](../../cases/widgets.tsx) |
| P2 | `ProgressRing` | `ProgressRing.md` | 15 | — | GitHub | [进度环](../../cases/widgets.tsx) |
| P2 | `Spin` | `Spin.md` | 15 | — | GitHub | [加载指示器](../../cases/widgets.tsx) |
| P2 | `TypingIndicator` | `TypingIndicator.md` | 15 | — | GitHub | [输入指示器](../../cases/widgets.tsx) |
| P2 | `MotionView as DesignMotionView` | `DesignMotionView.md` | 16 | — | `motion` | [设计集动效](../../cases/motion.tsx) |
| P2 | `DesignProvider` | `DesignProvider.md` | 16 | — | GitHub | [设计预设](../../cases/widgets.tsx) |
| P2 | `MotionGroup` | `MotionGroup.md` | 16 | — | `motion` | [分组动效](../../cases/motion.tsx) |
| P2 | `MotionSwitch` | `MotionSwitch.md` | 16 | — | `motion` | [切换动效](../../cases/motion.tsx) |

### `maomi-ui-designs/desktop`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P2 | `AnimatedSubmit` | `AnimatedSubmit.md` | 10 | — | `desktop` | [提交动画](../../apps/desktop-studio/Examples.tsx) |
| P2 | `AsyncActionButton` | `AsyncActionButton.md` | 10 | — | `desktop` | [异步操作按钮](../../cases/desktop-studio.tsx) |
| P2 | `BurstReaction` | `BurstReaction.md` | 10 | — | `desktop` | [动效回应](../../apps/desktop-studio/Examples.tsx) |
| P2 | `CartButton` | `CartButton.md` | 10 | — | `desktop` | [加入购物车](../../apps/desktop-studio/Examples.tsx) |
| P2 | `CopyFeedback` | `CopyFeedback.md` | 10 | — | `desktop` | [复制反馈](../../apps/desktop-studio/Examples.tsx) |
| P2 | `DiscardTarget` | `DiscardTarget.md` | 10 | — | `desktop` | [丢弃区域](../../apps/desktop-studio/Examples.tsx) |
| P2 | `LockSwitch` | `LockSwitch.md` | 10 | — | `desktop` | [锁定开关](../../apps/desktop-studio/Examples.tsx) |
| P2 | `PlayToggle` | `PlayToggle.md` | 10 | — | `desktop` | [播放开关](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ThemeSwitch` | `ThemeSwitch.md` | 10 | — | `desktop` | [主题切换](../../apps/desktop-studio/Examples.tsx) |
| P2 | `UndoAction` | `UndoAction.md` | 10 | — | `desktop` | [撤销操作](../../apps/desktop-studio/Examples.tsx) |
| P2 | `CompactAccordion` | `CompactAccordion.md` | 12 | — | `desktop` | [紧凑手风琴](../../apps/desktop-studio/Examples.tsx) |
| P2 | `FlipCalendar` | `FlipCalendar.md` | 12 | — | `desktop` | [翻页日历](../../apps/desktop-studio/Examples.tsx) |
| P2 | `FlipCard` | `FlipCard.md` | 12 | — | `desktop` | [翻转卡片](../../apps/desktop-studio/Examples.tsx) |
| P2 | `PageStepper` | `PageStepper.md` | 12 | — | `desktop` | [翻页器](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ScrollCue` | `ScrollCue.md` | 12 | — | `desktop` | [滚动提示](../../apps/desktop-studio/Examples.tsx) |
| P2 | `SlideDeck` | `SlideDeck.md` | 12 | — | `desktop` | [幻灯片](../../apps/desktop-studio/Examples.tsx) |
| P2 | `SlidingTabs` | `SlidingTabs.md` | 12 | — | `desktop` | [滑动选项卡](../../apps/desktop-studio/Examples.tsx) |
| P2 | `StepTrack` | `StepTrack.md` | 12 | — | `desktop` | [步骤条](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ToolLauncher` | `ToolLauncher.md` | 12 | — | `component-styles` | [工具启动器](../../cases/kits.tsx) |
| P2 | `CheckTags` | `CheckTags.md` | 13 | — | `desktop` | [多选标签](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ExpandingSearch` | `ExpandingSearch.md` | 13 | — | `desktop` | [展开式搜索](../../apps/desktop-studio/Examples.tsx) |
| P2 | `PinDots` | `PinDots.md` | 13 | — | `desktop` | [数字密码](../../apps/desktop-studio/Examples.tsx) |
| P2 | `QuantityStepper` | `QuantityStepper.md` | 13 | — | `desktop` | [数量步进器](../../apps/desktop-studio/Examples.tsx) |
| P2 | `RevealField` | `RevealField.md` | 13 | — | `desktop` | [密码显隐](../../apps/desktop-studio/Examples.tsx) |
| P2 | `StarRating` | `StarRating.md` | 13 | — | `desktop` | [星级评分](../../apps/desktop-studio/Examples.tsx) |
| P2 | `StrengthField` | `StrengthField.md` | 13 | — | `desktop` | [密码强度](../../apps/desktop-studio/Examples.tsx) |
| P2 | `TiltSlider` | `TiltSlider.md` | 13 | — | `desktop` | [倾斜滑块](../../apps/desktop-studio/Examples.tsx) |
| P2 | `VolumeSlider` | `VolumeSlider.md` | 13 | — | `desktop` | [音量滑块](../../apps/desktop-studio/Examples.tsx) |
| P2 | `Countdown` | `Countdown.md` | 14 | — | `desktop` | [倒计时](../../apps/desktop-studio/Examples.tsx) |
| P2 | `DesktopConnectionPanel` | `DesktopConnectionPanel.md` | 14 | — | `desktop` | [连接面板](../../cases/desktop-studio.tsx) |
| P2 | `DesktopGauge` | `DesktopGauge.md` | 14 | — | `desktop` | [桌面仪表](../../cases/desktop-studio.tsx) |
| P2 | `RollingNumber` | `RollingNumber.md` | 14 | — | `desktop` | [滚动数字](../../apps/desktop-studio/Examples.tsx) |
| P2 | `SweepClock` | `SweepClock.md` | 14 | — | `desktop` | [扫秒时钟](../../apps/desktop-studio/Examples.tsx) |
| P2 | `TransferItem` | `TransferItem.md` | 14 | — | `desktop` | [传输任务](../../cases/desktop-studio.tsx) |
| P2 | `TrendLine` | `TrendLine.md` | 14 | — | `desktop` | [迷你趋势线](../../apps/desktop-studio/Examples.tsx) |
| P2 | `WaveMeter` | `WaveMeter.md` | 14 | — | `desktop` | [波形仪](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ArticleSkeleton` | `ArticleSkeleton.md` | 15 | — | `desktop` | [文章骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `AvatarStack` | `AvatarStack.md` | 15 | — | `desktop` | [头像堆叠](../../apps/desktop-studio/Examples.tsx) |
| P2 | `BatteryLevel` | `BatteryLevel.md` | 15 | — | `desktop` | [电池电量](../../apps/desktop-studio/Examples.tsx) |
| P2 | `CardSkeleton` | `CardSkeleton.md` | 15 | — | `desktop` | [卡片骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ChatSkeleton` | `ChatSkeleton.md` | 15 | — | `desktop` | [对话骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ChatTyping` | `ChatTyping.md` | 15 | — | `desktop` | [正在输入](../../apps/desktop-studio/Examples.tsx) |
| P2 | `DashboardSkeleton` | `DashboardSkeleton.md` | 15 | — | `desktop` | [看板骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `DecodeText` | `DecodeText.md` | 15 | — | `desktop` | [文字解码](../../apps/desktop-studio/Examples.tsx) |
| P2 | `FingerprintScan` | `FingerprintScan.md` | 15 | — | `desktop` | [指纹扫描动画](../../apps/desktop-studio/Examples.tsx) |
| P2 | `FormSkeleton` | `FormSkeleton.md` | 15 | — | `desktop` | [表单骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `GallerySkeleton` | `GallerySkeleton.md` | 15 | — | `desktop` | [图库骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `InboxBadge` | `InboxBadge.md` | 15 | — | `desktop` | [收件箱角标](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ListSkeleton` | `ListSkeleton.md` | 15 | — | `desktop` | [列表骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `NoticeStack` | `NoticeStack.md` | 15 | — | `desktop` | [通知队列](../../apps/desktop-studio/Examples.tsx) |
| P2 | `Presence` | `Presence.md` | 15 | — | `desktop` | [在线状态](../../apps/desktop-studio/Examples.tsx) |
| P2 | `ProfileSkeleton` | `ProfileSkeleton.md` | 15 | — | `desktop` | [个人信息骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `SegmentedRing` | `SegmentedRing.md` | 15 | — | `desktop` | [分段进度环](../../apps/desktop-studio/Examples.tsx) |
| P2 | `SignalStrength` | `SignalStrength.md` | 15 | — | `desktop` | [信号强度](../../apps/desktop-studio/Examples.tsx) |
| P2 | `TableSkeleton` | `TableSkeleton.md` | 15 | — | `desktop` | [表格骨架屏](../../apps/desktop-studio/Examples.tsx) |
| P2 | `TransferProgress` | `TransferProgress.md` | 15 | — | `desktop` | [传输进度](../../apps/desktop-studio/Examples.tsx) |
| P2 | `VoicePulse` | `VoicePulse.md` | 15 | — | `desktop` | [语音脉冲](../../apps/desktop-studio/Examples.tsx) |

### `maomi-ui-designs/glass`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P2 | `GlassButton` | `GlassButton.md` | 10 | — | GitHub | [玻璃按钮](../../cases/glass.tsx) |
| P2 | `GlassDock` | `GlassDock.md` | 12 | — | GitHub | [玻璃停靠栏](../../cases/glass.tsx) |
| P2 | `GlassSegmented` | `GlassSegmented.md` | 12 | — | GitHub | [玻璃分段选择](../../cases/glass.tsx) |
| P2 | `GlassSidebar` | `GlassSidebar.md` | 12 | — | GitHub | [玻璃侧栏](../../cases/glass.tsx) |
| P2 | `GlassFan` | `GlassFan.md` | 16 | — | GitHub | [扇形玻璃面板](../../cases/glass-studio.tsx) |
| P2 | `GlassFrame` | `GlassFrame.md` | 16 | — | GitHub | [玻璃边框](../../cases/glass-studio.tsx) |
| P2 | `GlassPanel` | `GlassPanel.md` | 16 | — | GitHub | [玻璃面板](../../cases/glass-studio.tsx) |
| P2 | `GlassProvider` | `GlassProvider.md` | 16 | — | GitHub | [玻璃材质配置](../../cases/glass-studio.tsx) |
| P2 | `GlassSurface` | `GlassSurface.md` | 16 | — | GitHub | [玻璃表面](../../cases/glass.tsx) |

## maomi-ui-editor

5 个组件 / components · 3 页保留 / existing · 2 页新增 / new

### `maomi-ui-editor`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | `DiffView` | `DiffView.md` | 17 | 本页 / Same | `DiffView` | [差异对照](../../cases/adapter-views.tsx) |
| P0 | `Editor` | `Editor.md` | 17 | 本页 / Same | `Editor` | [代码编辑器](../../cases/adapter-views.tsx) |
| P2 | `EditorToolbar` | `EditorToolbar.md` | 17 | — | `Editor` | [编辑器工具栏](../../cases/editor-studio.tsx) |

### `maomi-ui-editor/rich`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P2 | `RichEditor` | `RichEditor.md` | 17 | — | `Editor` | [富文本编辑器](../../cases/editor-studio.tsx) |

### `maomi-ui-editor/view`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | `TextView` | `TextView.md` | 17 | 本页 / Same | `TextView` | [文档阅读器](../../cases/adapter-views.tsx) |

## maomi-ui-chat

13 个组件 / components · 0 页保留 / existing · 13 页新增 / new

### `maomi-ui-chat`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P2 | `ChatPanel` | `ChatPanel.md` | 11 | `ai-chat.md` | `ai-chat` | [对话面板](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ChatTimeline` | `ChatTimeline.md` | 11 | — | `ai-chat` | [消息时间线](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ConversationList` | `ConversationList.md` | 11 | — | `ai-chat` | [会话列表](../../examples/ai-assistant/Studio.tsx) |
| P2 | `VersionPicker` | `VersionPicker.md` | 12 | — | `ai-chat` | [分支版本选择](../../examples/ai-assistant/Studio.tsx) |
| P2 | `AttachmentTray` | `AttachmentTray.md` | 13 | — | `ai-chat` | [附件栏](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ChatComposer` | `ChatComposer.md` | 13 | — | `ai-chat` | [对话输入框](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ChatMessage` | `ChatMessage.md` | 14 | — | `ai-chat` | [对话消息](../../examples/ai-assistant/Studio.tsx) |
| P2 | `MarkdownPart` | `MarkdownPart.md` | 14 | — | `ai-chat` | [Markdown消息片段](../../examples/ai-assistant/Studio.tsx) |
| P2 | `SourceList` | `SourceList.md` | 14 | — | `ai-chat` | [来源列表](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ApprovalCard` | `ApprovalCard.md` | 15 | `ai-tools.md` | `ai-chat` | [审批卡片](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ContextNotice` | `ContextNotice.md` | 15 | — | `ai-chat` | [上下文提示](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ThinkingDots` | `ThinkingDots.md` | 15 | — | `ai-chat` | [思考指示器](../../examples/ai-assistant/Studio.tsx) |
| P2 | `ToolCallCard` | `ToolCallCard.md` | 15 | — | `ai-chat` | [工具调用卡片](../../examples/ai-assistant/Studio.tsx) |

## maomi-ui-plot

52 个组件 / components · 1 页保留 / existing · 51 页新增 / new

### `maomi-ui-plot`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | `Plot` | `Plot.md` | 17 | 本页 / Same | `Plot` | [图表](../../cases/gallery/Plot.tsx) |
| P3 | `BidirectionalBarPlot` | `BidirectionalBarPlot.md` | 14 | — | `Plot` | [对称条形图](../../cases/gallery/BidirectionalBarPlot.tsx) |
| P3 | `BoxPlot` | `BoxPlot.md` | 14 | — | `Plot` | [箱线图](../../cases/gallery/BoxPlot.tsx) |
| P3 | `BulletPlot` | `BulletPlot.md` | 14 | — | `Plot` | [子弹图](../../cases/gallery/BulletPlot.tsx) |
| P3 | `CandlestickPlot` | `CandlestickPlot.md` | 14 | — | `Plot` | [K 线图](../../cases/gallery/CandlestickPlot.tsx) |
| P3 | `CirclePackingPlot` | `CirclePackingPlot.md` | 14 | — | `Plot` | [圆形打包图](../../cases/gallery/CirclePackingPlot.tsx) |
| P3 | `ComboPlot` | `ComboPlot.md` | 14 | — | `Plot` | [组合图](../../cases/gallery/ComboPlot.tsx) |
| P3 | `FunnelPlot` | `FunnelPlot.md` | 14 | — | `Plot` | [漏斗图](../../cases/gallery/FunnelPlot.tsx) |
| P3 | `GaugePlot` | `GaugePlot.md` | 14 | — | `Plot` | [仪表盘](../../cases/gallery/GaugePlot.tsx) |
| P3 | `HistogramPlot` | `HistogramPlot.md` | 14 | — | `Plot` | [直方图](../../cases/gallery/HistogramPlot.tsx) |
| P3 | `LiquidPlot` | `LiquidPlot.md` | 14 | — | `Plot` | [水波图](../../cases/gallery/LiquidPlot.tsx) |
| P3 | `NetworkPlot` | `NetworkPlot.md` | 14 | — | `Plot` | [关系图](../../cases/gallery/NetworkPlot.tsx) |
| P3 | `PlotEditor` | `PlotEditor.md` | 14 | — | `Plot` | [图表配置编辑器](../../cases/gallery/PlotEditor.tsx) |
| P3 | `PlotLegend` | `PlotLegend.md` | 14 | — | `Plot` | [交互图例](../../cases/gallery/PlotLegend.tsx) |
| P3 | `PlotMetric` | `PlotMetric.md` | 14 | — | `Plot` | [指标卡片](../../cases/gallery/PlotMetric.tsx) |
| P3 | `PlotNavigator` | `PlotNavigator.md` | 14 | — | `Plot` | [时间范围导航器](../../cases/gallery/PlotNavigator.tsx) |
| P3 | `RadialBarPlot` | `RadialBarPlot.md` | 14 | — | `Plot` | [玉珏图](../../cases/gallery/RadialBarPlot.tsx) |
| P3 | `RegionMap` | `RegionMap.md` | 14 | — | `Plot` | [区域地图](../../cases/gallery/RegionMap.tsx) |
| P3 | `RosePlot` | `RosePlot.md` | 14 | — | `Plot` | [玫瑰图](../../cases/gallery/RosePlot.tsx) |
| P3 | `SignalPlot` | `SignalPlot.md` | 14 | — | `Plot` | [信号波形图](../../cases/gallery/SignalPlot.tsx) |
| P3 | `SunburstPlot` | `SunburstPlot.md` | 14 | — | `Plot` | [旭日图](../../cases/gallery/SunburstPlot.tsx) |
| P3 | `TimeSeriesPlot` | `TimeSeriesPlot.md` | 14 | — | `Plot` | [时序图](../../cases/gallery/TimeSeriesPlot.tsx) |
| P3 | `TinyPlot` | `TinyPlot.md` | 14 | — | `Plot` | [迷你图](../../cases/gallery/TinyPlot.tsx) |
| P3 | `TrendPlot` | `TrendPlot.md` | 14 | — | `Plot` | [趋势图](../../cases/gallery/TrendPlot.tsx) |
| P3 | `VennPlot` | `VennPlot.md` | 14 | — | `Plot` | [韦恩图](../../cases/gallery/VennPlot.tsx) |
| P3 | `ViolinPlot` | `ViolinPlot.md` | 14 | — | `Plot` | [小提琴图](../../cases/gallery/ViolinPlot.tsx) |
| P3 | `WaterfallPlot` | `WaterfallPlot.md` | 14 | — | `Plot` | [瀑布图](../../cases/gallery/WaterfallPlot.tsx) |
| P3 | `WordCloudPlot` | `WordCloudPlot.md` | 14 | — | `Plot` | [词云图](../../cases/gallery/WordCloudPlot.tsx) |
| P3 | `Arc` | `Arc.md` | 17 | — | `Plot` | [圆弧](../../cases/gallery/Arc.tsx) |
| P3 | `Area` | `Area.md` | 17 | `Plot.md` | `Plot` | [面积图](../../cases/gallery/Area.tsx) |
| P3 | `Bar` | `Bar.md` | 17 | `Plot.md` | `Plot` | [柱状图](../../cases/gallery/Bar.tsx) |
| P3 | `Cell` | `Cell.md` | 17 | `Plot.md` | `Plot` | [热力图](../../cases/gallery/Cell.tsx) |
| P3 | `DendrogramPlot` | `DendrogramPlot.md` | 17 | — | `Plot` | [生态树图](../../cases/gallery/DendrogramPlot.tsx) |
| P3 | `Dot` | `Dot.md` | 17 | — | `Plot` | [散点图](../../cases/gallery/Dot.tsx) |
| P3 | `DotMap` | `DotMap.md` | 17 | — | `Plot` | [点地图](../../cases/gallery/DotMap.tsx) |
| P3 | `FishbonePlot` | `FishbonePlot.md` | 17 | — | `Plot` | [鱼骨图](../../cases/gallery/FishbonePlot.tsx) |
| P3 | `FlowDirectionPlot` | `FlowDirectionPlot.md` | 17 | — | `Plot` | [流向图](../../cases/gallery/FlowDirectionPlot.tsx) |
| P3 | `FlowPlot` | `FlowPlot.md` | 17 | — | `Plot` | [流程图](../../cases/gallery/FlowPlot.tsx) |
| P3 | `IndentedTreePlot` | `IndentedTreePlot.md` | 17 | — | `Plot` | [缩进树图](../../cases/gallery/IndentedTreePlot.tsx) |
| P3 | `Line` | `Line.md` | 17 | `Plot.md` | `Plot` | [折线图](../../cases/gallery/Line.tsx) |
| P3 | `MindMapPlot` | `MindMapPlot.md` | 17 | — | `Plot` | [思维导图](../../cases/gallery/MindMapPlot.tsx) |
| P3 | `OrganizationPlot` | `OrganizationPlot.md` | 17 | — | `Plot` | [组织结构图](../../cases/gallery/OrganizationPlot.tsx) |
| P3 | `Pie` | `Pie.md` | 17 | `Plot.md` | `Plot` | [饼图](../../cases/gallery/Pie.tsx) |
| P3 | `PlotAppearScope` | `PlotAppearScope.md` | 17 | — | `Plot` | [入场动效作用域](../../cases/gallery/PlotAppearScope.tsx) |
| P3 | `PlotAxis` | `PlotAxis.md` | 17 | `Plot.md` | `Plot` | [坐标轴](../../cases/gallery/PlotAxis.tsx) |
| P3 | `Grid as PlotGrid` | `PlotGrid.md` | 17 | `Plot.md` | `Plot` | [图表网格](../../cases/gallery/PlotGrid.tsx) |
| P3 | `PlotLabel` | `PlotLabel.md` | 17 | — | `Plot` | [图表标注](../../cases/gallery/PlotLabel.tsx) |
| P3 | `RadialGrid` | `RadialGrid.md` | 17 | — | `Plot` | [径向网格](../../cases/gallery/RadialGrid.tsx) |
| P3 | `RadialLine` | `RadialLine.md` | 17 | — | `Plot` | [雷达图](../../cases/gallery/RadialLine.tsx) |
| P3 | `Rule` | `Rule.md` | 17 | — | `Plot` | [区间线](../../cases/gallery/Rule.tsx) |
| P3 | `Sankey` | `Sankey.md` | 17 | — | `Plot` | [桑基图](../../cases/gallery/Sankey.tsx) |
| P3 | `Treemap` | `Treemap.md` | 17 | — | `Plot` | [矩形树图](../../cases/gallery/Treemap.tsx) |

## maomi-ui-shader

5 个组件 / components · 0 页保留 / existing · 5 页新增 / new

### `maomi-ui-shader`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P3 | `ScreenEffect` | `ScreenEffect.md` | 17 | — | `extensions` | [屏幕效果](../../cases/shader-gallery.tsx) |
| P3 | `ScreenTransition` | `ScreenTransition.md` | 17 | — | `extensions` | [屏幕转场](../../cases/shader-gallery.tsx) |
| P3 | `Shader` | `Shader.md` | 17 | — | `extensions` | [着色器](../../cases/shader-gallery.tsx) |
| P3 | `ShaderEffect` | `ShaderEffect.md` | 17 | — | `extensions` | [着色器效果](../../cases/shader-gallery.tsx) |
| P3 | `ShaderTransition` | `ShaderTransition.md` | 17 | — | `extensions` | [着色器转场](../../cases/shader-gallery.tsx) |

## maomi-ui-video

3 个组件 / components · 1 页保留 / existing · 2 页新增 / new

### `maomi-ui-video`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | `Video` | `Video.md` | 14 | 本页 / Same | `Video` | [视频](../../cases/video-studio.tsx) |
| P3 | `Danmaku` | `Danmaku.md` | 14 | — | `Video` | [弹幕](../../cases/video-studio.tsx) |
| P3 | `VideoTimeline` | `VideoTimeline.md` | 14 | — | `Video` | [视频时间轴](../../cases/video-studio.tsx) |

## maomi-ui-webview

4 个组件 / components · 0 页保留 / existing · 4 页新增 / new

### `maomi-ui-webview`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P3 | `WebView` | `WebView.md` | 17 | — | `extensions` | [网页视图](../../cases/webview-studio.tsx) |

### `maomi-ui-webview/browser`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P3 | `BrowserAddressBar` | `BrowserAddressBar.md` | 12 | — | `extensions` | [浏览器地址栏](../../cases/browser.tsx) |
| P3 | `BrowserTabs` | `BrowserTabs.md` | 12 | — | `extensions` | [浏览器标签栏](../../cases/browser.tsx) |
| P3 | `BrowserViewport` | `BrowserViewport.md` | 17 | — | `extensions` | [网页视口](../../cases/browser.tsx) |

## maomi-ui-terminal

1 个组件 / components · 0 页保留 / existing · 1 页新增 / new

### `maomi-ui-terminal`

| 批次 / Stage | 导入 / Import | 目标页 / File | 分类 / ID | 复用 / Reuse | Gallery 现址 / Current | 示例 / Source |
| --- | --- | --- | --- | --- | --- | --- |
| P3 | `Terminal` | `Terminal.md` | 17 | `extensions.md` | `extensions` | [终端](../../cases/terminal-studio.tsx) |
