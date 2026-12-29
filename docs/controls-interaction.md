# 链接、预览、命令与媒体控件

从 `src/framework` 导入。运行 [独立入口](../cases/controls-interaction-case.tsx) 可同时操作三组控件。[案例视图](../cases/controls-interaction.tsx) 的 `InteractionControlsExample`、`CommandExample`、`MediaControlsExample` 也可分别挂载。示例链接只回填路径，图片使用内嵌 SVG 和故意损坏的 PNG 字节，全程离线。

## 选择命令

```tsx
import { signal, Text } from "nsh";
import { Command } from "../src/framework";

export function DocumentCommands() {
  const query = signal<string | null>(null);
  const selected = signal("");
  return (
    <>
      <Command
        items={[
          { id: "create", label: "新建文档", group: "文件", keywords: ["new"] },
          { id: "print", label: "打印", group: "文件", disabled: true },
        ]}
        query={query()} onQueryChange={query.set}
        onSelect={selected.set} onCancel={() => query.set(null)}
      />
      <Text>{selected()}</Text>
    </>
  );
}
```

- 每个 `CommandItem` 需要唯一的 `id` 和可读的 `label`。支持关键词、分组、`checked` 和禁用项。设置 `renderItem` 可用 `entry.shortcutLabel` 显示本机快捷键，快捷键绑定由应用负责。原生列表按 `maxHeight` 限制高度。
- 上下键跳过禁用项并循环，Enter 或点击调用 `onSelect(id)`。移入行只改变高亮。Esc 先清空查询，查询已经为空时调用 `onCancel`。搜索框和列表分别用 `searchAccessibilityLabel`、`accessibilityLabel` 命名，列表和行使用原生 listbox、option 语义。
- 省略 `query` 时由原生搜索框从 `defaultQuery` 开始管理。受控时同步接收 `onQueryChange`，拒绝回填会恢复原值，`null` 显式清空。只控制查询词时，恢复查询也会一并恢复之前的可选项，并过滤回填期间的临时高亮通知。提交操作应放在 `onSelect`。
- 用 `onHighlightChange(id)` 观察高亮，没有可选结果时收到 `null`。传入 `highlight` 可指定当前可见、可选的 ID，父级拒绝移动后通过 `CommandRef.highlight` 恢复。NSH 0.11.1 的 `CommandRef` 没有取消高亮的方法。传 `null` 或省略时由宿主管理高亮，有可选项时它会保留高亮。不要强制指定已过滤或禁用的 ID。通过 `commandRef` 可请求焦点和读取 `matchedCount()`。
- `searchable={false}` 隐藏输入框，支持原生键入定位。`filterable={false}` 时由应用更新结果。设置 `loading` 后读屏可感知列表忙碌，搜索栏显示加载提示并隐藏 `empty`。若不允许选择上一批结果，应同步移除或禁用这些项。

## 展开、悬浮和定位

| 组件 | 用法与边界 |
| --- | --- |
| Link | `<Link href="/guide" openWith="app" label="阅读说明" onPress={navigate} />` 将路径传给回调。传 `onPress` 时默认应用内处理，省略时默认请求系统打开。`openWith="system"` 的回调只报告请求，无法拦截。支持 `title`、`current`、`disabled`、`accessibilityHint`，由宿主处理 Tab、Enter 和空格。 |
| Collapsible | `<Collapsible trigger="详情" content={<Text>已确认</Text>} defaultOpen />`。触发按钮暴露 expanded，并关联内容区域。可用 `open/onOpenChange` 受控，拒绝后保持原值。`disabled` 禁止切换，`reveal` 启用原生动画并遵循减少动效设置。原生容器会保留已创建内容的状态，折叠不能代替销毁。 |
| HoverCard | `trigger` 是原生可交互元素，子内容为预览。支持 `delay`、`closeDelay`、`placement`、`align`、`defaultOpen`、`open/onOpenChange`、`onOpen/onClose`。离开触发器和预览后延迟关闭，Esc 或点按外部立即请求关闭。桌面 Tab 聚焦和失焦本身均不切换状态。案例给触发按钮绑定 `onPress`，Enter 或空格可打开，Esc 后焦点留在原按钮。原生宿主管理计时和卸载取消。 |
| Overlay | 传 `anchor` 的 ViewRef、`open` 和 `onOpenChange(false, reason)`。锚点为空或关闭时移除浮层。外部点按为 `pressOutside`，Esc 为 `cancel`，父级决定是否关闭。`placement/align/offset/margin` 和 `onPosition` 交给原生窗口处理，未提供模态焦点陷阱。 |

