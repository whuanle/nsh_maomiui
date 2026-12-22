# C4–C8 案例骨架

本目录是框架迁移夹具，不是独立产品实现。

- `overlay-window-case.tsx`：Dialog、Toast、独立 Window 和关闭原因。
- `data-surfaces-case.tsx`：DataTable、Tree、List、SplitView 与虚拟化边界。
- `application-shell-case.tsx`：AppShell、页面导航和组件 Playground。
- `application-c6-c8-case.tsx`：C6–C8 的真实页面组合、Store 和编辑窗聚合入口。
- `data/orders.fixture.ts`：仅供案例和测试使用的确定性订单样本，不得接入生产数据源。

案例统一使用 Native Shell 官方 API；Overlay 和窗口不得由页面模拟原生焦点、Tab 顺序或像素 placement。

