# 组件契约规范

## 组件分类

### Primitive

最小原生构建块：

- Box / View
- Text
- Icon
- Separator
- Spacer

Primitive 不包含业务文案，不处理应用级状态。

### Control

用户可操作的基础控件：

- Button
- TextField
- TextArea
- Checkbox
- Radio
- Switch
- Select
- Slider
- NumberField

### Composite

由多个 Primitive 或 Control 组成：

- Toolbar
- SearchBox
- FormField
- DataTable
- Tabs
- Menu
- Dialog
- Toast
- Tree
- SplitView

### Application

面向具体产品的组合：

- PageShell
- PageHeader
- Sidebar
- CommandBar
- Inspector
- FilterBar

Application 组件允许依赖产品领域数据，但不得侵入底层 Control API。

## 统一 Props 规则

### 尺寸

```text
size?: "small" | "medium" | "large"
```

### 密度

只在 Page 或布局层设置。组件可继承 `density`，不得通过散落 Props 独立实现。

### 禁用

```text
disabled?: boolean
```

禁用组件必须：

- 不触发激活、提交或选择回调
- 使用原生 `disabledStyle`
- 不接受键盘焦点
- 暴露无障碍禁用状态

### 加载

```text
loading?: boolean
```

加载组件必须保留容器尺寸，避免动作导致页面跳动。

### 无效

```text
invalid?: boolean
errorMessage?: string
```

表单组件不得只改变边框颜色，应同时暴露错误文案和无障碍描述。

## 无障碍 Props

组件至少支持：

- `role`
- `testID`
- `accessible`
- `accessibilityLabel`
- `accessibilityHint`
- `accessibilityState`
- `accessibilityActions`
- `focusable`

组件实现不得把无障碍状态留给应用开发者自行补齐。例如 Checkbox 应在其 API 中映射 checked 状态。

## 键盘约定

基础约定：

- Tab：进入和离开组件
- Enter / Space：激活按钮、切换选择
- Escape：关闭弹出层、对话框或取消操作
- Arrow：导航选择、Tabs、菜单和 Tree
- Modifier：平台特定快捷键由 keymap 统一管理

组件不得吞掉不属于自己的快捷键。焦点管理必须由 Overlay、Dialog、Menu 等容器统一负责。

## 受控组件示例

```tsx
interface TextFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  errorMessage?: string
}
```

```tsx
interface TabsProps<T extends string> {
  value: T
  onValueChange: (value: T) => void
  options: readonly { key: T; label: string }[]
}
```

```tsx
interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children?: JSX.Element
}
```

## 渲染契约

每个组件的 `render` 只返回：

- NSH 原生宿主组件
- 其他框架组件
- 可以稳定追踪的状态 getter
- 明确的事件回调

组件不得：

- 在 render 中执行耗时排序或聚合
- 在 render 中发起网络请求
- 在 render 中直接注册全局监听器
- 在 render 中修改其他 Signal
- 依赖不稳定对象 key

## 列表契约

所有虚拟化列表必须：

- 提供稳定唯一 Key
- 复用行组件实例或渲染对象
- 不使用数组索引作为持久行身份
- 区分 row 选择和 row 激活
- 将数据、渲染、布局和交互分离

