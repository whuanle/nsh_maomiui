# WebView 浏览器与文档消息

## 多标签浏览器

运行 `nsh run apps/webview-studio` 启动 [Maomi Browser](../apps/webview-studio)。也可以在 Gallery 搜索「多标签浏览器」，查看[最小交互案例](../cases/browser.tsx)。这两个入口都从本地包 `maomi-ui-webview/browser` 导入组件。应用启动时显示原生新标签页，可以离线操作收藏夹、标签栏和页面设置。

```tsx
import { cleanup } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { BrowserAddressBar, BrowserTabs, BrowserViewport, createBrowser } from "maomi-ui-webview/browser";

export function Browser() {
  const browser = createBrowser({
    search: terms => "https://www.bing.com/search?q=" + encodeURIComponent(terms),
  });
  cleanup(browser.dispose);
  return <View class="flex-1">
    <BrowserTabs browser={browser} end={
      <Button label="新建" disabled={!browser.canAdd()} onPress={browser.newTab} />
    } />
    <View class="flex-row items-center">
      <Button label="后退" disabled={!browser.canBack()} onPress={browser.back} />
      <Button label="前进" disabled={!browser.canForward()} onPress={browser.forward} />
      <BrowserAddressBar browser={browser} placeholder="搜索或输入网址" />
    </View>
    <BrowserViewport browser={browser} start={<Text color="default">新建标签页</Text>} />
  </View>;
}
```

| 接口 | 接入要点 |
| --- | --- |
| `createBrowser(options)` | 每个窗口创建一个控制器。默认不限制标签数量，嵌入式应用可显式指定正整数 `maxTabs`。通过 `tabs()`、`selected()`、`page()` 和 `state()` 读取当前内容。新标签页没有活动 WebPage。卸载时调用 `dispose`。 |
| `resolveWebInput(text, search?)` | 先解析 HTTP(S) 网址。仅在传入搜索回调时把普通关键词交给它，回调生成的地址也要经过校验。提交前不发送搜索词。 |
| `BrowserTabs` | 用 `vertical` 切换横竖布局，`renderIcon` 自定义图标，`end` 放新建按钮。横排单个标签从 222 缩至最小 108 个逻辑像素，空间不足时显示滚动箭头。竖排由组件内部滚动，父容器应有确定高度。新建按钮保留在滚动区外。控制器支持 `newTab()`、`select(id)`、`close(id)` 和 `reopen()`。 |
| `BrowserAddressBar` | 自动同步导航地址，编辑中保留草稿。可通过 `leading`、`trailing` 放置图标和收藏按钮，或用 `managerRef` 获取焦点管理器后调用 `focus("url")`。 |
| `BrowserViewport` | 保持同一个视口挂载。切换标签只隐藏其他原生视图。用 `start` 提供首页，用 `renderError` 自定义重试界面，显示覆盖网页的确认框时设置 `hidden`。 |

`navigate(input)` 在当前网页中跨主机浏览，`navigate(input, true)` 新开标签。用 `openLocal(factory)` 创建独立的离线预览或可信文档。工厂每次须返回新文档。从离线页输入网址始终新开原生视图。原生历史之外，`home()` 可显示首页，后退可回到之前的网页。`history()` 保存本次会话最近 100 个不同的网址，`clearHistory()` 同时清除可重开的地址，已打开网页的原生前进后退仍然可用。

浏览器模式只对 URL 视图生效。应用的 `capabilities.webview.hosts` 决定最终可访问的主机。独立浏览器允许访问任意 HTTP(S) 主机，嵌入业务应用时可以保留较窄的授权。脚本已开启且宿主没有提供标题时，浏览器用固定表达式读取当前网址和标题，核对网址及导航次序后才更新显示。此操作不向网页传入应用数据，不启用消息通道。

新建、关闭、键盘切换或调整窗口大小后，标签栏将选中的标签移入可见区域。手动滚动只浏览标签列表。空白新标签页不创建原生网页，已访问的网页在后台保持挂载并占用系统资源。恢复已关闭的网址需要重新载入。

## 网页与 Rust 双向调用

运行 `nsh run examples/webview-rust`，修改网页里的草稿，再分别用网页和窗口按钮发起统计。见[接入步骤与源码](../examples/webview-rust/README.md)。无需 Rust 的应用也可以直接把处理函数写在 TSX 里，参见[阅读便签](../apps/webview-studio/Start.ts)和[最小命令示例](../examples/extensions/bridge.tsx)。

