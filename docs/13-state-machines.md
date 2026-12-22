# 交互状态机规范

状态机用于消除组件里布尔开关越加越多的问题。组件的正式状态应互斥或可组合表达，每次事件只更新明确的状态字段。

## 通用 Overlay 状态机

适用于 Dialog、Sheet、Popover、Menu、HoverCard 和 Tooltip。

```text
closed
  -> pending          # Tooltip/HoverCard 延时或预热
  -> opening          # Dialog/Sheet/Popover立即或显式打开

pending -> open
pending -> cancelled

closed/opening/open/closing -> externalClose

open -> closing -> closed
opening -> open
```

事件分为：

| 事件 | 含义 | 必须包含的原因 |
| --- | --- | --- |
| `open` | 内容进入可交互区 | trigger、programmatic、route、keyboard |
| `close` | 退出可交互区 | escape、backdrop、back、trigger、selected、programmatic |
| `cancel` | 用户明确取消但未提交 | escape、backdrop、back、cancel-action |
| `confirm` | 用户确认并提交 | action、id |
| `dismiss` | 关闭且不承诺取消或提交 | system、external |

关闭原因不得丢失；所有回调至少携带 `reason`。

## Dialog 状态机

```text
closed
  -> opening
  -> open

open -> validating -> open | submitRequested
submitRequested -> submitting
submitting -> success -> closing -> closed
submitting -> error -> open
open -> cancel -> closing -> closed
open -> externalClose -> closing -> closed
```

约束：

- submitting 时禁止重复提交。
- submitting 不必禁止关闭，除非关闭会造成不可撤销的数据丢失。
- validation 只更新表单错误，不直接关闭。
- success 更新外部 Store 后再发起关闭。
- 外部 route 变化或父组件卸载时必须取消异步并关闭。

## Select / Combobox 状态机

```text
closed
  -> opening
  -> open

open -> highlightChanged
open -> searching
searching -> noResult
searching -> open
open -> selecting -> closing -> closed
open -> cancelling -> closing -> closed
open -> externalClosing -> closing -> closed
```

选择项状态：

```text
normal -> hover -> highlighted
highlighted -> selected
normal/selected/highlighted -> disabled
```

约束：

- highlight 不等于 selected。
- mouseover 可以改变 highlight，但不能自动提交。
- keyboard 选择只在 Enter、Space 或平台明确行为发生时提交。
- `query` 和 `value` 是独立字段，提交后不隐式清空 query，除非设计明确规定。
- 远程搜索使用 `resource`，旧请求必须由 AbortSignal 或资源取消机制失效。

## Tabs 状态机

```text
tab.unselected
  -> tab.focused
  -> tab.selected

tab.focused -> tab.selected       # automatic activation
tab.selected -> tab.focused
tab.focused -> tab.unselected
tab.selected -> tab.unselected
tab.* -> tab.disabled
```

约束：

- 只有一个 tab 在当前内容中处于 selected；多个 selected 视为输入错误。
- arrow 导航和 Space 激活的时机由 orientation 和激活策略决定。
- 指示器是原生动画层，不是状态机节点。
- panel 不由 tab 自己发现其 identity；Tabs 和 Store 共同使用稳定 key。

## Form 状态机

```text
pristine -> editing -> dirty
dirty -> validating -> valid
dirty -> validating -> invalid
valid -> submitting -> submitted
invalid -> editing
submitted -> editing
submitting -> cancelled
submitting -> failed -> editing
```

校验级别：

- `field`：单字段失焦或输入结束后校验。
- `form`：提交前和提交时校验。
- `server`：提交后将远端字段错误映射到字段。

同一次提交只能进入一次 submitting；重复提交应在 Form Store 或 Button 层合并。

## Table / Tree 状态机

Table 的正式状态分为四组：

```text
data: idle/loading/refreshing/errored
sort: unsorted/ascending/descending
selection: none/single/multiple/range
rowInteraction: idle/highlighted/activated/contextMenu
```

状态组之间不得互相推导错：

- sorting 不改变 selection
- loading 不清空旧 selection
- row activate 不自动改变 selection
- context menu 可以临时激活行，但关闭后恢复状态
- selection change 不触发激活回调

## Resource 状态机

NSH `resource()` 的状态可直接映射：

```text
unresolved
  -> pending
  -> ready

ready -> refreshing -> ready
ready -> errored
pending -> errored
errored -> refreshing -> ready | errored
```

框架组件只消费 `resource.state()` 和派生值，不自行写一套 loading/error/ready 状态。组件卸载时资源由资源所有者取消或由创建者 disposer 清理。

