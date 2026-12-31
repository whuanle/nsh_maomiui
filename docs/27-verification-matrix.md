# 组件验收证据

## 九包本地合并版 · 2026-12-31

在 Windows 上使用 NSH 0.11.1 验证本地工作树。版本与入口见[包架构](16-package-api-policy.md)。以下结果覆盖本地源码和解压后的 ZIP，线上发布另行处理。

| 验证对象 | 本轮结果 | 覆盖范围 |
| --- | --- | --- |
| [依赖边界](../scripts/check-layers.mjs)和工作台 | 九个包、25 个公开入口。类型检查、Release 构建和 329 项 Headless 测试通过 | 核心分层、扩展依赖、设计系列隔离、AI 引擎隔离、消费端导入 |
| [设计套件](../tests/kits.test.tsx)、复合组件、玻璃、动效 | Windows、Web 各 16/16 | 作用域、覆盖优先级、减少动态效果、状态保留和交互 |
| [独立消费与兼容](../scripts/verify-package.ps1) | Headless、Windows、Web 各 24/24，无跳过 | 每端含主包 7 项、扩展单装 8 项、兼容 1 项、按需入口 7 项、合集 1 项 |
| [合集](../scripts/verify-suite.ps1) | 单独声明主包和设计集、声明九个包，两次 Release 的 `bundle.js` 均约 44.6 KB，SHA-256 相同 | 同一个工具页只改变依赖声明。检查共享核心与 JS 裁剪，未测原生安装体积 |
| [聊天包](../scripts/verify-ai.ps1) | Node 源码与解压版各 58/58，Rust 互操作 1/1，三个目标各 13/13 | 本地测试模型、工具与审批流程，未访问生产模型 |
| 模板及交付 | minimal、workbench 两种脚手架均通过检查和构建，479 个文档示例在本地完成 Web 打包，九个包通过 Cargo 发布预检 | 未逐页做视觉验收，未向注册表上传包 |

复测执行 `./scripts/verify-package.ps1 -Targets headless,windows,web -Extensions`。在输出目录对照 `summary.json`、`extensions.json` 和 `suite.json` 检查归档校验值。兼容版只出现在扩展验证报告中，不进入合集。

## 表格语义与外部定位 · NSH 0.11.1

基于 2026-12-29 本地工作树。使用中文工作台、独立消费项目和 1280 × 800 窗口。接入方法和重放命令见[表格语义](./grid-semantics.md)。

| 能力 | 结论 | 验收边界 |
| --- | --- | --- |
| NSH 将固定列与其他单元格输出为同一原生行 | 失败 | [最小复现](../cases/native-grid-semantics.tsx)。三个测试目标都会拆行。禁止按位置拼接 |
| 显式业务键绑定、排序、翻页、失效引用 | 已验证 | [订单流程](../tests/orders-flow.test.tsx)、[工作台](../tests/inspection-contract.test.tsx)、[独立表格](../tests/inspection-grid.test.tsx) 在 Windows 与 Web 各 15/15。完整 Headless 306/306 |
| 真实单元格在虚拟滚动时换绑 | 已验证 | [滚动测试](../bench/data-table/scroll.test.tsx) 在 Windows 与 Web 各 3/3。普通表格 10 万行往返，启用行键的 100 万行首尾跳转。没有测量持续录制成本 |
| 开发宿主和离线 Windows 包的 UIA 映射 | 已验证 | [进程外测试](../scripts/check-windows-automation.ps1) 核对两条不同状态、排序名称、下拉框子目标、搜索结果。离线包预构建 runner 通过已知窗口句柄测到两个正确的状态与筛选结果。原生 ComboBox 自身仍缺 ID |
| 静态 Web 包的外部 DOM 与角色查询 | 已验证 | [Playwright](../scripts/check-web-automation.py) 使用 Edge 151 直接加载本地打包资源，按角色操作、用真实单元格的 data-testid 定位。原始 ARIA 行仍分开 |
| 独立归档、焦点与回归 | 已验证 | [消费项目](../examples/consumer/consumer.spec.tsx) 三端各 7/7，核对发货前后同一单号。Windows 订单编辑器焦点检查通过 7 步 |
| 实时 TSX 调用点、原生命中路径、同一提交的跨树身份 | 不可用 | 本次只能关联带显式 ID 的控件与业务行，未接入宿主插桩 |
| 模型盲测、读屏器、macOS、Linux、移动设备、签名安装包、自编译 Windows runner | 未测 | 不能从测试宿主推断上述能力 |

