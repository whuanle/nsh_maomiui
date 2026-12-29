# Maomi AI 预览版接入指南

两个 AI 包的版本均为 `0.1.0-preview.1`，以 NSH 0.11.1 和 Maomi UI 0.1.0-preview.5 验证。在已有 Maomi UI 工程中执行以下命令。发布包通过 crates.io 分发，示例工程使用仓库相对路径。

```sh
nsh add maomi-ai@=0.1.0-preview.1
nsh add maomi-ui-chat@=0.1.0-preview.1
```

| 入口 | 适用场景 |
| --- | --- |
| [maomi-ai](../src/ai/index.ts) | 无界面引擎、工具、流程、会话和回执。无 NSH 或 DOM 导入 |
| [maomi-ai/protocols](../src/ai/protocols.ts) | 通用 AG-UI、MoAI、BI，OpenAI Responses 和 Chat Completions、Claude Messages、Gemini GenerateContent |
| [maomi-ai/storage](../src/ai/storage.ts) | 内存、键值适配器、按工作区和资源隔离的记录分页与草稿 |
| [maomi-ui-chat/runtime](../src/ai-ui/runtime.ts) | 服务注册、NSH Storage、后台任务、审批、窗口 Signal 与会话绑定 |
| [maomi-ui-chat](../src/ai-ui/index.tsx) | 时间线、输入框、审批、工具、Markdown、会话列表、版本切换、来源和附件展示 |

## 运行示例

从仓库或预览包根目录执行。示例本身的依赖路径见 [nsh.json](../examples/ai-assistant/nsh.json)。只用执行引擎时，仅保留 maomi-ai 依赖即可。

```powershell
Set-Location examples/ai-assistant
nsh check
nsh test .tests/App.test.tsx
nsh run
```

[仪表盘](../examples/ai-assistant/App.tsx)的左侧使用真实 Store 和 Plot。右侧的提示词由[本地事件源](../examples/ai-assistant/fixture.ts)按固定规则生成 SSE，支持添加趋势、撤销、验证。它没有语言模型。点击「添加趋势」后，执行器等待用户同意，修改草稿，再由任务中心计算 12 小时样本，最后用当前版本的验证回执结案。草稿修改仅在该示例的内存工作区生效。

## 把页面作为工具提供给 Agent

给每个账号和工作区创建共享运行时，在业务页面注册操作。工具实现闭包引用该页面的业务方法。下面的代码可在无界面测试中运行。

```ts
import { createAgentRuntime, objectSchema } from "maomi-ai"

const engine = createAgentRuntime()
let revision = 1
let query = ""
const page = engine.bindSurface({
  scope: "user42/team7", resource: "logs-5", surface: "ops-search",
  revision: () => revision,
  readContext: () => ({ revision, query }),
  tools: [{
    name: "fe_set_search_query",
    description: "修改当前页的检索草稿",
    effect: "draft",
    parameters: objectSchema({
      query: { type: "string", maxLength: 512 },
      expectedRevision: { type: "integer", minimum: 0 },
    }),
    execute(args, ctx) {
      if (ctx.revision !== revision) return { ok: false, revision }
      query = String(args.query)
      revision++
      return { ok: true, revision }
    },
  }],
})

const job = engine.invoke(page.id, "fe_set_search_query", { query: "timeout", expectedRevision: 1 })
const result = await job.done()
console.log(result.status, result.receipts[0]?.after)
```

- 支持 `read`、`draft` 和 `write`。write 强制调用 approve，草稿可加 confirm。业务服务仍须校验权限，提交时按版本原子比较，并以 ctx.operationId 做业务幂等。跨进程、不同浏览器标签页不能仅依赖进程内互斥。
- 参数和输出均为 JSON 对象，返回值必须有布尔 ok。schema 支持嵌套对象、数组、必填字段、枚举、数值边界及长度限制。只在 additionalProperties 显式为 true 时接受未知字段。仅把允许传给模型并存档的参数和结果交给运行时。
- `registerPlan` 注册应用定义的步骤，`runPlan` 顺序执行。步骤可有 next 分支，受 maxSteps 限制。完成策略通过 Surface.evidence 决定何种回执有效。示例见[无界面测试](../tests/ai/runtime.test.mjs)。
- handle.subscribe 订阅只读快照，返回释放函数。handle.cancel 停止等待和可取消的执行。组件卸载调用 view.dispose()，页面离开调用 page.dispose()，账号退出调用 engine.dispose()。作用域变化必须重新绑定，不能把原页面闭包转给其他账号。

