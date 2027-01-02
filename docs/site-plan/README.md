# Maomi UI 中英文文档调整方案

[English](README.en.md) · [指南与 13 个应用](guides.md) · [297 个组件逐项清单](components.md)

**保留首页、导航、版式和所有旧网址。先让读者装对包、从 Gallery 点到正确的文档，再按场景补齐新版 UI。** 以订单工作台贯穿入门和应用架构，用独立示例解释每个控件，用 Studio 应用演示多个控件如何协作。

这份方案供维护者使用。文档目录仍为 `zh/nsh__maomiui` 和 `en/nsh__maomiui`。下方数据来自两个目录、预览站、[包清单](../../nsh.lock)和 [Gallery 组件目录](../gallery-coverage.md)。所有页数均按单一语言计算。

## 读者怎么找内容

| 读者的目标 | 建议阅读路径 | 这一条路径解决什么 |
| --- | --- | --- |
| 写第一个窗口 | 快速上手 → Button → 第一个多页面应用 | 安装主包，点两次计数，再把订单列表和详情接到同一个服务 |
| 给现有项目加能力 | 扩展包与示例 → 对应组件 → 运行示例 | 在同一行找到安装命令、导入路径和宿主特性。只读 Markdown 的读者直接进入 TextView |
| 为一组控件换风格 | 组件样式 → 设计套件 → 主题设计器 | 从一颗按钮开始，局部启用玻璃弹窗，导出增量，再导入第二个项目 |
| 设计桌面应用 | 应用框架 → 窗口与系统 → 对应 Studio 示例 | 先选窗口和服务的生命周期，再处理权限、失败与回收 |
| 选图或查 API | 组件总览或按任务选图 → 组件页 → 联动监控 | 从时间范围选择进入 TimeSeriesPlot，再学习如何联动明细 |

首页保留现有三个操作按钮、八个指南快捷入口、性能数据和组件卡片。五个主导航入口和八个组件分类保持原名与顺序。新增页排在对应分组内，保留各组首篇。`extensions.md` 负责按包找能力，`overview.md` 负责按组件名找用法，`studio-apps.md` 负责按任务找完整工程。三处互链，避免重复维护安装表。组件数最多的分组有 54 项，优先通过专题内的选型表和现有筛选框缩短查找路径。

## 先解决读者会遇到的问题

1. **安装说明不一致。** 每种语言各有 10 页引用旧版号。另有 `starter`、`architecture`、`ai-protocols`、`ai-tools` 四页需要纠正入口或导入。`TextView` 的预览构建会转换旧包名，读者复制到独立工程的代码却仍然使用旧路径。先改展示代码，检查原样复制的结果。
2. **Gallery 有 61 个组件指向空地址。** 根据 [galleryDocs.ts](../../src/workbench/pages/galleryDocs.ts) 生成链接，用预览站检查，中英文共 122 个目标均返回 404。主包另一个缺页是 `DataGrid`，它已指向 `data-grid` 教程。保留该教程，用 `DataGrid.md` 单独说明属性、编辑事件和引用。
3. **有些链接能打开，内容仍然太宽泛。** 52 个图表都指向 `Plot`。19 个设计集组件的中文入口指向仓库，英文入口指向通用指南。网页、终端和着色器共用扩展包页。分批把这些链接指向对应组件，保留原来的综合教程。
4. **已有内容值得复用。** 现站每种语言 121 页，含首页、总览、41 篇指南和 78 个组件页。93 个页面共用 479 个示例 ID。应补的 219 个组件页里，43 个组件已有其他页面的具名导入，另 176 个从 Gallery 和独立工程取材。具名导入只说明有示例线索，具体行为仍需核对。

## 九个安装包与 27 个公开入口

按 NSH 0.11.1 及以上、清单版本 `0.1.0-preview.6` 编写。正文用现在时，直接给出从 crates.io 安装的命令。TSX 工程用 `nsh add maomi-ui@=0.1.0-preview.6`，按需添加扩展。子入口只写在 `import` 中。涉及原生模块时，再在 Rust 互操作页说明 `Cargo.toml`。

| 安装包 | 根入口以外的子入口 | 现有组件页 | 新增 | 重点任务 |
| --- | --- | ---: | ---: | --- |
| `maomi-ui` | `/app`、`/runtime`、`/platform`、`/experimental`、`/emoji` | 73 | 62 | 布局、应用作用域、窗口、表情和实验控件 |
| `maomi-ui-designs` | `/desktop`、`/glass`、`/fade`、`/aurora`、`/paper` | 0 | 79 | 套件、局部换肤、桌面交互、加载、玻璃和增强动效 |
| `maomi-ui-editor` | `/rich`、`/view` | 3 | 2 | 增加 RichEditor、EditorToolbar，串联阅读、编辑和审阅 |
| `maomi-ui-chat` | `/ai`、`/runtime`、`/protocols`、`/storage` | 0 | 13 | 保留五篇流程指南，补聊天组件各自的 API |
| `maomi-ui-plot` | — | 1 | 51 | 选图、图元、统计、关系、时序和编辑器 |
| `maomi-ui-video` | — | 1 | 2 | 在 Video 之外增加 VideoTimeline 和 Danmaku |
| `maomi-ui-shader` | — | 0 | 5 | 区分组件特效和整窗转场，给出 Canvas 回退 |
| `maomi-ui-webview` | `/browser`、`/bridge` | 0 | 4 | 内嵌文档、标签、地址栏、视口和宿主通信 |
| `maomi-ui-terminal` | — | 0 | 1 | 分清只读日志与本机 PTY 会话 |
| **合计** | **9 个根入口，18 个子入口** | **78** | **219** | **297 个独立组件页** |

