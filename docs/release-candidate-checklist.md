# 本地预览与发布清单

当前状态为本地开发预览。应用清单中的 `1.0.0` 和早期候选说明的 `1.0.0-rc.1` 均不表示组件库已发布。没有执行外部发布或签名。

组件库版本为 `maomi-ui 0.1.0-preview.1`。导入路径、主题及迁移步骤见[接入文档](packaging.md)，行为变化见[变更记录](../CHANGELOG.md)。本轮运行环境为 Windows 11 10.0.26300 x64、i5-13600KF、约 63.8 GiB RAM、RTX 4060 Ti、2560 × 1440 @ 60 Hz、96 DPI、系统配置缩放 100%，NSH 0.8.1 (98b97b1)。

| 干净检出 `cc21c6f` | Headless | Windows | Web |
| --- | ---: | ---: | ---: |
| 工作台和框架回归通过数 | 113/113 | 113/113 | 113/113 |
| 跳过数 | 0 | 0 | 0 |

独立消费项目（`253a3e7`）从 ZIP 解压后通过类型检查、Release 构建，Headless、Windows、Web 各通过 4/4，均无跳过。用下列命令重建并验证。成功后在 `output/verification/package/` 中核对 `maomi-ui-0.1.0-preview.1.zip` 和 `summary.json` 中的 SHA-256。该目录还保存独立项目的依赖锁文件与各端 JUnit 报告。

```powershell
./scripts/verify-package.ps1 -Targets headless,windows,web
```

## 可重复验证

在 Windows 上使用 NSH 0.8.1 和 PowerShell 7。以干净的提交执行 [verify.ps1](../scripts/verify.ps1)，保留同次运行生成的 `environment.json`、`summary.json`、各端日志、JUnit XML 和截图。不把上次的测试计数沿用到新提交。

```powershell
./scripts/verify.ps1 -Targets headless,windows,web -Screenshots
```

- [x] 已建立类型检查、Release 构建和三端测试命令。缺失或空的 JUnit 报告会导致检查失败。
- [x] 已建立 [CI 配置](../.github/workflows/native-ui.yml)，在 Windows runner 执行验证并保存报告。尚无托管运行记录。
- [x] 已在 Windows 采集桌面界面，覆盖三主题、三密度、两种语言。采样包括输入状态、弹窗、订单单元格、概览刷新和分析周期切换。各轮结果见[交付记录](25-delivery-roadmap.md)。
- [x] 已保存 [Windows 表格基准](../bench/README.md)。每个规模和实现仅测一次，使用至多 256 行的数据窗口。需要评估性能变化时单独重跑，保留原始日志。
- [ ] 在目标发布提交上运行托管 CI，核对报告和人工检查结果，确认版本、迁移说明与实际导出一致。

## 设备验收

每轮记录提交、NSH 版本、操作系统与后端、CPU、内存、显示器、分辨率、DPI、缩放、输入法和读屏软件版本。截图文件名注明平台、主题、密度和状态。以下条目只在真实设备完成后勾选。

| 设备或场景 | 已有证据 | 仍需执行与预期结果 |
| --- | --- | --- |
| Windows 键盘 | 自动化已驱动实际 Windows 宿主，覆盖 Tab、方向键、Enter、Escape 和快捷操作 | [ ] 纯键盘从侧栏进入订单，在嵌套确认框内正反向 Tab，Escape 逐层退出，焦点回到可操作入口。检查焦点框未被裁剪 |
| Windows 中文输入 | Windows 和 Web 已验证中文上屏，Headless 额外覆盖标记文本取消 | [ ] 用系统拼音在搜索框和多行输入框组合输入，检查候选窗位置。按 Escape 取消候选不提交，回车选词不误保存，随后明确提交只执行一次 |
| Windows 读屏 | 回归检查部分无障碍树、名称、禁用、选中、展开、数值和图表摘要 | [ ] 用讲述人检查必填项及错误关联、按钮忙碌、表格行列、树层级、对话框标题和恢复焦点。装饰图标不读，失败通知不重复 |
| Windows 缩放与对比度 | 96 DPI 配置，应用内三主题截图，含高对比色板 | [ ] 在 100%、125%、150%、200% 下分别检查弹层锚点、表格、文本和拖动范围。跨两台不同 DPI 显示器移动窗口。另检查系统对比度主题，验证可读性与焦点 |
| Web | NSH Web 测试后端，订单内联编辑。列表等长替换时按位置复用 | [ ] 在发布目标浏览器检查缩放、输入法、读屏和键盘，另查受限媒体权限及不可用能力提示 |
| macOS、Linux | 这两个系统未在本机运行 | [ ] 在各自设备上运行对应 backend 的回归与截图，核对原生窗口、系统菜单、快捷键、字体与显示缩放差异 |
| iOS、Android | 未纳入桌面预览 | 单独规划移动窗口、触控、软键盘、安全区和后台恢复，不沿用桌面验收结论 |

## 发布判断

当前 UI 仍会收到 NSH 的 `Tokens is not supported on this platform and is ignored` 警告。Windows 的颜色与布局有截图证据，仍需核查每个受影响控件。语义树检查不能直接证明读屏体验。未完成设备验收、长时间开关窗口和资源回收检查的能力保持预览或平台限定。不要仅依据测试总数把全部组件标为稳定。