## 接入现有服务

### MoAI BI

```ts
import { moaiBi } from "maomi-ai/protocols"

const profile = moaiBi({
  endpoint: gateway + "/api/ai/agent/ops-search",
  surface: "ops-search",
  teamId: 7,
  headers: async () => ({ Authorization: "Bearer " + await currentSessionToken() }),
})
const job = engine.start({ target: page.id, profile, threadId, prompt: "检查最近的超时" })
```

上面的配置展示请求入口。要完成检索，页面还要注册实际的 fe_run_search 并在 evidence 回调中允许该结果，或者允许合适的服务端聚合回执。只修改条件不能结案。BI 的场景名必须匹配绑定。每轮刷新 X-Bi-Ai-Page-Context，按 ASCII 转义后的 8 KiB 限制检查。完整上下文按配对轮次恢复，不能用展示文本重新拼出原生工具调用。若多个端点共享同一个本地分区，请为各端点分配不同的 archiveKey。

### MoAI 应用和通用 AG-UI

```ts
import { openMoaiSession } from "maomi-ai/protocols"

const session = await openMoaiSession({
  server: gateway, appId, entry: "access-point", token: currentSessionToken,
})
const task = engine.start({
  target: page.id, profile: session.profile, threadId: session.threadId, prompt: question,
})
```

内部站点使用 entry 为 internal，传入 decide 处理服务端 call_tool 审批。外部匿名访问点可传 externalUserId，凭据模式必须提供 token。访问点地址限定同源。session.history() 读取远端记录。MoAI 续轮仅发送新增工具结果，ui_show_* 不会调用页面执行器。已有端点可直接从 protocols 引用 moai 或 agUi。普通 AG-UI 用 onEvent 订阅消息快照、步骤和自定义事件，使用 state 提供初始状态，接收状态补丁。应用通过运行时 interrupt 回调回答中断，每项返回含 interruptId 的决定。

### 直连模型与网关

`openaiResponses`、`openaiChat`、`claude`、`gemini` 接收 model、system、endpoint、headers 和可选 transport。endpoint 传完整请求地址。模型直连使用客户端工具循环。OpenAI 两种接口的工具回传、Claude 的 content block、Gemini 的签名分别编码。客户端对话用自己的网关或临时凭据。共享厂商密钥只留在服务端。

```ts
import { openaiResponses } from "maomi-ai/protocols"

const profile = openaiResponses({
  endpoint: gateway + "/v1/responses", model: selectedModel,
  headers: async () => ({ Authorization: "Bearer " + await currentSessionToken() }),
})
const task = engine.start({ target: page.id, profile, threadId, prompt: question })
```

在 NSH 工程中为实际请求的域名配置网络能力。内置 transport 使用 HTTP POST 与 SSE。也可自行注入 `transport(body, headers, signal)` 返回 Response。示例的模拟 transport 不需要网络权限。

## 存储和恢复

`createAgentRuntime()` 默认使用内存。NSH 的 `createNshRuntime()` 使用宿主键值存储，适合小规模记录。生产场景应注入有明确容量、加密和保留策略的存储。另有 [Node SQLite](../examples/ai-assistant/sqlite-store.mjs) 和[浏览器 IndexedDB](../examples/ai-assistant/indexeddb-store.mjs) 的参考实现。两者均实现 Store，NSH 的 JS 环境不直接导入 node:sqlite。

- `history.threads(target)`、`history.page(target, threadId, before, limit)`、`history.draft(target, threadId, editor)` 的 target 是含 scope、surface 和 resource 的对象。多窗共享同一实例，草稿独立时提供不同 editor。
- `engine.observe(page.id, threadId, listener)` 可在重新挂载时接回仍在运行的任务。引擎默认缓存最近 24 条线程，每条最多 20 轮。客户端线程可用 `engine.fork(page.id, profile, threadId, taskId)` 从当前缓存中选定问题之前分叉。返回新 threadId。MoAI 服务端线程需要服务端分叉能力。
- 读取历史不会执行工具。写操作结果未知时，先用 `engine.history.unresolved(target)` 查看待核实记录，再用 `engine.reconcile(page.id, lookup)` 按原操作号向业务服务查询。lookup 返回 undefined 表示依然未知。只有明确的业务结果才能解除占用。已执行而未确认回传的记录保留 unconfirmed，应用核对服务端状态后再继续。
- 原生模型续轮依赖的私有块只保存在内存。当前不自动跨重启重放模型、恢复被打断的 HTTP 字节流或恢复任意本地流程。恢复档案不会自动恢复业务页面数据，业务工作区自行保存草稿。

