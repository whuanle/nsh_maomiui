# Window feedback implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在发起操作的窗体内显示 Message 和 Notify，允许 Rust 后台任务更新同一条消息及页面状态。

**Architecture:** 每个 FeedbackProvider 持有独立的队列和 Overlay。TSX 在组件创建时捕获 useFeedback()，Rust 在引擎线程调用 Callback::post，窗体卸载后忽略迟到事件。

**Tech Stack:** NSH 0.8.1、TSX、nsh/base、Rust nsh-core。

### Task 1 — Rust → TSX

- [x] 在 examples/rust-feedback 下创建独立混合应用及 native/src/lib.rs。用 `nsh test .tests/App.test.tsx` 验证点击后收到 loading、同 key 的 success 和导出通知，页面显示 Rust 返回的行数。
- [x] 将可复用的 Rust 事件及发送接口放入 native/src/feedback.rs。使用 `blocking(...).await` 计算结果，在任务恢复后调用 `listener.post(event)`。

### Task 2 — 窗体内反馈

- [x] 在 tests/feedback.fixture.tsx 和 tests/feedback.test.tsx 验证更新、超时、常驻、操作、清空、位置和窗体隔离。先运行 `nsh test tests/feedback.test.tsx` 确认缺失的导出。
- [x] 在 src/framework/feedback.tsx 实现 FeedbackProvider、useFeedback、Message、Notify 和事件分派。更新 index.ts 和 scripts/verify-package.ps1 的包清单。验证 `message.loading({ key: "save", content: "保存中", duration: 0 })` 可以被 `message.success({ key: "save", content: "已保存" })` 替换。
- [x] 接入 AppShell、WindowAdapter 和 CustomWindow 的窗体内容区。在浮层案例中演示操作和切换页面，更新 showcaseCatalog.ts 和 docs/20-overlay-window.md。

### Task 3 — 验收

- [x] 运行 `nsh check`、`nsh test`、`nsh test tests/feedback.test.tsx --target windows`，并在 examples/rust-feedback 中运行混合应用测试。检查包内独立使用、窗体退出后迟到事件的处理以及旧 Toast 示例。
