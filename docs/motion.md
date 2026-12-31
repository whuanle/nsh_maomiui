# 卡片切换与成组动效

本文使用[本地扩展包](packaging.md#视觉扩展本地预览) `maomi-ui-designs`。核心包的 `MotionView` 继续支持 `fade`、`rise`、`slide`、`zoom` 和 `none`。需要高级预设、常驻缩放或自定义进退场时，只需把该组件的导入来源换成扩展包。`useLayoutMotion` 仍由核心包提供。

运行 `nsh run cases/motion-case.tsx`。选择「斜飞」观察卡片从右下角飞入并回正，点「上一张」反转水平方向。再选择「左右翻转」，旧卡片合上后新卡片才展开。关闭弹簧可以比较固定时长的过渡。完整代码见[组件演练](../cases/motion.tsx)。

## 一张卡片的入场、缩放和退出

```tsx
import { signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { MotionView } from "maomi-ui-designs";

export function Ticket() {
  const open = signal(true);
  const large = signal(false);
  return (
    <View style={{ gap: 12 }}>
      <Button label="显示或收起" onPress={() => open.set(!open())} />
      <Button label="放大或缩小" onPress={() => large.set(!large())} />
      <View style={{ height: 120, justifyContent: "center", alignItems: "center" }}>
        <MotionView visible={open()} preset="fly" exitPreset="pop"
          scale={large() ? 1.25 : 1} duration={420} exitDuration={220}>
          <Text>冰川 · 06:40</Text>
        </MotionView>
      </View>
    </View>
  );
}
```

让按钮和外层容器保持原位。只改 `scale` 时，子组件保留状态，周围布局也不移动。把 `visible` 改为 `false` 后，卡片立即停止接收指针事件，辅助功能也会忽略它。退出完成后卸载内容并调用 `onExited`。中途重新打开会从当前位置折返，取消上一次回调。外层的 `If` 如果直接移除了 `MotionView`，退场就无法播放。

| 动作 | 可选的 `preset` |
| --- | --- |
| 淡入淡出 | `fade`（默认） |
| 上浮、下落、大幅上移 | `rise`、`drop`、`lift` |
| 侧滑、横推 | `slide`、`push` |
| 轻微放大、弹出、从大缩小 | `zoom`、`pop`、`shrink` |
| 倾斜、斜飞、旋入 | `tilt`、`fly`、`spin` |
| 上下翻转、左右翻转 | `flipX`、`flipY` |

`preset` 描述入场起点，`exitPreset` 描述退场终点，省略时沿用入场姿态。也能直接写 `preset={{ translateX: 80, translateY: 48, rotate: 8, scale: 0.85 }}`。位移单位为点，角度单位为度，缩放相对常驻比例计算。水平方向随阅读方向变化，`reverse` 可再反转一次。

默认入场 180 ms，退场 140 ms。`duration` 同时设置两段时长，`exitDuration` 单独覆盖退场。`delay` 延后开始，`easing` 设置曲线。`spring` 为真时由弹簧参数控制速度，可传入 `{ stiffness: 360, damping: 26 }`。使用 `appear={false}` 跳过首次入场。系统或主题开启「减少动态效果」、指定 `none` 或时长为 0 时立即完成。

## 在同一位置替换内容

```tsx
import { signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { MotionSwitch } from "maomi-ui-designs";

export function Itinerary() {
  const page = signal(0);
  const titles = ["冰川", "沙海", "星环"];
  return (
    <View>
      <MotionSwitch value={page()} preset="flipY" mode="out-in"
        duration={300} exitDuration={240} render={key => <Text>{titles[key]}</Text>} />
      <Button label="下一张" onPress={() => page.set((page() + 1) % titles.length)} />
    </View>
  );
}
```

用传给 `render` 的键读取内容。直接读取 `page()` 会让正在退场的卡片提前显示新标题。

- `mode="sync"` 默认让两层同时进退，适合淡化和横推。新层参与布局，旧层叠放在下方。快速切换时最多保留两层。
- `mode="out-in"` 等旧层退出再挂载新层，适合文字密集的翻转。连续请求 A → B → C，若 A 还没退出，将直接进入 C。

## 一组组件依次出现和消失

```tsx
import { signal, Text, View } from "nsh";
import { Button, useLayoutMotion } from "maomi-ui";
import { MotionGroup } from "maomi-ui-designs";

export function Stops() {
  const show = signal(true);
  const stops = signal(["KEF", "RAK", "LUN"]);
  const layout = useLayoutMotion();
  return (
    <View>
      <Button label="展开或收起" onPress={() => show.set(!show())} />
      <Button label="换序" onPress={() => layout(() => stops.set([...stops()].reverse()))} />
      <MotionGroup visible={show()} items={stops()} keyBy={code => code}
        preset="rise" exitPreset="drop" stagger={90}
        render={(item, index) => <Text>{index() + 1 + " · " + item()}</Text>} />
    </View>
  );
}
```

`keyBy` 返回稳定且唯一的字符串或数字。上例按列表顺序每隔 90 ms 启动一项，收起时从最后一项开始。默认间隔为 60 ms，设为 0 可同时播放。只有本次新增或移除的项参与错峰。某项在退场完成前重新插入，仍使用原来的子组件。换序时用 `useLayoutMotion` 平滑移动已有项。
