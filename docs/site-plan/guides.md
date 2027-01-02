# 指南与案例目录 · Guide and example index

[中文方案](README.md) · [English plan](README.en.md) · [组件清单 / Components](components.md)

沿用 8 个指南分组，保留首页、总览和 41 篇指南。P0 是已有修订草案的页面。P1 到 P3 为建议新增的 18 篇，文件名在两种语言中相同。每组首篇保持不动，首页快捷入口继续使用原地址。

Keep the eight guide groups, home, overview and 41 guides. P0 identifies existing pages with draft edits. P1 through P3 identify the 18 proposed additions. Both locales use the same filenames. The first page in each group stays in place to preserve the home shortcuts.

## 首页与总览 · Home and overview

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `README.md` | **Maomi UI**<br>保留首页主视觉、三枚按钮和性能卡片。只在导语中区分在线示例和本机案例。 | **Maomi UI**<br>Keep the hero, three actions and performance cards. Distinguish online examples from desktop apps in the introduction. |
| `overview.md` | **组件总览**<br>保留分类搜索和缩略图。导语串联选包、组件与 Gallery，沿用实际收录页数。 | **Component overview**<br>Keep search and thumbnails. Link package selection, components and Gallery. Count listed pages only. |

## 开始使用 · Getting started

| 页面 / File | 中文 | English |
| --- | --- | --- |
| **P0** · `quick-start.md` | **快速上手**<br>只装主包，跑通计数器、主题和测试。源码与 Rust 维持选读。 | **Quick start**<br>Install the core package, run the counter and check the theme and test. Keep source and Rust steps optional. |
| **P0** · `starter.md` | **创建应用项目**<br>区分 NSH 新建工程和带源码的模板，列齐五个子入口。 | **Create a project**<br>Distinguish a new NSH app from a source template and list the five subpaths. |
| **P0** · `migration.md` | **接入已有项目与升级**<br>集中写旧依赖、替代入口、锁文件与本地路径。 | **Integrate and upgrade**<br>Consolidate old dependencies, new imports, lockfile checks and local paths. |
| **P0** · `extensions.md` | **扩展包与示例**<br>让读者按任务选八个扩展。保留终端日志的中英文标题和锚点。 | **Extension packages and examples**<br>Compare eight extensions by task. Keep the localized terminal log heading and anchor. |
| **P1** · `studio-apps.md`<br>[README.md](../../apps/README.md) | **按场景选择示例应用**<br>从订单到播放器，给 13 个应用各写一个可观察的操作。 | **Find an example app**<br>Give one task with a visible result for each of the 13 apps. |
| **P1** · `gallery.md`<br>[gallery.md](../gallery.md) | **在 Gallery 试用并复制代码**<br>按包查组件，复制 TSX 和配套的 .css.ts，在独立工程复现。 | **Try and copy Gallery examples**<br>Find a component, copy the TSX and its .css.ts file and run them in a separate app. |

## 应用框架 · Application framework

| 页面 / File | 中文 | English |
| --- | --- | --- |
| **P0** · `architecture.md` | **框架分层与公开入口**<br>保留订单故事。分别讲清五个内部目录、六个主包入口和八个扩展。 | **Architecture and public entry points**<br>Keep the order example. Distinguish five internal directories, six core entry points and eight extensions. |
| `first-application.md` | **第一个多页面应用**<br>发货列表和详情共用服务，接回往返测试。 | **Your first multi-page app**<br>Share the shipping service across list and detail pages and link the round-trip test. |
| `application-modules.md` | **应用模块与依赖注入**<br>用订单编辑器说明应用、窗口和页面作用域及销毁顺序。 | **Application modules and dependency injection**<br>Show ownership and disposal across the app, window and page with the order editor. |
| `runtime.md` | **无界面运行时与服务作用域**<br>保留无窗口测试，补显式存储、依赖注入与 dispose。 | **Headless runtime and service scopes**<br>Keep headless tests and cover explicit storage, injection and disposal. |
| `navigation-state.md` | **页面缓存、系统导航与状态恢复**<br>补离开守卫、缓存暂停与恢复的顺序，连到 RouterView。 | **Page caching, system navigation and state restoration**<br>Explain guards, pausing hidden pages and restoration. Link RouterView. |
| `commands-focus.md` | **命令、撤销与焦点管理**<br>以键盘撤销为例，关联命令、焦点与输入避让。 | **Commands, undo and focus**<br>Connect commands, focus and keyboard avoidance through an undo example. |
| `async-tasks.md` | **异步加载、异常恢复与后台任务**<br>用导出任务演示取消、重试、切页后继续与错误边界。 | **Async tasks and error recovery**<br>Show cancellation, retry, navigation and error boundaries during an export. |