## 头像、图片和滚动

- **AvatarGroup** 接受 `items`，每项包含 `name`，可选 `src`、`accessibilityLabel` 及 Avatar 回调。`max` 默认 3，只有展示的头像会创建。仅取到部分成员时传实际 `total`，用 `overflowLabel(count)` 自定义读屏提示。`size` 默认取当前密度的中号控件高度。
- **Image** 接受 `src`、`alt`、`style`、`aspectRatio`（默认 1）、`objectFit`。为容器设置宽度或高度。空源为 idle，加载中显示 `loading`，成功后显示图片，失败或空源显示 `fallback`。可通过 `onStatusChange`、`onLoad`、`onError` 观察结果。`alt=""` 隐藏装饰图片的读屏内容。切换资源时撤下旧图和监听器，卸载后不再回填。宿主负责资源缓存和解码。
- **Scroll** 用 `style` 限定视口，`contentStyle` 设置内容，`direction` 默认纵向。用 `contentOffset` 设置初始位置，`onScroll`、`onScrollEnd` 读取实际位置。通过 `scrollRef` 在已挂载期间调用 `scrollTo({ y: 0 })`。可传 `focusable`、`keyboardShouldPersistTaps`、`scrollbar` 和 `smoothWheel`。键盘滚动行为由宿主决定，未做逐平台按键映射。

## 图片与 SVG

把仓库 `cases/media` 下的图片放到组件旁边。导入的 PNG、JPEG、WebP 和 SVG 可以直接交给 `Image.src`。用 `cover` 填满封面，或用 `contain` 保留整张图。网络地址需在应用清单中授予对应的网络访问权限。需要生成裁剪后的文件或限制上传字节数时，使用 [compressImage 或 FileUpload 的压缩选项](./controls-input.md#上传前压缩图片)。

```tsx
import { Image, Svg, View } from "maomi-ui";
import photo from "./dawn.png";
import timer from "./tray-timer.svg";

export function Gallery() {
  const dot = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#16a34a"/></svg>';
  return (
    <View class="gap-3">
      <Image src={photo} alt="山间日出" aspectRatio={16 / 9} style={{ width: "100%" }} />
      <Svg src={timer} alt="计时器" style={{ width: 48 }} />
      <Svg xml={dot} alt="服务在线" style={{ width: 24 }} />
    </View>
  );
}
```

`Svg` 的 `src`（文件、URL 或数据地址）与 `xml`（完整 SVG 源码）二选一。源码由组件编码，颜色中的 `#` 可以直接写。默认使用透明背景、直角和 `contain`，非方形画布可以传 `aspectRatio`。两种组件共用加载事件、`fallback` 与 `alt`，可通过 `tintColor` 设置模板图的着色。纯装饰图传 `alt=""`。

## 复测

```powershell
nsh check
nsh test
nsh test tests/interaction-controls.test.tsx --target windows
nsh test tests/interaction-controls.test.tsx --target web
```

[交互回归](../tests/interaction-controls.test.tsx) 另有[英文紧凑高对比示例](../tests/interaction.fixture.tsx)。Headless 不解码图片，使用 `failImages` 注入异常。Windows 和 Web 走实际解码并验证恢复。两端均会报告 Tokens 警告，损坏图片的解码错误是预期结果。自动化检查覆盖可访问名称、禁用、展开和加载状态，尚未做实机读屏、多 DPI、外部 URL 打开、跨平台滚动按键或内存释放测量。

NSH 0.8.1 (98b97b1) 在 Windows 11、1120×800 视口下实测，类型检查通过，Headless 全量 93/93，本批 Headless、Windows、Web 各 15/15。日志、JUnit、环境记录和两张 Windows 截图保存在本机 `output/verification/g2-*`。查询被拒后若原高亮行已删除或禁用，则交给宿主重新定位。跨帧回填期间如结果并发变化导致原生恢复通知缺失，封装在首个临时通知后最多等待 250 毫秒，随后恢复高亮回调。
