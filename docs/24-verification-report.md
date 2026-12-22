# C0–C8 验证报告

## Headless 验证

- 验证时间：2026-12-21
- 工作区：`F:\workspace\nsh_maomiui`
- 官方源码：`F:\sourcecode\nsh`
- `nsh check`：通过，退出码 0。
- `nsh test`：通过，9 项测试，0 失败。

## 本轮通过项

- 根应用挂载与 Application Shell 路由。
- Controlled controls 与 Playground。
- Dialog/Escape 关闭原因。
- Toast、Alert、Window 案例编译与挂载。
- DataTable、List、Tree、SplitView 案例挂载。
- DataTable 100k visible-window 框架回归。
- C6–C8 聚合页面案例。

## 未通过或未执行项

- 真实 Windows 截图、DPI、布局和原生控件视觉审查。
- 真实键盘焦点、Tab 环、焦点恢复、IME 与外部关闭验证。
- 真实 Window close/result、parent-close 与 resource cleanup 验证。
- 10k/100k/1M 排序、滚动和选择基准的真实机器数据。
- macOS、Linux、Web 和移动平台矩阵。
- CI、快照、候选包构建与签名。

## 发布结论

本轮是可编译、可 Headless 回归的 C0–C8 代码候选，不是已完成 Windows 原生验收的正式发布候选。
