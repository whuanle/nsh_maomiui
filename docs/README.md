# Maomi UI 跨平台桌面应用框架

本目录记录基于 Native Shell（NSH）的应用运行时、系统适配、桌面组件及其验收方式。框架采用以下约定。

- Fluent 2 桌面视觉体系
- TSX 声明式组件模型
- Signal-First 状态通信与数据流
- 原生交互、无障碍、布局和渲染约定

## 文档导航

- [Maomi Studio 桌面案例库与独立工程](../apps/README.md)

- [框架分层、应用装配与窗口生命周期](./adr/006-application-framework-layers.md)
- [Maomi AI 预览版接入指南与可运行示例](./ai-runtime.md)
- [AI 应用运行时、前端工具和执行引擎](./31-ai-conversation.md)
- [AI 对话与工作台组件](./ai-conversation-ui.md) · [离线交互草图](./ai-conversation.html)
- [界面检查器与 AI 桌面自动化（含可运行原型）](./adr/007-inspection-and-automation.md)
- [开发者工具产品规划与跨平台验收](./29-devtools-and-automation.md)
- [AI 操作契约与真实客户端验收](./30-agent-automation.md)
- [表格语义、业务行定位与过期引用](./grid-semantics.md)

- [交互式组件文档规范（全部设计和组件完成后启动）](./28-interactive-docs-spec.md)
- [Web 交互原型与嵌入方式](./web/README.md)
- [包与模块的边界](./adr/009-package-boundaries.md) · [本地源码包、独立示例与迁移](./packaging.md)
- [预览版变更记录](../CHANGELOG.md)
- [当前进度、交付顺序与验收标准（2026-12-26）](./25-delivery-roadmap.md)
- [运行桌面工作台并验证设置与订单](./26-workbench-trial.md)
- [页面路由、模块注册和离开确认](./router.md)
- [复合组件与风格定制](widgets.md) · [动效预设与组合示例](motion.md) · [玻璃面板与导航](glass.md) · [布局动画与页面过渡](https://docs.whuanle.cn/zh/nsh__maomiui/motion)
- [输入与日期控件](./controls-input.md)
- [表单校验、异步规则与告警](./form-validation.md)
- [链接、预览、命令与媒体控件](./controls-interaction.md)
- [编辑、绘图、实验和平台入口](./adapters.md)
- [按组件查看验收证据](./27-verification-matrix.md)
- [Windows 原生与框架表格基准](../bench/README.md)
- [第一轮实施计划与已试跑的代码差异](./superpowers/plans/2026-12-26-first-flow.md)
- [框架定位与复刻目标](./01-overview.md)
- [架构决策](./02-architecture.md)
- [状态与通信规范](./03-state-and-interaction.md)
- [TSX 与 Rust 互操作：数据绑定、函数调用、生命周期与线程](./rust-interop.md)
- [UI 视觉规范](./04-ui-system.md)
- [组件契约规范](./05-component-contract.md)
- [开发约束与禁止事项](./06-constraints.md)
- [实施路线图](./07-roadmap.md)
- [第一阶段实施计划](./08-implementation-plan.md)
- [NSH 原生能力与组件清单](./09-component-inventory.md)
- [组件规格模板](./10-component-spec-template.md)
- [核心组件详细规格](./11-core-component-specs.md)
- [Theme、Token 与密度规范](./12-theme-tokens.md)
- [交互状态机规范](./13-state-machines.md)
- [生命周期、资源与性能规范](./14-lifecycle-performance.md)
- [测试与质量门禁](./15-testing-quality.md)
- [九包架构、套件机制与 API 兼容策略](./16-package-api-policy.md)
- [组件稳定度与实施台账](./17-stability-and-roadmap-ledger.md)
- [剩余组件逐项规格矩阵](./18-component-detail-matrix.md)
- [国际化、Context 与应用环境](./19-i18n-context.md)
- [弹窗、浮层、Portal 与子窗体](./20-overlay-window.md)
- [工作周期与任务拆分](./21-work-cycles.md)
- [初始骨架与验证缺口（历史记录）](./23-implementation-status.md)
- [首个候选发布清单](./release-candidate-checklist.md)
- [架构决策记录](./adr/README.md)

## 一句话定义

> Fluent 2 为视觉与交互提供桌面语言，Native Shell 提供原生渲染能力，TSX 提供声明式组件接口，Signal 提供细粒度响应式状态。

## 核心决策

| 问题 | 采用方案 |
| --- | --- |
| 状态架构 | Signal-First，MVVM-lite，不采用大而全的全局 Store |
| 数据流 | 默认单向数据流：Store → View；事件：View → Store |
| 双向绑定 | 只提供受控组件语法糖：`value + onChange` |
| 视觉语言 | Microsoft Fluent 2，Windows-first，高密度桌面模式 |
| 组件实现 | 原生 Host 优先，TSX 负责组合，不在 JS 中模拟原生交互 |
| 跨组件通信 | Props、Callback、Context、Store 四种，并明确适用边界 |
| 异步状态 | 使用 NSH `resource()`，禁止组件自行管理不可取消请求 |
| 主题实现 | 语义 Token + Light/Dark/High Contrast，不暴露组件随机色值 |
| 国际化 | 组件不内置文案，产品通过 Context 注入标签和格式化器 |

## 不在本阶段复刻的内容

- 复刻完整 Fluent 官方实现源码
- 将网页 CSS 框架直接移植到 NSH
- 复刻第三方组件库的具体私有 API
- 制作全平台精确样式分支
- 在 JS 中手写原生控件的焦点、Tab 和按键逻辑

