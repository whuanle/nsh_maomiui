# ADR-003：优先受控组件

- 状态：已接受
- 日期：2026-12-20

## 上下文

复杂应用需要明确输入值、选择状态、弹层状态和异步状态的所有权。内部自动维护状态容易造成 Store 与组件状态冲突。

## 决策

框架优先采用受控组件：

- `value + onChange`
- `checked + onCheckedChange`
- `selectedKey + onSelectedKeyChange`
- `open + onOpenChange`

非受控模式只作为方便性能力保留，不作为主要架构。

## 后果

优点：

- 数据流清晰
- Store 和组件状态易于同步
- 热更新和恢复状态更可控
- 测试更容易

代价：

- 简单组件需要传递更多 Props
- 框架需要统一受控与非受控模式的生命周期
