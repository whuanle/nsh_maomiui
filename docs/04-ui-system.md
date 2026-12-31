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

## 按应用、窗口和页面重写组件样式

把样式写进独立的 `mac.styles.ts`。键名与导出的组件名一致，编辑器会根据组件的属性提示可用部位。比如 `Button.class` 影响按钮表面，`labelClass` 影响文字。回调可以读取当前实例的属性，让危险操作、禁用按钮和次要操作保留各自的视觉语义。

```ts
import type { ComponentStyles } from "maomi-ui";

export const macStyles = {
  Button: props => {
    if (props.disabled || props.loading || props.variant || props.color ||
        (props.appearance && props.appearance !== "primary")) return { class: "rounded-lg" };
    return {
      class: "rounded-lg bg-[#007aff] hover:bg-[#0066d6] active:bg-[#005bbf]",
      labelClass: "text-white font-semibold",
    };
  },
  TextField: { class: "rounded-lg bg-card border-border" },
  WindowTitleBar: { class: "bg-secondary", titleClass: "font-semibold" },
  Dialog: { class: "rounded-2xl", titleClass: "font-semibold" },
  DataTable: { classes: { header: "bg-secondary", headerContent: "font-semibold" } },
} satisfies ComponentStyles;
```

在应用根部导入样式文件。下面两个按钮都使用蓝色主题，订单页的按钮额外获得 28 点高度，页内输入框的文字标签也有单独的颜色。

```tsx
import { mount } from "nsh";
import { Button, TextField, ThemeProvider, View, type ComponentStyles } from "maomi-ui";
import { CustomWindow } from "maomi-ui/platform";
import { macStyles } from "./mac.styles";

const orders = {
  Button: { class: "h-7", labelClass: "text-xs" },
  TextField: { labelClass: "text-muted-foreground" },
} satisfies ComponentStyles;

mount(() => (
  <ThemeProvider components={macStyles}>
    <CustomWindow id="main" title="发货管理">
      <View class="gap-3 p-4">
        <Button label="同步全部订单" />
        <ThemeProvider components={orders}>
          <TextField label="订单号" />
          <Button label="查询" class="px-5" />
        </ThemeProvider>
      </View>
    </CustomWindow>
  </ThemeProvider>
));
```

按组件、按部位从外向内合并。相同状态下，靠近实例的工具类优先，最后应用实例的 `class`、启用的 `classList` 和各部位的类。省略的组件和部位继续继承。表格、编辑器等提供的 `classes` 对象逐键合并。原生控件的显式 `style` 仍遵循 NSH 的优先级。样式文件使用 NSH 支持的 Tailwind 工具类，可以直接写 `hover:`、`active:`、`disabled:` 和 `dark:`。

使用 `EnvironmentProvider` 的项目可以在 `createThemeEnvironment(() => ({ appearance, density, motion, components: macStyles }))` 中配置应用样式。窗口级样式包在对应的 `CustomWindow` 或 `WindowAdapter` 外面，页面级样式包在 `RouterView` 的页面函数里面。运行时用 `components={enabled() ? orders : {}}` 切换，输入草稿和焦点由原有控件继续持有。对原本没有布局节点的 Provider，首次挂载时声明对应的样式键，后续可以切换工具类。

最外层 `ThemeProvider value={theme}` 控制 NSH 引擎共享的原生配色、深浅模式和高对比度。内层 `components` 只作用于对应的组件树。局部配色可用明确颜色或语义工具类，`dark:` 仍跟随引擎配色。工作台的「组件演练 → 环境与上下文」可以切换 macOS 风格并保留输入内容。

## 把应用自己的配置封装为套件

```tsx
import { Button, ThemeProvider, type DesignKit } from "maomi-ui";

const workspace: DesignKit = {
  name: "workspace",
  components: { Button: { class: "rounded-md shadow-none" } },
  transitions: { page: "fade", dialog: "fade", enter: 200, exit: 140 },
};

export function Toolbar() {
  return (
    <ThemeProvider kits={[workspace]}>
      <Button label="刷新" />
    </ThemeProvider>
  );
}
```

