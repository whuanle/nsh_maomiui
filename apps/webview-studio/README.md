# Maomi Browser

在仓库根目录使用 NSH 0.11.1 启动。

```sh
nsh run apps/webview-studio
```

首屏是离线阅读便签。输入摘录后点「保存便签」，确认左侧「本机便签」出现内容。点「向网页发送」可反向更新网页，并在底栏看到通信耗时。点击「本地 HTML」选择不超过 1 MB 的 UTF-8 文件，确认底栏提示已禁用脚本。返回「阅读便签」可以继续编辑原来的内容。

联网后可打开「Python 文档」，在站内搜索并前进、后退。用「收藏」或 Ctrl+D 将页面加入阅读清单，也可以离线填写标题和网址。下次点击收藏项会优先选中已打开的对应页面。侧栏可一起检索收藏和便签、复制便签、移除或撤销上一次移除。窗口变窄时用左侧第一个图标打开侧栏。Ctrl+L 定位地址栏，Ctrl+T 新建标签，Ctrl+R 刷新，macOS 用 Command。

## 数据与权限

- [侧栏](Browser.tsx)使用 [usePersistentState](Library.ts) 将收藏网址、标题和便签存入本应用的本地存储，各保留最多 100 条，便签每条最多 300 字。相同网址或便签会移到最前。收藏前请检查完整网址，避免保存带私密参数的链接。未提交的便签和标签历史在关闭后丢弃。
- [内置页](Start.ts)按标签新建消息通道，所有资源均内联。远程站点和导入的 HTML 无权使用该通道。应用不启用网页自动输入。外部打开只允许 HTTP(S)，需要单独确认。
- [浏览器组件](../../cases/webview-studio.tsx)保留六个标签上限、同主机导航、独立会话、脚本开关和错误重试。跨主机跳转可能被拒绝，请在地址栏直接访问目的站点。桌面端需要原生 WebView，Windows 需 WebView2。参见[网页能力与平台差异](../../docs/webview-studio.md)。

## 验证

```sh
cd apps/webview-studio
nsh check
nsh test App.tsx < smoke.steps
nsh test --target macos --headless App.tsx < native.steps
```

第一组交互覆盖非法地址、离线收藏、检索、撤销、外部打开确认和窄窗。第二组在真实网页引擎中验证消息往返、本地 HTML 隔离和开关标签。Windows 可在 cmd 中将目标换为 `windows`。
