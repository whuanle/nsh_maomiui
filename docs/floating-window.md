# 桌面悬浮窗

[三种入口的源码](../cases/floating-studio.tsx)只依赖 `maomi-ui`。从仓库根目录执行 `nsh run examples/floating`，或转到 [examples/floating](../examples/floating) 后运行 `nsh run`。独立示例启动时显示像素猫「蓝莓」。可在主窗切换计数工具栏和悬浮助手。笔记和草稿只保留在当前页面会话。悬浮窗没有原生标题栏，主窗口提供显示、隐藏和关闭按钮。

普通工作台和 `nsh run cases/floating-studio-case.tsx` 不申请额外系统权限。完整示例在[独立清单](../examples/floating/nsh.json)声明 `capabilities.windows.overlay` 以允许整窗鼠标穿透，并为可选系统托盘声明 `capabilities.application`。NSH 0.11.1 仅声明 `windows: true` 时会拒绝 `pointerEvents: "none"`。选择「系统托盘」后，主键点击托盘图标恢复交互，右键可以隐藏和关闭悬浮窗或打开主窗口。应用只应由一个所有者调用 `useTray`，集成到已有应用时把相同的操作加入现有托盘菜单。

## 桌面宠物与通知

点一下[蓝莓](../cases/floating-pet.tsx)，它会挥爪打招呼。待机会眨眼、摇尾巴。主窗的「桌宠动画」默认跟随系统减少动态效果的偏好，可以单独开启或暂停。「即时切换」会暂停桌宠动画。隐藏或切换组件后停止绘制新帧。

| 猫咪脚下的按钮 | 操作 |
| --- | --- |
| 铅笔 | 打开随手记，输入后回车，保存并返回桌宠。未保存就收起，下次仍能继续编辑。 |
| 时钟 | 启动 10 秒提醒，再点一次取消。主窗最小化不影响计时，切换到其他组件或关闭桌宠会取消计时。 |
| 铃铛 | 再次显示最近一条通知。通知显示约 8 秒，点右侧的关闭按钮可以提前收起。 |

主窗「发送测试通知」可直接预览。应用也可以在桌宠打开期间调用 `createFloatingDemo()` 返回的控制器，例如 `controls.notify({ kind: "done", title: "构建完成", body: "可以预览了" })`。类型支持 `done`、`timer`、`hello`。新通知会替换上一条并重新计时。气泡优先显示在宠物上方，靠近屏幕顶部时移到下方。它只呈现应用提供的内容，无需读取系统或其他应用的通知。

## 受控示例

在主窗口内部挂载下面的组件。保持窗口所有者存活即可独立最小化或隐藏主窗口。需要在页面卸载后继续使用时，把所有者放到应用根部。

```tsx
import { signal, Text, View } from "nsh";
import { Button, TextField } from "maomi-ui";
import { FloatingHandle, FloatingWindow } from "maomi-ui/platform";

export function QuickNote() {
  const open = signal(false);
  const editing = signal(false);
  const draft = signal("");
  const close = () => {
    open.set(false);
    editing.set(false);
  };
  return (
    <View>
      <Button label="打开笔记" onPress={() => open.set(true)} />
      <Button label="关闭笔记" onPress={close} />
      <FloatingWindow id="note" title="笔记" open={open()} onOpenChange={e => { if (!e.open) close(); }}
        persistKey="note.frame" snap expanded={editing()} panelSize={{ width: 320, height: 150 }}
        panel={<View style={{ flex: 1, padding: 12, gap: 10, backgroundColor: "#fff" }}>
          <TextField autoFocus value={draft()} onChange={draft.set} />
          <Button label="收起" onPress={() => editing.set(false)} />
        </View>}>
        <FloatingHandle label="展开笔记" onPress={() => editing.set(true)}
          style={{ padding: 16, borderRadius: 25, backgroundColor: "#155e59" }}>
          <Text style={{ color: "#fff" }}>记</Text>
        </FloatingHandle>
      </FloatingWindow>
    </View>
  );
}
```

## API

从 `maomi-ui/platform` 导入 `FloatingWindow`、`FloatingHandle`、`placeFloatingWindow` 以及对应类型。核心通过 `CustomWindow chrome={false}` 保留窗口作用域、反馈和浮层，表面由调用方绘制。它使用独立的透明 panel，没有父窗关系。