## AI 对话 · AI conversations

| 页面 / File | 中文 | English |
| --- | --- | --- |
| **P0** · `ai-chat.md` | **AI 对话快速接入**<br>保留离线订单问答，主包和对话包即可运行。 | **Build your first AI chat**<br>Keep the offline order question with core and chat dependencies. |
| **P0** · `ai-protocols.md` | **流式协议与模型接入**<br>统一协议入口，用同一事件流比较模型适配和取消。 | **Streaming protocols and model adapters**<br>Use the protocols entry point and compare adapters and cancellation on the same stream. |
| **P0** · `ai-tools.md` | **前端工具与本地执行引擎**<br>从 /ai 调用工具，把审批、版本核对和撤销串起来。 | **Frontend tools and local execution**<br>Invoke tools through /ai and connect approval, revision checks and undo. |
| `ai-composer.md` | **输入框、附件与 Skills**<br>保留输入与附件流程，交叉链接 ChatComposer 和 AttachmentTray。 | **Composer, files and skills**<br>Retain the composer and attachment flow and link ChatComposer and AttachmentTray. |
| `ai-history.md` | **消息渲染、分支与历史恢复**<br>区分存档、模型上下文、分支和恢复，标出 /storage。 | **Messages, branches and recovery**<br>Separate archives, model context, branches and recovery. Point to /storage. |
| **P2** · `ai-runtime.md`<br>[ai-runtime.md](../ai-runtime.md) | **自定义对话界面与会话管理**<br>区分无界面引擎、NSH 绑定和默认面板。用同一段离线事件更换界面并恢复草稿。 | **Custom chat UI and sessions**<br>Use the same offline stream with the default panel and a custom UI. Restore a draft and dispose the session. |

## 窗口与系统 · Windows and system

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `desktop.md` | **桌面窗口与系统能力**<br>保留系统入口与窗口操作。为英文页引用中文目录的 14 张桌面截图准备对应素材。 | **Desktop windows and system integration**<br>Keep the system overview. Supply English counterparts for 14 desktop images linked from the Chinese directory. |
| `window-manager.md` | **应用生命周期与窗口管理**<br>区分原生必需、可回退窗口和临时 Dialog，补恢复失败。 | **Application lifecycle and window management**<br>Explain native-only windows, fallback windows, transient dialogs and recovery failures. |
| `window-host.md` | **虚拟窗体与独立窗口**<br>通过同一监视器演示嵌入、弹出与关闭，链接 WindowHost。 | **Virtual windows and pop-outs**<br>Embed, detach and close the same monitor. Link the WindowHost reference. |
| `platform-services.md` | **平台服务与能力检测**<br>讲清服务注入、权限申请和能力状态，链接宿主特性表。 | **Platform services and capability checks**<br>Show injection, permissions and capability state. Link the host feature table. |
| `system-dialog.md` | **系统弹窗与错误确认**<br>保留系统确认与重试。给 Gallery 的 SystemDialog 服务使用此页。 | **System dialogs and error handling**<br>Keep system confirmation and retry. Use this article for the Gallery system dialog service. |
| `app-links.md` | **协议注册与浏览器唤起应用**<br>补协议白名单与窗口复用。内置网页命令转到桥接专题。 | **Register a URL scheme and open your app**<br>Cover scheme allowlists and window reuse. Link the bridge guide for embedded commands. |
| **P0** · `rust-interop.md` | **TSX 与 Rust 互操作**<br>独立工程按包配置。保留 CSV、取消、进度、线程与 TSX 和 Rust 代码页签。 | **TSX and Rust interoperability**<br>Use package dependencies for standalone apps. Retain CSV, cancellation, progress, threading and TSX and Rust tabs. |
| **P1** · `host-features.md`<br>[packaging.md](../packaging.md) | **宿主特性、权限与降级**<br>按功能列出包、导入、features、权限和失败处理，用 PlatformGate 演示预检与挂载失败。 | **Host features, permissions and fallbacks**<br>Map each capability to its package, import, features, permissions and fallback. Show both probe and mount failures. |
| **P1** · `floating-window.md`<br>[floating-window.md](../floating-window.md) | **悬浮窗、拖动与托盘恢复**<br>拖动助手，开启穿透，再从托盘恢复。区分内嵌预览和独立窗口。 | **Floating windows, dragging and tray recovery**<br>Drag the assistant, enable click-through and recover from the tray. Distinguish embedded and native windows. |
| **P3** · `webview-bridge.md`<br>[webview-studio.md](../webview-studio.md) | **内嵌网页、多标签与 Rust 通信**<br>先打开离线页，再组合浏览器标签。用应用自有页面完成一次双向命令和超时处理。 | **Embedded pages, tabs and Rust calls**<br>Open an offline page, add tabs and handle a round trip and a timeout on an app-owned page. |
| **P3** · `terminal-sessions.md`<br>[terminal-studio.md](../terminal-studio.md) | **终端日志、会话与分屏**<br>从只读日志到本机 PTY 和 SSH，写清启动命令、所需权限、断开和清理。 | **Terminal logs, sessions and panes**<br>Start with read-only logs. Cover launch commands, permissions and cleanup for PTY and SSH sessions. |
| **P3** · `media-player.md`<br>[video-studio.md](../video-studio.md) | **播放列表、时间轴与弹幕**<br>本地播放、拖动定位、弹幕、字幕和片源失败恢复。列出拓展播放模式需要的工具。 | **Playlists, timelines and danmaku**<br>Play a local file, seek, overlay comments and subtitles, then recover from a bad source. List optional tools. |
| **P3** · `shader-effects.md`<br>[graphics.md](../graphics.md) | **着色器、屏幕转场与画布回退**<br>以同一幅画面演示 WGSL 与 Canvas 两条路径，记录减少动效时的结果。 | **Shaders, screen transitions and Canvas fallback**<br>Compare WGSL and Canvas on the same scene and show reduced motion. |