| `maomi-ui-webview/bridge` | 用法 |
| --- | --- |
| `createWebBridge({ render, commands })` | 每次加载内置 HTML 都新建一个实例。把 `render` 接收的 `head` 放在文档头部，自己的脚本使用 `nonce`。将 `bridge.document` 交给 `createWebPage` 的 `document` 源。 |
| `webCommand(decode, run)` | 注册可由网页调用的命令。先校验输入，再调用 TS 或 Rust 函数。 |
| `maomi.invoke(name, args)`、`maomi.handle(name, fn)` | 网页调用宿主命令或注册页面函数。支持 Promise、超时和取消。 |
| `bridge.call(name, args, decode)` | 宿主请求已注册的页面函数并校验回执。传给 Rust 异步方法的回调可以调用它。 |
| `withAsyncCallbacks` | 适配 NSH 0.11.1 中所有回调都用 `Callback::call_async` 等待的 Rust 方法。 |

## 单站点与本地文档示例

在工作台的 WebView 页面打开示例，或从仓库运行 `nsh run cases/webview-studio-case.tsx`。启动只加载内置文档。向网页发送消息后，蓝色区域会更新，随后应用底栏显示往返耗时。在网页里输入便签并回车，底栏将显示便签，网页显示应用确认。另可用「本地 HTML」选取 1 MB 以内的 UTF-8 文档，以禁用脚本的独立视图打开。

「Python 文档」访问真实文档站，可在网页搜索 `pathlib`、进入详情、后退、前进和刷新。地址栏补全 HTTPS，支持手动输入 HTTP 地址。跨主机输入新开标签，同一主机沿用当前历史。每个标签可独立关闭。该示例与浏览器共用可滚动的标签栏。关闭最后一个会回到新的内置页。切换脚本开关会创建新的隔离视图并清空该标签历史。外部打开必须先点击确认，使用操作系统自己的浏览器会话。快捷键支持修饰键加 L、R、T，分别定位地址栏、刷新和新建标签。macOS 使用 Command，Windows 使用 Ctrl。Alt 加左右方向键浏览历史。

## 最小接入

安装 `maomi-ui-webview` 与其同版本要求的 `maomi-ui`，启用 `webview`。只需一块离线预览时可直接使用 [WebView](../examples/extensions/webview.tsx)。下面是复用单个浏览器会话的方式。

```tsx
import { cleanup } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { PlatformGate } from "maomi-ui/platform";
import { canMountWebView, createWebPage, WebView } from "maomi-ui-webview";

export function Docs() {
  const page = createWebPage({ kind: "url", url: "https://docs.python.org/3/" });
  cleanup(page.dispose);
  return (
    <View class="flex-1">
      <Button label="返回" disabled={!page.state().canGoBack} onPress={page.back} />
      <Text>{page.state().phase}</Text>
      <PlatformGate feature={canMountWebView} fallback={<Text>请检查浏览器引擎与权限</Text>}
        render={() => <WebView {...page.props} style={{ flex: 1 }} />} />
    </View>
  );
}
```

## 公开接口草案

| 名称 | 行为 |
| --- | --- |
| `WebView`、`WebViewProps`、`WebViewRef`、`WebViewNavigation` | 保留 NSH 控件、样式套件和宿主接口。挂载前用 `canMountWebView()` 检查可用性，挂载后仍需处理失败。 |
| `webAddress(value)` | 产生 URL 或 undefined。拒绝非 HTTP(S)、凭据、通配符及非法标签。支持普通域名、localhost 和 IPv4。 |
| `createWebPage(source, options)` | 为一个原生视图生成固定的 `props`、`state()`、`load`、`back`、`forward`、`reload`、`stop`、`dispose`。使用 `native()` 可访问底层 Ref。必须在该视图所有者卸载时调用 `dispose`。 |
| `WebSource` | `url` 可选脚本开关，默认限定单个主机。`html` 用于不可信离线预览，关闭脚本与外部导航，增加限制性 CSP。`document` 用于应用控制的静态文档，配套一次性消息通道。 |
| `WebPageOptions` | 默认独立会话和 `navigation: "same-host"`。`navigation: "browser"` 允许在授权范围内跨主机，`onVisit` 报告完成导航和后到的标题。显式传入 `session: "shared"` 请求宿主共享数据。默认超时 30 秒。支持 `timeoutMs`、`onError`、`onDownload` 和按需启用的 `verifyHistory`。 |
| `createWebDocument` | 类型参数约束入站请求与处理结果。调用方提供 `render(key)`、`decode(value)`、`handle(request, signal)`，可监听 `onError(code)`。出站 `request(payload, decodeReply, { signal, timeoutMs })` 返回 Promise。 |
| `WebMessageError` | 包含 `code`，区分 untrusted、malformed、timeout、cancelled、closed、unavailable 和 rejected。 |

会话创建时只设置一次 `src`。用户在同一主机提交新地址时调用 `ref.load`，浏览器内部跳转只回写状态和地址栏，避免事件再触发导航。加载开始后显示不定进度，实际加载或历史恢复结束后显示耗时。后退、前进基于原生历史。原生导航白名单限定主机，不区分同一主机上的端口和协议。跨主机重定向被拒绝时保留错误和重试入口。关闭、停止或失败后忽略迟到消息。重新载入内置页面必须创建新通道。

