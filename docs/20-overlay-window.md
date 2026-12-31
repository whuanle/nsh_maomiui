# 弹窗、浮层、Portal 与子窗体

本规范区分三类容器：当前窗口中的浮层、跨页面叠加层和独立子窗体。

## 容器分类

| 容器 | 生命周期 | 是否模态 | 是否新窗口 | 推荐场景 |
| --- | --- | --- | --- | --- |
| Tooltip | 短暂悬停或聚焦 | 否 | 否 | 名称提示、快捷键提示 |
| HoverCard | 指针或焦点预览 | 否 | 否 | 用户卡片、缩略预览 |
| Popover | 锚定打开到关闭 | 可选择否 | 否 | 筛选、菜单式表单、上下文操作 |
| Menu/ContextMenu | 锚定打开到关闭 | 否 | 否 | 命令、右键、下拉操作 |
| Sheet | 模态或非模态展示 | 一般是 | 否 | 移动端、窄屏、底部操作 |
| Dialog | 独立任务和确认 | 是 | 否 | 表单、确认、复杂只读信息 |
| systemDialog | 等待用户明确选择 | 是 | 由宿主决定 | 必须确认的错误、重试或停止 |
| Toast | 队列通知 | 否 | 否 | 成功、错误、撤销、异步反馈 |
| Window | 独立宿主生命周期 | 可模态 | 是 | 编辑器、多文档、设置、独立预览 |

框架不得把所有用户可见的叠加层都实现为 Dialog；容器选择由任务和焦点语义决定。

## Portal 与 Overlay 根节点

应用应该提供一个 Portal 树或 Overlay Host：

```ts
interface PortalRoot {
  mount(node: JSX.Element): PortalHandle
}

interface PortalHandle {
  update(node: JSX.Element): void
  close(): void
}
```

运行时规则：

- Portal 不改变组件的逻辑父子关系；主题、locale 和 Store 仍由 Provider/Store 约定传递。
- Overlay 默认挂在当前 Window 的 root，而不是任意 DOM 页面或坐标。
- Popover、Menu 和 Tooltip 使用 NSH anchor/placement，不由 JS 计算像素位置。键盘聚焦时显示的 Tooltip 会在焦点移走时关闭，Esc 仍由应用处理。
- Dialog、Sheet 和 Toast 使用统一 Overlay Host 管理层级和焦点。
- Portal 中的资源和监听器随 handle/组件销毁清理。

禁止：

- 子组件直接操作全局 Overlay 列表或原生 root
- 页面手写 `zIndex` 代表业务层级
- 在 JS 中监听全局鼠标、键盘或焦点模拟原生行为
- 把页面级 Store 通过 DOM/全局变量传给弹窗

## 环境传递

所有叠加层必须在进入新 root 时接收完整环境快照：

```tsx
<EnvironmentProvider value={appEnvironment()}>
  <Dialog open={open()} onOpenChange={onOpenChange}>
    <SettingsForm store={settingsStore} />
  </Dialog>
</EnvironmentProvider>
```

业务通信使用 Props 或结果回调：

```ts
interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean, reason: OverlayCloseReason) => void
  onConfirm: (value: ConfirmValue) => void
  onCancel: () => void
}
```

多窗体和跨窗口场景禁止把回调直接透传给另一个 Host；回调只存在于创建当前窗口的上下文中，跨窗口使用命令、消息或共享 Store。

## 需要用户确认的系统弹窗

在工作台「组件演练」搜索 `systemDialog`，点击「系统错误」。确认后，案例会显示「已确认错误，同步已停止」。点击「系统提醒」可以分别试用「继续编辑」和「放弃」。

应用已挂载且宿主能响应事件时，在组件创建时取出 `usePlatformServices().systemDialog`。组件外可直接使用 `platformServices.systemDialog`。这两个入口都来自 `maomi-ui/platform`，无需挂载 `FeedbackProvider` 或 `OverlayProvider`。

```ts
import { platformServices } from "maomi-ui/platform";

async function handleStartupFailure(exit: () => void) {
  const result = await platformServices.systemDialog.error({
    title: "启动失败",
    description: "无法打开数据目录。请检查目录权限后重新启动应用。",
    confirmLabel: "退出应用",
  });
  if (result.ok) exit();
  else console.error("启动已停止，未收到退出确认", result.reason);
}
```

`error` 只有一个按钮，禁用 Esc、返回键和遮罩关闭请求。确认只代表用户已读。启动失败的分支应直接返回，避免继续初始化。把退出放在确认之后，提前调用退出会销毁弹窗。宿主无法显示弹窗时，保留可见的错误页或写入日志。