## 界面与主题 · Design and themes

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `design-system.md` | **设计系统与组件编写规范**<br>补默认控件、业务组件与设计套件的选择依据。 | **Design system and component guidelines**<br>Explain when to use built-in controls, app components or a design kit. |
| `state.md` | **状态与值绑定**<br>保留受控输入，补主题切换时的状态归属。 | **State and value binding**<br>Keep controlled inputs. Explain state ownership when themes change. |
| `context.md` | **上下文与跨窗口共享**<br>用子窗口说明快照与共享状态，关联 ContextBridge。 | **Context and shared state across windows**<br>Show snapshots and shared state in a child window and link ContextBridge. |
| `tailwind.md` | **Tailwind CSS 自定义样式**<br>继续用 class 和部位样式，另链 Gallery 配套样式文件。 | **Customize styles with Tailwind CSS**<br>Keep utility classes and part styles. Link companion Gallery style files separately. |
| `component-styles.md` | **组件样式与主题重写**<br>说明组件族、实例覆盖与 useStyleTrace，关联主题设计器。 | **Override component styles and themes**<br>Explain families, instance overrides and useStyleTrace. Link Theme Studio. |
| `theme-presets.md` | **预设主题、组件模板与业务组件**<br>区分预设、模板和 kits，高对比度下检查模板回退。 | **Theme presets, templates and custom components**<br>Separate presets, templates and kits. Check high-contrast fallback. |
| **P2** · `theme-studio.md`<br>[theme-studio.md](../theme-studio.md) | **用主题设计器导出项目和增量**<br>从现有按钮定位样式来源，修改组件族，查看差异，再导入独立应用。 | **Export themes and patches from Theme Studio**<br>Trace a button style, edit a component family, review its diff and import the result into a second app. |
| **P2** · `design-kits.md`<br>[16-package-api-policy.md](../16-package-api-policy.md) | **组合设计套件与局部覆盖**<br>同一窗口并排展示普通按钮与局部套件。演示 kits 顺序、排除继承、模板和高对比度。 | **Combine design kits and local overrides**<br>Compare default and scoped buttons. Cover kit ordering, inheritance, templates and high contrast. |
| **P2** · `design-widgets.md`<br>[widgets.md](../widgets.md) | **极光、纸墨与交互组件**<br>用 DesignProvider 切换风格，保留点赞、收藏、复制和加载状态。 | **Aurora, Paper and interactive controls**<br>Switch DesignProvider presets while keeping reactions, favorites, copy feedback and loading state. |
| **P2** · `glass.md`<br>[glass.md](../glass.md) | **玻璃材质与导航**<br>比较局部 GlassSurface 和 liquidGlass 套件，切换 Dock 与侧栏，说明回退。 | **Glass surfaces and navigation**<br>Compare GlassSurface with a liquidGlass kit, switch between dock and sidebar and explain fallbacks. |