原生历史恢复偶尔只发出开始事件。实测返回 Python 搜索页时，页面已展示搜索结果，但状态仍是加载中。示例只对 `https://docs.python.org` 开启 `verifyHistory`。当后退或前进超过一秒仍未收到完成通知，且宿主报告的目标与上次不同、与起始页面同源时，用固定只读脚本核对地址、就绪状态和标题，最多两次。只有目标网址完全匹配且文档已完成时才更新显示。其他页面、禁用脚本的页面和默认配置继续使用原生回调。此检查不安装消息桥，返回值也不能作为授予权限的依据。

## 可信边界与平台差异

NSH 0.11.1 的 `onMessage` 仅提供字符串，无法据此证明发送者身份。不要把 URL、文件或任意输入当作受信任文档。只向应用自带的[内置页](../cases/webview-document.ts)开放通信通道，禁用外部脚本、框架和网络资源。载入非本机地址或再次导航将使通道失效。URL 和用户文件没有消息处理器。每个请求携带单次文档标识、独立请求编号、消息类型和载荷。校验后分派，每条 JSON 最长 16384 个 UTF-16 单位，单方向最多 32 个在途请求，原生请求默认 5 秒超时。导航、关闭及取消会拒绝等待的请求并通知对端取消。已经启动的原生工作需要自行响应取消。不要记录通道标识或将其放入 URL。

示例没有为网页授予自动化输入权限。脚本执行与输入注入应分别检查 `WebView.evaluateAvailable()` 和 `WebView.inputAvailable()`。测试工程只为显式试验授予 `webview.input`。应用清单可进一步限制 `webview.hosts`，控件自身无法放宽授权。新窗口、文件选择、摄像头等系统权限依照宿主管理，当前声明没有逐项批准、拒绝或拦截弹窗的任意回调。设置 `onDownload` 会让支持的宿主尝试将文件保存到应用数据目录并报告结果。示例不启用下载监听器。NSH 尚无清除任意 Cookie 的公开接口。确认外部打开时隐藏保留的网页，以免原生页面截获确认按钮的点击。

| 环境 | 实际覆盖与限制 |
| --- | --- |
| macOS 27.3.1 arm64 | AppKit 隐藏窗口运行 WKWebView，2 倍渲染。验证真实网络导航、中文网页输入、合成粘贴、快捷键、暗色窄窗、外部确认、脚本禁用、桥接双向消息和卸载。 |
| Windows | WebView2 缺失可能只在挂载时才报告。需要实机复测下载、权限、窗口与输入行为。 |
| iOS / Android | 依照宿主 API 探测。Android WebView 共享 Cookie 和存储，incognito 仅限制缓存及表单。未作本轮设备验证。 |
| Linux / Web | 使用运行时能力探测。Web 后端不能使用带请求头的原生 load。未作本轮实机验证。 |
| 纯 Headless | 只验证状态机、协议和原生界面控件。不能代表网页引擎实际加载。 |

## 回归

```sh
nsh check
node scripts/check-layers.mjs
nsh test tests/webview.test.tsx tests/browser.test.tsx
nsh test --target macos --headless tests/webview.test.tsx tests/browser.test.tsx
node bench/webview/browser.mjs macos
node bench/webview/verify.mjs --denied
node bench/webview/verify.mjs --fps
node bench/webview/verify.mjs --online
```

后面三条命令在 `output/.webview-*` 创建单独的测试应用，保留检查日志、原生测试日志和截图。默认仅测试内置页和回环 HTTP 服务，拒绝跨主机跳转，模拟响应中断，验证再次加载和停止加载。传入 `--online` 才会访问公开 Python 文档站。测试使用固定示例词，依赖文档站当前搜索框、搜索结果结构和可用性。性能监测时在测试窗口顶部为原生 HUD 预留空间，避免它截获点击。

本机测量使用原生开始和结束回调之间的耗时。一次公开站点复测中，文档首页 1574 ms，搜索结果进入详情 1017 ms，返回 19 ms，前进 45 ms，刷新 725 ms。重复访问时也出现过返回搜索页超过 30 秒的情况，页面显示超时与重试。增加前述恢复检查后，同一公开站点流程完整通过，首页 2384 ms，详情 8851 ms，返回 986 ms，前进 53 ms，刷新 1225 ms。回环服务断流后的重试成功，耗时 5 ms。不同时间的真实站点响应差异较大，以上数字不代表服务保证。

开启性能监测时，内置页首次加载 13 ms，原生到网页确认往返 2 ms。连续六轮新建、切回、关闭标签，载入约 13 至 14 ms，NSH 进程内存从完成首次加载后的 45.2 MB 增至 89.2 MB，其中早期采样已达到 84.6 MB。本次短测不足以判断长期增长趋势，且未包含全部 WebKit 独立进程。未实际清除用户 Cookie、触碰系统剪贴板内容或更改整机网络。真实输入法候选、系统菜单与多屏缩放仍需前台设备复核。
