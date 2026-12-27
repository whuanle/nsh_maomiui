# 核心组件详细规格

本文不是复制 NSH 类型定义，而是规定框架在 NSH 原生组件之上必须提供的统一语义、状态机和验收标准。

## Button

### 原生映射

| 框架层 | NSH 原生能力 |
| --- | --- |
| Host | `Button` |
| 状态 | `disabled`、`selected`、`busy`、`expanded`、`hasPopup` |
| 样式 | `hoverStyle`、`activeStyle`、`focusVisibleStyle`、`selectedStyle`、`disabledStyle` |
| 回调 | `onPress`、`onPressDown`、`onPressUp` |

### 包装 Props

```ts
interface ButtonProps {
  class?: string
  classList?: Record<string, boolean | null | undefined>
  labelClass?: string
  label: string
  appearance?: "primary" | "secondary" | "subtle" | "danger"
  color?: ButtonColor
  variant?: ButtonVariant
  size?: "small" | "medium" | "large"
  disabled?: boolean
  loading?: boolean
  selected?: boolean
  expanded?: boolean
  hasPopup?: boolean
  iconStart?: JSX.Element
  iconEnd?: JSX.Element
  onPress?: () => void
}
```

`appearance` 提供配色与样式的默认组合。显式传入 `color` 或 `variant` 时，只覆盖对应的一项。省略所有外观属性时使用主色实心按钮。

| appearance | color | variant |
| --- | --- | --- |
| primary | primary | solid |
| secondary | default | outlined |
| subtle | default | text |
| danger | danger | solid |

`ButtonColor` 支持主题色 `default`、`primary`、`danger` 和预设色 `red`、`volcano`、`orange`、`gold`、`yellow`、`lime`、`green`、`cyan`、`blue`、`geekblue`、`purple`、`magenta`、`pink`。高对比度模式下，13 种预设色统一使用主题主色。

`ButtonVariant` 支持实心 `solid`、描边 `outlined`、虚线 `dashed`、浅底 `filled`、文字 `text` 和带下划线的 `link`。六种都保留按钮语义。跳转到网址时用 `Link`。

```tsx
<Button label="添加附件" color="primary" variant="dashed" onPress={pickFile} />
<Button label="预览" color="purple" variant="filled" onPress={preview} />
<Button label="移除" appearance="danger" variant="outlined" onPress={confirmRemove} />
```

用 `class` 设置按钮背景、边框、尺寸和状态，用 `labelClass` 设置内部文字。图标由调用方在 `iconStart`、`iconEnd` 中单独设置。

```tsx
<Button label="保存" disabled={saving()}
  class="h-10 rounded-xl border-0 bg-indigo-600 px-6 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-zinc-500"
  labelClass="font-bold text-white" />
```