## 布局与交互 · Layout and interaction

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `window-size.md` | **窗口尺寸与响应式布局**<br>保留窄窗示例，连接自适应布局与安全区。 | **Window sizing and responsive layouts**<br>Keep narrow-window examples and link adaptive layout and safe areas. |
| `adaptive-layout.md` | **网格与自适应布局**<br>讲清何时选 Stack、Grid、MasterDetail 或 Scaffold，属性移交组件页。 | **Grids and adaptive layouts**<br>Compare Stack, Grid, MasterDetail and Scaffold. Link the individual API pages. |
| `overlay-manager.md` | **窗口浮层与异步确认**<br>区分窗口内确认和系统弹窗，关联 OverlayProvider。 | **Window overlays and async confirmation**<br>Distinguish in-window confirmations from system dialogs and link OverlayProvider. |
| `mobile-interactions.md` | **底部面板、操作菜单与下拉刷新**<br>保留面板和下拉刷新的组合流程，补取消及桌面替代操作。 | **Bottom sheets, action menus and pull to refresh**<br>Keep the sheet and refresh workflow. Cover cancellation and desktop alternatives. |
| `motion.md` | **组件动效、布局动画与页面过渡**<br>保留基础动效、手势和页面过渡。分开主包与设计集的同名控件。 | **Motion, layout animations and page transitions**<br>Keep basic motion, gestures and page transitions. Disambiguate both MotionView exports. |
| **P2** · `desktop-controls.md`<br>[desktop-studio.md](../desktop-studio.md) | **桌面交互、传输与连接**<br>按七类交互检索 52 个控件，再做工具启动、传输重试、仪表与断线恢复。 | **Desktop interactions, transfers and connections**<br>Index 52 controls in seven groups, then launch tools, retry transfers, read gauges and recover a connection. |
| **P2** · `editor-workspace.md`<br>[editor-studio.md](../editor-studio.md) | **编辑、预览与差异审阅**<br>用同一文档串联编辑器、工具栏、富文本、只读视图和差异对照，验证撤销与保存。 | **Editing, preview and diff review**<br>Connect the editor, toolbar, rich text, reader and diff view. Verify undo and save. |

## 表单与数据 · Forms and data

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `form-validation.md` | **表单验证与告警**<br>保留异步校验示例，补竞态与提交失败恢复。 | **Form validation and warnings**<br>Keep async validation and cover stale responses and failed submissions. |
| `data-grid.md` | **DataSource 与可编辑数据表格**<br>保留 DataSource 教程，区分 Table、DataTable 和 DataGrid。 | **DataSource and editable grids**<br>Keep the DataSource tutorial. Compare Table, DataTable and DataGrid. |
| `drag-drop.md` | **拖放、排序与文件接收**<br>用排序和文件接收演示键盘操作，关联 Draggable 和 DropZone。 | **Drag and drop, sorting and file drops**<br>Show keyboard reordering and file drops and link Draggable and DropZone. |
| `image-compression.md` | **图片压缩、裁剪与缩略图**<br>把裁剪、缩略图与 FileUpload 的转换流程连起来。 | **Image compression, cropping and thumbnails**<br>Connect cropping and thumbnails to the FileUpload transform. |
| **P3** · `plot-gallery.md`<br>[plot-gallery.md](../plot-gallery.md) | **按数据和任务选择图表**<br>按五组列出 52 个组件。用趋势、分布、占比和关系数据说明输入形状，链接到具体 API。 | **Choose a chart for your data**<br>Organize 52 components in five groups. Show input shapes for trends, distributions, shares and networks and link to their APIs. |
| **P3** · `plot-studio.md`<br>[plot-studio.md](../plot-studio.md) | **联动图表与实时监控**<br>从选择区间到过滤明细，核对缩放、缺测与导出。标明大数据示例的测量条件。 | **Linked charts and live monitoring**<br>Select a range, filter details, zoom, handle missing data and export. State benchmark conditions. |

## 测试与诊断 · Testing and diagnostics