| 属性或函数 | 约定 |
| --- | --- |
| `id`、`title`、`open` | 必填，窗口 id 在应用内唯一且同一会话内不变。系统关闭时在 `onOpenChange({ open, reason })` 中同步状态。关闭释放内容、显示器监听、窗口和存储订阅。 |
| `visible` | 默认显示。置为 false 隐藏并保留内容，改回 true 重新显示。 |
| `interactive` | 默认 true。false 请求整窗穿透、退出输入并显示收起内容。调用方须提供外部恢复入口。平台拒绝请求时，NSH 只输出警告，应用应依据自己的清单启用开关。 |
| `expanded`、`panel`、`onFocusChange` | 待机时禁止激活和键盘焦点。展开时请求窗口焦点。输入控件用 `autoFocus`。折叠卸载面板，把草稿 signal 放在面板外。 |
| `topmost`、`taskbar` | 默认请求 floating 层级，关闭置顶后使用 normal。默认隐藏任务栏项。最终效果由系统和窗口管理器决定。 |
| `defaultPosition`、`defaultSize`、`panelSize` | 默认屏幕点 (80,100)、入口 76 × 76、面板 360 × 260。所有尺寸使用逻辑点。入口尺寸固定，可通过不同配置和存储键区分工具栏等形状。 |
| `snap`、`persistKey` | 默认不吸附。true 对应 16 点，也可指定距离。提供持久化键后保存入口的位置、尺寸和工作区。使用应用存储适配器。读取失败回退到默认位置，错误报告给 `onPersistenceError`。 |
| `transition`、`fallback` | 默认 fade，可选 rise、slide、zoom、none。减少动态效果时立即切换。无独立窗口能力时显示自定义页内内容或平台提示。 |
| `FloatingHandle` | 传 `label`，可选 `style` 和 `testID`。未指定预览的纯手柄使用系统拖窗。可点击入口或带自定义预览的手柄移动超过 5 点后显示跟随指针的预览，起点留淡影，松手后吸附、保存位置，不触发点击。把工具按钮放在手柄外。 |
| `dragPreview` | 可选的预览渲染函数。传入不包含业务订阅的轻量内容，按入口尺寸绘制。可点击入口默认预览轮廓。拖动期间临时使用 `<id>-drag` 窗口，结束或取消时关闭。宿主限制窗口数量时，保留松手定位。 |
| `passThroughEmpty` | 使用 `box-none` 放过未命中交互内容的指针事件，并使拖动预览整体穿透。只在已授予 `windows.overlay` 的应用中开启。 |
| `placeFloatingWindow(anchor, displays, options)` | 纯函数返回 `{ entry, bounds }`。拖动时传入普通矩形。恢复时传入带工作区信息的 `FloatingAnchor`。用 `onAnchorChange` 观察入口位置。 |

定位优先选取仍存在的原显示器，否则按交叠面积、距离和主屏选择。按新旧 `visibleBounds` 的可移动范围映射相对位置，保留靠边关系。展开向空间充足的一侧增长，过大时裁到可用工作区，内容需要滚动时请使用 Scroll。NSH 已将屏幕换算为逻辑点，无需再乘缩放率。显示器列表短暂为空时保留原锚点。

## 验证与限制

- `node --test tests/floating-placement.test.mjs` 涵盖负坐标、混合缩放、工作区变更、断屏、极小屏、异常存储及吸附。
- `nsh test tests/floating-studio.test.tsx` 使用模拟 Windows 和 Web 环境。Web 提供页内预览。通过 `nsh test --target macos --headless tests/floating-studio.test.tsx` 复用同一组操作验证原生宿主。
- 在 `examples/floating` 下运行 `nsh check`、`nsh build --release` 以及 `nsh test --target macos --headless App.tsx < recovery.steps`。PowerShell 可用 `Get-Content -Raw recovery.steps | nsh test --target windows --headless App.tsx`。
- macOS AppKit 隐藏窗口实测，缩放率 2，入口从 (80,100) 拖至 (248,192) 后保持收起，点击展开到 358 × 252，未点击输入框即可键入字符。折叠后 focused 为 false，再次展开保留草稿。三次打开与强制关闭时，每轮仅收到一次清理和一次关闭回调。独立清单下切换穿透并从外部恢复后可以再次输入，宿主没有报告权限拒绝。
- 隐藏窗口测试无法确认另一应用收到鼠标点击、系统 Z 序、托盘菜单命中或实体多屏热插拔。Windows 仍需实机复核。在文本编辑器上方放置助手，切换应用、最小化主窗口，分别核对置顶开关和任务栏项。开启穿透后点击球下方的编辑器并输入，再通过托盘恢复，点球确认键盘输入进入笔记。把工具栏拖至不同缩放屏幕的边缘，重启检查位置，拔下外屏确认入口可见、展开内容仍在工作区内。Linux 等宿主的窗口管理器行为尚未实测。
