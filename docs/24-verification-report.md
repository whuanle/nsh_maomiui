# C0–C8 验证报告

以下按时间记录初始验证和首轮修复。后续各轮详见[交付记录](25-delivery-roadmap.md)和[滚动、排序及内存实测](../bench/README.md)。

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

## 2026-12-26 · A 首轮交互回归

使用 `nsh 0.8.1 (98b97b1)`，在 `6afdaa0` 上依次集成类型检查 `1f2d778`、交互修复 `f67d21b`、表格回归 `03ecd74`。

仅加入 `tests/first-flow.test.tsx` 时，Headless 4 项全部失败。演练页显示翻译键，修改通知后保存仍被禁用，点击打开对话框后找不到 dialog，语言菜单也找不到 English。单独扩大类型检查范围后，`cases/overlay-window-case.tsx:80` 报 TS2304，改用事件上下文推导类型后通过。

| 集成后命令 | 结果 | 100k 表格用例耗时 |
| --- | --- | --- |
| `nsh check` | 退出码 0 | — |
| `nsh test` | 13/13，1.3 秒 | 170 毫秒 |
| `nsh test --target windows` | 13/13，18.3 秒 | 3.1 秒 |

切换到英文后，应用标题、演练页和随后进入的设置页均显示英文，输入框保留 `draft-42`。修改通知后可保存，保存完成后按钮再次禁用。演练页连续两次打开对话框，分别用 Escape 和取消按钮关闭。设置仍使用示例保存函数。

表格回归用例检查初始首行、滚动 1,120 后的可见范围与对应数据行，以及返回顶部后首行重新出现。[此前独立试跑](superpowers/plans/2026-12-26-first-flow.md)中，滚动 28,000 再返回时 Windows 超过 30 秒。本轮未重跑该压力场景，留待路线 F 定位。

Windows 宿主提示 `Tokens is not supported on this platform and is ignored`。主题颜色和密度的实际渲染仍待验证。

### 100k 表格大跨度滚动复测

2026-12-26，单独复制原生夹具，保持 1280 × 800、行高 28、100k 行，Windows 11 10.0.26300、i5-13600KF、约 64 GiB RAM、系统设置 96 DPI、NSH 0.8.1。将独立测试的超时设为 160 秒，不调整日常回归超时。向下 28,000 后显示 1000–1026，首行内容 Row 1001，耗时 23,450 ms。原路返回显示 0–26 和 Row 1，耗时 23,477 ms。测试总耗时 47.8 秒。

参照本机 NSH 的 `crates/nsh-platform-windows/src/agent.rs`，测试驱动将一次滚动拆成每次最多 20 个单位的精确滚轮事件，每次都等待下一帧。上述往返需要 2,800 次等待，超过默认 30 秒。结果验证了可见行正确性。驱动注入时间包含等待，不能据此推算表格帧率或批量跳转速度。