| 页面 / File | 中文 | English |
| --- | --- | --- |
| `testing.md` | **验证应用与分发包**<br>分开独立应用检查、示例复制验证与仓库测试。 | **Test apps and distribution packages**<br>Separate application checks, copyable examples and repository tests. |
| `diagnostics.md` | **开发诊断与无障碍**<br>补焦点检查、错误边界和表格语义，保留可执行排查步骤。 | **Diagnostics and accessibility**<br>Add focus, error boundaries and grid semantics to the diagnostic steps. |
| `devtools.md` | **Maomi DevTools 桌面调试器**<br>区分调试工具和主题设计器，给出定位一次样式异常的操作。 | **Maomi DevTools for desktop**<br>Distinguish DevTools from Theme Studio and trace a styling issue. |
| **P1** · `grid-semantics.md`<br>[grid-semantics.md](../grid-semantics.md) | **定位表格行与验证编辑结果**<br>以业务键定位虚拟行，排序后重新定位，验证编辑回写和过期引用。 | **Locate rows and verify grid edits**<br>Identify virtual rows by business key, reacquire after sorting and verify edits and stale references. |

## 案例索引 · Example apps

`studio-apps.md` 从 [Maomi Studio](../../apps/README.md) 的 [13 个入口](../../apps/projects.ts) 取材。在仓库根目录运行 `nsh run apps`。每个应用只在索引介绍一次，从具体任务链接到对应指南和组件页。

Base `studio-apps.md` on the [13 projects](../../apps/projects.ts) in [Maomi Studio](../../apps/README.md). Run `nsh run apps` at the repository root. Introduce each app once, then link the specific task to its guide and API.

| 应用 / App | 示例入口 / Source | 指南 / Guide | 试一次 / Try it |
| --- | --- | --- | --- |
| Maomi Workbench | [App.tsx](../../App.tsx) | `first-application.md` | 发货后返回列表 / Return to the list after shipping an order |
| Maomi UI Gallery | [Gallery.tsx](../../Gallery.tsx) | `gallery.md` | 复制一个按钮与样式 / Copy a button and its styles |
| Maomi Floating | [examples/floating](../../examples/floating) | `floating-window.md` | 从托盘恢复助手 / Restore the assistant from the tray |
| Maomi Chat | [apps/chat-studio](../../apps/chat-studio) | `ai-runtime.md` | 批准一次操作并撤销 / Approve an action and undo it |
| Maomi Editor | [apps/editor-studio](../../apps/editor-studio) | `editor-workspace.md` | 比较草稿与保存版本 / Compare the draft with the saved version |
| Maomi Insights | [apps/plot-studio](../../apps/plot-studio) | `plot-studio.md` | 框选一个时间段 / Select a time range |
| Maomi Player | [apps/video-studio](../../apps/video-studio) | `media-player.md` | 定位片段并添加弹幕 / Seek to a scene and add a comment |
| Maomi Browser | [apps/webview-studio](../../apps/webview-studio) | `webview-bridge.md` | 切换标签并返回离线页 / Switch tabs and return to an offline page |
| Maomi Terminal | [apps/terminal-studio](../../apps/terminal-studio) | `terminal-sessions.md` | 先查看只读日志 / Start with read-only logs |
| Maomi Theme Studio | [apps/theme-studio](../../apps/theme-studio) | `theme-studio.md` | 导出样式增量 / Export a theme patch |
| Maomi Transfer | [apps/desktop-studio](../../apps/desktop-studio) | `desktop-controls.md` | 暂停、重试一次传输 / Pause and retry a transfer |
| Maomi Glass | [apps/glass-studio](../../apps/glass-studio) | `glass.md` | 切换导航与材质 / Switch navigation and materials |
| Maomi Prism | [apps/shader-studio](../../apps/shader-studio) | `shader-effects.md` | 对比两条绘制路径 / Compare rendering paths |

源码版 Player 需要 Rust。Terminal 的只读模式和启动本机 Shell 的模式分别说明。网页与宿主的双向调用另见 [WebView 与 Rust](../../examples/webview-rust/README.md)。工具栏和主题的操作分别以[编辑器工具栏](../editor-toolbar.md)和[设计套件](../adr/008-design-extensions.md)为依据。

The Player source app requires Rust. Document read-only logs and a real local shell separately. For details use [WebView and Rust](../../examples/webview-rust/README.md), [editor toolbars](../editor-toolbar.md) and [design kits](../adr/008-design-extensions.md).