## 输入框、附件与候选

使用 `ChatPanel` 时，`bindChatView` 管理每条线程的编辑器和草稿，切换分支不会把未发送的文件带到另一条线程。也可单独用 `createComposer(options)`，传给 `<ChatComposer controller={editor} ... />`，在 `onSubmit(text, extras)` 接收结果，发送成功后调用 `editor.reset()`，卸载时调用 `editor.dispose()`。

```tsx
import { bindChatView, multipartUpload } from "maomi-ui-chat/runtime"
import { ChatPanel } from "maomi-ui-chat"

const view = bindChatView(engine, {
  ...identity, target: page.id, profile, threadId,
  composer: {
    files: {
      maxFiles: 5, maxBytes: 8 * 1024 * 1024,
      accept: ["png", "jpg", "jpeg", "csv", "pdf"],
      upload: multipartUpload(gateway + "/files", async () => ({
        Authorization: "Bearer " + await currentSessionToken(),
      })),
      candidates: () => recentFiles(),
      thumbnail: file => previewCache.get(file.id),
    },
    items: [
      { kind: "command", id: "validate", label: "检查数据" },
      { kind: "skill", id: "diagnose", label: "异常诊断" },
    ],
    search: (q, signal) => q.trigger === "@" ? findMetrics(q.query, signal) : [],
    onTrigger: q => setSearchVisible(!!q),
    onSelect: item => {
      if (item.id === "validate" && item.kind === "command") {
        openValidationPanel()
        return false
      }
    },
  },
})
cleanup(() => view.dispose())

const panel = <ChatPanel view={view}
  placeholder="输入问题，/ 命令，@ 引用"
  aboveInput={<SelectedContext />}
  footerStart={<PermissionSelector />}
  footerEnd={<ModelSelector />}
/>
```

底部从左至右排列添加入口、`footerStart`、兼容原版的 `actions`、`footerEnd` 和发送按钮。自定义发送组件使用 `renderSubmit={({ label, disabled, press }) => <Button label={label} disabled={disabled} onPress={press} />}`。候选行可用 `renderSuggestion(item, active, choose)` 替换。

### 文件生命周期

1. 通过加号选文件或图片，也可粘贴宿主提供的 File，或调用 `view.composer().add(files)`。默认最多 8 个文件、每个 20 MiB。自定义选择器用 `files.pick(kind, limit)`。常用文件候选返回已上传的 `{ id, name, mime, size }`，点击后直接引用。
2. 静态 PNG / JPEG 会生成最长边 128 像素的缩略图。其他图片格式用宿主支持的原文件预览。上传回调 `upload(file, { thumbnail, signal, progress })` 接收原件与可选缩略图，进度取 0 至 100。移除附件中止上传，上传失败可单独重试。临时预览地址在移除或销毁时释放。
3. `multipartUpload` 通过 POST 的 file 字段上传原件，要求服务返回含字符串 id 的 JSON。真实网关负责校验内容、大小、访问权限和文件有效期。自定义上传回调可另存缩略图。示例用内存模拟上传，无外部请求。未发送的附件不跨应用重启恢复。
4. 仅当附件全部就绪时允许发送，正文可为空。归档保存文件引用和选中项，编辑与重试复用已有 ID。AG-UI、MoAI 和 BI 通过约定扩展 `forwardedProps.maomiInputs` 发送按 messageId 关联的 files 和 references，网关需识别此扩展。直接调用模型时需提供 `filePart(file, signal)`，按当前模型和文件类型解析成原生内容块。比如 OpenAI Responses 已上传的图片可返回 `{ type: "input_image", file_id: file.id }`。缺少解析器时请求在发送前失败，避免静默丢附件。

### 触发与选择

