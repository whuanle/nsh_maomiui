# 玻璃面板与应用导航

运行 `nsh run apps/glass-studio` 体验[带侧栏的本地专注应用](../apps/glass-studio)。在「日程安排」选一天，新建任务并点击播放图标。切换到其他页面时计时继续，结束后可在「专注记录」按日期查看。

下载 [Maomi Glass 交互原型](./glass.html) 后，可在浏览器中离线打开。拖动面板观察背景变化，点击右上角“调节玻璃”切换五种材质，也可以在底部“图集”中切换壁纸。折射和色散需要 WebGL 2，浏览器不支持时会回退到磨砂效果。原型展示的设计目标由 [#11](https://github.com/whuanle/nsh_maomiui/issues/11) 跟踪，当前套件的用法见下文。

单独运行 `nsh run cases/glass-case.tsx`，或在组件演练搜索 `GlassSidebar`。切换「底部导航」和「左侧菜单」，两处共用当前时段。试试「下一景」、填充不透明度和背景模糊。参见[完整演练](../cases/glass.tsx)和[本地安装](packaging.md#视觉扩展本地预览)。

## 用侧栏组织多个页面

`GlassSidebar` 与 `GlassDock` 共用受控选项。将路由名传给 `value`，在 `onValueChange` 切换页面。侧栏的父容器需要有可用高度，菜单项在固定的 `header` 和 `footer` 之间滚动。按上下方向键、Home 或 End 可以切换，禁用项会跳过。紧凑模式隐藏角标，可用 `compactLabel` 保留短标签。

```tsx
import { signal, Text, View } from "nsh";
import { GlassButton, GlassSidebar } from "maomi-ui-designs/glass";

export function PlannerNavigation() {
  const page = signal("tasks");
  const small = signal(false);
  return <View style={{ height: 360, flexDirection: "row", gap: 16 }}>
    <GlassSidebar value={page()} onValueChange={page.set} compact={small()}
      accessibilityLabel="主导航" items={[
        { key: "tasks", label: "任务清单", compactLabel: "任务", icon: color => <Text style={{ color }}>✓</Text> },
        { key: "week", label: "本周记录", compactLabel: "记录", icon: color => <Text style={{ color }}>▥</Text> },
      ]}
      footer={<GlassButton size="small" label={small() ? "展开" : "收起"} expanded={!small()}
        onPress={() => small.set(!small())} />} />
    <Text>{page() === "tasks" ? "任务清单" : "本周记录"}</Text>
  </View>;
}
```

`GlassButton` 支持主操作、次操作和无底色按钮。只显示图标时仍传入 `label` 供辅助功能朗读。`GlassSegmented` 适合时长和状态筛选，也可以通过 `itemHeight` 和 `renderItem(key, selected, color)` 绘制[可切换日期的柱状图](../apps/glass-studio/History.tsx)。两者共用父面板的背景，长列表里的每一行无需单独采样。

[应用外框](../apps/glass-studio/App.tsx)组合了 `RouterView`、`usePersistentState` 和窗口服务。[清单与日程](../apps/glass-studio/Planner.tsx)复用核心包的日历、日期选择器、输入框、复选框和弹窗。任务结构、跨天计时与完成记录由[应用模型](../apps/glass-studio/Focus.ts)管理。

## 把背景和内容分开

```tsx
import { Text, View } from "nsh";
import { GlassSurface } from "maomi-ui-designs/glass";

export function Lookout() {
  return (
    <View style={{ padding: 26, backgroundImage: "linear-gradient(135deg, #5449ad, #f79c93)" }}>
      <GlassSurface tone="light" material="frosted" blur={22} fillOpacity={0.54}
        style={{ padding: 20, gap: 6 }}>
        <Text style={{ color: "#111827" }}>海岸观景台</Text>
        <Text style={{ color: "#111827", fontSize: 36 }}>06:18</Text>
      </GlassSurface>
    </View>
  );
}
```

`fillOpacity` 只调整染色层，范围为 0 到 1。直接给容器设置 `style.opacity` 会让文字也变淡。背景模糊只采样面板后方的内容，纯色背景很难看出效果。`blur` 限制在 0 到 64 点，传 0 可关闭背景模糊。边框、圆角、阴影可由 `style` 调整。

| material | 适用场景 | 默认值 |
| --- | --- | --- |
| `frosted` | 带文字的卡片、浮层 | 模糊 24，浅色填充 68%，深色 58% |
| `clear` | 内容简单、背景对比可控的工具条 | 模糊 10，填充 28% |
| `liquid` | 希望使用宿主原生玻璃材质的控件 | 请求原生材质，提供磨砂回退。设置 `interactive` 请求按压反馈 |
| `solid` | 密集列表或需要稳定对比度的区域 | 纯色，无模糊和投影 |

`tone="auto"` 跟随主题，也可固定为 `light` 或 `dark`。高对比度主题使用实色背景。面板中的自定义文本应使用相应前景色。宿主对原生玻璃的支持不同，建议在真机核对。高负载场景优先控制模糊面积和层数。

## 一条导航共用一层玻璃

```tsx
import { signal, Text } from "nsh";
import { GlassDock } from "maomi-ui-designs/glass";

export function Navigation() {
  const current = signal("today");
  return (
    <GlassDock value={current()} onValueChange={current.set} tone="dark"
      accessibilityLabel="日程范围" items={[
        { key: "today", label: "今天", icon: color => <Text style={{ color }}>01</Text> },
        { key: "week", label: "本周", icon: color => <Text style={{ color }}>07</Text> },
        { key: "month", label: "本月", icon: color => <Text style={{ color }}>30</Text> },
      ]} />
  );
}
```

`GlassDock` 使用受控的 `value`，点击后由应用更新选中键。图标函数接收前景色和选中状态。`labelVisibility` 默认只展示选中项的文字，可设置为 `always` 或 `never`。选中项的展开使用核心布局动画，遵守减少动态效果设置。

## 动态作用域与控制中心

运行 `nsh run cases/glass-studio-case.tsx`，或在工作台搜索 GlassFan。拖动标题移动面板，点击扇形图集更换风景，底部胶囊切换图集、时钟和用户选择的本地音频。更多菜单可回到中央。面板收起时保留内容，音频页卸载后释放播放器。四张示例壁纸由本仓库 glass.html 中的 paintScene 绘制，随示例离线提供。

```tsx
import { ThemeProvider, Button } from "maomi-ui";
import { GlassProvider, GlassSurface, liquidGlass } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

export function Preview() {
  return <GlassProvider preset="mist" value={{ blur: 18 }}>
    <ThemeProvider kits={[softFade, liquidGlass]}>
      <GlassSurface interactive settings={{ radius: 16 }} style={{ padding: 12 }}>
        <Button label="预览" />
        <ThemeProvider excludeKits={["liquid-glass"]}>
          <Button label="保留淡入" />
        </ThemeProvider>
      </GlassSurface>
    </ThemeProvider>
  </GlassProvider>;
}
```

- `createGlassMaterial("prism", { tint: "#bbabff" })` 返回可 JSON 序列化的完整参数。预设为 liquid 液态、mist 冰雾、smoke 烟晶、amber 琥珀、prism 幻彩。传已有材质作为第一项可派生独立副本。默认值见 [material.tsx](../src/extensions/designs/collections/glass/material.tsx)。
- `GlassProvider` 仅传递材质。指定 preset 重设基准，仅传 value 时逐字段继承。组件 settings 继续覆盖，原有 material、blur、fillOpacity 单项优先。useGlassMaterial() 返回读取当前上下文的函数，未启用时为 undefined。普通按钮、输入、导航和消息只使用轻量样式。整条 Dock 共用一个背景，使用原生选中指示器。高对比度跳过套件视觉层、使用实色。减少动态效果关闭指针追光与布局动效。
- tint 采用 #RRGGBB，fillOpacity、shadow、highlight 为 0–1，saturation 为 0–3，blur、radius、refraction、dispersion 上限分别是 64、96、80、18 点，duration 上限 2000 毫秒。下限均为 0。数值越界会截断，非有限值和无效色调沿用上一层。glassRanges 提供上限。使用深色背景时按前景对比度选择 tone。
- `GlassPanel` 接收受控 expanded、onExpandedChange、position、onMove 和 actions。仅标题区响应拖动，位置以初始布局为原点，应用按容器限制坐标。GlassFan 受控选项提供 key、label、深色 color 及可选 artwork，支持方向键和 Home、End。完整接线见 [示例](../cases/glass-studio.tsx)。
- `liquidGlass` 控制套件，窗口级用法见 [窗口策略](20-overlay-window.md)。控制中心可对比单面板、局部、独立窗口和整个示例应用，开启全局后再按同一按钮恢复。窗口标题栏与桌面穿透由平台负责。

| 路径 | 实际能力和验证边界 |
| --- | --- |
| macOS 27 AppKit | 已操作面板、图集、拖动、独立窗与弹窗。请求原生材质，截屏中部分材质接近实色。截图不能证明系统背后的有效采样半径 |
| Web · Chromium | 在 NSH 的 Web 宿主上操作过套件切换、工具栏、弹窗和嵌入预览。请求折射时回退磨砂。独立窗口与系统材质不可用 |
| Windows | 使用宿主支持的背景滤镜，若不可用保留染色和边框。实际合成、DPI 和窗口材质待 Windows 复核 |
| 普通 GlassSurface | glassCapabilities 标示没有可直接控制的折射和色散采样。保存这两个参数供支持的渲染器使用。HTML 原型可调 WebGL 2 光学效果 |

### 局部工具栏与普通控件

运行 `nsh run cases/glass-studio-case.tsx`，在胶囊导航右侧的更多菜单里选择「悬浮工具栏」。按钮共用一层 GlassSurface，左右方向键在核心 Toolbar 的可用操作间移动。上一张和下一张按顺序循环切换风景，居中会重置面板的位置。两条工具栏叠放时下方导航改用实色，避免同一区域的两次采样降低图标对比度。关闭工具栏就恢复原材质。

常规输入与次要按钮使用带透明度的语义色，悬停和焦点可恢复实色。校验失败、显式外观、危险和禁用状态沿用基础控件的相应规则。菜单与浮层保留较高的填充不透明度。树、表格和进度条只修饰边角，避免逐行模糊。专业页面可只给包围外框的 GlassSurface 应用材质，在编辑器或密集表格外用 `excludeKits` 退出。参见[跨宿主性能对照](glass-performance.md)。

### 需要光学采样时

控制中心的「光学采样」由应用组合 `maomi-ui-shader`，仅在 `canMountShader()` 为真且非高对比度时使用。把 `renderBackdrop={value => <GlassLens value={value} />}` 传给 GlassPanel 或 GlassSurface 即可复用[示例实现](../cases/glass-lens.tsx)。该渲染器在 ShaderEffect 的独立背景层用 sample_backdrop 读取窗口内后景，按圆角边缘距离偏移 RGB 三个通道，使用有限个样本近似模糊。对比原型时看拖动后穿过面板的山脊，不要用文字清晰度判断折射。

macOS 27 AppKit 上已切换至幻彩并拖动面板，画面能看到随位置变化的背景和边缘采样。首次加载壁纸时部分帧可能显示纯色。采样不包括其他应用窗口或系统桌面，不替代原生标题栏。每个片元最多 15 次采样，建议一个面板共用一个背景，密集区域关闭该选项。使用普通玻璃组件的项目无需安装着色器包。

## 内容隔离与窗口验证

在 Gallery 搜索 GlassFrame，选中「全局启用」后切换至文档编辑器、图表、视频、终端、浏览器、对话、悬浮窗口或桌面交互页。顶部「内容样式」提供三种作用域。切换或关闭全局玻璃时，编辑器、会话、原生播放器及滚动容器保持挂载。

| 选项 | 作用范围 |
| --- | --- |
| 跟随应用 | 继承当前启用的套件。专业扩展仅修饰外框和工具条 |
| 实色 | 移除液态玻璃，保留淡入及应用样式。数据表默认使用此项 |
| 纸墨 | 隔离外层套件，装配 paper 的组件规则。文档编辑器默认使用此项 |

`useTheme().hasKit(name)` 读取当前有效套件，高对比度下返回 false。`GlassProvider disabled` 透传上层材质。两者分别管理视觉规则和材料数值。下面的工具栏共用一块背景，正文使用主题底色。关闭时只撤去工具栏和外框样式。要持续保留输入、滚动状态及会话，请把相应控件放在正文。

```tsx
import { Button, TextField, ThemeProvider, useTheme } from "maomi-ui";
import { GlassFrame } from "maomi-ui-designs/glass";

export function Notes() {
  const theme = useTheme();
  return <GlassFrame active={theme.hasKit("liquid-glass")} toolbar={<Button label="保存" />}>
    <ThemeProvider excludeKits={["liquid-glass"]}><TextField multiline /></ThemeProvider>
  </GlassFrame>;
}
```

- 面板标题可用 Tab 聚焦，方向键每次移动 8 点，按住 Shift 每次移动 1 点。失焦或卸载时释放快捷键。更多菜单复用 Menu，分段选择与图集分别复用 Tabs 和 Button。
- 在「独立玻璃窗」输入草稿，悬停「选项」查看提示，切换实色后打开确认框。两个窗口都能发出自己的通知。应用层可在各窗口单独安装 GlassProvider。窗口打开时可用 kitScope 覆盖定义，恢复时按注册的定义和根上下文重建。独立窗口继续保有来源的上下文。
- [窗口回归](../tests/glass-host.test.tsx)覆盖键盘、焦点与滚动、同名通知、局部退出、嵌入转独立、来源销毁和会话恢复。Web 单窗宿主使用对话框承载助手，多原生窗口的断言在桌面执行。

### 原生标题栏与窗口背后的材质

[图集示例](../cases/glass-studio.tsx)中有三个可单独验证的路径。

- 光学面板只读取同窗山景，应用负责折射着色器。关闭光学采样即可对比共享磨砂。
- 打开独立玻璃窗时请求 `backdrop: "sidebar"`、隐藏标题栏和系统按钮。内容区的 `WindowTitleBar systemControls` 为系统按钮留位，标题下用 `macos.backdrop` 的 `titlebar` 与 `withinWindow`。本机 2× 下 440 点宽助手的标题内容从 x=77 开始，高 42 点。高对比度下使用实色。
- 从「更多」打开图集工具。原生 `FloatingWindow` 中的 `FloatingHandle` 可拖动。工具条与主窗共用选中项，关闭工具条不重建主窗。macOS 请求 `hudWindow` 与 `behindWindow`，Windows 请求 `blur`。Web 单窗环境保留内联按钮，不提供拖动独立窗口的手柄。

系统可按辅助功能偏好把原生材质降为实色。在本机打开「降低透明度」的既有条件下，用 ScreenCaptureKit 仅合成 282 × 60 点工具条及另一个受控窗口。底色按红、蓝、红切换，在 596 × 152 像素截图中含每侧 8 点留边。外部像素 (3,3) 随底色变化。原生材质内 (90,40) 的 RGB 三次均为 (235,239,249)。只移除 `macos.backdrop` 的临时对照中，该点依次为 (240,204,217)、(200,207,253)、(240,204,217)，另三个内部测点也同步改变。此处验证的是原生实色回退和普通透明窗口合成，不能把它当成已看到系统背景模糊。应用应尊重用户的透明度设置。

在打包的 Chromium Gallery 上分别用 1、1.25、1.5、2 倍设备像素比点击图集菜单，再切换至桌面交互筛选和重播，四档均通过。浏览器的像素比模拟不能判断原生窗口跨屏时的 DPI 更新。各场景的 CPU、内存和帧测量见[性能对照](glass-performance.md)。
