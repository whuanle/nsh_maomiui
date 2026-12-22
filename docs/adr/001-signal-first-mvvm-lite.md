# ADR-001：采用 Signal-First MVVM-lite

- 状态：已接受
- 日期：2026-12-20

## 上下文

Native Shell 已提供 `signal`、`computed`、`batch`、`resource` 和 `context`。框架需要在不重复实现响应式核心的情况下，为大型桌面应用提供可预测的数据流和状态所有权。

传统大而全的 MVVM 很容易把业务、宿主和绑定语法耦合在一起；纯组件临时状态又会让跨页面通信和派生值失控。

## 决策

采用 Signal-First MVVM-lite：

- Store 保存状态和动作
- `computed` 保存派生状态
- `batch` 合并更新
- `resource` 保存异步状态
- Context 保存环境配置
- View 只负责结构、布局和事件

不引入第二套响应式状态系统，也不引入字符串字段绑定作为主要 API。

## 后果

优点：

- 与 NSH 原语直接兼容
- 状态粒度细
- 数据流容易追踪
- 应用可以渐进迁移

代价：

- Store 的目录和生命周期需要明确规范
- 团队需要区分 Store、纯 Domain 和 Context
- 组件没有第三方生态可直接复制完整实现