`/` 查命令和技能，`# Maomi AI 预览版接入指南

当前源码版本为 `0.1.0-preview.1`，以 NSH 0.11.1 和 Maomi UI 0.1.0-preview.5 验证。两个本地源码包可以独立于工作台使用。下面的例子对应实际导出。

| 入口 | 适用场景 |
| --- | --- |
| [maomi-ai](../src/ai/index.ts) | 无界面引擎、工具、流程、会话和回执。无 NSH 或 DOM 导入 |
| [maomi-ai/protocols](../src/ai/protocols.ts) | 通用 AG-UI、MoAI、BI，OpenAI Responses 和 Chat Completions、Claude Messages、Gemini GenerateContent |
| [maomi-ai/storage](../src/ai/storage.ts) | 内存、键值适配器、按工作区和资源隔离的记录分页与草稿 |
| [maomi-ui-chat/runtime](../src/ai-ui/runtime.ts) | 服务注册、NSH Storage、后台任务、审批、窗口 Signal 与会话绑定 |
| [maomi-ui-chat](../src/ai-ui/index.tsx) | 时间线、输入框、审批、工具、Markdown、会话列表、版本切换、来源和附件展示 |

## 运行示例

从仓库或预览包根目录执行。示例本身的依赖路径见 [nsh.json](../examples/ai-assistant/nsh.json)。只用执行引擎时，仅保留 maomi-ai 依赖即可。

```powershell
Set-Location examples/ai-assistant
nsh check
nsh test .tests/App.test.tsx
nsh run
```

[仪表盘](../examples/ai-assistant/App.tsx)的左侧使用真实 Store 和 Plot。右侧的提示词由[本地事件源](../examples/ai-assistant/fixture.ts)按固定规则生成 SSE，支持添加趋势、撤销、验证。它没有语言模型。点击「添加趋势」后，执行器等待用户同意，修改草稿，再由任务中心计算 12 小时样本，最后用当前版本的验证回执结案。草稿修改仅在该示例的内存工作区生效。

## 把页面作为工具提供给 Agent

给每个账号和工作区创建共享运行时，在业务页面注册操作。工具实现闭包引用该页面的业务方法。下面的代码可在无界面测试中运行。

```ts
import { createAgentRuntime, objectSchema } from "maomi-ai"

const engine = createAgentRuntime()
let revision = 1
let query = ""
const page = engine.bindSurface({
  scope: "user42/team7", resource: "logs-5", surface: "ops-search",
  revision: () => revision,
  readContext: () => ({ revision, query }),
  tools: [{
    name: "fe_set_search_query",
    description: "修改当前页的检索草稿",
    effect: "draft",
    parameters: objectSchema({
      query: { type: "string", maxLength: 512 },
      expectedRevision: { type: "integer", minimum: 0 },
    }),
    execute(args, ctx) {
      if (ctx.revision !== revision) return { ok: false, revision }
      query = String(args.query)
      revision++
      return { ok: true, revision }
    },
  }],
})

const job = engine.invoke(page.id, "fe_set_search_query", { query: "timeout", expectedRevision: 1 })
const result = await job.done()
console.log(result.status, result.receipts[0]?.after)
```

- 支持 `read`、`draft` 和 `write`。write 强制调用 approve，草稿可加 confirm。业务服务仍须校验权限，提交时按版本原子比较，并以 ctx.operationId 做业务幂等。跨进程、不同浏览器标签页不能仅依赖进程内互斥。
- 参数和输出均为 JSON 对象，返回值必须有布尔 ok。schema 支持嵌套对象、数组、必填字段、枚举、数值边界及长度限制。只在 additionalProperties 显式为 true 时接受未知字段。仅把允许传给模型并存档的参数和结果交给运行时。
- `registerPlan` 注册应用定义的步骤，`runPlan` 顺序执行。步骤可有 next 分支，受 maxSteps 限制。完成策略通过 Surface.evidence 决定何种回执有效。示例见[无界面测试](../tests/ai/runtime.test.mjs)。
- handle.subscribe 订阅只读快照，返回释放函数。handle.cancel 停止等待和可取消的执行。组件卸载调用 view.dispose()，页面离开调用 page.dispose()，账号退出调用 engine.dispose()。作用域变化必须重新绑定，不能把原页面闭包转给其他账号。

## 接入现有服务

### MoAI BI

```ts
import { moaiBi } from "maomi-ai/protocols"