`architecture.md` 保留订单故事。读者先看上层六个主包导入入口，再按需读 `foundation / runtime / platform / ui / shell` 五个内部目录。升级对照集中在 `migration.md`。例如旧版阅读包对应 `maomi-ui-editor/view`，表情对应 `maomi-ui/emoji`，无界面对话引擎对应 `maomi-ui-chat/ai`。已有订单页、表单、路由和主题教程继续沿用。

## 分批安排

| 批次 | 新组件页 | 新指南 | 先完成的可验证结果 |
| --- | ---: | ---: | --- |
| P0 纠正安装与导入 | 0 | 0 | 修订 14 对旧页。独立项目能跑计数器、只读视图和离线聊天。旧包名只在迁移对照出现 |
| P1 打通主包和 Gallery | 62 | 5 | 先试 `EmojiPicker`、`Grid`、`DataGrid`、`MotionView`、`WindowHost`。随后逐项补齐 61 个失效目标与 DataGrid，核对 13 个应用入口 |
| P2 设计集、编辑与聊天 | 94 | 7 | 从常规 Button 到局部套件，再由编辑器、对话面板各完成一次可撤销操作。中英文设计集链接回站内 |
| P3 图表、媒体与系统扩展 | 63 | 6 | 逐个定位 52 个图表及其示例，再核对视频、着色器、终端和网页的宿主差异与降级 |
| **合计** | **219** | **18** | 原有 121 页，加上 237 页，每种语言的目标为 **358 页** |

同批次按功能拆成小组，一组完成才将对应页面加入两份 `map.json`。P1 的五篇指南为示例应用、Gallery、宿主特性、悬浮窗、表格语义。P2 与 P3 的分组、素材和操作结果见[指南清单](guides.md)。[组件清单](components.md)标出每项的文件名、导入、分类、已有示例、当前跳转和源码。现有 [交互文档约定](../28-interactive-docs-spec.md)要求每个公开组件有稳定页面。像 `CarouselItem` 这样的子组件应放进最小可运行的父容器，组合细节链接回 `Carousel`。

## 旧模板怎么沿用

- **组件页**沿用 Button 的 `nsh-import`、何时使用、`nsh-example`、操作说明、可复制 TSX、属性与事件表。交互复杂的页面参考 FileUpload，按任务分节。保持 Editor 的安装说明位置和 Video 的平台差异说明。示例只取必要的状态和事件，去掉 Gallery 外壳。
- **应用指南**沿用订单流程。先给运行入口、操作和预期，再解释状态归属、失败与释放。涉及 Rust 的案例保留 TSX 与 Rust 页签。算法基准、实现决策、打包日志留在仓库。
- **系统能力**使用真实可运行的预览。浏览器能做局部交互时写明范围。原生窗口、PTY 和网页宿主等本机行为配实机截图、命令和验证步骤。若某项完全依赖宿主，先为预览构建增加明确的原生示例分支，并检查卡片缩略图，不能以无关按钮代替组件。
- **重名与锚点**保留 `Grid.md` 给布局，图表页使用 `Grid as PlotGrid`。`MotionView.md` 给主包，设计集采用 `MotionView as DesignMotionView`。原 `motion.md` 已占用演示 ID `MotionView`。将原示例整体迁入新组件页，在原位置保留同名锚点和链接。同步两个语言包的示例归属，保持 `MotionView.html` 可访问。
- **组件与服务**分开。`ThemeStudio` 进入 `theme-studio.md`，`systemDialog` 复用 `system-dialog.md`。协议、存储、桥接等非组件入口写入专题。避免把应用、服务、示例变体计入组件总数。

## 每批验收

1. 对照[包边界](../adr/009-package-boundaries.md)、各包 `nsh.json`、[Gallery 清单](../../src/workbench/pages/showcaseCatalog.ts)和公开类型。核对每条安装命令、所需特性、默认值、事件参数和平台限制。先在只安装必要依赖的工程运行 `nsh check`。
2. 中英文同名、同组、同序。示例 ID、导出函数、API、默认值和行为相同。英文 iframe 带 `?lang=en`。人工审查正文、标题、图片、替代文本、表格和普通代码块。当前英文桌面页的 14 张图片引用中文目录，需单独复核。
3. [构建脚本](../../scripts/build-maomi-docs.mjs)读取站点根目录下的 `docs/zh`、`docs/en`、`docs/tools`、`public` 和 TypeScript。挂载的 `/Volumes/maomi-docs` 已经是内容目录。用站点根或临时工作目录映射这一层。按需执行 `--extract`、补译、`--sync-en`、完整构建和 `--check`。只有发生语言包改动时可单独用 `--locales`。用 `tools/maomi-ui-header.mjs --check` 检查页头，不手改内联样式。
4. 在预览站验证中英文互跳、目录筛选、搜索、缩略图、`llm.txt`、预览重置、独立打开、复制代码、窄屏和明暗主题。逐一核对 [Gallery 网址](../../src/workbench/pages/galleryDocs.ts)和锚点。图表分流时一并更新 [Gallery 测试](../../tests/gallery-plots.test.tsx)。新页面和预览资源齐备后再添加入口。