## 既有组件验收

下表列出当前能重放的操作。Windows 一列只描述该操作观察到的结果。组件按共同的测试入口分组，测试脚本见 [tests](../tests)。对应提交、报告和当时的环境见[交付记录](25-delivery-roadmap.md)。所有入口目前供本地预览，稳定版还需完成[设备检查](release-candidate-checklist.md)和[各组件质量门禁](15-testing-quality.md)。

| 实现与提交 | 交互回归 | Windows 验证范围 | 发布前仍需核对 |
| --- | --- | --- | --- |
| ThemeProvider、EnvironmentProvider、I18nProvider、PlatformProvider · `be1c062`、`9f0893a` | [环境](../tests/environment.test.tsx)、[翻译](../tests/i18n.test.ts) | 3 种主题 × 3 档密度 × 两种语言，切换保留输入 | 测试实际系统对比度、多个 DPI、完整 RTL；宿主有 Tokens 警告 |
| View、Text、Icon、Spacer、Separator、Badge、Avatar · `be1c062` | [演练页](../src/workbench/pages/Showcase.tsx)、环境测试 | 外观与文本布局，间隔实际宽度，头像和图标挂载 | Separator 独立语义、图标重复朗读和字号缩放 |
| Button、Checkbox、Switch、Tooltip · `f67d21b`、`39321f1`、`f23cb95` | [首轮操作](../tests/first-flow.test.tsx)、[悬浮提示](../tests/tooltip.test.tsx)、[设置](../tests/settings-flow.test.tsx) | 保存按钮禁用与恢复，开关点击和空格，提示键盘和鼠标，子树单次挂载 | Checkbox 混合态；跟踪曾出现的通知开关间歇失败 |
| Radio、RadioGroup、Select、Combobox、NumberInput、TextField、Form、FormField · `09d8c45` | [设置与表单](../tests/settings-flow.test.tsx) | 拒绝修改、清空、边界、中文输入、标签与错误、双击提交和读写交错 | 实机输入法候选窗、读屏描述、不同数字格式 |
| Toggle、ToggleGroup、TextArea、OtpInput、TimeField、Calendar、DatePicker · `65db903` | [输入](../tests/input-controls.test.tsx) | 方向键与禁用，粘贴、退格、拒绝回填，时间上下限、日期翻页与范围 | [宿主视图与分段时间限制](controls-input.md)，日期跨度的业务校验 |
| Slider、Progress · `65db903`、`3c07a13` | 输入测试和[区间拖动](../tests/slider.test.tsx) | 横向两个手柄、垂直拖动、键盘提交、进度联动和不确定态 | 连续拖动帧率与实际读屏通知 |
| Tabs、Toolbar、Accordion · `a647893` | [导航](../tests/navigation.test.tsx) | 连续按键、跳过禁用项、单次 Tab 停留和受控展开 | 超长标签、工具栏溢出、垂直排列 |
| Dialog、Sheet、Menu、ContextMenu、Popover、WindowAdapter · `7de8ee5` | [浮层与窗口](../tests/overlay-flow.test.tsx) | 嵌套、焦点返回、关闭原因，独立编辑窗和父窗口关闭 | 长时间开关窗口、子菜单和多显示器。Web 订单编辑使用内联方式 |
| Toast、ToastStack · `7de8ee5` | [通知夹具](../tests/toast.fixture.tsx)、浮层测试 | 暂停、恢复、替换、去重和卸载 | 读屏播报，长队列和内存稳定性 |
| SearchBox、FilterBar、Inspector、Pagination、DataTable · `6c89ff1`、`bf29570` | [订单](../tests/orders-flow.test.tsx)、[基准](../bench/README.md) | 53 条样本的过滤、排序、分页、选中、编辑和刷新，三种规模的窗口化数据 | 全量百万行一次性输入超宿主限制；通用排序、远端请求和真实数据不在基准内 |
| Tree、List、Table · `850600d`、`7049c66` | [数据表面与布局](../tests/layout-flow.test.tsx) | 键盘展开、选中与激活，实例编号复用，标题、单元格与合计 | Web 的列表复用按位置，树拖放和读屏待补 |
| SplitView、ResizablePanelGroup、ResizablePanel · `5b24167` | [布局](../tests/layout-flow.test.tsx) | 拖动限制、折叠、窄窗和存储快照恢复，三栏完整回写 | 要求固定子项顺序；真实进程重启和缩放变化 |
| EmptyState、Skeleton · `9f0893a` | [国际化与重试](../tests/i18n.test.ts) | 加载时阻止重复操作，占位数量和高度更新 | Skeleton 可用 animated 开启脉冲，减少动态效果时静态显示 |
| MotionView、MotionSwitch、MotionGroup、RouterView | [动效与边缘返回](../tests/motion.test.tsx) | 折返保留子树、交叠与顺序切换、错峰退场和重新插入、减少动态效果、换序、短滑和返回守卫 | 真机高刷新率帧时间待测 |
| GlassSurface、GlassDock | [玻璃拟态与组合](../tests/glass.test.tsx) | 深浅材质、文字透明度、选中和禁用、高对比度、与切换动画共享主题 | 移动端原生液态玻璃与 GPU 帧时间待测 |
| ThemeProvider kits、ToolLauncher | [套件集成](../tests/kits.test.tsx) | 工具搜索、共享草稿、弹窗模板、作用域、覆盖顺序、减少动态效果 | 套件在挂载时装配 |
| DesignProvider、复合按钮和指示器 | [交互与风格](../tests/widgets.test.tsx)、[独立消费](../scripts/verify-extensions.ps1) | 切换风格保留状态、局部样式、高对比度、失败重试、重复提交、复制过期回调、单独引入 Loader | 剪贴板使用注入服务，移动端动画帧时间待测 |
| Link、Collapsible、HoverCard、Command、Overlay · `e65536f` | [交互](../tests/interaction-controls.test.tsx) | 应用内链接、拒绝展开、取消悬浮、浮层定位、查询和高亮回退 | [高亮和聚焦限制](controls-interaction.md)，外链由调用方决定 |
| AvatarGroup、Image、Scroll · `e65536f` | 交互测试 | 溢出计数、图片解码失败与替换、滚动并回顶 | Headless 不执行图片解码；长时资源占用待测 |
| Sidebar、PageHeader、CommandBar、KpiCard、StatusBadge、Inspector · `0d80595`、`990c0ba` | [工作台](../tests/workbench-flow.test.tsx) | 概览刷新后查订单，7/30/90 天切换，性能报告和空状态 | 使用本地示例数据，未接入外部系统 |
| Editor、TextView、DiffView、Plot · `6b03aba` | [适配测试](../tests/adapters.test.tsx)和工作台 | 连续输入、替换与拒绝、只读、差异计数、锚点回报、图表摘要和悬停 | 长文档、撤销历史、全部图元、读屏与输入法 |
| 实验与平台入口 · `6b03aba` | [逐项验证表](adapters.md)和适配测试 | 包括画布降级、导航栈、资源切换、色板、只读富文本等 | 原生透传项保留宿主限制。视频、系统托盘、终端进程、GPU 等未做端到端实测 |
| 演练场、View 和 Text 子内容 · `c6a64b1` | [组件索引回归](../tests/showcase.test.tsx) | 16 组按需挂载、保留查询、菜单切换语言、树节点选择和订单页跳转 | 额外原生图元、平台与实验入口只展示部分样例。搜索覆盖 74 个名称 |
| 公开入口与独立消费项目 · `cc21c6f`、`253a3e7`、`2eb9049` | [解压验证](../scripts/verify-package.ps1)、[消费项目回归](../examples/consumer/consumer.spec.tsx) | preview.2 解压后验证子入口隔离、最小窗口、初始聚焦、设置校验与密度、订单搜索和取消或确认发货。三端各 5/5 | 仅验证本地相对路径依赖和随附主题。托管 CI、签名与外部发布均未执行 |
| preview.4 专业组件 · `114fc15` | [消费示例](../examples/extensions)、[独立验证](../scripts/verify-extensions.ps1) | 九个单装工程和兼容工程三端各通过 10/10。默认消费工程另通过 5/5。九包共存时图表读到外部语言上下文 | 兼容工程中仅挂载网页与终端，其余检查导入或探测。Web 使用 Canvas，原生宿主裁剪体积未测 |
| preview.3 可选扩展 | [独立包验证](../scripts/verify-extensions.ps1)、[适配器测试](../tests/adapters.test.tsx) | 默认入口隔离，WebView、Terminal 单独安装与旧导入兼容。Windows 和 Web 收到离线 HTML 加载事件，终端本地读写成功 | Headless 只验网页控件挂载。未验证原生宿主裁剪体积、真实终端进程和外部导航 |
| 订单编辑器、TextField · `ee3e45c`、`877a22b`、`da1ea69` | [全键盘编辑](../tests/orders-keyboard.test.tsx)、[焦点截图](../scripts/check-order-focus.ps1)、[窗口循环](../bench/window-cycle.ts) | 后台订单不会因 End 跳行，弹窗焦点往返、保存后打开下一单、100 次开关和父进程退出 | [第 51 轮旧值记录与复测](release-candidate-checklist.md#windows-编辑窗)。前台焦点、多 DPI、长期资源占用 |
| 配色 · `02dec45` | [文字和背景对比度](../tests/contrast.test.tsx) | 深色、高对比、浅色各取六对解析颜色，18 对均达 4.5∶1 | 系统原生菜单、半透明状态、其他配色和读屏 |
| RichEditor · `698a89f` | [便笺交互](../tests/rich-editor.test.tsx) | 正文字重 400 和 700 与粗体标记同步，快照恢复和只读阻止删除 | 窗口内快照，未测文件粘贴和跨版本迁移 |
| ToastStack · `2ac1d49` | [通知动作和到期](../tests/overlay-flow.test.tsx) | 单独验证原案例消失和退出中第二次按下，同一实例只执行一次动作和关闭 | 保持退出状态的夹具仅用于验证回调，动画时长未测 |
| DockArea · `d05d33a`、`b006fe1` | [稿件工作区](../tests/dock-area.test.tsx)、[拖放](../tests/dock-drag.test.tsx) | 恢复活动标签、面板位置与宽度，拖动预览标签分栏再合并，关闭重开保留新草稿 | 未覆盖跨版本迁移、键盘移动和重启恢复 |
| Shader、Canvas · `5096a86`、`2116f79` | [热力图](graphics.md)、[参数和窗口测试](../tests/graphics.test.tsx) | Shader 和 Canvas 移动热源、改变半径、窗口缩放重绘。Web 固定 Canvas | Web Shader 预检与画面不一致。设备丢失与硬件加速未验证 |
| Video · `c21f972`、`8edcb18` | [播放器](local-video.md)、[实际画面](../scripts/check-video-frame.ps1) | 本地 H.264 播放、暂停、从中点播放、重播、解码失败与恢复。Windows、Web 暂停时各 741 个采样点一致 | Headless 仅测视图和状态。音频焦点、长时资源和网络视频未测 |
| Tray · `ca26d62`、`7f6a147` | [计时器](tray.md)、[系统探针](../scripts/check-tray.ps1) | Windows Shell 查询应用图标数为 0 → 1 → 1 → 0 → 1。临时隐藏后主窗自动恢复 | 未点击 Explorer 的图标或菜单，未实测 macOS 和 Linux |
