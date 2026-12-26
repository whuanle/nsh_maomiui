# Custom Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 工作台、独立消费项目和组件演练可使用自绘标题栏与窗体。

**Architecture:** 由 CustomWindow 管理 NSH 窗口、材质、边框和缩放区，WindowTitleBar 组合内容和宿主命中区域。窗口状态取自 currentWindow，主题与语言取自现有 Provider。透明通道在创建时选定，色层透明度和系统材质可以单独调整。

**Tech Stack:** NSH 0.8.1、TSX、nsh/test、PowerShell 7。

### 1. 窗体和标题栏

- [x] 在 tests/custom-window.test.tsx 从 App.tsx 进入，先运行 `nsh test tests/custom-window.test.tsx` 确认缺少标题栏。检查菜单、侧栏、主题、控制区、缩放区、子窗关闭和 Web 回退。
- [x] 在 src/framework/custom-window.tsx 实现 `<Window frame="none">`、`desktop={{ windowDrag: true }}`、`desktop={{ windowControl: "maximize" }}` 和八个 windowResize 区域。最大化、全屏去掉边框和缩放区，高对比度使用实色。
- [x] 在 src/framework/i18n.ts 添加控制名称，在 src/framework/platform.tsx 导出组件，加入 scripts/verify-package.ps1 白名单。运行 `nsh check` 检查类型。

### 2. 集成与验收

- [x] 编辑 App.tsx、src/App.tsx、src/application/AppShell.tsx、src/application/ApplicationI18n.tsx 和 OrderEditorWindow.tsx。以 `<CustomWindow id="main" backdrop="popover">` 承载主窗口，把原有页头内容放到标题栏，嵌入式 App 继续复用外层窗口。
- [x] 在 cases/adapter-views.tsx、src/pages/showcaseCatalog.ts、tests/showcase.test.tsx 注册透明窗演示及检索，在 examples/consumer/App.tsx 验证包入口。在 README.md 与 docs/adapters.md 写明用法和平台差异。
- [x] 运行 `nsh test`、`nsh test tests/custom-window.test.tsx --target windows`、`nsh test tests/custom-window.test.tsx --target web` 和 `nsh build --release`，检查窗口命中区和真实宿主截图，记录测试范围。
