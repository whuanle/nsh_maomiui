# 组件规格模板

每个公开组件必须附带一份规格，内容至少覆盖以下字段。规格是 API 评审和验收清单，不是接口文档的替代品。

## 文件级最小模板

```md
# <ComponentName>

## 定位与宿主
- 层级：Primitive / Control / Composite / Application
- NSH Host：<原生组件名或组合>
- 稳定度：Foundation / Stable / Experimental / Platform-specific
- 允许平台：<Windows/macOS/Linux/Web/移动平台>

## 原生 Props 映射
| 原生 Prop | 框架包装 Prop | 映射规则 |
| --- | --- | --- |

## 框架包装 Props
```ts
interface ExampleProps {
  // 受控值
  // 回调
  // 可选能力
}
```

## 状态所有权
- 受控值：<所有权>
- 非受控默认值：<defaultProp 或不提供>
- 本地临时状态：<草稿、open、hover、highlight 等>
- 派生状态：<computed>

## 状态机
```text
<state> --<event--> <state>
```

## 交互
- Pointer：
- Keyboard：
- Text/IME：
- Dismiss：
- Long press / drag：

## 无障碍
- role：
- checked/selected/expanded/busy/invalid：
- label/hint/description：
- 焦点进入和退出：
- 屏幕阅读器反馈：

## 主题与密度
- Normal/Hover/Active/Focus/Focus-visible/Disabled/Selected/Checked/Invalid
- Compact/Standard/Comfortable
- Light/Dark/High Contrast

## 生命周期与资源
- mount：
- update：
- async：
- unmount：

## 性能约束
- 最大无关重渲染：
- 列表行复用：
- 大数据阈值：

## 测试与验收
- 单元：
- 交互：
- 无障碍：
- 截图：
- 性能：
```

## Props 命名规则

统一使用以下语义：

| 语义 | 命名 |
| --- | --- |
| 值 | `value` |
| 值变化 | `onChange` 或领域语义的 `onValueChange` |
| 初始值 | `defaultValue` |
| 展开状态 | `open` |
| 展开变化 | `onOpenChange` |
| 初始展开 | `defaultOpen` |
| 选择项 | `items` |
| 当前选中项 | `value`、`selectedKeys` 或 `selection` |
| 异步提交 | `loading`、`onSubmit`、`onCancel` |
| 错误 | `invalid`、`errorMessage`、`errorId` |
| 禁用 | `disabled` |
| 尺寸 | `size`；不允许组件自行拼出任意值 |
| 密度 | 不作为通用组件 Props，继承 `DensityContext` |

特殊组件允许领域回调名，例如 `onSortChange`、`onPageChange`、`onNodeExpand`、`onSelectionChange`；禁止在同一组件中混用 `onChange` 和 `onValueChange` 表示同一值。

## 受控与非受控规则

优先受控；只有本地草稿、短暂指示器和原生容器状态允许不受控。

规则：

1. 如果组件由应用持久化或需要跨组件通信，必须可受控。
2. `value === undefined` 表示非受控；`null` 在业务语义允许空值时表示空选择。
3. `defaultValue` 只读取一次，不能随运行时 props变化更新。
4. 回调只通知意图，不由组件代应用修改 Store。
5. 如果回调未更新受控值，UI 必须保持原值，这是受控组件的可验证行为。
6. 框架不得在受控组件内部同时维护第二份正式状态。

## 原生优先映射

以下能力优先从 NSH Host 继承，不在框架包装中模拟：

- 焦点和 Tab 停止点
- Arrow/Home/End/PageUp/PageDown
- 选择和拖拽的 pointer capture
- 输入法编辑和光标行为
- 虚拟化滚动和回收
- 原生关闭、模态、焦点恢复
- 屏幕阅读器 role 和状态
- 原生 disabled 与 focus-visible 样式

框架只负责：选择合适 Host、映射 Props、设置统一样式、聚合领域回调、补充文案和测试。

