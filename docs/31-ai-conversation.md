# Maomi AI 应用运行时与前端执行引擎

> 首个可运行预览见[接入指南与支持范围](./ai-runtime.md)。本篇保留设计目标。当前采用一个聊天包和多个子入口，无界面引擎与 Maomi 视图可分开使用。

**架构提案 · 待评审**　第一项交付是可在无界面环境运行的 Agent SDK。业务应用可以注册页面能力、调用模型、执行任务、验证结果、保存与恢复现场。对话组件、全屏工作台和操作面板都消费同一份状态。本文中的 Maomi AI 包名和接口为设计稿，MoAI 与 MoAI BI 的现状另行标明。

## 1. 先定义什么叫做完了

以「在当前仪表盘增加错误率趋势图，验证数据后交给我」为例。用户可以从自然语言、工具栏按钮或自动化客户端发起。即使没有聊天窗口，系统也要能回答下面五个问题。

1. 操作哪个团队、哪张仪表盘、哪个版本，当前调用者可以做什么？
2. 谁负责选择下一步，谁实际执行这次调用，谁有权批准修改？
3. 改完后，页面的真实状态是什么，预览查询是否成功？
4. 用户在验证期间手工修改了图表，旧结果还能证明任务完成吗？
5. 已执行修改但回传失败，重开后怎样继续，怎样避免再次修改？

**把请求结束、工具执行成功、业务任务完成分开建模。** 一次请求成功可能只是要求前端去改图表。改图成功后还需要验证。当前版本验证通过可以交付草稿，发布到生产仍是另一个需要授权的动作。

### 两种前端能力

| 能力 | 调用入口 | 例子 |
| --- | --- | --- |
| 前端作为工具提供方 | 远端 Agent 从本轮公布的工具中选择，前端接收结构化参数后本地执行，返回结果 | 读取当前选区、变更筛选条件、预览图表、撤销刚刚的修改 |
| 前端作为执行引擎 | 应用在本地按明确步骤或模型返回的工具调用调度工作，持有状态、取消、回执、恢复和完成判定 | 读取仪表盘 → 修改草稿 → 验证 → 修复或等待用户 → 交付 |

同一个工具可供两条路径使用。前端还可直接调用预定义流程，完全不请求模型。第一轮验收就要证明关闭聊天面板、替换协议实现、移除模型三种情况下各自应保留的能力。

## 2. 从 MoAI 和 MoAI BI 提取接入规则

本次对照本机工作树，MoAI 的 HEAD 为 `ac87bc4f`，MoAI BI 为 `f7c2491`。下面记录检查到的行为，不代表所有线上版本。两边都用 AG-UI，**事件解码器可以共用，调用策略必须独立**。

| 维度 | MoAI 应用对话 | MoAI BI 场景任务 |
| --- | --- | --- |
| 入口 | 站内 `/api/agent/{appId}/chat`。嵌入端通过 access-point 发现地址和认证模式，先建会话 | `/api/ai/agent/{surface}`。后端按场景选择 IAgentSurfaceProvider，校验用户、团队和模型 |
| 线程和历史 | 服务端会话 ID 作为 threadId。首次只发新 user，续轮只发本轮新增的 tool 消息 | 通用接口由客户端维护线程和上下文，每次传选中的完整上下文，包括本任务调用与结果。资源级会话可另接持久化 |
| 页面上下文 | 使用应用模型、团队智能体、展示工具和审批等请求头 | 逐轮读取页面摘要，写入 `X-Bi-Ai-Page-Context`，按后端 8 KiB 限制控制编码后的长度。另传团队、模型与快速模式 |
| 前端工具 | 按本轮注册名路由，只上传 name、description、parameters。正常结束后按调用顺序执行 | `fe_` 名称空间加本轮注册表。任务模式每轮最多一个待执行客户端调用。服务端也能产生可用于验收的回执 |
| 服务端展示工具 | `X-Moai-Ui-Tools: 1` 启用 ui_show_document、ui_show_code、ui_show_chart。服务端已处理，前端只投影视图 | 页面工具可以真正修改设计工作区，写入和验证是两步 |
| 审批 | 服务端工具可在 SSE 打开期间等待 REST 决定。客户端工具不经过该闸门 | 页面工具受当前资源、版本和业务确认约束。例如删除待处理的导入占位项需要对应版本及面板授权 |
| 完成判定 | 普通对话等待 RUN_FINISHED，且无待执行的本地调用。最多 5 次客户端工具续轮 | 启用任务协议的场景要求 fe_complete_task。一般最多 12 轮，仪表盘设计最多 64 轮。无有效终态按未完成处理 |

对照入口均相对各自仓库根目录，便于在其他工作区复查。

