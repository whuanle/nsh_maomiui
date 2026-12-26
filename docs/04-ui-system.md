# Fluent 2 UI 视觉规范

## 视觉定位

视觉主线采用 **Fluent 2 Desktop，Windows-first，高密度专业模式**：

- 清晰而不夸张的层级
- 细边框优先于厚重阴影
- 强调色用于动作，不用于所有容板
- 状态使用统一的颜色、图标和文案
- 保留足够的 Touch Target，同时适配鼠标密集操作

## 色彩 Token

组件不得直接使用随机十六进制颜色。颜色统一通过语义 Token 获取。

| Token | 用途 |
| --- | --- |
| `surface.canvas` | 页面根表面 |
| `surface.base` | 面板、卡片和主要区域 |
| `surface.raised` | 弹出层、浮层和菜单 |
| `surface.subtle` | 次级背景、分组区 |
| `text.primary` | 标题和主要正文 |
| `text.secondary` | 次级文本和说明 |
| `text.disabled` | 禁用文本 |
| `text.onAccent` | Accent 上的文本和图标 |
| `border.default` | 默认边框 |
| `border.subtle` | 次级分隔线 |
| `border.strong` | 聚焦或强调边框 |
| `accent.base` | 主品牌色 |
| `accent.hover` | 主操作悬停 |
| `accent.pressed` | 主操作按下 |
| `success.*` | 成功与正常状态 |
| `warning.*` | 警告与待处理状态 |
| `danger.*` | 失败、删除和危险状态 |
| `info.*` | 中性信息和提示 |

## 主题模式

每套主题必须实现：

- Light
- Dark
- High Contrast

实现要求：

1. 不使用硬编码的白色和黑色作为核心语义。
2. Dark 不等于给 Light 取反所有颜色。
3. High Contrast 以边框、文字和图案区分状态，不只依赖色相。
4. 组件只消费语义 Token，不保存特定主题分支。

## 密度模式

| 密度 | 基础用例 |
| --- | --- |
| Compact | 表格、运维面板、DevTools、数据密集页面 |
| Standard | 默认桌面应用密度 |
| Comfortable | 阅读、表单、移动端或触摸优先场景 |

密度通过统一环境或主题 Context 设置，不允许组件单独计算复杂密度。

## 窗口与容器自适应

工作台按可用宽度切换导航，单位为 NSH 逻辑点。安全区和窗体边框占用的空间先扣除。窄屏自动收起侧栏时，保留用户在宽屏上选择的展开状态。

| 可用宽度 | 导航 | 页面布局 |
| --- | --- | --- |
| 小于 600 | 精简标题栏、主导航菜单、底部常用入口 | 缩小页边距，分页器显示上一页、当前页和下一页 |
| 600 至 899 | 主导航菜单 | 正文占满宽度，按内容区宽度决定分栏 |
| 900 及以上 | 可折叠侧栏 | 侧栏独立滚动，正文随侧栏开合重新排布 |

组件调用 `useLayoutWidth()`，将 `onLayout` 绑定到由父级分配宽度的容器。订单页需要 560 点表格、12 点间距和 260 点详情栏，合计 832 点。容器低于这个宽度时，把详情放到表格下方。用样式切换方向可以保留已选行、搜索词和编辑状态。

```tsx
import { useLayoutWidth, View, type ViewPropsWithChildren } from "maomi-ui";

function OrderPanels(props: ViewPropsWithChildren) {
  const layout = useLayoutWidth();
  return (
    <View onLayout={layout.onLayout}
      style={{ flexDirection: layout.width() < 832 ? "column" : "row", gap: 12 }}>
      {props.children}
    </View>
  );
}
```

弹出菜单等浮层使用 `availableWidth(8)` 读取扣除安全区和左右各 8 点边距后的窗口宽度。短窗口允许页面纵向滚动，表格保留自己的滚动区域。可运行 `nsh test tests/responsive.test.tsx` 检查安全区、横竖屏切换、侧栏开合及表格状态。

## 间距

基础单位为 4 px：

```text
1 = 4 px
2 = 8 px
3 = 12 px
4 = 16 px
6 = 24 px
8 = 32 px
```

常用布局：

- 页面外边距：16 / 24
- 面板内边距：12 / 16
- 按钮横向间距：12 / 16
- 卡片纵向间距：8 / 12
- 表格行高：36 / 40 / 44

## 圆角

| 类型 | 圆角 |
| --- | --- |
| 控件 | 6 px |
| 卡片和面板 | 8 px |
| 弹出层 | 10 px |
| 标签和徽章 | 999 px 或对应语义大小 |

圆角不得无限叠加；外层圆角应大于或等于内层圆角。

## 控件尺寸

| 尺寸 | 高度 |
| --- | --- |
| Small | 28 px |
| Medium | 32 px |
| Large | 40 px |

触摸平台可使用平台适配尺寸，不允许为了样式在桌面组件里强制 48 px。

## 字体层级

定义语义字体，不直接在组件中大量散落数字：

- `caption`
- `body`
- `bodyStrong`
- `subtitle`
- `title`
- `heading`
- `display`

字体权重和颜色必须配对使用：

- 标题使用高对比主文字
- 正文使用主文字或次级文字
- 数字和指标不使用过度装饰字体
- 禁用状态使用 `text.disabled`，不只降低透明度

## 阴影与层级

阴影只用于表示层级，不用于制作所有卡片高亮：

- 页面内容：无阴影或一像素边框
- 卡片：可选极轻阴影，但边框优先
- 菜单和弹出层：浮层阴影
- 对话框：更强浮层阴影
- Drag/Resize 时：保留原生高对比状态

## 原生状态反馈

每个交互组件至少定义：

- normal
- hover
- active/pressed
- focus
- focus-visible
- disabled
- selected
- checked 或 indeterminate（相关组件）
- loading（异步组件）
- invalid（表单组件）

状态样式优先使用 NSH 的：

- `hoverStyle`
- `activeStyle`
- `focusStyle`
- `focusVisibleStyle`
- `disabledStyle`
- `selectedStyle`
- `checkedStyle`

禁止在组件函数中逐帧通过布尔值拼接像素状态。

