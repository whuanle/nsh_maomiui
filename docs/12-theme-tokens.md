# Theme、Token 与密度规范

主题系统的目标不是给组件每次提供随机颜色，而是建立跨组件共享的语义颜色、字体、间距、层级和状态映射。

## Theme Context

```ts
interface ThemeContextValue {
  appearance: "light" | "dark" | "highContrast"
  density: "compact" | "standard" | "comfortable"
  motion: "normal" | "reduced"
  locale: string
  direction: "ltr" | "rtl"
}

const ThemeContext = context<ThemeContextValue>()
```

主题 Context 不保存平台宿主 ref、不保存窗口尺寸、不保存数据；主题切换只更新语义值，组件通过 token 或 computed 派生样式。

主题 Context 应和国际化 Context 分离，至少提供：

- `ThemeContext`：appearance、accent、density、motion、tokens
- `I18nContext`：locale、message、formatter、direction、date/time formats
- `PlatformContext`：OS、窗口能力、缩放、安全区和平台限制

三个 Context 可以由统一 `AppEnvironmentProvider` 在应用根部组合，但组件不得把主题值和文案存入同一个 Store。

## 颜色语义表

| 分类 | Token 名 | 默认用途 | 禁止用途 |
| --- | --- | --- | --- |
| Surface | `surface.canvas` | 页面根背景 | 弹出层直接复用 |
| Surface | `surface.base` | 卡片、面板、控件底色 | 随机使用内容区底色 |
| Surface | `surface.raised` | Dialog、Popover、Menu、Toast | 普通页面面板 |
| Surface | `surface.subtle` | 分组区、悬停区、次级表面 | 替代边框表示层级 |
| Surface | `surface.selected` | 行、项、tab、单元格选中态 | 无明确 selected 语义时使用 |
| Surface | `surface.disabled` | 禁用背景；非必要时不新增 | 用透明度代替所有禁用表现 |
| Text | `text.primary` | 标题和主要正文 | 次级说明仍使用 primary |
| Text | `text.secondary` | 次级正文、说明 | 低于 4.5:1 contrast 时不可用 |
| Text | `text.tertiary` | placeholder、辅助数据 | 作为主要操作标签 |
| Text | `text.disabled` | 禁用状态文本 | 与容器主题色产生低对比 |
| Text | `text.onAccent` | accent 按钮上的文字和图标 | 普通文字 |
| Border | `border.subtle` | 分隔线、次级边框 | 聚焦框使用 |
| Border | `border.default` | 默认控件边框 | 不表现禁用或错误 |
| Border | `border.strong` | 聚焦、选中、强调边框 | 普通卡片主要装饰 |
| Accent | `accent.base` | 主按钮、checked、selected | 所有大面积装饰 |
| Accent | `accent.hover` | 主操作悬停 | 普通数据可视化 |
| Accent | `accent.pressed` | 主操作按下 | 文本主色 |
| Accent | `accent.subtle` | 信息、选中底色、浅色强调 | 替代 accent.base 做主要动作 |
| Success | `success.base/subtle/onSubtle` | 正常、完成、成功状态 | 仅通过绿色区分状态 |
| Warning | `warning.base/subtle/onSubtle` | 待处理、风险、注意 | 仅通过黄色区分状态 |
| Danger | `danger.base/subtle/onSubtle` | 错误、删除、失败 | 仅通过红色区分状态 |
| Info | `info.base/subtle/onSubtle` | 中性提示、说明、进行中 | 只用蓝色但没有文案 |

## 状态组合规则

每个交互组件至少映射：

| 状态 | 颜色来源 | 附加反馈 |
| --- | --- | --- |
| Normal | `surface/base` 或透明 | 默认边框 |
| Hover | `state.hover` 或组件语义底色 | 仅桌面鼠标 |
| Active | `state.pressed` | 视觉压下或不透明度，不改变布局 |
| Focus | `border.strong` + `focusRing` | NSH 原生焦点，不在 JS 绘制光标或 ring |
| Focus-visible | `focusRing` | 仅键盘或输入法需要显示 |
| Disabled | `text.disabled`、`border.disabled`、`surface.disabled` | 无键盘焦点、无 onChange/onPress |
| Selected | `surface.selected`、`accent.subtle` | 同时设置 accessibilityState.selected |
| Checked | `accent.base`、`text.onAccent` | 同时设置 checked 或 indeterminate |
| Invalid | `danger.base`、`danger.subtle` | 必须提供错误文案和 described-by |
| Loading | `text.secondary`、`accent.subtle` | 保留尺寸并暴露 busy/loading |