- **MoAI**　`docs/protocol/agui.md` 第 2–8 节，`ui/src/api/agentChat.ts` 的 runAppChat、runAgentRound 和 runClientTools，`ui/src/pages/teams/apps/chat/uiTools.ts`。协议文档还记录了旧工具结果在多轮历史回放中变空的已知问题，需单列联调用例，禁止用补发整段历史掩盖。
- **MoAI BI**　`ui/src/api/aiAgentAgui.ts`、`ui/src/components/ai-agent/{runner,persistence}.ts`、`ui/src/ops/pages/dashboards/ai/{dashboardAiTools.ts,DashboardAiAgent.tsx}`，以及 `src/aiagent/MoAI.AiAgent.Core/Services/{BiAgentDispatcher,BiAgentClientTool,AiTaskProtocolChatClient}.cs`。后端保留客户端工具原始 schema，页面通过 read、commit、preview、undo 连接实际工作区。

### 同一个调用，下一次请求发什么

以新任务 U2、助手调用 A2(c7)、工具结果 R7 为例。H 是已配对且允许进入上下文的旧轮次。每次真正续轮都用新的 runId，保持同一线程。下表只画 messages。

| 时点 | MoAI | MoAI BI |
| --- | --- | --- |
| 用户发起 | `[U2]` | `[...H, U2]` |
| 收到 c7 的参数结束 | 暂存，不执行 | 暂存，不执行 |
| 正常结束，校验后执行 c7 | 保存回执和待回传结果 | 保存回执并读取新的页面版本 |
| 继续请求 | `[R7]` | `[...H, U2, A2(c7), R7]`，刷新页面摘要 |
| 最后只收到一段解释文字和 RUN_FINISHED | 无待办时结束普通对话 | 强制任务协议下标记 missing_task_result |

R7 以原 toolCallId 关联，content 为一次 JSON 序列化后的结果字符串。客户端持久化完整历史与发送给模型的上下文分别构建。工具 schema 逐轮保留，不能从上一次调用的实参反推声明。MoAI 已绑定的服务端线程不支持任意本地改写历史。切到旧分支前先确认服务端支持分叉，否则另建线程并显式迁移允许的上下文，或只读查看。

## 3. 分层与系统接入

遵循 [ADR-006](./adr/006-application-framework-layers.md)。扩展按需引用，核心库不依赖 TSX、DOM、NSH 视图、React、具体数据库或模型厂商 SDK。

```text
应用命令 / 自动化入口 / 对话面板
           ↓  start、invoke、approve、cancel、observe
    AgentRuntime  ───  TaskRunner  ───  任务状态、历史、回执与待回传记录
        │                 │
        │           前端执行引擎  ───  工具注册表、授权、调度、结果验证
        │                 │
        │           Surface 绑定  ───  页面 Store / 业务服务 / Rust 任务
        ↓
    接入策略  ───  协议适配器  ───  HTTP / SSE / 自定义传输
```

| 包内模块与入口 | 责任 |
| --- | --- |
| `maomi-ui-chat/ai（类型与契约）` | 数据类型、工具定义、纯事件归并、运行标识、错误、历史和回执接口。协议与引擎共同依赖 |
| `maomi-ui-chat/ai（引擎）` | 无界面 TaskRunner、本地工具执行、预定义流程、任务策略、授权与审批端口、写入和恢复。提供内存实现与可控时钟 |
| `maomi-ui-chat/protocols（通用协议）` | 请求、事件、终止原因、上下文续接及字节流。协议层没有页面写权限 |
| `maomi-ui-chat/protocols（MoAI）` | 组合 AG-UI 编解码与端点策略，隔离历史模式、请求头、工具命名、审批、完成和预算规则。BI 的场景清单和回执谓词留给业务注入 |
| `maomi-ui-chat/runtime` | 接入 Maomi 应用服务、窗口与页面作用域、任务中心、命令、诊断、原生存储、Rust 桥和 Signal。无聊天组件依赖 |
| `maomi-ui-chat` | 最后接入。订阅只读投影、派发用户意图、提供受控组件。可替换为应用自己的界面 |

### 谁驱动下一步

| 模式 | 决策者 | 客户端职责 |
| --- | --- | --- |
| 远端 Agent | MoAI 或其他 AG-UI 服务 | 只执行明确交给本端的调用，按接入策略回传。服务端工具、子智能体和流程事件只同步，不启动第二次模型推理 |
| 客户端 Agent | 本地 Runner 调用选定模型，每次按协议取下一步 | 汇集工具定义、执行并回传结果、管理上下文和预算。可接 OpenAI、Claude、Gemini 或应用网关 |
| 本地确定性流程 | 应用预先注册的步骤和条件 | 可直接 invoke 一个工具或运行有明确步骤的任务。无模型也能检查、执行、取消和恢复 |

每个任务只有一个调度者。BI 服务端负责生成下一步，BI 客户端负责跨请求的执行和验收。前端只允许执行注册过的动作，远端不能上传任意脚本或指定宿主函数地址。

### 接一个新系统需要实现什么

接入已有 AG-UI 服务时，优先复用编解码器，只提供端点、认证、接入策略和业务能力。只有新增协议才需要实现 ProtocolAdapter。应用也能直接提供已归一的事件流。