可恢复的错误用 `confirm`，只在用户明确选择重试时重新执行。删除或放弃数据可传 `destructive: true`。

```ts
async function connectWithRetry(connect: () => Promise<boolean>) {
  while (!(await connect())) {
    const choice = await platformServices.systemDialog.confirm({
      title: "连接失败",
      description: "服务器暂时不可用。请检查网络连接。",
      confirmLabel: "重试",
      cancelLabel: "停止",
    });
    if (!choice.ok) return false;
  }
  return true;
}
```

两个方法返回 `Promise<PlatformResult<void>>`。仅肯定按钮返回 `ok: true`。取消、宿主返回空选择或未知动作时，结果为 `ok: false` 且 `reason` 为 `cancelled`。宿主报错时可根据 `reason` 区分 `unsupported`、`unavailable`、`denied` 和 `failed`。框架不会自动改用 Message，也不会结束进程。

### 主窗口创建前的 Windows 启动错误

`await` 暂停当前调用流程，事件循环和其他任务仍能运行。NSH 的 Windows `AlertDialog` 依赖宿主窗口。若启动器在创建窗口前就发现配置损坏，可在 Rust 主线程通过 [MessageBoxW 示例](../examples/rust-feedback/native/examples/startup_error.rs) 同步等待用户关闭错误框，再以退出码 1 结束进程。

```powershell
cargo run --manifest-path examples/rust-feedback/native/Cargo.toml --example startup_error
```

这是独立启动器示例，须在自己的 Windows 启动入口接入。仅适用于有交互桌面的进程。其他线程仍会运行，已有任务需单独取消。进程已崩溃或 UI 线程卡死时，不能依赖进程内的弹窗代码继续执行。

## 窗体内的 Message 和 Notify

在工作台的「组件演练」搜索 `Message` 或 `Notify`。点击 Message 后，提示出现在标题栏下方。点击 Notify 后，右上角会出现一张带倒计时进度条的归档卡片。切到概览再点「撤销」，同一个窗体仍能收到「已撤销归档」。

`CustomWindow` 和 `WindowAdapter` 已在内容区挂载 `FeedbackProvider`。使用原生 `Window` 或隐式主窗体时，在页面路由外包一次。每个窗体有独立的消息和通知队列。组件创建时调用 `useFeedback()`，随后在事件、计时器或异步任务里使用返回的对象。

~~~tsx
import { mount } from "nsh";
import { Button, FeedbackProvider, useFeedback } from "maomi-ui";

function Page() {
  const { message, notify } = useFeedback();
  return <Button label="归档" onPress={() => {
    message.success("归档成功");
    notify.success({
      key: "archive",
      title: "已归档 3 条订单",
      description: "可以在归档列表中查看。",
      placement: "topRight",
      showProgress: true,
      action: { text: "知道了", onClick: () => message.info("已读") },
    });
  }} />;
}

mount(() => <FeedbackProvider><Page /></FeedbackProvider>);
~~~

| 调用 | 行为 |
| --- | --- |
| `message.success("已保存")` | 顶部居中，默认 3 秒，第二个参数可传秒数 |
| `message.loading({ key: "save", content: "保存中…", duration: 0 })` | 常驻，等待任务结束 |
| `message.success({ key: "save", content: "已保存" })` | 原位更新，重新计时 |
| `notify.error({ title: "保存失败", description: "请检查连接", duration: 0 })` | 默认右上角，常驻并显示关闭按钮。省略 duration 时为 4.5 秒 |
| `notify.destroy("archive")` | 关闭同一窗体中指定的通知 |
| `message.destroy()`、`notify.destroy()` | 分别清空当前窗体的消息、通知 |

两个入口都支持 `info`、`success`、`warning`、`error`、`loading` 和 `open({ type, ... })`，返回字符串 key。通知可选 `topLeft`、`top`、`topRight`、`bottomLeft`、`bottom`、`bottomRight`。悬停只暂停当前项，离开后按剩余时间继续。点击操作按钮会关闭通知并执行一次回调。关闭时触发 `onClose`，同 key 替换会换用新回调。每组默认保留 4 条，超出时关闭最早的一条。可在 Provider 设置 `maxCount` 和顶部间距 `top`。

需要跟随语言变化时，传入读取当前译文的函数，例如 `message.success({ content: () => i18n.t("case.toastSaved") })`。通知的 `title`、`description`、`action.text` 也支持函数。跨页面保留的操作应引用窗体级业务状态。