只依赖主包就能定义套件。传入多个套件时，按数组顺序装配，作用范围为 Provider 的子树。详见[套件组合、覆盖顺序与默认动效](adr/008-design-extensions.md#套件怎样影响核心-ui)。

## 跨模块与桌面窗口传递上下文

在共享模块中创建一次上下文，页面和窗口导入同一份对象。下面的 `Account` 存储读取函数，切换账号时所有引用它的页面都会更新。

```ts
// account.ts
import { createContext } from "maomi-ui";
export const Account = createContext<() => string>(() => "访客");
```

```tsx
import { signal } from "nsh";
import { Button, Text, View, useContext, useI18n, useRouter, useWindowContext } from "maomi-ui";
import { canMount, useWindowOpener } from "maomi-ui/platform";
import { Account } from "./account";

function Report() {
  const account = useContext(Account);
  const i18n = useI18n();
  const router = useRouter();
  const win = useWindowContext();
  return <Text>{[account(), i18n.locale(), router.current().fullPath, win?.id].join(" · ")}</Text>;
}

function ReportLauncher() {
  const openWindow = useWindowOpener();
  if (!canMount("Window")) return <Report />;
  return <Button label="打开报表" onPress={() =>
    openWindow(() => <Report />, { id: "report", title: "报表", parent: "main" })} />;
}

// 在 RouterView 当前页面中使用。将 Account.Provider 上移到 RouterView 外即可跨页面共享。
export function OrdersPage() {
  const account = signal("北区");
  return (
    <Account.Provider value={account}>
      <View>
        <Button label="切换到南区" onPress={() => account.set("南区")} />
        <ReportLauncher />
      </View>
    </Account.Provider>
  );
}
```

在组件创建时调用 `useContext`、`useRouter`、`useI18n` 和 `useWindowOpener`，事件和异步回调使用已取得的引用。最近的 Provider 优先，缺省时读取创建上下文时给出的默认值。需要持续更新的数据用 signal、store 或带 getter 的服务对象传递。共享资源应由能覆盖所有使用窗口生命周期的上层持有。

声明式窗口沿组件树继承。命令式的 `useWindowOpener()` 会捕获当前上下文，再通过 `Window.open` 打开独立根。需要把内容交给其他模块挂载时，可在来源组件调用 `const snapshot = captureContext()`，接收方用 `<ContextBridge snapshot={snapshot}><Report /></ContextBridge>` 恢复来源的业务数据、语言、路由和主题。快照保留同一 NSH 引擎内的引用。独立导航可在接收方嵌入自己的 `RouterView`。

`WindowAdapter`、`CustomWindow` 和 `useWindowOpener()` 为每个窗口建立独立的反馈队列及窗口上下文。`useWindowContext()` 返回 `id`、`parentId`、`kind` 和可响应尺寸、缩放与显示器变化的 `info`，在这些窗口之外返回 `null`。消息入队时使用调用页面的样式。原生系统菜单、系统标题栏等由操作系统绘制的区域遵循宿主设置，自绘标题栏用 `WindowTitleBar` 和 `CustomWindow` 的样式部位定制。

## 密度模式

| 密度 | 基础用例 |
| --- | --- |
| Compact | 表格、运维面板、DevTools、数据密集页面 |
| Standard | 默认桌面应用密度 |
| Comfortable | 阅读、表单、移动端或触摸优先场景 |

密度通过统一环境或主题 Context 设置，不允许组件单独计算复杂密度。

## 窗口与容器自适应

### 获取窗口和屏幕宽高

在 1920 × 1080 的显示器上，用户可以把窗口缩到 540 × 720。此时整页按 540 点的窗口宽度排版，窗口里的订单表格再按它实际分到的宽度决定是否分栏。所有尺寸都以逻辑点计，布局时直接使用。要估算绘图缓冲区的像素宽度，可以用 `Math.round(info.size.width * info.scaleFactor)`。

| 从 `maomi-ui` 导入 | 返回值和用法 |
| --- | --- |
| `windowSize()` | 当前窗口内容区的 `{ width, height }`，含安全区 |
| `availableWidth(8)`、`availableHeight(8)` | 扣除对应方向的安全区和两侧各 8 点，最小为 0。省略参数时边距为 0 |
| `screenSize()` | 窗口所在屏幕的 `{ width, height }`。宿主只提供视口时返回视口尺寸 |
| `useWindowInfo()` | 在组件创建时绑定所属窗体，返回属性会随宿主更新的 `WindowInfo`。在事件、计时器和异步回调里也能读取该窗体 |

在 JSX、派生函数或 `effect` 中读取尺寸，拖动窗口、分屏或旋转设备后，NSH 会重新计算依赖这些值的内容。组件初始化时解构出来的数字只记录当时的尺寸。

```tsx
import { Button, Text, useWindowInfo, View } from "maomi-ui";

function OrderWorkspace() {
  const info = useWindowInfo();
  const narrow = () => info.availableSize.width < 600;
  return (
    <View style={{ flexDirection: narrow() ? "column" : "row", gap: 12 }}>
      <Text>{`窗口 ${info.size.width} × ${info.size.height}`}</Text>
      <Text>{`${info.screenSource === "viewport" ? "视口" : "屏幕"} ${info.screenSize.width} × ${info.screenSize.height}`}</Text>
      <If when={info.canResize}>
        <Button label="切换到 960 × 640" onPress={() => info.setSize({ width: 960, height: 640 })} />
      </If>
    </View>
  );
}
```

`info.orientation` 根据窗口宽高返回 `portrait`、`landscape` 或 `square`。`info.safeArea` 给出上、右、下、左四个系统边距。`info.availableSize` 已扣除这些边距，页面内的自绘标题栏、侧栏和工具栏仍占用布局空间。

| `info.screenSource` | 尺寸来源 |
| --- | --- |
| `display` | 桌面系统报告的当前显示器。跨屏时跟随窗口所在显示器，工作区大小见 `info.state?.display?.visibleBounds.size` |
| `browser` | 浏览器的 `screen.width` 和 `screen.height` |
| `viewport` | iOS、Android 或宿主未提供屏幕信息时的应用视口。分屏时它可能只占屏幕的一部分 |

### 控制桌面窗口

在 `Window`、`CustomWindow` 或 `WindowAdapter` 的子组件里调用 `useWindowInfo()`。每个组件绑定自己的窗口，子窗体的按钮可以单独调整子窗体。`info.os` 标识操作系统，桌面上的 `info.id` 是窗口标识，`info.state` 包含外框位置和尺寸 `bounds`、内容区 `contentBounds`、模式 `mode`、焦点 `focused`、可见性 `visible` 和最小化状态 `minimized`。宿主没有原生窗口状态时，`state` 为 `null`。

用 `defaultSize` 设置初始内容尺寸，`minSize`、`maxSize` 和 `resizable` 约束用户拖动。运行时调用 `info.setSize({ width: 800 })` 只改宽度，也可以只传高度。框架会计入系统标题栏和边框。窗口处于普通模式且未最小化时，`canResize` 为真。传空对象、非正数、非有限数或当前状态不支持调整时，方法返回 `false`。返回 `true` 表示请求已发出，实际尺寸以系统回传的 `info.size` 为准。

在工作台组件示例中搜索 `WindowTitleBar`。拖动主窗体可查看实时尺寸，点击“打开透明窗体”后可在 510 × 300 和 680 × 400 两个尺寸之间切换。

### 按容器宽度分栏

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