```ts
interface ProtocolAdapter {
  encode(input: RequestProjection): TransportRequest
  decode(stream: AsyncIterable<Uint8Array>, signal: AbortSignal): AsyncIterable<ProtocolEvent>
}

interface EndpointProfile {
  protocol: ProtocolAdapter
  project(state: RunSnapshot, context: SurfaceSnapshot): RequestProjection
  classify(call: ToolCall, offered: OfferedTools): "local" | "server" | "display" | "unknown"
  afterRun(run: ClosedRun): "dispatch" | "wait" | "evaluate" | "fail"
  approval: ApprovalPort
  limits: RunLimits
}

interface CompletionPolicy {
  evaluate(task: TaskSnapshot, receipts: readonly ToolReceipt[]): CompletionDecision
}
```

例如给现有 CRM 加「查询订单」只需绑定订单服务、上下文和工具。换成自有 AG-UI 网关时，通过 project 决定发送历史和字段，通过 afterRun 决定何时允许派发。业务方独立定义订单完成条件。凭据由传输层在请求前注入，不能进入这些快照。接入配置不能放宽应用的授权规则。

### 与现有 Maomi 机制的连接

- 在 [运行时公开入口](../src/framework/runtime.ts) 通过服务作用域装配工作区运行时。窗口和页面绑定具体 Surface 实例，聊天面板只持有订阅。账户切换撤销旧绑定，终止旧请求，不能把旧结果写进新账号。
- [CommandAction](../src/framework/runtime/commands.ts) 的 execute 返回是否成功。需要结构化结果的工具与按钮共同调用下层类型化业务方法，不能拿按钮返回的布尔值充当查询证据。只显式发布允许 AI 访问的能力。
- [TaskCenter](../src/framework/runtime/async-tasks.ts) 承载耗时查询和进度。引擎保留稳定操作号、持久记录、跨窗口互斥和重试策略。后台任务的本地数字 ID 不能用于跨进程恢复。草稿撤销可接 [UndoManager](../src/framework/runtime/undo.ts)，任意远端写入都需要独立的补偿能力。
- [Rust 桥](./rust-interop.md) 可承载原生计算与长任务。回传进度、取消确认和结构化结果，最终页面提交仍回到所属作用域并检查版本。[外部自动化协议](./30-agent-automation.md) 可复用相同业务工具，通过独立授权入口访问，不透传整个注册表。

## 4. 前端工具与执行引擎

### 4.1 页面公开什么

Surface 表示一个有生命周期的业务操作范围。例如「仪表盘设计」是场景名，「窗口 W1 内仪表盘 D7 的这一次挂载」是实例。单纯使用路由、当前活动窗口、工具名或聊天线程都不能唯一确定执行位置。

| 对象 | 关键字段或能力 |
| --- | --- |
| SurfaceBinding | 账号、工作区、场景名、资源 ID、实例 ID、绑定代次、当前 revision、可用状态。可提供 readContext、订阅和释放 |
| ToolDefinition | 稳定工具名、版本、描述、输入输出 schema、作用域、读写类型、资源锁、审批策略、截止时间。协议只发送允许公开的定义 |
| ToolContext | 固定的调用者、任务、目标绑定、预期版本、操作号、AbortSignal、进度回调和受限服务。模型参数不能覆盖身份与权限 |
| ToolReceipt | taskId、runId、callId、operationId、工具版本、结果来源、资源、前后版本、状态、结果摘要、业务证据和大结果引用 |
| CompletionPolicy | 允许哪些工具提供何种证据，证据适用的资源和版本，成功条件、需要用户参与的条件、失败处理 |

工具注册和可见性分开。应用、工作区、窗口和页面可分别注册，取当前任务允许的交集并检查命名冲突。保留引擎控制工具名称。每次发请求前冻结工具定义、目标实例与代次，收到调用时再次检查有效性。工具被撤销后不回退到同名全局工具。可更新页面上下文，但切换目标必须明确重新绑定。

### 4.2 应用如何接入

以下为拟议 TypeScript，示例只展示一个写工具。读取、验证和撤销由同一业务模块注册，输入输出 schema 由应用定义。工具实现可以在内存工作区、NSH Store 或测试替身上运行。

```ts
const applyDesign = defineTool({
  name: "fe_apply_design",
  version: 1,
  description: "将指定修改应用到当前仪表盘草稿",
  input: designPatchSchema,
  output: draftReceiptSchema,
  effect: "draft-write",
  lock: "resource",
  async execute(input, ctx) {
    const state = ctx.workspace.read()
    if (state.revision !== input.expectedRevision) return failure("stale_revision")
    const next = applyAllowedEdits(state, input.changes)
    // commit 自身仍要原子比较版本，不能只在上方读取时检查。
    const revision = await ctx.workspace.commit(next, {
      expectedRevision: state.revision,
      operationId: ctx.operationId,
      signal: ctx.signal,
    })
    return success({ revision, changed: next.changedIds })
  },
})

const engine = createAgentRuntime({ repository, authorization, approvals, scheduler })
const page = engine.bindSurface({
  scope, resourceId: dashboard.id, surface: "ops-dashboard-design",
  workspace: dashboard, readContext: () => dashboard.summary(),
  tools: [readDesign, applyDesign, validateDesign, undoDesign],
  completion: dashboardCompletion,
})

// 远端 Agent 可以发现该页面明确发布的工具。
const task = engine.start({
  target: page.id, profile: moaiBi({ transport, teamId }),
  prompt: "在仪表盘增加错误率趋势图并验证",
})
const result = await task.done()

// 也可由应用直接触发同一验证工具，不创建对话面板或请求模型。
const check = await engine.invoke(page.id, "fe_validate_design", {
  expectedRevision: dashboard.read().revision,
})
// 页面生命周期结束时调用 page.dispose()，将该绑定及未使用的授权作废。
```

