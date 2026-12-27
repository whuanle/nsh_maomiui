# Maomi 应用框架分层 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 落实 ADR-006，已有应用可逐步采用模块和平台服务。
**Architecture:** UI、运行时和系统适配在 foundation 之上各自实现，由 shell 装配。兼容入口负责转导出，运行时依赖图作为验收依据。
**Tech Stack:** NSH 0.8.1、TS/TSX、Node、PowerShell、nsh/test。

---

### 1. 边界与导航

- [x] 修改 scripts/create-app.mjs、verify-package.ps1，按 framework-files.json 安全复制嵌套路径。验证生成项目中的子目录及拒绝路径穿越。
- [x] 提取 runtime/router.ts、shell/router-view.tsx、platform/navigation.ts 和 URL 解析，保留 router.tsx 兼容。执行 `nsh test tests/router.test.tsx`、`nsh test tests/navigation-state.test.tsx`、`nsh test tests/app-links.test.tsx`。
- [x] 在 scripts/check-layers.mjs 检查运行时依赖、类型引用、循环和清单完整性。在 verify.ps1 接入。

### 2. 基础层与运行时

- [x] 从 application-modules.tsx 分离模块注册、命令和服务启动回滚。把格式化、Context 放入 foundation。服务、任务、路由、命令、数据源、诊断、持久化策略归入 runtime。用 `nsh test tests/application-modules.test.tsx` 验证回滚和生命周期。

### 3. 系统服务

- [x] 在 platform 解析通知、选择文件和存储的适配器。策略、能力探测和事件订阅复用注入实例。验证取消、拒绝、异步切换和释放路径，运行 platform-services、desktop-notifications、file-upload、navigation-state 用例。

### 4. 窗口与应用装配

- [x] 拆分 window-manager.tsx，运行时维护窗口树、守卫、结果和会话，shell 管理渲染与上下文，复用窗口内容根和主窗作用域。运行 window-manager、feedback、context-theme 和 application-modules 用例。

### 5. UI

- [x] 组件、设计与交互代码迁入 ui/，清除组合控件与窗口适配器引用环，检查 `node scripts/check-layers.mjs` 和 `nsh check`。

### 6. 工作台

- [x] 在 src/App.tsx 和 src/workbench/application 中用 defineModule 注册工作台页面，统一服务根、主路由与语言，保留离开守卫、通知和内嵌模式。运行 `nsh test src/App.test.tsx` 和路由用例。

### 7. 公开入口和交付

- [x] 在 src/framework/nsh.json 增加 app、runtime 入口，保留兼容导入和扩展。更新架构与接入文档，检查 minimal、workbench、归档消费、扩展。
- [x] 执行类型检查、Release 构建、全量 headless 及可用端回归。记录测试结果及未覆盖的平台，复核源文件增量。

## 验收记录

- 导航回归覆盖异步守卫、启动链接、浏览器历史和离开确认。Android 模拟器 Medium_Phone_API_36.1 实测系统返回时先拒绝再批准，工作台走通从订单打开设置、修改、返回继续编辑、再次返回放弃修改并回到订单。
- 窗口回归覆盖主窗服务复用、跨窗口页面和反馈隔离、会话校验、混合窗口树守卫及强制关闭时子窗优先结算。缺少独立窗口能力时，普通对话框可降级，声明 requireNative 的任务返回明确错误。
- 平台回归覆盖权限检查和授权竞争、通知替换与点击释放、注入适配器触发工作台离开确认、文件选择取消和拒绝、剪贴板转义、布局写入顺序和失败恢复。
- 在独立临时目录生成 minimal 和 workbench，分别执行类型检查、Release 构建和交互测试。计数器、工作台 7 项消费测试及接入文档中的内存存储示例通过。
- 在临时副本中注入 10 组依赖检查样本，确认可以识别类型、紧凑导入、宿主 API、运行时子入口、JS 依赖、动态导入、循环、扩展、UI 例外范围和清单遗漏。
- 在 headless、Windows、Web 分别运行主包消费测试 7 项、9 个可选扩展各 1 项和旧入口 1 项，每端 17 项均通过。核对 11 个归档的 SHA-256，主包内 104 个文件与源码逐字节一致。
- 全量回归发现并修复了订单翻页与关闭编辑器后的滚动定位、Web 回调中头像和预览组件属性丢失的问题。手势测试在桌面使用窄窗口，关窗夹具启用宿主系统按钮，通知权限断言兼容真实窗口重新激活。

### 2026-12-28 最终验收

- `node scripts/check-layers.mjs` 检查了 101 个源码模块、69 条纯类型引用和 104 个分发文件。依赖方向、循环及清单检查通过。`nsh check` 和 `nsh build --release` 通过。
- 逐项比较 JUnit 中的测试文件名和用例名，headless、Windows 和 Web 运行了相同的 293 项测试，各端均为 293 项通过，失败、错误、跳过均为 0。原工作区另有 6 项已生成的示例消费测试，连同项目用例一起运行 headless 共通过 299 项。
- Web 曾有一次双击订单只触发选中的情况。保留原双击断言后，单独复跑 3 次和随后整套 Web 回归均通过。NSH Web 按 500 毫秒间隔识别双击，宿主负载较高时需留意此项。
- Android 验证范围为模拟器系统返回和工作台设置离开确认。macOS、Linux、iOS 尚未实机验证。系统通知点击经注入适配器验证，仍需用真实系统通知检查点击回到目标窗口的过程。
