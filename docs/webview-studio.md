# WebView 浏览器与文档消息

在工作台的 WebView 页面打开示例，或从仓库运行 `nsh run cases/webview-studio-case.tsx`。启动只加载内置文档。向网页发送消息后，蓝色区域会更新，随后应用底栏显示往返耗时。在网页里输入便签并回车，底栏将显示便签，网页显示应用确认。另可用「本地 HTML」选取 1 MB 以内的 UTF-8 文档，以禁用脚本的独立视图打开。

「Python 文档」访问真实文档站，可在网页搜索 `pathlib`、进入详情、后退、前进和刷新。地址栏补全 HTTPS，支持手动输入 HTTP 地址。跨主机输入新开标签，同一主机沿用当前历史。每个标签可独立关闭，最多保留六个。关闭最后一个会回到新的内置页。切换脚本开关会创建新的隔离视图并清空该标签历史。外部打开必须先点击确认，使用操作系统自己的浏览器会话。快捷键支持修饰键加 L、R、T，分别定位地址栏、刷新和新建标签。macOS 使用 Command，Windows 使用 Ctrl。Alt 加左右方向键浏览历史。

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
| `WebSource` | `url` 可选脚本开关，限定单个主机。`html` 用于不可信离线预览，关闭脚本与外部导航，增加限制性 CSP。`document` 用于应用控制的静态文档，配套一次性消息通道。 |
| `WebPageOptions` | 默认独立会话。显式传入 `session: "shared"` 请求宿主共享数据。默认超时 30 秒。支持 `timeoutMs`、`onError`、`onDownload` 和按需启用的 `verifyHistory`。 |
| `createWebDocument` | 类型参数约束入站请求与处理结果。调用方提供 `render(key)`、`decode(value)`、`handle(request, signal)`，可监听 `onError(code)`。出站 `request(payload, decodeReply, { signal, timeoutMs })` 返回 Promise。 |
| `WebMessageError` | 包含 `code`，区分 untrusted、malformed、timeout、cancelled、closed、unavailable 和 rejected。 |

会话创建时只设置一次 `src`。用户在同一主机提交新地址时调用 `ref.load`，浏览器内部跳转只回写状态和地址栏，避免事件再触发导航。加载开始后显示不定进度，实际加载或历史恢复结束后显示耗时。后退、前进基于原生历史。原生导航白名单限定主机，不区分同一主机上的端口和协议。跨主机重定向被拒绝时保留错误和重试入口。关闭、停止或失败后忽略迟到消息。重新载入内置页面必须创建新通道。

原生历史恢复偶尔只发出开始事件。实测返回 Python 搜索页时，页面已展示搜索结果，但状态仍是加载中。示例只对 `https://docs.python.org` 开启 `verifyHistory`。当后退或前进超过一秒仍未收到完成通知，且宿主报告的目标与上次不同、与起始页面同源时，用固定只读脚本核对地址、就绪状态和标题，最多两次。只有目标网址完全匹配且文档已完成时才更新显示。其他页面、禁用脚本的页面和默认配置继续使用原生回调。此检查不安装消息桥，返回值也不能作为授予权限的依据。

## 可信边界与平台差异

NSH 0.11.1 的 `onMessage` 仅提供字符串，无法据此证明发送者身份。不要把 URL、文件或任意输入当作受信任文档。示例只允许静态 [内置页](../cases/webview-document.ts) 使用通信通道，禁用外部脚本、框架和网络资源。载入非本机地址或再次导航将使通道失效。URL 和用户文件没有消息处理器。每个请求携带单次文档标识、独立请求编号、消息类型和载荷。校验后分派，每条 JSON 最长 16384 个 UTF-16 单位，单方向最多 32 个在途请求，原生请求默认 5 秒超时。导航、关闭及取消会拒绝等待的请求并中止页面要求应用执行的工作。不要记录通道标识或将其放入 URL。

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
nsh test tests/webview.test.tsx
nsh test --target macos --headless tests/webview.test.tsx
node bench/webview/verify.mjs --denied
node bench/webview/verify.mjs --fps
node bench/webview/verify.mjs --online
```

后面三条命令在 `output/.webview-*` 创建单独的测试应用，保留检查日志、原生测试日志和截图。默认仅测试内置页和回环 HTTP 服务，拒绝跨主机跳转，模拟响应中断，验证再次加载和停止加载。传入 `--online` 才会访问公开 Python 文档站。测试使用固定示例词，依赖文档站当前搜索框、搜索结果结构和可用性。性能监测时在测试窗口顶部为原生 HUD 预留空间，避免它截获点击。

本机测量使用原生开始和结束回调之间的耗时。一次公开站点复测中，文档首页 1574 ms，搜索结果进入详情 1017 ms，返回 19 ms，前进 45 ms，刷新 725 ms。重复访问时也出现过返回搜索页超过 30 秒的情况，页面显示超时与重试。增加前述恢复检查后，同一公开站点流程完整通过，首页 2384 ms，详情 8851 ms，返回 986 ms，前进 53 ms，刷新 1225 ms。回环服务断流后的重试成功，耗时 5 ms。不同时间的真实站点响应差异较大，以上数字不代表服务保证。

开启性能监测时，内置页首次加载 13 ms，原生到网页确认往返 2 ms。连续六轮新建、切回、关闭标签，载入约 13 至 14 ms，NSH 进程内存从完成首次加载后的 45.2 MB 增至 89.2 MB，其中早期采样已达到 84.6 MB。本次短测不足以判断长期增长趋势，且未包含全部 WebKit 独立进程。未实际清除用户 Cookie、触碰系统剪贴板内容或更改整机网络。真实输入法候选、系统菜单与多屏缩放仍需前台设备复核。