另提供 `engine.runPlan(page.id, planId, input)` 执行应用预注册流程。进度订阅、取消、审批和恢复通过 taskId 统一操作。直接调用也经过同一授权、版本校验和回执管线，不能绕过审批。不要要求每个页面自行拼接 SSE、维护工具循环或识别模型厂商。

### 4.3 一次调用怎么执行

1. **收集**　按 runId 和 toolCallId 归并工具名和参数碎片。只在声明为无参的 schema 下将 null 兼容为 {}。顺序错误、缺 END、参数超限、重复 ID 但内容不一致均标为协议错误。
2. **归属**　先检查接入策略和本轮公布清单。服务端工具只记录事件及其结果，展示工具生成只读内容块。未知调用不在本地执行。BI 的 fe_ 前缀是路由约定，不能授予权限。
3. **允许派发**　MoAI 和 BI 等到参数完整且该 Run 正常结束，遇到 RUN_ERROR、取消、无结束帧均丢弃未派发调用。原生 AG-UI interrupt 先处理待决项。直连模型使用各自的结束原因和工具就绪条件，禁止从流式文字提取命令执行。
4. **检查**　输入 schema → 账号和团队 → 绑定代次 → 资源权限 → 版本前置条件 → 业务审批。等待审批期间释放执行槽，决定返回后重新检查目标、参数、有效期与权限。
5. **调度**　读取可按策略限并发，写入按账号、工作区、资源串行，跨窗口也要互斥。持锁后再次核验版本。UI 线程只做快照和受控提交，耗时工作交给异步服务或 Rust。使用整个任务的截止时间约束子步骤，分别控制连接空闲、工具超时与等待用户。
6. **归档**　副作用开始前先落操作号和执行意图。结束后校验输出，将回执、状态变化和待回传结果原子保存。大结果保留引用，仅向模型提供必要摘要。工具失败用结构化错误返回，可说明允许修复的字段和当前版本。
7. **回传**　根据协议将回执转换为 tool 消息、function_call_output、tool_result 或 functionResponse。网络重试只处理待回传记录。服务端没有幂等确认或查询能力时，将受理状态标为未知，不自动重复请求。
8. **验收**　先判定任务是否满足约定，再决定继续、要求用户补充、完成或失败。达到次数、耗时、用量预算或同一无效动作重复出现时收敛为 incomplete，保留最后一次有效进展。

### 4.4 本地流程与模型调度共用执行器

首版流程只支持应用定义的有名步骤、类型化参数、条件转移、有限重试、等待用户和显式结束。记录 planId、planVersion、当前步骤、输入引用、已完成回执与恢复条件。运行中的任务固定流程版本。旧版本不可用时停止并要求迁移。运行时不解释远端下发的 JS 或任意表达式。

| 步骤 | 成功时 | 失败或中断时 |
| --- | --- | --- |
| read | 取当前草稿和版本 v17 | 资源不可用时等待重新绑定 |
| apply | 预期 v17，提交草稿得到 v18，记录操作号 O1 | 冲突时重新读取，不能覆盖用户修改。提交结果不明先核对 O1 |
| validate | 指定 v18，检查实际预览和未解决的导入问题 | 仅修复失败项，最多两次为本例策略。需要用户选择时暂停 |
| finish | 校验当前仍是 v18，再返回可交付草稿 | 已变 v19 则废弃旧验证，回到读取或等待用户 |

工作区自己保证版本单调或提供等效的不透明版本标识。手工编辑、撤销、切换查询范围也应使依赖旧状态的回执失效。若业务数据源可变，回执还可绑定查询指纹、时间范围、数据快照或过期时间。只读结果不自动证明写入成功。

### 4.5 完成策略和证据

普通问答可以在协议正常结束且无待办时完成。要求显式验收的 BI 场景提供 `fe_complete_task` 控制工具，参数包括 status、kind、summary 和 evidenceCallIds。执行器查自己的回执记录，不采信模型提交的成功标志。该控制工具只能请求结案，不能直接写任务终态。

- 仪表盘设计要求本任务、同一资源、当前版本的 `fe_validate_design` 成功，明确可交付且没有未解决事项。一次成功的 `fe_apply_design` 仅证明已修改。
- 日志总量分析应使用允许的服务端聚合结果。抽样明细的行数不能证明总量。图表分析需要真实的图表运行回执。
- 纯概念解释允许显式 answer 完成，条件是没有修改页面、无需证据。缺少必要输入则返回 needs_input，保留恢复位置。
- 证据过期或工具名被错当调用 ID 时，返回可用回执 ID 和缺少的验证类型。完成被接受后拒绝新增工具调用。BI 本地保存最终摘要后停止续轮。