### Rust 任务如何触发界面更新

从仓库根目录进入 [Rust 混合示例](../examples/rust-feedback/App.tsx)，使用 NSH 0.11.1 和 Rust 工具链执行以下命令。首次运行需要编译宿主。

~~~powershell
Set-Location examples/rust-feedback
nsh check
nsh test .tests/App.test.tsx
nsh run
~~~

点击「生成 CSV」，Rust 在内存生成 CSV，并将条数返回页面。「导出空列表」演示警告路径。TSX 在窗体内取得 `dispatch`，把它作为本次调用的事件接收函数。Rust 返回的业务结果通过 signal 更新正文。

~~~tsx
const { dispatch, message } = useFeedback();
const status = signal("等待导出");
const busy = signal(false);
let active = true;
cleanup(() => {
  active = false;
  if (busy()) message.destroy("export");
});

async function run() {
  if (busy()) return;
  busy.set(true);
  try {
    const count = await Jobs.export(["Alice", "Bob", "Carol"], event => {
      if (!active) return;
      dispatch(event);
      if (event.level === "loading") status.set("Rust 正在处理 3 条记录");
    });
    if (active) status.set("本次生成 " + count + " 条记录");
  } catch (error) {
    if (active) status.set(String(error));
  } finally {
    if (active) busy.set(false);
  }
}
~~~

[Rust 模块](../examples/rust-feedback/native/src/lib.rs) 在 `#[module]` 的异步函数中接收 `#[args(event)] listener: Callback<FeedbackEvent>`。下面三次调用分别显示加载提示、更新为成功和新增通知。

~~~rust
let ui = Feedback(listener);
ui.message("export", FeedbackLevel::Loading, "正在生成 CSV…");
// 在 blocking(move || ...).await 完成后回到引擎线程。
ui.message("export", FeedbackLevel::Success, "CSV 已生成");
ui.notify("result", FeedbackLevel::Success, "导出完成", format!("共 {count} 条记录。"));
~~~

[feedback.rs](../examples/rust-feedback/native/src/feedback.rs) 中的 `Feedback` 使用 `Callback::post` 将结构化事件排到下一个 JS 轮次。事件字段由 `JsObject` 和 `PropEnum` 生成 TS 类型。工作线程只处理数据，回调保留在 NSH 引擎线程。窗体关闭时释放计时器，已经发出的异步任务即使晚到，也无法写入重新打开的同名窗体。

这里的 `cleanup` 来自 `nsh`。如果窗口保留而页面被卸载，页面会撤回常驻的加载提示，Rust 仍可完成本次导出。需要停止后续计算时，参见[可取消的 Rust 任务](./rust-interop.md)。

## Toast 和全局通知

Toast由 Application Store 管理队列：

```ts
interface ToastRecord {
  id: string
  tone: "neutral" | "success" | "warning" | "danger"
  titleKey: MessageKey
  params?: Record<string, unknown>
  actionKey?: MessageKey
  duration?: number
}

interface ToastStore {
  items: Accessor<readonly ToastRecord[]>
  show(input: Omit<ToastRecord, "id">): string
  dismiss(id: string): void
  dismissAll(): void
}
```

规范：

- title 和 action 使用 message key，不保存已经翻译的文案快照
- 文案切换时重新翻译或由 Toast 上下文实时读取
- Toast 不抢占键盘焦点
- 长时间操作的通知允许暂停
- 销毁窗口时只清除属于该窗口的 Toast，避免影响其他窗口

## 虚拟窗体与独立窗口

在仓库根目录运行 `nsh run cases/window-host-case.tsx`。示例使用模拟温度数据。先暂停客厅的采样，再点击「独立打开」。新窗口仍处于暂停状态。点击「继续」，关掉独立窗口，原卡片会重新显示完整曲线。再次弹出后关闭主窗口，独立窗口仍可工作。

用 `defineWindow` 将缩略内容和完整界面放进同一个定义。用 `WindowHost` 指定看板上每个实例的呈现方式。组件和窗口管理器都可以从 `maomi-ui/app` 或 `maomi-ui/platform` 导入。