const profile = moaiBi({
  endpoint: gateway + "/api/ai/agent/ops-search",
  surface: "ops-search",
  teamId: 7,
  headers: async () => ({ Authorization: "Bearer " + await currentSessionToken() }),
})
const job = engine.start({ target: page.id, profile, threadId, prompt: "检查最近的超时" })
```

上面的配置展示请求入口。要完成检索，页面还要注册实际的 fe_run_search 并在 evidence 回调中允许该结果，或者允许合适的服务端聚合回执。只修改条件不能结案。BI 的场景名必须匹配绑定。每轮刷新 X-Bi-Ai-Page-Context，按 ASCII 转义后的 8 KiB 限制检查。完整上下文按配对轮次恢复，不能用展示文本重新拼出原生工具调用。若多个端点共享同一个本地分区，请为各端点分配不同的 archiveKey。

### MoAI 应用和通用 AG-UI

```ts
import { openMoaiSession } from "maomi-ai/protocols"

const session = await openMoaiSession({
  server: gateway, appId, entry: "access-point", token: currentSessionToken,
})
const task = engine.start({
  target: page.id, profile: session.profile, threadId: session.threadId, prompt: question,
})
```

内部站点使用 entry 为 internal，传入 decide 处理服务端 call_tool 审批。外部匿名访问点可传 externalUserId，凭据模式必须提供 token。访问点地址限定同源。session.history() 读取远端记录。MoAI 续轮仅发送新增工具结果，ui_show_* 不会调用页面执行器。已有端点可直接从 protocols 引用 moai 或 agUi。普通 AG-UI 用 onEvent 订阅消息快照、步骤和自定义事件，使用 state 提供初始状态，接收状态补丁。应用通过运行时 interrupt 回调回答中断，每项返回含 interruptId 的决定。

### 直连模型与网关

`openaiResponses`、`openaiChat`、`claude`、`gemini` 接收 model、system、endpoint、headers 和可选 transport。endpoint 传完整请求地址。模型直连使用客户端工具循环。OpenAI 两种接口的工具回传、Claude 的 content block、Gemini 的签名分别编码。客户端对话用自己的网关或临时凭据。共享厂商密钥只留在服务端。

```ts
import { openaiResponses } from "maomi-ai/protocols"