### 4.6 审批、生命周期和恢复

| 路径 | 状态与决定如何返回 |
| --- | --- |
| 原生 AG-UI 中断 | 保存全部 interrupt，按服务端版本要求在同线程新 Run 的 resume 中回答 |
| MoAI 服务端审批 | 原流保持打开，应用按接口授权调用 `POST /api/app/session/{sessionId}/tool-approval`，提交 toolName 与 approved。missing 不算批准，等待权威状态。仅支持按工具名对应时，不同时批准多个无法区分的同名请求 |
| 前端审批 | 独立审批端口，决定绑定账号、资源、操作、参数版本和有效期。页面写操作不继承服务端 auto 设置。没有可用审批界面时挂起或明确拒绝 |
| 页面隐藏或销毁 | 隐藏时应用级任务可继续，要求可见页面的动作暂停。销毁后取消页面绑定工具，后台仅保留无需页面的工作。重新挂载需校验资源和版本，禁止静默转移到当前活动窗口 |
| 重启与断流 | 投影回放不执行工具。未派发项按策略重新授权，已派发无回执项先核对，已有回执项只处理回传。迟到回执可更新原操作账目，不得覆盖新任务或已切换的页面 |

每次运行分别记录三组标识。远端调用以 endpoint、threadId、runId、callId 定位。本地任务以 taskId、步骤和尝试号定位。需要防重的业务动作使用持久 operationId。同一个动作重试沿用操作号，不能因新 runId 自动获得再次执行的资格。

## 5. 任务、会话与事件模型

| 实体 | 身份与语义 |
| --- | --- |
| Task | 一次可验收的业务目标，拥有 taskId、目标资源、接入策略和预算。可独立于 Conversation 存在，包含零到多个模型 Run 和工具调用 |
| Conversation | 本地会话 ID、参与者、标题、选中的分支头、远端线程绑定。一个工作区可有多个同时活跃的会话 |
| Turn | 一次用户意图和关联的任务引用，记住上一个被选中的回答版本。编辑问题从父节点长出新分支 |
| AnswerVersion | 同一问题的一个回答版本，包含有序的消息和运行引用。重新生成创建兄弟版本，恢复旧版时连同当时的后续路径一起切回 |
| Run | 一次协议调用，有本地 runId、远端 ID、协议版本、请求上下文引用、终止原因、用量。工具回传或审批续跑可在同一回答中追加新 Run |
| Message / Part | 消息有稳定 ID、作者和有序内容块。Part 有稳定 ID、类型、版本、状态和载荷。可先有工具后有文本，也可全程没有文本 |
| ToolCall / Decision | 调用 ID、执行方、参数版本、结果引用、操作号、审批人与决定。工具块引用这份记录，可独立于网络请求存活 |
| ProviderState | 仅适配器可读的远端上下文、签名、原生 item 或不透明引用。按账号、端点、模型和分支隔离，不进入展示层 |

**示例**　同一个回答版本先后显示「正在查询」「查到 3 笔」「等待确认」「已建立工单 W-204」。直连模式可能经历三次模型调用，两次之间分别回传查单和建单结果。AG-UI 模式可能由服务端完成查询，第一次运行因审批结束，第二次携带决定继续。用户只看到一轮。回答是否完成由运行时根据待办和终止原因判断。

### 归并规则

```ts
type EventBody =
  | { kind: "part.append", messageId: string, partId: string, text: string }
  | { kind: "part.replace", messageId: string, part: ChatPart }
  | { kind: "tool.args", callId: string, fragment: string }
  | { kind: "tool.ready", callId: string, input: JsonValue }
  | { kind: "decision.request", requests: DecisionRequest[] }
  | { kind: "state.patch", operations: JsonPatch[] }
  | { kind: "run.end", reason: EndReason }
// 节选。另有开始、封块、快照、工具结果、用量、错误等事件。
type ChatEvent = {
  taskId: string
  conversationId?: string
  answerId?: string
  runId?: string
  attemptId: string
  seq: number           // 本地写入者分配，按任务递增，档案另存会话顺序
  sourceEventId?: string
  cursor?: string
  body: EventBody
}
```

- 适配器保存远端 ID 到本地消息、块和调用的映射。只有索引时在当前 Run 内分配临时键，补齐远端 ID 不改变行键。不同候选分开处理，首版默认请求一个。
- 串行处理同一任务的事件。先校验运行归属与请求代次，再按协议承诺的唯一事件标识去重，最后编号。重复的「哈」是合法文本。SSE 的继承 ID、内容相同或本地序号不能证明远端重复。无可靠游标时禁止盲拼重连数据。
- `reduce(previous, event)` 产生新状态与待办。只有在线执行路径消费待办，历史重放只计算状态。先持久化决定和待办，再派发有副作用的请求。服务端回执另记事件。
- 文本增量追加，最终完整值按块替换。用量按适配器声明的累计值或增量更新。工具参数碎片仅缓冲，等协议确认可执行、完整解析和校验通过后才生成待办。工具执行完成与参数接收完成是两个事件。

