# C4–C8 初始实施状态（历史记录）

以下为 `754f74a` 时的基线。后续[分阶段验收](25-delivery-roadmap.md)、[工作台试用](26-workbench-trial.md)和 [Windows 表格基准](../bench/README.md)记录了这些缺口的处理结果。

本文件记录工作区骨架的已完成内容、未完成范围和验证缺口。官方源码目录 `F:\sourcecode\nsh` 未修改。

## 已完成

- C1–C3
  - `src/framework/theme.ts`、`context.ts`、`i18n.ts`：应用级 Theme/Environment/I18n Context 骨架。
  - `src/framework/primitives.tsx`、`controls.tsx`、`composites.tsx`：基础组件和受控状态夹具。
  - `src/App.tsx` 与 `src/App.test.tsx`：现有框架脚手架已通过 Headless 回归。
- 根应用入口
  - `App.tsx` 通过 `nsh/desktop` 的 `Window` 挂载 `src/App.tsx` 的 Application Shell。
- C4
  - `cases/overlay-window-case.tsx`：使用 `nsh/base` 的 `Dialog`、`Toast`、`ToastManager`、`ToastStack` 和 `nsh/desktop` 的 `Window`。
  - 关闭原因、独立 Window、系统 Alert 和同名 Window 生命周期以官方 API 方式呈现。
- C5
  - `cases/data-surfaces-case.tsx`：以官方 `DataTable`、`Tree`、`List`、`SplitView` 组合案例；排序、选择和列操作仍由控件接收官方回调。
  - `bench/data-table/scroll.fixture.tsx` 与 `bench/data-table/scroll.test.tsx`：建立 10k/100k/1M 可重复数据规模入口。
- C6
  - `src/application/AppShell.tsx`：统一侧栏、标题区和页面路由骨架。
  - `src/pages/Showcase.tsx`：组件 Playground 入口骨架。
- C7
  - `src/pages/Overview.tsx`、`src/pages/Orders.tsx`、`src/pages/Analytics.tsx`、`src/pages/Settings.tsx`：应用页面与状态组合。
  - `src/domain/Order.ts`、`src/domain/Shell.ts`：页面领域类型。
  - `src/stores/ordersStore.ts`、`src/stores/appStore.ts`、`src/stores/settingsStore.ts`：Store 状态边界。
  - `src/stores/overviewStore.ts`、`src/stores/analyticsStore.ts`：Overview 与 Analytics computed 数据边界。
  - `src/application/OrderEditorWindow.tsx`：独立编辑窗体，仅传递可序列化订单草稿与结果。
  - `cases/data/orders.fixture.ts`：明确标记为案例夹具的确定性样本，不参与生产逻辑。
- C8
  - `tests/regression-entry.test.tsx`：使用 `nsh/test` 的回归入口。
  - `docs/release-candidate-checklist.md`：首个候选发布门禁。

## 未完成

- 主题、密度、locale 和 Context Provider 已有应用实现；RTL、真实高对比度 Host 和多主题截图仍待 Windows 验证。
- C4 已补齐 Dialog、Toast、Window、Popover、Menu、Sheet、Toolbar 和跨窗口窗口案例入口；真实焦点恢复与资源清理仍待验证。
- C5 已补齐表面案例和滚动夹具；100k/1M 实际滚动基准、稳定 key 压力、排序与列操作仍待真实运行数据。
- C6 已提供根应用、Application Shell、页面路由、组件 Playground 与 `src/framework/index.ts` 公共导出入口。
- C7 已提供 Overview、Orders、Analytics、Settings、独立编辑窗口案例；真实窗口关闭、确认结果和资源取消仍待 Windows 验证。
- C8 已具备头less 回归、回归清单和候选文档；真实 CI、快照、基准环境记录和候选包导出待执行。

## 验证缺口

| 项目 | 当前状态 | 缺口 |
| --- | --- | --- |
| Windows 视觉 | 未验证 | 缺少 NSH 运行时截图和高密度 Fluent 2 视觉审查 |
| Dialog/Toast/Window | Headless 回归通过 | 缺少真实键盘、关闭原因、焦点恢复和 resource cleanup 验证 |
| DataTable/Tree/List/SplitView | Headless 回归通过 | 缺少虚拟化、滚动、选择、排序和布局恢复的真实交互结果 |
| Theme/Density/RTL | Provider 已实现 | 缺少 Light/Dark/High Contrast、三密度、LTR/RTL 和中英文截图 |
| 性能基准 | 夹具已建立 | 缺少机器、DPI、后端、版本和前后对比数据 |
| 类型检查 | 已通过 | `nsh check` 退出码 0 |
| 回归测试 | 已通过 | 本轮 `nsh test`：9/9 通过 |

## 验收结论

当前交付完成的是 C4–C8 的目录、案例、数据边界、Store/Domain/View 骨架、测试入口和发布清单，不是正式候选组件实现。任何用户可见页面或数据源接入前，需要补齐真实 NSH API 检查和运行时验收。
