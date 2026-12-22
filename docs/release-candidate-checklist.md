# 首个候选发布清单

## 状态

- [x] C4 Dialog、Toast、Window 跨窗口协议与关闭原因案例已补齐；Windows 运行时截图待验。
- [x] C5 DataTable、Tree、List、SplitView 案例与虚拟化夹具已补齐；真实后端交互待验。
- [x] C6 AppShell、页面 Store、真实路由、组件 Playground 入口已补齐。
- [x] C7 Overview、Orders、Analytics、Settings 页面与编辑子窗体边界已补齐。
- [ ] C8 真实快照、基准环境记录、CI 和候选包导出待在 NSH 工具链中实际执行。

## 必须记录

- 版本号和公开导出入口。
- 破坏性变更与迁移说明。
- 平台矩阵和明确限制。
- Windows、macOS、Linux、Web 的未验证项。
- 机器、CPU、内存、DPI、DPI scale、后端和版本。

## 验证缺口

未获得真实 NSH 工具链、窗口宿主或设备截图时，不得将“已建立入口”描述为“已通过验收”。

本轮只在应用层和验收文件范围内修改，未运行 build/test/clippy，也未修改官方源码。