### 运行、停止和重试

| 场景 | 状态与界面动作 |
| --- | --- |
| 发送 | 本地先写用户消息与回答占位，生成客户端请求 ID。同一会话默认只允许一轮活动，其他会话可并发。防双击和跨窗口竞争 |
| 等首包 / 输出中 | `connecting → streaming`，区分排队、等首字、生成和工具执行。收到心跳只刷新连接活性 |
| 需要输入 | 当前 Run 可已结束，回答处于 `waitingForTool` 或 `waitingForUser`。列出所有未决项，批准、拒绝、超时、撤销都要有明确结果 |
| 正常结束 / 长度受限 / 被过滤 | 分别标为 `completed / incomplete / blocked`。长度受限可显式「继续写」，生成新请求，原文保留。被过滤给出可展示的原因 |
| 主动停止 | 立即封住本地代次、刷出已收正文、取消读取，按能力请求远端取消。保留部分回答并标「已停止」。已派发工具单独核实，不能暗示已撤销 |
| 无终态断流 / 进程恢复 | 标为 `interrupted`。有匹配的服务端游标再续读，否则保留部分回答并提供重新生成。迟到包不得写进新版本 |
| 请求明确失败 | 按认证、限流、网络、协议、工具、存储分类。仅在确认未受理或有服务端幂等保证时有限退避重试，遵循 Retry-After。其余由用户决定 |
| 写操作回执未知 | 工具进入 `outcomeUnknown`，优先按操作号查询。查证前禁用重做、自动重放和会触发同一写操作的重生成。重开应用先核对待办 |

**三个不同的「继续」**　断流续读使用原 Run 和可验证游标。审批后续跑沿用原回答、新建 Run。继续写是带着已展示内容发起新生成。界面按能力分别命名，不能只给一个「重试」按钮。

## 6. 协议支持范围

需要模型的任务选择 **Agent 服务** 或 **模型服务**。AG-UI 是前者，模型可能已经藏在服务端。此时客户端不再启动第二套模型工具循环。直连模式由应用或其网关持有工具循环。两条路径都能接自定义 transport，业务后端也能直接提供规范化事件。

