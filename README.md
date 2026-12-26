# Maomi UI

基于 Native Shell 的 TSX 桌面组件库和示例工作台。当前供本地试用，以 Windows 为主要验证平台。

在装有 NSH 0.8.1 的项目根目录执行以下命令。

```powershell
nsh check
nsh run
```

首次体验可以先试三件事。

- 在**组件演练**输入文字，然后切换语言、主题和密度，检查输入是否保留。
- 在**订单**按客户名筛选，单击查看详情，按 Enter 编辑，保存后刷新。53 条示例订单只在当前应用实例中修改。**设置**中的偏好另存于 NSH Storage。
- 在**概览**刷新一次，转到**分析**查看近 7 天的收入。两个页面共用本地样本。**性能**页展示已保存的 Windows 表格测量结果。

[工作台操作与预期结果](docs/26-workbench-trial.md) · [输入与日期](docs/controls-input.md) · [命令与媒体](docs/controls-interaction.md) · [表格基准](bench/README.md)

## 开发验证

```powershell
nsh test
nsh build --release
# PowerShell 7，在 Windows 上运行
./scripts/verify.ps1 -Targets headless,windows,web -Screenshots
```

最后一条命令会重新运行类型检查、构建和三个后端的回归，写入 `output/verification`。其中 `summary.json` 汇总各端计数，`environment.json` 记录环境，XML 为 JUnit 报告。截图脚本使用 1280 × 800 客户区，检查订单号所在单元格的明暗差异、密度、输入保留和图表更新。

查看[交付记录](docs/25-delivery-roadmap.md)、[平台验证与发布清单](docs/release-candidate-checklist.md)及[设计文档](docs/README.md)。仓库未附带真实订单服务，宿主自动化也未覆盖系统读屏、完整输入法和多显示器场景。
