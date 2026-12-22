# 架构决策

## 决策：Signal-First MVVM-lite

应用采用 **Signal-First MVVM-lite**，不是传统的完整 MVVM 框架，也不是仅靠函数式组件临时拼装状态。

```text
┌──────────────────────┐
│ TSX View / Component │ 结构、布局、事件绑定
└──────────┬───────────┘
           │ Props / Callback
┌──────────▼───────────┐
│ Signal Store / VM    │ 页面状态、派生状态、业务动作
└──────────┬───────────┘
           │ pure functions / domain API
┌──────────▼───────────┐
│ Domain Model         │ 实体、规则、持久化、网络协议
└──────────┬───────────┘
           │ render state
┌──────────▼───────────┐
│ NSH Native Host      │ 原生事件、布局、样式和无障碍
└──────────┬───────────┘
           │
┌──────────▼───────────┐
│ GPUI / Native Surface│ 绘制、合成、GPU、平台控件
└──────────────────────┘
```

## 为什么选择 Signal-First

Native Shell 已提供细粒度响应式原语：

- `signal()` 保存可变状态
- `computed()` 派生只读状态
- `batch()` 合并相关更新
- `resource()` 管理异步加载状态
- `context()` 提供跨组件环境

因此框架不应引入重复的响应式核心。框架的职责是规范 Store、View 和原生 Host 如何使用这些原语。

## 运行时分层

### Application View

应用页面由 TSX 组件组成，只负责：

- 展示 Store 当前值
- 调用事件处理函数
- 组织布局和页面结构
- 传递组件语义和样式

禁止直接读取数据库、拼接网络请求或直接操作原生宿主。

### ViewModel / Store

Store 可以是模块级单例，也可以是页面工厂。它负责：

- 页面状态
- 派生状态
- 异步生命周期
- 命令和业务动作
- 排序、筛选和选中状态

Store 允许包含业务编排，但不允许引用宿主元素、像素坐标或样式对象。

### Domain Model

Domain Model 包含纯数据和领域规则，不依赖 TSX、NSH 或平台 API。

优先保持纯函数：

```ts
filterOrders(rows, filters, sort)
createSelection(rows, selectedKeys)
validateForm(form)
```

### Native Host

NSH 原生宿主负责：

- View、Text、List、Table 等宿主组件
- 原生状态样式
- 焦点、Tab、键盘和辅助技术
- 布局、裁剪、滚动和绘制
- 平台差异适配

TSX 框架不得绕过原生宿主自行实现焦点或滚动。

## 状态所有权

| 状态类型 | 所有者 | 示例 |
| --- | --- | --- |
| 本地输入草稿 | 小组件 | 文本框内部草稿、展开控制 |
| 受控表单值 | Form/Store | 文本、校验、脏值 |
| 页面筛选状态 | 页面 Store | 查询、筛选、排序 |
| 跨页面共享状态 | App Store | 登录用户、组织、主题 |
| 平台环境 | Context | density、locale、theme、motion |
| 服务端快照 | resource | 列表、详情、远程搜索 |

## 渲染提交原则

每次状态更新的目标是提交最小的原生变化：

1. Signal 只通知依赖该值的计算和组件。
2. `batch()` 合并同一次交互中的连续写入。
3. `computed()` 缓存派生结果。
4. 列表组件使用稳定 Key。
5. 原生属性只在依赖值变化时更新。
6. 卸载组件时取消订阅和异步任务。

