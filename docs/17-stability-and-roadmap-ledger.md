# 组件稳定度与实施台账

本台账用于防止组件清单和实施状态脱节。稳定度不是代码行数，而是接口、交互、无障碍、主题、跨平台和资源生命周期共同达到的成熟度。

## 第一批 Foundation

| 组件 | 目标稳定度 | 依赖 | 交付顺序 |
| --- | --- | --- | --- |
| ThemeProvider / DensityContext | Foundation | NSH token/context | 1 |
| View / Text / Separator / Spacer | Foundation | NSH View/Text | 2 |
| Icon / Badge / Avatar | Foundation | NSH Image/View/Text | 3 |
| Button | Foundation | NSH Button | 4 |
| Checkbox | Foundation | NSH Checkbox | 5 |
| Switch | Foundation | NSH Switch | 6 |
| TextField | Foundation | NSH Input | 7 |
| Tooltip | Foundation | NSH Tooltip | 8 |

## 第一批 Stable Controls

| 组件 | 目标稳定度 | 特殊验收 |
| --- | --- | --- |
| Radio / RadioGroup | Stable | 方向键、分组、value 和无障碍 |
| Select | Stable | open/value/query 分离、关闭原因、搜索和清除 |
| Combobox | Stable | 异步、IME、候选、候选提交和取消 |
| NumberInput | Stable | 草稿、格式化、边界和提交值 |
| Slider | Stable | range、步进、keyboard、双端等能力 |
| Progress | Stable | determinate/indeterminate、文本、busy |
| Tabs | Stable | roving focus、方向键、自动激活和指示器 |
| Menu / ContextMenu | Stable | 快捷键、子菜单、关闭原因、焦点恢复 |
| Toolbar | Stable | roving Tab、按钮组、禁用、溢出 |

## Composite 稳定项

| 组件 | 目标稳定度 | 特殊验收 |
| --- | --- | --- |
| Dialog | Stable | 焦点、关闭原因、提交、取消、错误和卸载 |
| Sheet | Stable | detent、backdrop、返回键、平台 sheet |
| Popover | Stable | anchor、placement、dismiss、嵌套和焦点 |
| Toast / ToastStack | Stable | 队列、时长、动作、暂停、撤销 |
| Form / FormField | Stable | pristine/dirty/valid/invalid/submitting 状态 |
| SearchBox | Stable | query、提交、清除、异步和无结果 |
| FilterBar | Stable | 脏值、重置、折叠和 Store 同步 |

## Data Surface 稳定项

| 组件 | 目标稳定度 | 特殊验收 |
| --- | --- | --- |
| DataTable | Stable | 排序、selection、range、fixed、resize、move、虚拟化 |
| Table | Stable | 静态语义、行列标题、caption、footer |
| Tree | Stable | 展开、选择、键盘、拖拽、虚拟化 |
| Pagination | Stable | page/pageSize、边界和 disabled |
| SplitView | Stable | 列可见性、compact、detail、恢复布局 |
| ResizablePanelGroup | Stable | 尺寸约束、折叠、拖拽和持久化 |

## Experimental 与 Platform-specific

| 组件 | 分级 | 原因 | 成为 Stable 的条件 |
| --- | --- | --- | --- |
| ColorPicker | Experimental | 色彩格式和平台吸管差异较大 | 跨平台格式、透明度、无障碍和截图通过 |
| EmojiPicker | Experimental | 平台和分组数据差异 | 稳定 key、异步、搜索和最近项通过 |
| Carousel | Experimental | 平台触摸、键盘和轮播策略差异 | 指示器、方向、键盘、touch 和停止策略明确 |
| RichEditor | Experimental | 文档、插件、selection、粘贴和 markdown 复杂 | 受控文档、光标、历史、资源和撤销回归明确 |
| DockArea | Experimental | 布局持久化和平台行为复杂 | 布局 schema、resize、close、restore 有基准 |
| Window/TitleBar/Tray | Platform-specific | 平台窗口和系统菜单能力差异 | capability 明确、平台属性和测试矩阵完整 |
| Terminal | Platform-specific | 平台渲染、键盘和进程能力差异 | 输入、滚动、选择、复制和生命周期完整 |
| WebView/Video/Canvas/Shader | Platform-specific | 网络、媒体、GPU、平台能力差异 | capability、错误、资源、卸载和性能有规范 |

## Framework-only Application 组件

以下组件优先作为产品组合实现，不承诺替代底层 NSH 能力：

- `AppShell`
- `Sidebar`
- `PageHeader`
- `CommandBar`
- `Inspector`
- `FilterBar`
- `KpiCard`
- `StatusBadge`
- `EmptyState`
- `Skeleton`
- `PageFooter`
- `AuditTimeline`

Application 组件允许依赖领域数据，但不得侵入 controls/primitives 的依赖方向。

## 组件成熟度检查表

| 项目 | Foundation | Stable | Experimental |
| --- | :---: | :---: | :---: |
| 原生 Host 映射 | 必须 | 必须 | 必须 |
| 受控语义 | 必须 | 必须 | 可以明确不受控并说明原因 |
| disabled/loading/invalid | 按组件能力 | 必须 | 按能力明确 |
| 键盘交互 | 基础 | 完整 | 明确平台限制 |
| 无障碍 | 基础 | 完整 | 至少 role/label/state |
| 三主题 | 必须 | 必须 | 至少 Light/Dark 或平台说明 |
| 三密度 | 必须 | 必须 | 可继承但需说明 |
| 生命周期测试 | 基础 | 完整 | 有资源或交互说明 |
| 性能基准 | 可选 | 必须 | 复杂组件必须 |
| 跨平台 | 核心平台 | 至少回归矩阵 | 平台限制明确 |

