# Maomi UI 变更记录

## 0.1.0-preview.1 · 2026-12-26

本地源码预览，首次提供可从独立 NSH 应用导入的 `maomi-ui` 包。未上传注册表，尚无稳定版本。工作台应用本身的 `1.0.0` 仍是应用版本。

- 核心入口显式列出组件、类型、主题、语言和环境工具。平台、编辑、绘图与实验能力分别使用 `maomi-ui/platform`、`maomi-ui/editing`、`maomi-ui/plot` 和 `maomi-ui/experimental`。
- **旧仓库导入需要调整。** 将 WindowAdapter、WindowAdapterProps 和 WindowCloseReason 从原框架根导入移至 `maomi-ui/platform`。组件的开关、关闭原因和回调保持原语义。旧源码的 composites 重导出已标记废弃，保留至 0.2.x 结束，最早在 0.3.0 移除。该内部路径没有注册为包入口。
- 新增本地打包脚本、最小计数窗口、设置表单与订单发货模板。交互测试在解压后的消费项目运行。安装、导入替换和验证命令见源码仓库的 `docs/packaging.md` 或压缩包内的 `README.md`。
- 当前覆盖 Windows 开发宿主、Headless 和 Web 测试后端。可选平台功能、真实读屏、系统输入法、多 DPI、macOS 和 Linux 仍需独立验收。移动端不在本次范围内。