```tsx
import { mount, signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { defineWindow, WindowAdapter, WindowHost, WindowManagerProvider } from "maomi-ui/platform";

function sensor(name: string) {
  return { name, readings: signal(0) };
}

const monitor = defineWindow<ReturnType<typeof sensor>>({
  name: "monitor", multiple: true,
  options: { title: "监视器", defaultSize: { width: 480, height: 320 } },
  preview(ctx) {
    return <Text>{ctx.params.name + " · " + ctx.params.readings() + " 次采样"}</Text>;
  },
  render(win) {
    const s = win.params;
    return (
      <View style={{ gap: 8, padding: 12 }}>
        <Text>{s.name + " · " + s.readings() + " 次采样"}</Text>
        <Button label="采样" onPress={() => s.readings.update(n => n + 1)} />
        <If when={win.canPopOut}>
          <Button label="独立打开" onPress={() => { win.popOut(); }} />
        </If>
      </View>
    );
  },
});

function App() {
  const living = sensor("客厅");
  const garden = sensor("庭院");
  return (
    <WindowManagerProvider>
      <WindowAdapter id="main" title="看板">
        <WindowHost window={monitor} id="living" params={living} mode="embedded" />
        <WindowHost window={monitor} id="garden" params={garden} mode="preview" openOnPress />
      </WindowAdapter>
    </WindowManagerProvider>
  );
}
mount(App);
```

| 操作 | 看板内的内容 | 独立窗口 |
| --- | --- | --- |
| `mode="preview"` | 仅调用开发者提供的 `preview`，可显示状态、低频图片或最近一次读数 | 无 |
| `mode="embedded"`（默认） | 调用 `render`，支持完整交互，`useWindowInfo()` 读取容器尺寸，`setSize()` 返回 `false` | 无 |
| 点击带 `openOnPress` 的缩略内容，或调用 `popOut()` | 卸载完整视图，改用缩略内容。没有提供缩略内容时显示标题 | 创建无父窗口的普通非模态窗口，重复打开会聚焦已有窗口 |
| 关闭独立窗口 | 恢复当前 `mode`。已移除的卡片不会重建 | 释放窗口内容 |

将 `WindowManagerProvider` 放在主窗口外部，让独立窗口的生命周期由应用管理。应用退出或卸载该 Provider 时，所有托管窗口都会结束。Web 等单界面宿主上，`canPopOut` 为 `false`，`popOut()` 返回 `null`，可通过切换 `mode` 在当前页面展开。

**状态与资源管理**

- 同一窗体定义用于多个监视器时设置 `multiple: true`。动态列表用设备 ID 作为 `Each` 的 key，并为每台设备指定稳定、唯一的 `WindowHost.id` 作为弹出窗口 ID。
- 切换呈现方式会重新挂载视图。在 `render` 内创建的局部状态随视图销毁。将需保留的数据放在应用级 store，或像示例一样通过 `params` 共享同一进程内的信号。跨进程重启恢复只传可序列化的设备 ID，重新从 store 取数据。
- 在 `render` 中用 `cleanup` 释放计时器和解码器。可将 `active` 绑定到页面可见性，设为 `false` 时卸载嵌入或缩略内容，已弹出的窗口继续运行。缩略内容由开发者单独绘制，框架不会后台启动完整视图来截屏。
- 嵌入模式的 `win.close()` 和 `win.confirm(value)` 只结束当前卡片的内容，关闭守卫通过后由 `onResult` 接收结果。独立窗口的结果通过 `win.popOut()?.result` 获取。虚拟实例不进入 `manager.windows()` 和窗口会话快照。

## 子窗体和多 Window

NSH 的 `Window.open(component, options)`、`WindowRef` 和 `<Window>` 是平台原生宿主能力。框架在其上提供：

- 统一 window identity
- environment provider
- route/store factory
- close/confirm 结果协议
- placement、modal、parent 和 lifecycle 管理

打开窗口：

```ts
interface WindowRequest {
  id: string
  kind: "normal" | "dialog" | "panel" | "popup" | "overlay"
  titleKey: MessageKey
  parent?: WindowRef | string
  modal?: boolean
  defaultSize?: Size
  restoreBounds?: boolean
  result?: boolean
}

interface OpenWindowOptions<TInput, TResult> {
  request: WindowRequest
  input: TInput
  onResult: (result: TResult) => void
  onClosed: (reason: WindowCloseReason) => void
}
```

`input` 和 `result` 的正式数据必须可序列化或只在父进程中共享 store；不要跨 window 传 JSX Ref、闭包、Signal 或宿主对象，除非命名为平台内不可持久化能力并明确限制。

## 语言和主题在子窗体中的传递

子窗体创建时必须传入或重新读取环境快照：