| 适配器及依据 | 请求与流式归并 | 续接、终止与特殊情况 |
| --- | --- | --- |
| [AG-UI 1.0](https://docs.ag-ui.com/spec/1.0) · [事件](https://docs.ag-ui.com/concepts/events) | HTTP POST + SSE，按约定版本构建 RunAgentInput。映射线程、运行、步骤、文本开始/增量/结束、工具参数与结果、消息快照、State 和 Activity 的快照与补丁 | 区分 RUN_ERROR、正常 RUN_FINISHED 和中断结果。中断保存全部请求，收齐后同线程新 runId，带 resume 回答各 interrupt。CUSTOM/RAW 仅交给已注册处理器。对旧版端点单独声明能力 |
| [OpenAI Responses](https://developers.openai.com/api/reference/resources/responses/streaming-events) · [工具](https://developers.openai.com/api/docs/guides/function-calling) | `/v1/responses`，按 output_index、item_id、content_index 归并 output_text、注解、拒答与函数参数。区分 item ID 和 call_id | 用 call_id 回传 function_call_output。根据存储策略用 previous_response_id 加新输入，或回传所需原生 items。completed 仍可能有工具待办。分别处理 incomplete、failed、error |
| [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events/) | `/v1/chat/completions`，按 choice.index 和 tool_calls.index 汇总 delta。兼容网关差异独立配置 | 保留 assistant 的调用和对应 tool_call_id 的 tool 消息。处理 finish_reason、空 choices 的用量块、[DONE]，不能把最后的统计当正文 |
| [Claude Messages](https://platform.claude.com/docs/en/build-with-claude/streaming) · [工具回传](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) | `/v1/messages`，独立 system，按 index 聚合 content_block 及 input_json_delta，处理 ping、中途 error、message_delta 和 message_stop | 按 stop_reason 决定下一步。保留 assistant 需要回传的原生块，紧接的 user 消息先放与 tool_use_id 对应的全部 tool_result。服务端工具只跟踪 |
| [Gemini GenerateContent](https://ai.google.dev/api/generate-content) · [函数调用](https://ai.google.dev/gemini-api/docs/function-calling) · [签名](https://ai.google.dev/gemini-api/docs/thought-signatures) | `models/{model}:streamGenerateContent?alt=sse`，构建 contents 和 systemInstruction，按 candidate 和有序 parts 处理文本、文件、functionCall、引用及 usageMetadata | functionResponse 与调用关联，原样保留需要回传的 parts 和 thoughtSignature。检查 promptFeedback、无候选、finishReason 和安全拦截。仅签名的块不产生空白行 |

**字节流**　优先验证 NSH `fetch`、`Response.body`、流式 UTF-8 解码和 AbortSignal。按 [SSE 规范](https://html.spec.whatwg.org/multipage/server-sent-events.html)处理跨包字符、CR/LF、注释、多行 data 和空行分隔，事件完整后再解析 JSON。普通 JSON、非 2xx 和流内错误分别处理。连接、空闲、工具与等待用户用不同超时。限制单帧、参数和待处理队列大小，超限暂停读取或明确失败，不静默丢事件。

**AG-UI 同步**　远端消息快照按线程与当前请求边界替换服务端拥有的记录，本地未确认的发送项单独保留，收到映射后合并。State 与各 Activity 分开存，JSON Patch 按序在副本上原子应用。缺基线、已知序号缺口或路径非法时停用相关操作并重新请求快照。端点不支持时提示重新加载。服务端工具事件只更新展示。只有明确注册并授权的客户端工具才由本地执行和回传。

**能力协商**　每个端点配置协议版本、输入模态、工具执行方、结构化输出、引用、远端取消、续读、审批与结果查询。发送前禁用不支持的入口并说明原因。对只提供同步返回的端点，把完整结果转换为相同的块和结束事件。首版目标是表中可测试的子集，不宣称兼容所有版本、实时语音、Gemini Live、Interactions 或所有标为 OpenAI 兼容的网关。

**上下文构建**　从选中分支取系统指令、用户授权的上下文、必要原生续接数据、完整工具调用及结果、近期轮次和当前输入。按模型预算预留输出，按完整轮次裁剪，可用带来源范围的摘要替换更早历史。单轮超限提示缩减附件或范围。切模型前检查模态和未决工具，必要时从可见历史新开分支并说明丢失哪些能力。远端线程和签名不可直接跨模型复用。

## 7. 历史、缓存和持久化

| 数据 | 所有者与读写策略 | 清理和恢复 |
| --- | --- | --- |
| 会话、分支、消息、块、引用、用量 | HistoryRepository。会话按更新时间加 ID 游标分页，消息按分支路径和稳定顺序取前页。索引支持按消息 ID 定位 | 正式记录按保留策略删除。清理缓存后仍可重建。搜索先支持标题和正文，结果跳回对应分支 |
| 运行检查点、事件尾部、操作记录 | 同一事务提交内容、最后已应用序号、远端游标和待办。连续正文按约 250 ms 或 16 KiB 合并写，工具派发前、审批、终态立即提交 | 快照成功后压缩已应用的正文事件。恢复只重放快照之后的事件。强退可能损失未提交的尾文，绝不将部分回答标成完成 |
| 草稿、阅读位置、当前分支 | 草稿按账号、工作区、会话、分支和编辑实例隔离，防抖写并在切换时刷新。位置按窗口保存 | 轻量偏好可用 [StateStorage](../src/framework/foundation/platform-context.ts)。附件只存可重新打开的引用，过期后提示重新选择 |
| 热页、解析结果、测量值、缩略图 | 内存按字节预算 LRU 淘汰。缓存键含账号、块 ID、修订、渲染器版本，布局额外包含宽度、字号与主题 | 活跃页和未提交数据不能淘汰。变更宽度只清几何缓存，登出清理对应空间 |
| 大附件与产物 | 内容存对象仓库，历史仅保存引用、类型、大小、权限和版本。短期下载地址用时再取 | 检查引用计数及保留期，再回收无引用对象。删除分支不得破坏其他版本 |
| 模型端上下文缓存 | 由 provider 单独管理引用、有效期和命中用量 | 失效后从合法历史重建。默认不缓存问题对应的完整回答，尤其不能命中旧工具结果后直接执行 |

**执行仓库**　提供 `loadTask`、`commit(expectedRevision, changes)`、`claimOperation`、`readReceipt` 和 `listPendingOperations`。按账号、工作区和任务分区。一个事务提交任务检查点、回执及待回传记录。版本冲突时重新读取并复核，不能覆盖新状态。记录 schema 版本和迁移结果。纯本地任务无需创建会话。

**可选会话仓库**　提供 `listConversations`、`loadBefore`、`loadAround`、`saveDraft` 和 `deleteConversation`。按任务 ID 和事件序号幂等生成会话投影，缺页可重建。需要云同步时指定服务端为权威，客户端只保留本地待提交项与已确认投影。删除会话先标记并阻止迟到事件复活，远端删除失败单独提示。未核实的业务操作仍由执行仓库负责追踪。

**故障降级**　磁盘满或配额不足时明确显示「仅本次会话可见」，允许复制未保存内容。无法可靠保存操作号时禁止派发写操作。不要把整段历史序列化到一个偏好键中。

## 8. 工具执行与隐私

- 工具注册项声明名称、版本、输入输出 schema、执行方、读写性质、权限、超时、是否支持取消及按操作号查询。只读任务可限并发，相关写操作串行。每项任务设工具次数、耗时和用量上限。
- 有副作用的请求需要应用授权，确认卡绑定操作者、目标、参数版本和过期时间。参数改变必须重新确认。两个窗口批准同一操作时按版本原子领取一次。写入方也要校验权限与幂等键。没有后端支持就不能承诺恰好执行一次。参见 [OWASP 工具权限建议](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)。
- 共享密钥由应用网关保管，客户端通过注入的凭据服务访问。遵循 [OpenAI 密钥使用建议](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)。历史、反馈和日志默认不记录请求头、明文密钥、原始数据包或隐藏推理。续接所必需的不透明数据隔离保护，无法安全保存时明确限制跨重启续跑。
- 诊断默认只记录匿名关联 ID、首字延迟、渲染批次、写入延迟、工具耗时、终止原因和用量。正文采集单独授权。调试、导出与搜索均需遵守工作区权限。

## 9. 交付顺序和验收

前四阶段不依赖聊天组件。优先验证同一组业务方法能否被不同入口复用，每个阶段都要有独立可运行的消费示例。

| 阶段 | 交付物 | 退出条件 |
| --- | --- | --- |
| P0　无界面执行引擎 | 类型和事件、Surface 注册、内存仓库、授权与审批端口、单工具和本地流程、任务完成策略 | 测试进程不加载 NSH 或网络，完成 read → apply → validate → finish。注入手工修改、重复调用、撤销、取消与过期回执，验证不会虚报完成 |
| P1　两种 AG-UI 接入 | 可控 HTTP/SSE 服务、标准 AG-UI、MoAI 和 BI 策略，事件与逐次 POST 样本 | 比较每轮请求体和执行次数。覆盖增量与完整上下文、并行调用交错、单调用限制、三种审批、断流、参数错误和轮数耗尽。再分别接真实测试端点核对 |
| P2　模型直连与客户端调度 | OpenAI Responses、Chat Completions、Claude Messages、Gemini GenerateContent | 同一前端工具在四个入口完成工具请求、结果回传、第二轮回答。核对原生签名、参数、终止和错误。每个入口分别记录回放验证与真实联调结果 |
| P3　系统整合与恢复 | Maomi 服务作用域、工作区 Store、Rust 任务示例、原生和 Web 持久层、诊断、独立消费包 | Windows 和 Web 使用真实应用命令、页面工具、跨窗口操作、存储和网络。强退恢复不重复修改。页面销毁不能让同名工具接管旧调用。验证账号切换与包依赖边界 |
| P4　对话组件 | [受控组件、只读历史、侧栏和独立页面](./ai-conversation-ui.md) | 组件卸载不破坏任务。已有应用能只接入视图，加载历史不创建网络客户端。滚动、选区、键盘和输入法通过交互测试 |
| P5　视觉和发布 | 专业工作台视觉、响应式布局、主题、动效、无障碍、移动端适配、示例与文档 | 用真实的长答案、工具链、审批和失败状态验收，核对不同密度、暗色、高对比、窄屏和实际设备，列出未验证能力 |

### 必测故障与回放

| 输入或故障 | 必须观察到的结果 |
| --- | --- |
| CALL_END 后断流、RUN_ERROR 或主动停止 | 两种参考接入的本地执行次数都是 0 |
| 同一 Run 正常结束事件重复，随后工具结果回传断线 | 本地动作最多一次，记录待回传或受理未知。重开不会重新提交动作 |
| 参数分片含半个中文字符、空对象、无参 null、带必填项的 null | 切包不改变事件。只允许无参声明兼容 null，错误参数不进执行器 |
| 服务端工具、ui_show_chart、客户端调用穿插 | 只有本地声明且获准的工具进入执行器，图表只投影一次，服务端结果不回灌成第二次调用 |
| 同一资源在两窗口并发修改，或审批后用户改选了对象 | 版本冲突可见。不能覆盖新稿，也不能把原授权挪给另一对象 |
| 验证通过后手工修改、使用上一任务回执、用抽样结果冒充聚合值 | 完成申请被拒，说明重新验证所需的证据 |
| 仪表盘预览成功但仍有未处理导入项 | 工具可显示执行成功，任务仍待处理 |
| 发送工具结果后服务端没有返回最终回答 | 保留回执与部分输出。区分传输失败、任务未完成和结果待核实 |

- **协议测试**　中文和 emoji 在每个字节处分包，混合换行、多行 data、重复 ID、无 ID 重复文字、工具并行交错、最终全文重复、未知事件、缺少结束帧、空候选、流内错误。不同切包方式的最终状态必须相同。
- **持久化测试**　在提交决定前后、发出工具后、回执入库前分别强退。重开只恢复待办或核对结果。注入配额耗尽、历史迁移失败和旧窗口迟到事件。删除、清缓存和换账号互不泄漏。

### 已有测试依据

本次在参考项目工作树上运行了以下定向 Vitest 测试，作为接入规则依据。测试覆盖的是原项目，Maomi 新运行时还需要自己的契约测试和真实端点验证。

- MoAI 的 `ui/src/api/__tests__/agentChat.test.ts` 通过 12 项。
- MoAI BI 的 `ui/src/components/ai-agent/__tests__/{runner.protocol,analytics.protocol,persistence}.test.ts` 与 `ui/src/ops/pages/dashboards/ai/__tests__/dashboardAiTools.test.ts` 合计通过 76 项。

**第一项工程任务**　实现一个不依赖 UI 包的仪表盘内存工作区。让应用命令与模拟 Agent 复用相同的工具和验收器，记录输入的版本、变更次数、回执和完成原因。先证明「改过、验过、仍是这一版」，再把工作区替换成真实业务 Store。
