# 在 WebView 里双向调用 JavaScript 和 Rust

用 NSH 0.11.1 和支持 Rust 2024 的工具链打开这个目录，Windows 需要 WebView2。第一次编译会构建原生宿主。在本目录执行以下命令。

```sh
nsh run
```

网页启动时用 `maomi.invoke("analyze", draft.value)` 请求统计。默认草稿“猫 UI”有 4 个 Unicode 标量值、6 个 UTF-8 字节。修改草稿，点击网页里的「统计文本」或窗口上方的「网页调用 Rust」。再修改一次，点击「Rust 读取并回写网页」。第二条路径由 Rust 发起读取，收到网页新值后才计算，并等待网页确认显示。两个按钮都会更新窗口上方的结果。

| 位置 | 职责 |
| --- | --- |
| [Page.ts](Page.ts) | 离线网页。注册 `readDraft`、`showStats` 和 `analyze`，调用唯一开放给网页的宿主命令 `analyze`。 |
| [App.tsx](App.tsx) | TSX 宿主。在 `maomi-ui-webview/bridge` 中注册命令、检查参数、传递异步回调，在卸载时释放页面。 |
| [native/src/lib.rs](native/src/lib.rs) | 用 `#[native_module("app/notebook")]` 注册 Rust 模块。校验长度、计算统计、异步读取网页和接收回执。 |
| [nsh.json](nsh.json) | 用 `"rust": "native"` 编译 Rust 模块。示例允许加载内置 HTML，外部主机列表为空。 |

## 网页调用 Rust

把 `render` 返回的 `head` 内容放在文档头部、任何页面脚本之前，给自己的内联脚本使用 `nonce`。这里的模板只包含应用代码。动态文字通过参数传递，用 `textContent` 展示。

```js
const result = await window.maomi.invoke("analyze", draft.value);
stats.textContent = result.bytes + " 字节";
```

宿主只注册允许页面访问的操作。`webCommand` 把解码器的返回类型传给处理函数。Rust 模块的类型由 `nsh check` 生成。

```ts
const bridge = createWebBridge({
  render,
  commands: {
    analyze: webCommand(draft, text => Notebook.analyze(text)),
  },
});
const page = createWebPage({ kind: "document", title: "草稿", document: bridge.document });
cleanup(page.dispose);
```

`draft` 在 [App.tsx](App.tsx) 检查参数是非空字符串且不超过 1024 个 UTF-16 单位。Rust 再校验 UTF-8 字节数。实际项目可把处理器替换成异步 Rust 函数，耗时工作应移到后台。页面不能按字符串遍历或调用其他原生模块。

## Rust 调用网页函数

网页用 `maomi.handle` 注册具名函数，可返回值或 Promise。返回的函数可以注销本次注册。

```js
const unregister = maomi.handle("readDraft", async () => draft.value);
maomi.handle("showStats", value => {
  stats.textContent = value.bytes + " 字节";
  return true;
});
```

宿主给 Rust 传递两个回调。`bridge.call` 的第三个参数校验网页回传的数据。NSH 0.11.1 生成的回调声明使用同步返回类型，`withAsyncCallbacks` 只用于所有回调均以 `call_async` 等待的 Rust 方法，不能用于 `Callback::call`。

```ts
const inspect = withAsyncCallbacks(Notebook.inspect);
const result = await inspect(
  () => bridge.call("readDraft", null, draft),
  value => bridge.call("showStats", value, acknowledged),
);
```

Rust 等待 JS Promise 完成后才继续。若页面拒绝调用、回执无效或页面已经关闭，调用方会收到错误。

```rust
let draft = read.call_async(()).await?;
let stats = Self::analyze(draft)?;
if !show.call_async(stats.clone()).await? {
    return Err("The page did not display the result".into());
}
Ok(stats)
```

## 通道边界与错误处理

- `createWebBridge` 只给自带的、不可导航的 `document` 使用。普通网址和导入文件不设置消息处理器。每次重载创建新文档。自带页面中的所有代码都可以调用注册命令，请勿拼入用户 HTML、远程脚本或第三方框架页面。
- 每个方向最多同时等待 32 个请求。每条含协议字段的 JSON 最长 16384 个 UTF-16 单位。传可序列化的小对象，空参数用 `null`。默认 5 秒超时。网页在脚本初始化期间发起的请求会等宿主连接后发出，超时从调用时计起。
- `maomi.invoke(name, args, { signal, timeoutMs })` 和 `bridge.call(name, args, decode, { signal, timeoutMs })` 均支持取消。处理器的第二个参数是 `AbortSignal`。取消会停止等待并通知对端，已经开始的 Rust 操作若要提前结束，需要自行实现协作取消。
- 页面收到的拒绝使用 `rejected` 等简短错误码，不传输 Rust 堆栈和内部错误。宿主可通过 `onError` 观察错误码。使用 `try/catch` 处理请求失败，不要记录文档标识和完整消息。

## 离线验证

在当前目录执行。最后一条命令在真实桌面 WebView 中校验启动阶段调用、Rust 主动读取、网页回写及再次调用。在 Windows 上将 `macos` 改成 `windows`，用支持输入重定向的终端运行。

```sh
cargo test --locked --manifest-path native/Cargo.toml
nsh check
nsh test --target macos --headless App.tsx < native.steps
```

接口设计参考了 Tauri 的[前端命令](https://v2.tauri.app/develop/calling-rust/)和[反向通信](https://v2.tauri.app/develop/calling-frontend/)，以及 WebView2 的[消息互操作](https://learn.microsoft.com/en-us/microsoft-edge/webview2/how-to/communicate-btwn-web-native)和[来源与参数校验建议](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security)。示例运行在 NSH 上，通过 `window.nsh.postMessage` 和 `WebViewRef.postMessage` 传递消息，无需安装 Tauri。