[动态 classList 和其他组件的样式属性](packaging.md#tailwind-css)

`loading` 同时设置原生 `busy` 和 `disabled`，加载期间阻止重复触发。

### 状态机

```text
idle -> hover -> active -> idle
idle -> focus -> focus-visible -> idle
idle/hover/active -> disabled
idle -> busy -> idle
idle -> selected <-> idle
```

### 键盘与无障碍

- Tab 可到达；Toolbar 内遵循 roving focus。
- Enter 和 Space 激活。
- `role=button`，除非显式指定语义 role。
- 有标签时不重复读图标。
- busy 时屏幕阅读器可感知忙碌状态；加载期间保留原布局。

### 验收

- disabled 时不触发 `onPress` 或反馈。
- loading 时不允许重复提交。
- icon-only button 必须提供 `accessibilityLabel` 或等价 label。
- 三种主题和三种密度下尺寸与对比度符合规范。

## Checkbox

包装语义：`checked`、`indeterminate`、`invalid`、`onChange`。

```ts
interface CheckboxProps {
  checked?: boolean
  indeterminate?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  invalid?: boolean
  errorMessage?: string
  label?: string
  children?: JSX.Element
  onChange: (checked: boolean) => void
}
```

状态机：

```text
unchecked -> checked -> unchecked
indeterminate -> checked
unchecked/checked/indeterminate -> disabled
unchecked/checked/indeterminate -> invalid
```

交互约束：

- tap、click、Space 或 Enter 报告下一值。
- indeterminate 首次激活报告 checked=true。
- label、indicator 和错误文本构成完整无障碍描述。
- 部分选择可以由 `indeterminate=true` 表示，不允许页面自行猜测。

## Switch

包装语义：`checked` 与 `onChange`。取代常见的 `value + onValueChange` 双字段冲突。

```ts
interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  label?: string
  description?: string
}
```

状态机：

```text
off -> on -> off
off/on -> active -> off/on
off/on -> disabled
```

只用于立即生效的设置，不用于需要用户提交的表单选择。

## TextField

框架可包装 NSH `Input`，也可组合 `Label`、`Description` 和 `ErrorMessage`。

```ts
interface TextFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  errorMessage?: string
  description?: string
  type?: "text" | "password" | "search" | "email" | "url"
  multiline?: boolean
  clearable?: boolean
  maxLength?: number
  onSubmit?: (value: string) => void
}
```

状态机：

```text
empty -> editing -> dirty -> submitting -> idle/error
idle/error/dirty -> disabled
dirty -> blurred -> validation
```

草稿、提交和持久值必须区分：

- `value` 是 Store 正式值。
- 未提交草稿可由字段或 Form Store 持有。
- 校验不在 render 中执行。
- blur、submit 和 change 的校验时机由表单策略统一规定。
- IME composition 不触发提交或完整校验，但可以触发受控草稿更新。

## Select

原生 Host 已同时实现触发器、popup/sheet、搜索、键盘、分组和回调。框架不得重复实现这些行为。

```ts
interface SelectProps<T extends string> {
  items: readonly SelectOption<T>[]
  value: T | null
  onChange: (value: T | null) => void
  open?: boolean
  onOpenChange?: (open: boolean, reason: string) => void
  query?: string
  onQueryChange?: (query: string) => void
  searchable?: boolean
  disabled?: boolean
  cleanable?: boolean
  placeholder?: string
  invalid?: boolean
  errorMessage?: string
}
```

状态机：

```text
closed -> opening -> open -> closing -> closed
closed/open -> disabled
open -> highlight -> open
open -> selected -> closed
open -> cancelled -> closed
open -> search -> no-result -> open
```

回调必须保留关闭原因：选择、取消、Escape、backdrop、back、外部关闭和 app-close 分开记录。

## Tabs

NSH `Tabs` 不持有 value；每个 `Tab` 保持自己的 selected 展示，由应用选择并展示内容。

```ts
interface TabsProps<T extends string> {
  value: T
  onValueChange: (value: T) => void
  options: readonly TabOption<T>[]
  orientation?: "horizontal" | "vertical"
  disabledKeys?: readonly T[]
}
```

状态机：

```text
inactive -> focused -> active
active -> inactive
inactive/active -> disabled
```

键盘约束：

- Tab 进入选中 tab；无选中项则进入第一个可用项。
- Arrow 在自动激活模式下移动并立即选择。
- Home/End 跳到首尾可用项。
- Tab 离开时不吞掉页面键盘。

## Dialog

```ts
interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean, reason: DialogCloseReason) => void
  title: string
  description?: string
  children?: JSX.Element
  footer?: JSX.Element
  destructive?: boolean
  loading?: boolean
}
```

状态机：

```text
closed -> opening -> open
open -> closing -> closed
open -> confirming -> open/closed
open -> cancelling -> closed
open -> error -> open
```

关闭规则：

- Escape、backdrop、关闭按钮和程序关闭必须分辨原因。
- loading 中禁止重复确认，但关闭策略由业务决定。
- 关闭时焦点回到打开该 Dialog 的触发器或替代入口。
- 确认成功后先更新 Store，再关闭；失败保留内容并展示错误。

## Popover / HoverCard / Tooltip

三者的共同规则：锚点和焦点由 NSH Host 管理，框架只提供触发器、placement、延时和关闭策略。

状态机：

```text
closed -> pending -> open -> closing -> closed
open -> hover-out -> pending-close -> closed
open -> escape/dismiss -> closing -> closed
```

HoverCard 延时大于 Tooltip；Tooltip 不承载交互内容；Popover 可以承载表单或操作，但不得嵌套模态层。

## DataTable

原生 `DataTable` 已提供排序、筛选?筛选由 Store、列拖拽、列宽、固定列、虚拟化和选择能力。框架包装只增加统一 Props 与领域选择语义。

```ts
interface DataTableProps<T> {
  rows: readonly T[]
  columns: readonly DataTableColumn[]
  getRowId: (row: T) => string
  sort?: DataTableSort
  onSortChange?: (sort: DataTableSort) => void
  selection?: readonly string[]
  onSelectionChange?: (keys: readonly string[]) => void
  onRowActivate?: (key: string, row: T) => void
  loading?: boolean
  empty?: JSX.Element
}
```

选择状态必须分为：

- `row selection`：复选框、Shift 范围和批量操作。
- `row activation`：单击/双击打开详情。
- `cell selection`：复制、range 或编辑。
- `column selection`：排序或列操作，不与 row selection 混同。

必须区分排序候选、排序提交和本地展示排序，避免用户拖动列宽时触发数据排序。

## Tree

```ts
interface TreeProps<T> {
  items: readonly TreeNode<T>[]
  expandedKeys: readonly string[]
  selectedKeys: readonly string[]
  onExpandedChange: (keys: readonly string[]) => void
  onSelectionChange: (keys: readonly string[]) => void
  onActivate?: (key: string) => void
  getNodeId: (node: TreeNode<T>) => string
}
```

状态机：

```text
collapsed -> expanded
expanded -> collapsed
unselected -> single-selected/multi-selected
idle -> highlighted -> idle
node -> context-menu -> node
```

方向键、展开、折叠、激活、拖拽和关闭菜单均优先交给 NSH。

