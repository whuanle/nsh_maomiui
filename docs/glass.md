# 玻璃面板与胶囊导航

从 `maomi-ui-designs/glass` 导入 `GlassSurface` 和 `GlassDock`。

下载 [Maomi Glass 交互原型](./glass.html) 后，可在浏览器中离线打开。拖动面板观察背景变化，点击右上角“调节玻璃”切换五种材质，也可以在底部“图集”中切换壁纸。折射和色散需要 WebGL 2，浏览器不支持时会回退到磨砂效果。原型展示的设计目标由 [#11](https://github.com/whuanle/nsh_maomiui/issues/11) 跟踪，当前套件的用法见下文。

运行 `nsh run cases/glass-case.tsx`，或在组件演练搜索 `GlassDock`。选择日出、午后、夜晚，调整填充不透明度和背景模糊。面板前的文字和图标应始终清晰。参见[完整演练](../cases/glass.tsx)和[本地安装](packaging.md#视觉扩展本地预览)。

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
