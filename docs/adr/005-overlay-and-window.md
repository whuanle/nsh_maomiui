# ADR-005：Overlay 与独立 Window 分离

## 状态

已接受。

## 上下文

Native Shell 同时提供当前视图中的 Overlay、Dialog、Popover 和原生 Window。把它们全部实现成同一种容器会错误地混合焦点、生命周期、跨根通信和窗口能力。

## 决策

按任务语义选择容器：

- Tooltip、HoverCard：只读提示或短暂预览。
- Popover、Menu、ContextMenu：锚定于触发器的局部操作。
- Dialog、Sheet：当前窗口中的模态或半模态任务。
- Window：独立宿主生命周期、可恢复位置和跨文档任务。

浮层使用 NSH `Overlay` 和原生 anchor/focus 能力，不在 JS 中模拟定位和 Tab。

子窗体通过 `Window.open` 或 `<Window>` 创建；框架只提供环境 Provider、Store factory、结果协议和关闭原因。

跨窗口只传可序列化输入、结果、domain event 或共享持久 Store snapshot。禁止传递 JSX、闭包、Signal、ViewRef 或另一个窗口的私有组件实例。

## 后果

优点：

- 模态焦点、关闭原因和弹窗语义可以分别保证。
- 独立窗口不会破坏原生平台生命周期。
- 主窗口与子窗口的通信可测试。
- Portal 不会造成业务层引用全局 DOM 或 root。

代价：

- 框架需要额外的 Window adapter 和 result protocol。
- 跨窗口共享草稿和 Store 需要明确持久化策略。
- 关闭原因和环境同步比单窗口应用更复杂。
