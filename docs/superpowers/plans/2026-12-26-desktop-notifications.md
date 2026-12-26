# Desktop notifications implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让工作台能按用户偏好向 Windows、macOS 和 Linux 提交通知，点击后返回工作台。

**Architecture:** 主应用持有一个通知实例，按消息 ID 串行调用 NSH，并在提交前检查已保存的设置与焦点。窗口内的操作反馈由现有 FeedbackProvider 负责。系统决定横幅展示及专注模式行为，应用在约定时间请求撤回。

**Tech Stack:** NSH 0.8.1、TypeScript、nsh/desktop、nsh/test。

---

### 1. 平台接口

- [x] 在 `tests/desktop-notifications.test.tsx` 用可控的宿主检查权限、免打扰、前台、静音、隐藏内容、同 ID 更新和撤回。运行 `nsh test tests/desktop-notifications.test.tsx` 观察缺失的模块。
- [x] 实现 `src/framework/desktop-notifications.ts`，从 `src/framework/platform.tsx` 导出 `useDesktopNotifications`，加入 `scripts/verify-package.ps1` 的清单。验证 `await desktop.show({ id: "order", title: "订单已更新", body: "已保存修改" })` 仅在后台且已授权时提交。

### 2. 工作台

- [x] 在 `src/stores/settingsStore.ts` 兼容旧设置并验证枚举值。在 `src/pages/Settings.tsx` 和 `src/application/ApplicationI18n.tsx` 增加中英文控件及用户主动触发的授权与测试入口。
- [x] 在 `src/App.tsx` 绑定已保存的设置、通知点击及路由守卫，在 `src/pages/Orders.tsx` 的订单事件中接入通知。用 `tests/settings-flow.test.tsx` 验证保存、恢复和草稿。

### 3. 验收

- [x] 运行 `nsh check`、`nsh test -j 4`、`nsh test tests/desktop-notifications.test.tsx --target windows` 和 `pwsh -File scripts/verify-package.ps1`。确认同 ID 替换后旧定时器失效，权限被拒或系统不可用时界面给出原因。
- [x] 在 `docs/desktop-notifications.md` 记录宿主差异、实机操作、验证范围，从 `README.md` 链接。
