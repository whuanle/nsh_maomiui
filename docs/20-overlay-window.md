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
- Popover、Menu 和 Tooltip 使用 NSH anchor/placement，不由 JS 计算像素位置。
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
