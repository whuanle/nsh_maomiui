# Maomi 应用框架分层 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 落实 ADR-006，已有应用可逐步采用模块和平台服务。
**Architecture:** UI、运行时和系统适配在 foundation 之上各自实现，由 shell 装配。兼容入口负责转导出，运行时依赖图作为验收依据。
**Tech Stack:** NSH 0.8.1、TS/TSX、Node、PowerShell、nsh/test。

---

### 1. 边界与导航

- [ ] 修改 scripts/create-app.mjs、verify-package.ps1，按 framework-files.json 安全复制嵌套路径。验证生成项目中的子目录及拒绝路径穿越。
- [ ] 提取 runtime/router.ts、shell/router-view.tsx、platform/navigation.ts 和 URL 解析，保留 router.tsx 兼容。执行 `nsh test tests/router.test.tsx`、`nsh test tests/navigation-state.test.tsx`、`nsh test tests/app-links.test.tsx`。
- [ ] 在 scripts/check-layers.mjs 检查运行时依赖、类型引用、循环和清单完整性。在 verify.ps1 接入。

### 2. 基础层与运行时

- [ ] 从 application-modules.tsx 分离模块注册、命令和服务启动回滚。把格式化、Context 放入 foundation。服务、任务、路由、命令、数据源、诊断、持久化策略归入 runtime。用 `nsh test tests/application-modules.test.tsx` 验证回滚和生命周期。

### 3. 系统服务

- [ ] 在 platform 解析通知、选择文件和存储的适配器。策略、能力探测和事件订阅复用注入实例。验证取消、拒绝、异步切换和释放路径，运行 platform-services、desktop-notifications、file-upload、navigation-state 用例。

### 4. 窗口与应用装配

- [ ] 拆分 window-manager.tsx，运行时维护窗口树、守卫、结果和会话，shell 管理渲染与上下文，复用窗口内容根和主窗作用域。运行 window-manager、feedback、context-theme 和 application-modules 用例。

### 5. UI

- [ ] 组件、设计与交互代码迁入 ui/，清除组合控件与窗口适配器引用环，检查 `node scripts/check-layers.mjs` 和 `nsh check`。

### 6. 工作台

- [ ] 在 src/App.tsx 和 src/application 中用 defineModule 注册工作台页面，统一服务根、主路由与语言，保留离开守卫、通知和内嵌模式。运行 `nsh test src/App.test.tsx` 和路由用例。

### 7. 公开入口和交付

- [ ] 在 src/framework/nsh.json 增加 app、runtime 入口，保留兼容导入和扩展。更新架构与接入文档，检查 minimal、workbench、归档消费、扩展。
- [ ] 执行类型检查、Release 构建、全量 headless 及可用端回归。记录测试结果及未覆盖的平台，复核源文件增量。
