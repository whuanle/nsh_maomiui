# Maomi Browser

在仓库根目录用 NSH 0.11.1 启动。窗口、标签、地址栏、新标签页和侧栏由 Maomi UI 绘制。网页由系统 WebView 加载，Windows 需要 WebView2。

```sh
nsh run apps/webview-studio
```

![Maomi Browser 的标签栏和离线新标签页](../previews/webview.jpg)

## 试用

1. 在新标签页或地址栏输入 `docs.python.org/3/`。省略协议时补全 HTTPS。输入普通关键词并回车会使用必应搜索。启动、输入和切换壁纸都不请求外部站点。
2. 点击「＋」新建标签页。用标题栏左侧的按钮切换水平和垂直标签。每个网页使用独立的原生视图，跨站跳转沿用当前标签。切换标签后可继续在原页面浏览。标签增多时先自动缩小，再显示左右滚动箭头。竖排也可滚动，选中标签会自动进入视野。
3. 点击地址栏里的星标编辑收藏。勾选「在新标签页显示」可优先展示此网址。也可从「添加网站」直接填写网址。打开收藏夹可搜索、删除、撤销和复制便签。
4. 打开历史记录，选择访问过的网页或重新打开刚关闭的网址。工具栏的「…」可开关脚本和收藏夹栏、切换壁纸，或在确认后使用系统浏览器打开网址。
5. 点击便签图标打开「阅读便签」。在页面内写入摘录并保存，点击「写便签」将光标移回输入框。用「本地 HTML」选择不超过 1 MB 的 UTF-8 文件，检查底栏的脚本禁用提示。

| 操作 | Windows、Linux | macOS |
| --- | --- | --- |
| 定位地址栏 | Ctrl+L | ⌘L |
| 新建、关闭标签 | Ctrl+T、Ctrl+W | ⌘T、⌘W |
| 重开刚关闭的网页 | Ctrl+Shift+T | ⌘⇧T |
| 切到下一个、上一个标签 | Ctrl+Tab、Ctrl+Shift+Tab | Ctrl+Tab、Ctrl+Shift+Tab |
| 后退、前进 | Alt+←、Alt+→ | ⌥←、⌥→ |
| 刷新、停止加载 | Ctrl+R、Esc | ⌘R、Esc |
| 收藏、开关收藏夹栏 | Ctrl+D、Ctrl+Shift+B | ⌘D、⌘⇧B |
| 打开历史记录 | Ctrl+H | ⌘Y |
| 打开本地 HTML | Ctrl+O | ⌘O |

## 组件与数据

- [窗口界面](Browser.tsx)使用 `maomi-ui-webview/browser` 提供的 BrowserTabs、BrowserAddressBar、BrowserViewport。[会话](Session.ts)用 `createBrowser` 统一处理快捷键、导航、关闭和恢复。默认不设标签上限。空白页不启动网页引擎，已加载的后台网页仍占用内存。参见[组件接入与平台差异](../../docs/webview-studio.md)。
- [新标签页](Home.tsx)使用随包提供的山湖壁纸和本地图标。外观设置与[收藏和便签](Library.ts)保存在本机，收藏和便签分别最多 100 条，便签每条最多 300 字。收藏前请检查完整网址，避免保存带私密参数的链接。
- 最近 100 个不同的已访问网址和最近 10 个关闭的网址仅在当前会话保留。「清除记录」会清空这两份列表。已打开网页仍可前进或后退。重开网页会重新加载网址，切换脚本会重建当前视图，表单和原生历史不会恢复。
- [内置便签](Start.ts)使用 `maomi-ui-webview/bridge` 的 `saveNote` 和 `focusNote` 命令。另有[网页与 Rust 双向调用示例](../../examples/webview-rust/README.md)。远程页面和导入的 HTML 无法调用该通道。导入文件禁止脚本及外部导航。应用未启用网页自动输入、密码管理或插件。

## 验证

在仓库根目录执行。交互测试可离线运行。`tabs.steps` 验证 16 个标签在窄窗及横竖布局中的可见性。最后一条命令启动临时回环服务器，在 macOS 上检查跨主机重定向、标题同步、前进后退、标签恢复、停止、重试和 10 个网页的切换。其他桌面系统可将目标改为 `windows` 或 `linux`。

```sh
nsh check apps/webview-studio
nsh test tests/browser.test.tsx tests/webview.test.tsx tests/web-bridge.test.tsx
nsh test apps/webview-studio/App.tsx < apps/webview-studio/smoke.steps
nsh test --target macos --headless apps/webview-studio/App.tsx < apps/webview-studio/native.steps
nsh test --target macos --headless apps/webview-studio/App.tsx < apps/webview-studio/tabs.steps
node bench/webview/browser.mjs macos
```