状态优先级由 NSH 决定：disabled 最高，其后 checked、hover、focus、active；应用不得通过状态样式重新实现优先级。

## 尺寸、间距和排版

### 密度

| Token | Compact | Standard | Comfortable |
| --- | ---: | ---: | ---: |
| `control.height.small` | 24 | 28 | 32 |
| `control.height.medium` | 28 | 32 | 36 |
| `control.height.large` | 32 | 40 | 44 |
| `control.paddingX.small` | 8 | 10 | 12 |
| `control.paddingX.medium` | 10 | 12 | 14 |
| `control.paddingX.large` | 12 | 16 | 18 |
| `row.height.small` | 28 | 32 | 36 |
| `row.height.medium` | 32 | 36 | 40 |
| `row.height.large` | 36 | 40 | 44 |
| `page.gutter` | 12 | 16 | 24 |
| `panel.padding` | 12 | 16 | 20 |

密度通过 Context 注入；组件不得接收零散的 `padding` 或像素常量覆盖主题密度。应用只能在特殊布局上下文中覆盖完整 density。

### 间距

基础单位为 4 px，公开使用的间距 token：

- `space.1 = 4`
- `space.2 = 8`
- `space.3 = 12`
- `space.4 = 16`
- `space.5 = 20`
- `space.6 = 24`
- `space.8 = 32`
- `space.12 = 48`

组件不得使用未定义的 `7px`、`13px` 或其他随机像素值。

### 圆角

| Token | 值 | 用途 |
| --- | ---: | --- |
| `radius.small` | 4 | checkbox、小 badge、行内状态 |
| `radius.control` | 6 | Button、Input、Switch、Select |
| `radius.panel` | 8 | Card、Panel、Toolbar |
| `radius.overlay` | 10 | Menu、Popover、Sheet、Dialog |
| `radius.pill` | 999 | Badge、Chip、状态标签 |

外层圆角应大于或等于内层圆角；嵌套容器不得累加多个 8 px 圆角形成厚重视觉。

### 字体

| Token | 字号 | 行高 | 用途 |
| --- | ---: | ---: | --- |
| `type.caption` | 11 | 16 | 辅助说明、列标题、状态 |
| `type.body` | 13 | 20 | 默认正文、控件、表格 |
| `type.bodyStrong` | 13 | 20 | 强调正文、表格重点数据 |
| `type.subtitle` | 15 | 22 | 分区标题、卡片标题 |
| `type.title` | 18 | 24 | 页面标题、弹窗标题 |
| `type.heading` | 22 | 28 | 主页面区块 |
| `type.display` | 32 | 40 | KPI 或展示性数字 |

字体使用语义 token，不允许组件散落 `fontSize: 13` 之外的未命名数字。

## 阴影与层级

| 层级 | 阴影 | 其他表现 |
| --- | --- | --- |
| Canvas | none | 无阴影，允许细分隔线 |
| Card | subtle 或 none | 优先一像素边框 |
| Popover/Menu/Tooltip | overlay | 强边界和聚焦恢复 |
| Dialog/Sheet | modal | 更强浮层阴影和遮罩 |
| Drag/Resize | overlay | 原生高对比线或外轮廓 |

应用不得把所有卡片都加阴影；阴影只表示不同于文档流或焦点关系的层级。

## 动效

| 用途 | 时长 | 缓动 |
| --- | ---: | --- |
| 状态色/透明度 | 100 ms | ease-out |
| 小按钮和控件 | 120 ms | ease-out |
| Tab indicator/Resize | 160 ms | spring 或 ease-in-out |
| Popover/Menu | 120 ms | ease-out |
| Dialog/Sheet | 180 ms | spring 或 ease-in-out |

存在 `motion=reduced` 时：不缩放、不弹跳、不位移，仅保留必要的透明度或即时切换。

## Light、Dark 与 High Contrast

主题至少包含：

- complete Light token map
- complete Dark token map
- complete High Contrast token map

Dark 不是 Light 的单纯取反；它必须重新平衡：

- surface 阶梯
- accent 对深色表面的对比
- border 可见度
- danger/warning/success 的可读性
- shadow 在深色界面中的语义

High Contrast 不依赖单一颜色：强边框、图案、图标、文字和形状共同表达状态。

