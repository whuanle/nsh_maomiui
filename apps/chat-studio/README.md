# Maomi Chat

[Issue #2](https://github.com/whuanle/nsh_maomiui/issues/2) 的独立桌面应用。中间是对话和输入区，左边可搜索和切换会话，右边可核对监控指标、图表及附件。[Gallery 里的仪表盘示例](../../examples/ai-assistant)仍可单独运行。

## 立即体验

在仓库根目录运行以下命令。开发环境使用 NSH 0.11.1 和 Node 26。

| 目标 | 命令 |
| --- | --- |
| 离线演示，或从界面添加远程 AI | `nsh run apps/chat-studio` |
| 在 Mac 上启用 Apple Intelligence | `node apps/chat-studio/start.mjs --device` |
| 创建带本机模型桥接程序的 Mac 应用 | `node apps/chat-studio/start.mjs --device --package` |

设备模式需要可用的 Apple Intelligence。构建时还需要 Swift 和 macOS SDK。运行 `swift -e 'import FoundationModels; print(SystemLanguageModel.default.availability)'` 检查，预期返回 `available`。打包后直接打开 `output/chat-studio/Maomi Chat.app`，应用自带 Swift 桥接程序，无需启动服务器。该包使用本地临时签名，未经公证。

应用启动时默认离线。点击「启用本机模型」或「模型连接 → 添加远程 AI」，确认输入框右下角显示所选模型后再发送。每个连接拥有独立会话，切换会回到该连接最近创建的会话。关闭应用后，历史、文件内容、密钥和草稿均不保留。

1. **自由对话**　点击「新对话」，在「对话」模式发“记住这个项目叫青松”，再问“刚才的项目叫什么？”。可继续要求生成一段带 Markdown 和代码的说明。发送后，按钮立即切换为停止，生成期间可起草下一条消息。
2. **查询与追问**　点击输入区左下方的「对话」切到「Agent」，或直接点击首页「检查异常指标」。问“哪些指标异常？”，再追问“最近七天呢？”。原始样本的峰值分别为 14 时的 2.70% 与 12 月 28 日的 1.61%。点击回答下方的来源核对数字。
3. **工具执行**　点击「添加七天趋势图」。审批前核对范围、资源和版本。允许后检查右侧是否出现七天曲线、版本是否从 v1 变为 v2。点击「撤销上次修改」并允许，曲线应消失，版本变为 v3。可在新会话中尝试拒绝或停止，版本应保持不变。
4. **长输出与窗口**　新建对话，点击「生成监控周报」。生成时向上滚动，使用「回到最新」恢复跟随。用右上角按钮切换明暗外观、打开工作区和悬浮窗。悬浮窗收起后仍可生成，重新展开可继续操作。
5. **编辑和版本**　输入 `/` 查看命令、`$` 查看技能、`@` 引用时间范围和指标。方向键选中，回车插入，Esc 关闭。候选选择会启用 Agent。编辑末条提问、重试只读请求或从已有回答新建分支后，用上方箭头切换版本。快捷键 ⌘/Ctrl+N 新建，⌘/Ctrl+K 搜索。

### 工具和数据边界

- 「对话」只生成文字。「Agent」在 Apple 模式下专用于 API 监控样本。模型通过受约束的结构化输出选择动作和时间范围，运行时按 schema 验证，只能读取指标、添加或替换错误率图、撤销上次修改。工具读数和图表共用 [dashboard.ts](dashboard.ts) 中的样本。
- 每个会话具有独立的草稿、任务、附件和审批。当前应用的所有会话共用一份本地仪表盘。批准一项修改后，另一会话针对旧版本的审批会失效。切换会话和点击停止不会撤销已经执行的操作。包含修改回执的消息不提供一键重试。
- 「＋」可选请求样本或最多 3 个文本文件，每个不超过 32 KiB。支持 txt、md、csv、json、ts、js、py、log。设备模式把本轮附件作为文本传入纯对话，问题和附件合计上限为 1,800 个 UTF-16 单元，监控问题上限为 1,200。离线只演示读取文件和固定回复。网关会收到文件正文。
- 新版保留最近的对话上下文。超出四轮后，下一轮把较早的问题和回答截取为短摘录。页面仍保留原记录。模型选择、数字校验和压缩都可能遗漏语义，核对业务结果请以页面和回执为准。

## 连接兼容网关

### 在应用里添加远程 AI

1. 打开左下角「模型连接」，选择「添加远程 AI」。已有连接可以直接选择，或点击右侧「编辑」。在窄窗中也可从输入框进入模型列表，点击右上角的设置图标管理连接。
2. 填写连接名称和服务地址。支持兼容 OpenAI Chat Completions 的服务。填主机和端口时自动追加 `/v1`，也可以填 `/v1` 结尾的 Base URL、带代理前缀的 Base URL 或完整的 `/chat/completions` 地址。界面会预览最终的 POST 地址。
3. 需要认证时填写 API Key，无需写 Bearer。点「获取模型」读取同一 Base URL 下的 `/models`，点击条目选中。列表较长时可以搜索。没有列表接口也可以手填模型 ID。
4. 点「测试连接」。客户端用当前模型单独发送「请只回复 OK。」，检查是否收到流式文字与结束事件，显示首字耗时。这次请求不包含历史、附件或工具，可能产生推理费用。也可以跳过测试直接「保存并使用」。
5. 新会话默认为「对话」。支持函数调用的模型可切到「Agent」，或点「检查异常指标」测试读取工具与结果回传。检查回答下方的超标样本，点击「添加七天趋势图」后批准修改，再试撤销。每轮仅接受一个工具调用。

**LM Studio**　确认服务已启动且允许局域网访问，参见[局域网服务设置](https://lmstudio.ai/docs/developer/core/server/serve-on-network)。在客户端填写服务端显示的地址和端口。首次连接时按系统提示允许本地网络，Mac 可在「系统设置 → 隐私与安全性 → 本地网络」中检查 Maomi Chat 的[访问权限](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy)。授权后回到应用重试即可。

### 思考深度和视觉输入

在「模型连接 → 编辑」中保存新会话的默认值。对话中可以单独调整当前会话。所有快捷菜单都在输入框上方显示，不改变对话布局。按 Esc 或点击菜单外部可收起。

- **思考深度**　点击输入框右下角的「模型名 + 档位」，再点击或拖动滑杆。最左侧的「快速」关闭思考。闪电按钮使用模型默认值，回转箭头恢复连接保存的档位。
- **切换模型**　点击滑杆上面的模型名。列表第一项带勾，表示当前模型。远程连接会在打开列表时查询同一服务的 `/models`，有多于九项时可以搜索。模型列表不可用时仍可选择已保存的连接。临时选用其他模型不会改写连接默认值。每个模型的会话、草稿和附件彼此独立。
- **视觉输入**　点击模型名左侧的圆形镜头按钮，选取图片精度。回转箭头恢复该连接的视觉设置。

| 选项 | 发送行为 |
| --- | --- |
| 思考深度 | 默认省略 `reasoning_effort`。快速、极低、低、中、高、极高依次请求 `none`、`minimal`、`low`、`medium`、`high`、`xhigh`。若服务不接受该字段，切回「默认」。 |
| 视觉输入 | 新连接默认关闭。低、自动、高按最长边 512、1280、1920 像素缩小图片，同时给 `image_url.detail` 传入 `low`、`auto`、`high`。 |

思考选项对连接测试、对话和工具轮次生效。收到推理增量时显示「正在思考」。实际深度取决于服务与模型。实测 LM Studio 的 `qwen3.5-4b` 仅声明开关两种状态，可在 [模型能力列表](https://lmstudio.ai/docs/developer/rest/list) 核对。旧版「快速回答」开启时会迁移到「快速」。

1. 选用支持图片的远程模型，开启视觉输入。点图片图标、「＋ → 选择图片」或直接粘贴截图。支持 PNG、JPEG，每张最多 10 MiB，图片和文本附件合计最多 3 个。
2. 图片在本机预处理。点缩略图可放大，发送后也可查看。可以只发图片，也可以加上问题，再在同一会话追问。发送时模型会收到图片内容。请先确认输入区下方的服务地址。
3. 关闭视觉前需移除待发图片。关闭后续聊会省略历史图片，重新发送带图片的消息需先开启视觉。再次开启后，仍在上下文中的图片可随请求发出。

**本机存储与网络**　保存名称、地址、模型 ID、思考深度、视觉输入和是否需要密钥等配置。密钥只留在进程内，重新启动后需再次填写。改地址时会清空密钥。修改或删除连接会停止该连接的在途请求，原会话保留为只读，避免把历史和文件发给另一个服务。应用启动不会自动探测内网。NSH 允许 HTTP(S) 的 GET、POST，应用按填写的地址请求，不跟随重定向。公网要求 HTTPS。HTTP 仅接受回环地址、支持的内网 IP 和 `.local` 主机，明文传输仅适合可信测试网络。

### Mac 本机听写

用 `--device` 启动或打包的 Mac 版支持本机中文听写。点击麦克风或按 ⇧⌘D 启动，首次运行按系统提示授予麦克风与语音识别权限。点勾或再次按快捷键，将识别结果追加到草稿。Esc、点叉或切换会话会取消听写。应用不会自动发送文字，也不会保存录音或将语音传给模型。设备缺少本机中文语音识别时会提示不可用。

### 命令行与打包

使用环境变量启动固定连接时，`MAOMI_CHAT_ENDPOINT` 填完整请求地址，`MAOMI_CHAT_MODEL` 填服务提供的模型 ID。需要认证时，通过进程环境提供 `MAOMI_CHAT_API_KEY`。不要把密钥放进代码、URL、命令行参数、截图或报告。

```sh
export MAOMI_CHAT_ENDPOINT="http://127.0.0.1:8000/v1/chat/completions"
export MAOMI_CHAT_MODEL="your-model-id"
node apps/chat-studio/start.mjs --gateway
```

以上地址是本地示例。启动后点击「模型连接」，选择「兼容网关」。`--gateway` 仅用于开发启动，密钥由 NSH 运行时读取。

如需提供可编辑的首次启动预设，设置上述地址、模型 ID 和可选的 `MAOMI_CHAT_LABEL`，运行 `node apps/chat-studio/start.mjs --device --preset --quick --package`。没有 Apple 设备模型可省略 `--device`。打包不会写入密钥。用户保存过配置后以本机设置为准，删除的预设不会在下次启动时恢复。生成的独立工程位于 `output/.maomi-chat-*`。

- `MAOMI_CHAT_EFFORT` 取 `default` 或表中列出的六个参数值。`--quick` 优先，等同于 `none`。
- `MAOMI_CHAT_VISION` 可选 `off`（默认）、`low`、`auto`、`high`。启用时预设包位于 `output/chat-studio-1.3.0/Maomi Chat.app`，关闭时位于 `output/chat-studio-remote/Maomi Chat.app`。

## Gallery 组件覆盖

[Gallery 对话与工具分组](../../docs/gallery-coverage.md)列出 13 个组件。以下操作直接使用 `maomi-ui-chat` 的组件及运行时。

| 组件 | 验证入口 |
| --- | --- |
| ChatPanel、ChatTimeline、ChatMessage | 主窗口与悬浮窗共享当前对话，向上滚动、回到最新、复制或编辑提问 |
| ChatComposer | 多行输入、输入法组合、命令补全、发送、停止、粘贴文本文件与图片、缩略图预览、思考深度和视觉输入 |
| MarkdownPart、ThinkingDots | 周报的分段文字、标题、列表、代码块，等待与生成指示 |
| ToolCallCard、ApprovalCard | 允许或拒绝添加图表，按工具回执显示草稿版本 |
| ContextNotice | 同一会话成功对话五轮后发送第六条，查看压缩提示 |
| ConversationList、VersionPicker | 搜索、切换独立会话，编辑或重试后切换分支 |
| AttachmentTray、SourceList | 添加附件后打开右侧面板移除附件，点击回答来源查看原始样本 |

## 回归测试

在仓库根目录执行。前五项不调用模型，最后一项显式启用 Apple 本机模型。`--verify` 使用固定测试提示，将截图和日志写入命令首行打印的独立目录。添加 `--fps` 可查看原生渲染计时，性能面板也会出现在截图中。

```sh
(cd apps/chat-studio && nsh check && nsh test .tests/Desktop.test.tsx .tests/Remote.test.tsx)
node --test tests/ai/runtime.test.mjs
node apps/chat-studio/test-gateway.mjs
node apps/chat-studio/start.mjs --verify
(cd examples/ai-assistant && nsh test --target macos --headless --verbose --fps .tests/Long.test.tsx)
node apps/chat-studio/start.mjs --device --verify
```

详细结果见[实测记录](VALIDATION.md)。兼容网关测试在回环地址启动短时 HTTP 服务，用分片传输和中途中断验证客户端处理，不调用商业模型。

要向自行部署的无密钥服务发送真实测试请求，设置上述地址和模型 ID 后运行 `node apps/chat-studio/start.mjs --preset --quick --verify --live`。这会测试连接、上下文、读取监控样本、审批加图、撤销和流式中止。截图和日志包含服务地址与模型回复，只在本地保留。测试工作区独立，不修改实际会话。

在支持视觉和思考增量的模型上运行 `MAOMI_CHAT_VISION=auto node apps/chat-studio/start.mjs --preset --quick --verify --live --vision-test`。脚本只截取全新的演示窗口并发给指定服务，验证图片识别、多轮追问、思考状态和停止操作。