- theme appearance、accent、density、motion
- locale、fallbackLocale、direction 和 formatter
- platform OS、capability 和 scaleFactor
- 当前窗口的 workspace、display 和平台能力

切换全局环境时：

- 主窗口和已打开子窗体都收到新环境快照
- 已打开子窗体不丢失自身 route、草稿和 selection
- 如果 NSH 实现不支持跨宿主 context 自动继承，框架负责在 Window factory 中重新包裹 provider
- 每个子窗体只订阅全局环境所需字段，避免每个窗口对所有高频状态重建

## 跨窗体通信

推荐四种通信方式：

| 场景 | 通信方式 |
| --- | --- |
| 父窗口打开并等待子窗口结果 | `openWindow` promise/result |
| 子窗口通知同一页面一次性事件 | Domain command 或消息通道 |
| 主窗口与子窗口共享持久数据 | App Store + 持久化或消息同步 |
| 同时打开多个窗口接收状态 | 具备稳定 key 的 domain event bus |

禁止：

- 子窗口调用主窗口的 TSX 方法
- 两个窗口互相持有对方组件实例
- 一个窗口直接修改另一个窗口的私有 Signal
- 依赖全局变量传递选中行、草稿和密码

跨窗口 Store 同步时只传事件或快照，不传未经序列化的 JSX、closure、ViewRef 或大对象。

## 子窗体生命周期

```text
request
  -> opening
  -> open

open -> validate -> open/error
open -> submit -> submitted -> closing -> closed
open -> cancel/escape/backdrop/parentClose -> closing -> closed
closed -> restorePlacement -> opening
```

关闭原因至少区分：

- close button
- shortcut
- menu
- taskbar
- system
- confirm
- cancel
- escape
- blur
- parent close
- programmatic close

关闭时：

1. 阻止重复提交。
2. 回滚或保存草稿由业务 Store 决定。
3. 取消未完成 resource 和监听。
4. 释放 ref、WebView、终端、编辑器和音频资源。
5. 若有保存结果，先提交事件，再关闭窗口。
6. 焦点或路由恢复由原始 WindowRef 或 App Store 管理。

子窗口关闭不等于删除共享草稿；草稿持久化策略由业务 Store 明确。

## Modal 与非 Modal 焦点规则

Modal Dialog 或 Window：

- 打开时将焦点进入标题、首个输入或明确指定入口
- Tab 不逃逸到文档流外或父窗口
- Escape 和关闭动作保留关闭原因
- 关闭后焦点恢复到触发元素或替代入口
- 不允许两个 modal 同时抢焦点，除非明确转移所有权

Non-modal Popover 或 Panel：

- 不阻塞整个页面
- Tab 可以离开容器并关闭或保留，策略由组件明确
- Escape 关闭最近的可取消 overlay
- 然后恢复触发元素或内容中的下一焦点

## 测试矩阵

弹窗和子窗体至少覆盖：

- Light/Dark/High Contrast
- LTR/RTL 和中英文切换
- Compact/Standard/Comfortable
- 关闭原因和焦点恢复
- 父窗口关闭时子窗口关闭
- 子窗口打开和恢复 placement
- modal/非 modal Tab 行为
- 取消、确认、打开失败和异步失败
- 语言切换后未保存草稿不丢失
- 窗口卸载后 resource 不残留
- 两个同名 window id 不重复打开

### 窗口的套件作用域

`defineWindow({ name, kitScope: { inheritKits: false, kits: [paperKit] }, render })` 让嵌入、预览、独立窗口、模态窗口和会话恢复都使用指定的套件。也可以用 `kitScope: { excludeKits: ["liquid-glass"] }` 仅移除玻璃。这里的 paperKit 是应用提供的 DesignKit。

`manager.open(definition, params, { kitScope: {} })` 让本次创建继承调用位置的全部套件，覆盖定义上的策略。已打开的单例只会获得焦点。用 `useWindowManager()` 打开的窗口继承来源处的上下文和响应式数据，反馈队列与弹层属于目标窗口。通过管理器直接打开、无来源和会话恢复使用管理器 Provider 所在的应用上下文。恢复仅使用注册定义的策略，不序列化闭包或把套件写入系统配色。

把跨页共享的状态放在应用或窗口作用域。来源离开后独立窗口仍由管理器维护，来源页面的计时器等会照常释放。样式和动效的切换保留控件。切换结构不同的内容模板可能重新挂载插槽内部的节点，此类表单应使用受控草稿。参考 [作用域测试](../tests/kit-scope.fixture.tsx)。
