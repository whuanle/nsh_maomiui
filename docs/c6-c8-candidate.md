# C6–C8 初始应用骨架（历史记录）

本文记录早期 9 项 Headless 验证。“1.0.0-rc.1”是当时的拟定标记，未发布。当前实现见[交付记录](25-delivery-roadmap.md)，当前发布状态见[发布清单](release-candidate-checklist.md)。

## 候选范围

- 版本：`1.0.0-rc.1`
- 周期：C6 Application Shell，C7 页面迁移与跨窗口，C8 回归与发布门槛。
- 范围：仅修改 `src/application`、`src/pages`、`src/stores`、`cases`、`tests`、`bench` 和 `docs`。
- 官方源码：未修改。

## 已实现的应用边界

- AppShell 管理真实 route 与 sidebar 状态，页面只组合 Store、Domain 与框架组件。
- Overview、Orders、Analytics、Settings、Showcase 使用 Store 或 computed 派生数据。
- Orders 的查询、状态筛选、分页、选择与激活互相独立。
- Settings 草稿、保存、失败、重置和确认退出保持在 Settings Store。
- 编辑窗只接收 plain object；关闭原因与结果通过回调返回，不传 JSX、Signal、WindowRef 或闭包。
- 页面和案例文案优先通过 I18n `t/format*` API输出；颜色和密度使用语义 token/Context。

## 验收入口

- `cases/application-c6-c8-case.tsx`：C6–C8 聚合运行入口。
- `cases/overlay-window-case.tsx`：Dialog、Toast、Window 与关闭原因。
- `cases/data-surfaces-case.tsx`：DataTable、Tree、List、SplitView。
- `tests/regression-entry.test.tsx`：NSH 回归入口。
- `bench/data-table/scroll.fixture.tsx`：10k、100k、1M 数据规模夹具。

## 平台与验证状态

| 平台 | 当前状态 | 缺口 |
| --- | --- | --- |
| Windows | 代码入口完成 | 无真实截图、键盘、焦点、资源清理或窗口交互结果 |
| macOS | 未验证 | 布局、窗口、direction 与原生控件差异 |
| Linux | 未验证 | 窗口和原生浮层差异 |
| Web | 未验证 | 独立 Window 降级与原生能力限制 |

已完成 Headless 回归：`nsh check` 通过，`nsh test` 9/9 通过。

性能基准不能宣称通过：本轮未记录机器、CPU、内存、DPI、DPI scale、后端和版本，也未运行真实 Windows/桌面后端基准。

## 发布门槛

- 不将入口骨架描述为通过验收。
- 在 Windows 主路径完成截图、键盘、a11y、关闭原因与资源清理后再勾选 C4/C6/C7 验收。
- 在真实 NSH 后端完成 10k/100k/1M 滚动与排序后再记录基准结论。
- 完成跨平台差异复核后再发布正式候选包。