const profile = openaiResponses({
  endpoint: gateway + "/v1/responses", model: selectedModel,
  headers: async () => ({ Authorization: "Bearer " + await currentSessionToken() }),
})
const task = engine.start({ target: page.id, profile, threadId, prompt: question })
```

在 NSH 工程中为实际请求的域名配置网络能力。内置 transport 使用 HTTP POST 与 SSE。也可自行注入 `transport(body, headers, signal)` 返回 Response。示例的模拟 transport 不需要网络权限。

## 存储和恢复

`createAgentRuntime()` 默认使用内存。NSH 的 `createNshRuntime()` 使用宿主键值存储，适合小规模记录。生产场景应注入有明确容量、加密和保留策略的存储。另有 [Node SQLite](../examples/ai-assistant/sqlite-store.mjs) 和[浏览器 IndexedDB](../examples/ai-assistant/indexeddb-store.mjs) 的参考实现。两者均实现 Store，NSH 的 JS 环境不直接导入 node:sqlite。

- `history.threads(target)`、`history.page(target, threadId, before, limit)`、`history.draft(target, threadId, editor)` 的 target 是含 scope、surface 和 resource 的对象。多窗共享同一实例，草稿独立时提供不同 editor。
- `engine.observe(page.id, threadId, listener)` 可在重新挂载时接回仍在运行的任务。引擎默认缓存最近 24 条线程，每条最多 20 轮。客户端线程可用 `engine.fork(page.id, profile, threadId, taskId)` 从当前缓存中选定问题之前分叉。返回新 threadId。MoAI 服务端线程需要服务端分叉能力。
- 读取历史不会执行工具。写操作结果未知时，先用 `engine.history.unresolved(target)` 查看待核实记录，再用 `engine.reconcile(page.id, lookup)` 按原操作号向业务服务查询。lookup 返回 undefined 表示依然未知。只有明确的业务结果才能解除占用。已执行而未确认回传的记录保留 unconfirmed，应用核对服务端状态后再继续。
- 原生模型续轮依赖的私有块只保存在内存。当前不自动跨重启重放模型、恢复被打断的 HTTP 字节流或恢复任意本地流程。恢复档案不会自动恢复业务页面数据，业务工作区自行保存草稿。

 只查技能，`@` 查引用。查询包含触发符、搜索词、UTF-16 起止位置。静态 items 和异步 search 合并去重，过期请求会取消。输入法组词期间暂停匹配。上下键移动，回车选择，Esc 关闭。onTrigger 关闭时接收 undefined。onSelect 返回 false 可由应用直接处理并移除触发片段，否则插入 token，默认形如 `$diagnose`。建议 token 使用无空格的稳定标识。文字中的标识只表达用户选择，不授予执行权限。直连模型收到标识文本，业务应用自行绑定技能实现与授权。示例的诊断技能在本地事件源中按所选引用生成额外说明。

## 过程、压缩与消息操作

`ChatPanel` 通过 `bindChatView` 订阅真实任务。执行前的说明、审批记录、思考阶段、工具与命令汇入「执行过程」。严格任务模式以 `fe_complete_task` 的 summary 作为最终正文。普通聊天保留流式正文。成功时折叠，失败步骤默认展开，手动切换优先。审批卡独立于过程，折叠不会绕过审批。

- `ThinkingDots` 在运行时依次点亮三个点。系统或主题要求减少动效时静态显示，等待确认和终态停止计时。收到 AG-UI 的 REASONING_START / END、OpenAI 的 reasoning 项、Claude 的 thinking 块或 Gemini 的 thought 标记后才显示思考阶段。没有阶段信号时显示「正在处理」。运行时仅记录阶段和耗时。若自行接入 AG-UI 的原始 onEvent 回调，避免记录敏感载荷。
- 工具声明可设 `command: "fe_validate_design()"` 展示公开命令。执行仍走工具注册、参数校验和权限检查，界面不会拼接原始参数或执行命令字符串。回答的复制按钮只提取正文 Markdown。宿主可传入 `copy` 返回 written、requested 或 failed。
- `view.retry(task)` 和编辑末条提问从选中问题之前分叉，向新线程发送问题。`view.branch(task)` 包含该回答，等待下一次输入。通过 `view.versions()` 和 `view.switchTo(id)` 切换，各分支分别保存草稿。写操作、服务端工具或尚未确认的回执不提供一键重试。编辑后新生成的本地修改需要重新审批。切换对话不会回滚业务页面。
- 底层 `await engine.branch(page.id, profile, threadId, task.id, "continue")` 返回新线程 ID，最后一项改为 `"revise"` 即排除选中轮。历史按父线程与截止位置读取，不复制回执。带 archiveKey 的客户端协议可从存储恢复分支列表与公开上下文。依赖私有块的协议仅在缓存仍可用时支持对应分叉。MoAI 服务端管理历史，内置面板隐藏客户端分叉、编辑和重试。

### 何时压缩

默认只截取最近 20 轮，不宣称生成了摘要。显式配置 `compactHistory` 后，多保留一轮作为触发条件。下次请求超出上限时，回调收到最早两轮的公开问题和回答，返回短摘要，占用一个历史位置。其余近期轮次保留原协议块。运行时按用户级上下文传递摘要，绝不把摘要当作工具执行凭据。

```ts
const engine = createNshRuntime({
  historyLimit: 12,
  compactHistory: (turns, signal) => gateway.summarize(turns, { signal }),
})
```

分隔线依次显示「正在压缩上下文」和「上下文已压缩 · 原消息保留」。摘要失败时回退到最近若干轮，停止任务则丢弃迟到结果。摘要仅保存在会话缓存，重启后从公开归档重新取最近窗口，不保证更早的摘要跨重启保留。服务端也可以发送 AG-UI CUSTOM 事件，name 为 `maomi.compaction`，value 为 `{ "status": "running" }`，随后用 done 或 failed 更新同一轮的状态。此扩展只传递通知。

## 验证与范围

预览包根目录可用 Node 26 执行 `node --test tests/ai/runtime.test.mjs`。完整源码仓库可执行 `./scripts/verify-ai.ps1 -Targets headless,windows,web -Rust`，验证独立消费项目、Release 构建和真实 Rust 任务。输出位于 `output/ai`。Rust 样例复用独立工程 examples/rust-interop，未包含在纯 TSX 预览包中。

验证使用本地 HTTP、协议样本、模拟 Agent、真实页面操作和存储。远端生产服务需要各自的鉴权和联调。当前模型适配器覆盖文本流、工具调用及宿主提供的文件内容块，未覆盖实时音视频。业务卡片、引用和审批规则均由应用受控接入。移动窄屏测试使用桌面窗口，不能代替真机验收。
