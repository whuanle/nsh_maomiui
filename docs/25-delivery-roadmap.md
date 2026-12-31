# 从可运行示例到可复用的桌面组件库

2026-12-26 · 仓库基线 `754f74a` · NSH 0.8.1 (98b97b1) · Windows 优先

当前交付为 [Maomi UI 本地开发预览](./packaging.md)。工作台提供六个页面，演练场可检索 74 个名称。独立消费项目只通过公开入口搭建设置与订单页面。以下记录保留了初始问题、原计划和各轮实测范围。按组件查询可查看[验收证据表](./27-verification-matrix.md)。

## 可选扩展

当前预览版按[场景划分九个包](16-package-api-policy.md)，表情归入核心，编辑与阅读合并，AI 引擎和聊天界面合并，设计套件按系列提供子入口。

历史沿革见下文。从 preview.3 起，WebView 和 Terminal 分别通过[独立扩展包](packaging.md#按需添加扩展)交付。普通桌面项目只安装核心包。preview.4 新增代码编辑、文档阅读、富文本、表情、图表、视频和 Shader 七个独立包。九个扩展分别建立消费工程，验收导入、依赖锁、Release 构建及挂载。兼容工程保留旧入口。下表保留拆分前的开发记录。

## 实施记录

| 阶段 | 集成提交 | 验证与限制 |
| --- | --- | --- |
| A | `1f2d778`、`f67d21b`、`03ecd74` | 原四项失败已修复，Headless 和 Windows 各 13/13，Web 新用例 4/4。[大跨度滚动复测](./24-verification-report.md)已定位驱动等待时间 |
| B | `be1c062` | Headless 18/18，环境测试 Windows、Web 各 5/5。已查三套 Windows 截图，包括演练场、弹窗、概览、订单、分析、设置。修正了高对比表格和坐标轴文字。RTL 仅覆盖样例 |
| B 复核 | `39321f1` | 修复 Tooltip 重复挂载。Headless、Windows 各 19/19，Web 18/19。Web 浮层案例未显式提供 dialog 角色，转 D 修复 |
| C | `09d8c45` | Headless 29/29，设置专项 Windows 和 Web 各 10/10。包括启动读取与失败重试交错、写入期间继续编辑、确认离开和重置。Windows、Web 驱动不支持 compose，仅验证中文上屏。组字取消由 Headless 覆盖 |
| D | `7de8ee5` | 全量 Headless、Windows 各 38/38。Web 浮层 9/9，原 C4 通过。Windows 父窗关闭实测一次 parentClose 空结果，Web 使用内联编辑器。Headless 也可能先卸载父节点而不再回调 |
| E | `6c89ff1` | [试用步骤与限制](./26-workbench-trial.md)。Headless、Web 各 45/45。Windows 首次 43/45，增加开关状态日志后复测 45/45。设置的两项间歇失败仍需跟踪 |
| F 表格 | `76dded3`、`bf29570` | [Windows 实测与复测方法](../bench/README.md)。Headless 48/48，Windows 短程回归 2/2、三种规模共 6/6、100k 长滚 2/2。最多传入 256 行，整数重排依赖连续唯一键，每组单次测量 |
| 设置复核 | `f23cb95` | 三端设置专项各 11/11。新增点击后即时检查，以及从密度选择器按 Tab 到通知开关再用空格复原的用例。直接点击后的焦点行为有后端差异 |
| F 布局 | `850600d`、`7049c66`、`5b24167` | [分栏和列表用法](./26-workbench-trial.md#分栏和列表)。三端布局专项各 12/12。Windows 和 Headless 换序时行实例跟随 ID，Web 等长替换时按位置复用。布局恢复使用新窗口加载存储快照 |
| G 导航和语言 | `9f0893a`、`a647893` | 三端导航 4/4、语言及空状态 2/2。连续按方向键、Home、End 时保留标签焦点。相同的控件可独立于工作台加载语言资源 |
| G 集成复测 | `a647893` | 独立归档运行类型检查、Release 构建和全量回归。Headless、Windows、Web 各 67/67，含原两项间歇失败用例 |
| G 输入 | `65db903` | [九个输入和日期控件](./controls-input.md)。Headless 全量 77/77，专项三端各 10/10，追加双端及垂直滑块拖动三端各 1/1。日历视图由宿主管理，时间输入有中间值 |
| G 交互 | `e65536f` | [八个交互和媒体控件](./controls-interaction.md)。Headless 全量 93/93，专项三端各 15/15，包含查询被拒绝时保持当前命令与同时替换列表。图片成功解码由 Windows 与 Web 验证 |
| G 工作台 | `0d80595` | Headless 全量 97/97，Windows、Web 工作台专项各 4/4。三种主题采集 48 张 Windows 截图，含刷新前后和三个周期，已复核同点数图表切换时的横轴标签 |
| G 活动复核 | `990c0ba` | 刷新后活动从已有样本轮换。三端工作台专项各 4/4，覆盖在订单页搜索 ORD-2026-1039 并核对“已取消”。自定义订单仓库下隐藏样本活动 |
| G 专用入口 | `6b03aba` | [适配说明](./adapters.md)。Headless 全量 107/107，Windows 和 Web 适配各 10/10、工作台各 4/4。修复编辑器连续输入乱序与资源切换时旧回调误关闭。未实测的系统能力保持平台限定 |
| G 演练场 | `c6a64b1` | [16 个分组](../src/workbench/pages/showcaseCatalog.ts)，当时根入口 64 个名称和专用入口 10 个名称。Headless 全量 113/113，Windows 与 Web 专项各 6/6，含切换分组、保留查询及树选择。数据对照保留部分中文样本 |
| H 公开入口 | `cc21c6f` | 将 WindowAdapter 迁至平台入口，保留 74 个索引项。干净检出的代码通过类型检查、Release 构建，Headless、Windows、Web 全量各 113/113，均无跳过。生成 48 张 1280 × 800 Windows 截图 |
| H 独立消费 | `253a3e7` | [预览包](./packaging.md)解压到仓库外后通过类型检查和 Release 构建。Headless、Windows、Web 各 4/4，均无跳过。覆盖公开入口隔离、最小窗口、设置校验和订单发货确认 |
| I 键盘与焦点 | `ee3e45c`、`da1ea69` | 打开编辑窗时激活窗口，关闭后恢复主窗口和表格焦点。三端[键盘编辑](26-workbench-trial.md#全程键盘编辑)通过，Windows 浅色主题确认框七步截图通过。可见光标可能仍需按一次 Tab |
| I 窗口与配色 | `37e4c4c`、`02dec45`、`877a22b` | [窗口重复开关与主题检查](release-candidate-checklist.md#windows-编辑窗)。曾在第 51 轮读到旧值，细分等待条件后 100 轮通过。18 对解析颜色的最低对比度为 4.86∶1 |
| I 独立消费 | `2eb9049` | preview.2 增加 TextField 的 autoFocus，独立项目首次打开按 Enter 可触发必填校验。三端各 5/5，重新解压核对 34 个文件 |
| J 富文本便笺 | `698a89f` | [独立案例](adapters.md#富文本便笺)三端各 2/2。正文和 Markdown 联动，加粗、撤销、重做、只读与窗口内快照恢复。未持久化文档或历史 |
| K 通知回归 | `2ac1d49` | `2eb9049` 全量 Headless、Web 各 115/115，Windows 114/115。通知消失发生在检查和第二次点击之间。保留真实消失用例，另用可控制退出时机的夹具验证重复点击。专项 Headless、Web 各 4/4，Windows 连续三轮各 4/4 |
| L 多面板 | `d05d33a` | [稿件工作区](adapters.md#稿件工作区)三端各 2/2。切换标签、关闭与重开、恢复活动标签和分栏，布局快照不会覆盖最新标题。Headless 全量 120/120 |
| I–L 集成复核 | `2079077`、`d05d33a` | 前者全量三端各 118/118，后者仅增加 DockArea 案例与回归。对照[验收清单](release-candidate-checklist.md)，Windows 与 Web 分批覆盖同一组 120 项。无跳过 |
| M 图形 | `5096a86`、`2116f79` | [双热源分布](graphics.md)三端各 3/3。Windows 渲染 WGSL 与 Canvas，浏览器预检通过却曾显示空白，Web 示例改用 Canvas。未识别硬件加速路径 |
| N 本地视频 | `c21f972`、`8edcb18` | [无声日出动画](local-video.md)三端各 3/3。Headless 验证分支与挂载，Windows 和 Web 核对真实播放、错误恢复和暂停画面。Windows 暂停时跳转可能不刷新，示例提供从中点播放 |
| O 托盘 | `ca26d62`、`7f6a147` | [托盘计时器](tray.md)三端各 2/2。Windows Shell 报告图标数量 0、1、1、0、1。临时隐藏后主窗恢复，Web 保留计时。未操作系统托盘菜单 |
| P 分栏与标签拖拽 | `b006fe1` | [稿件工作区拖拽](dock-drag.md)三端各 2/2。分栏向右拖动 110 个逻辑点后可恢复原位置与最新稿件。拖动预览标签可分栏和合并 |

在 PowerShell 7 运行 `./scripts/verify.ps1 -Targets headless,windows -Screenshots` 进行类型检查、Release 构建和回归，报告在 `output/verification`。单独采图用 `./scripts/capture-windows.ps1 -AllPages -ShowcaseMatrix`。演练页另采集三种主题、三档密度、中英文的 18 种组合，检查切换后保留输入。浅色标准、深色紧凑、高对比宽松分别验证主按钮高度与首个订单号所在单元格的明暗变化。像素抽查用于发现空白单元格，不能替代读屏和对比度审查。

## 初始基线

已有 5 个页面路由、应用壳、Store、组件封装和原生案例。[原九周计划](./21-work-cycles.md) 的 C0–C8 仍可用作需求编号。各阶段都已经有代码，尚未逐项满足退出条件。下表只统计[稳定度台账](./17-stability-and-roadmap-ledger.md)前四组的组件名，按斜杠拆分，环境 Provider 和 Context 单独评估。

| 分组 | 有同名导出 / 目标 | 还缺哪些导出 | 已有实现要补什么 |
| --- | ---: | --- | --- |
| 基础元素与控件 | 10 / 12 | Icon、Spacer | 动态状态、密度、主题、错误提示与键盘 |
| 选择和导航 | 10 / 11 | ContextMenu | 区分清空与未传值、输入法、方向键、焦点返回 |
| 复合组件 | 5 / 9 | Form、FormField、SearchBox、FilterBar | 确认回调、异步失败、Toast 暂停与释放 |
| 数据与布局 | 6 / 6 | 无 | 列操作、分页大小、可见行、稳定 ID、面板布局恢复 |
| 合计 | **31 / 38** | **7 个** | 尚无逐项稳定验收结果 |

核对范围为 `src/framework/index.ts` 重导出的 `primitives.tsx`、`controls.tsx`、`composites.tsx`。另有 Accordion、OtpInput、List、ResizablePanel、EmptyState、Skeleton、WindowAdapter 共 7 个导出。这个计数不能换算为项目完成率，也没有覆盖[完整清单](./09-component-inventory.md)中的编辑器、绘图和平台能力。

### 已复现的问题

| 优先级 | 操作或检查 | 基线结果 | 后果 |
| --- | --- | --- | --- |
| P0 | 打开组件演练，切换语言 | 显示 `playground.description`、`locale.en` 等键名。原 C5 测试还把显示 `case.dataSurfaces` 判为成功 | 缺失翻译被回归测试掩盖 |
| P0 | 设置页切换通知，再点保存 | 出现草稿提示，保存按钮仍被禁用 | Button 初始化时缓存了 disabled，表单无法完成 |
| P0 | 点击演练页的对话框入口 | 没有出现 dialog，入口没有绑定动作 | 不能通过演练页验证框架 Dialog |
| P0 | 选择紧凑密度、深色外观 | Headless 中按钮高度仍为 32，根背景仍为 `#f4f7fbff` | 根应用只接了语言 Provider，控件使用固定尺寸，AppShell 有硬编码色值 |
| P0 | 将根入口、案例、测试和基准纳入类型检查 | `cases/overlay-window-case.tsx:80` 出现 TS2304，找不到 OpenChangeReason | 原 `tsconfig.json` 的文件清单漏掉了入口 |

### 代码审查发现的缺口

- **订单**。筛选与翻页只修改 filter，当前数据源忽略 page 和 pageSize。选中和激活都只设置 selectedId。编辑保存只修改当前行数组，刷新重新读取常量样本。原 C7 测试只检查首个订单号出现。
- **设置与环境**。保存函数直接返回成功，未更新 appStore。提交结束重新读取草稿，期间再次编辑可能把未提交的内容标为已保存。高对比模式映射到 system，direction 固定为 ltr。
- **组件契约**。Dialog 声明 onConfirm，Pagination 声明 onPageSizeChange，ResizablePanelGroup 声明 layout 和 persistKey，当前未接入相应行为。Toast 的 pause 没有改变 advance 的参数。Select、Tree、DataTable 需覆盖显式 null 清空。
- **示例数据**。Overview 的刷新只切换状态，Analytics 的周期只更新 period，图表与指标仍使用原数组。路线图中的 Performance 页面还没有路由。
- **性能与复用**。Orders、Analytics、表格基准都直接使用原生 DataTable，无法证明框架封装的正确性及开销。基准固定挂载 100k，原断言只查总行数，滚动前就满足。

## 建议交付顺序

每轮只认能重放的用户操作和测试结果。下列工期按单人、现有 NSH 版本和本地确定性数据估算，包含本轮自动化和 Windows 冒烟检查。外部业务系统接入、跨平台设备等待和宿主缺陷修复另计。以第一轮实际耗时重估后续工作。

| 顺序 | 范围与依赖 | 单人估算 | 可以演示的结果 |
| --- | --- | ---: | --- |
| A · P0 | [修复首批失败流程](./superpowers/plans/2026-12-26-first-flow.md)，C0/C1/C2/C4/C8 | 1–2 天 | 语言切换保留输入，设置按钮响应草稿，弹窗能开关，扩大类型检查，揭示表格问题 |
| B · P0 | A 后统一环境与基础控件，C1/C2/C6 | 4–6 天 | 演练页改外观、密度、语言，主窗口、菜单和弹窗同步变化 |
| C · P0 | B 后以设置页验证表单，C3/C7 | 3–5 天 | 修改、校验、保存失败、重试、撤销及离开确认可重复执行 |
| D · P0 | B 后验证浮层和窗口，C4 | 3–5 天 | 键盘完成弹窗操作，父子窗关闭只回传一次结果，无残留任务 |
| E · P0 | B 后开发表格，合并 C 的筛选约定和 D 的编辑窗，C5/C7 | 5–8 天 | 订单从查询、翻页、排序到编辑、刷新全程可用 |
| F · P1 | 以 E 的表格验证性能与布局，C5 | 4–7 天 | 可复现的原生与框架对比报告、树和面板状态恢复 |
| G · P1 | B–F 后补齐台账、页面和对外示例，C2–C7 | 按剩余组件重估 | 新页面可复用已有组件，演练场按组件查看状态，图表响应筛选 |
| H · 发布 | 从 A 起积累证据，G 后冻结范围，C8 | 按平台矩阵重估 | 独立消费项目验证公开入口，CI 留档，发布说明可追溯 |

**首个内部试用点为 E 完成，约 16–26 个工作日。** 此时只承诺已验证的 Windows 流程。F 的长表格风险从 A 就开始定位，未通过前不承诺大数据规模。C 和 D 可分别实施。未取得宿主能力证据的功能要列出限制与最小复现，禁止用 JS 重写原生焦点、滚动或编辑行为。

## 每轮验收清单

勾选表示已实现这一轮的主要路径并有可重放的测试，具体范围和例外见实施记录。稳定发布另按质量门禁评估。

### B · 先让一个控件在所有环境中正确工作

- [x] 在 `src/App.tsx`、`src/framework/context.ts`、`theme.ts` 组合 EnvironmentProvider。保留子树延迟求值，切换时不重建 Store。用实际颜色和 Windows 截图验证 Tokens 警告的影响。先做根背景、主按钮和焦点框的最小案例，再扩展到所有控件。
- [x] 在 `theme.json` 和 `src/application/AppShell.tsx` 消除固定浅色。按[密度表](./12-theme-tokens.md)统一 Button、TextField、Select、表格行和页面间距。新增 `tests/environment.test.tsx`，断言中号按钮三档高度 28/32/36，切换后保持输入值、焦点和路由。
- [x] 用 `src/pages/Showcase.tsx` 验收 Icon、Spacer、Badge、Avatar、Checkbox、Switch、Tooltip。展示禁用、加载、错误、长文案和焦点状态。补齐多语言格式化、RTL 样例和减少动效。高对比要有独立视觉结果，不能只记录 system。

### C · 用设置表单验证数据流

- [x] 新建 `src/framework/forms.tsx` 和 `tests/settings-flow.test.tsx`。Form 管理提交状态，FormField 关联标签、说明和错误。RadioGroup、Select、Combobox、NumberInput 验证父级拒绝修改、显式清空、禁用、输入法组合和延迟提交。
- [x] 在 `src/stores/settingsStore.ts` 提交前捕获快照，只有成功才把该快照写入 saved 并同步应用环境。失败保留草稿。保存 A 期间改成 B，A 返回后 B 仍显示未保存。重复点击只发一次请求。
- [x] 在 `src/pages/Settings.tsx` 与 `src/application/AppShell.tsx` 接通保存、重置和离开确认。用可注入的本地存储适配器测试失败与重试。区分演练页即时预览和设置页已保存偏好，预览不能覆盖待保存草稿。

### D · 用订单编辑验证跨窗口生命周期

- [x] 在 `src/framework/composites.tsx`、`cases/overlay-window-case.tsx` 和 `tests/overlay-flow.test.tsx` 验证 Dialog、Sheet、Menu、ContextMenu、Popover。确认、取消、外部关闭和 Escape 分开记录，嵌套时只关顶层，模态 Tab 不逃逸，关闭后焦点回触发点。
- [x] Toast 验证暂停时不消耗剩余时间、恢复后只到期一次、动作只调用一次、卸载后定时器和 manager 均释放。不要把窗口资源放在模块全局。
- [x] 在 `src/application/OrderEditorWindow.tsx` 以打开时的订单快照初始化草稿。先打开 A、取消、再打开 B，客户名不得串单。同 ID 不重复开启，父窗关闭取消任务，保存和宿主关闭回调不会提交两次。

### E · 用订单页验收公开组件

- [x] 在 `src/domain/Order.ts` 和 `src/stores/ordersStore.ts` 明确查询、排序、页码和总数。提供可取消的数据源，过滤后排序再切页。新请求完成后旧请求返回不得覆盖数据，离开时清理。编辑写入同一数据源，刷新后仍可读。
- [x] 在 `src/framework/filters.tsx` 提供 SearchBox、FilterBar。将 `src/pages/Orders.tsx` 接到框架 DataTable、Pagination 和 Inspector，筛选提交与重置回到第一页。单击只选中，双击或 Enter 激活一次。排序后按订单 ID 找回选择，当前页无该 ID 时清空详情。
- [x] 在 `cases/data/orders.fixture.ts` 提供 53 条确定性样本，新增 `tests/orders-flow.test.tsx`。每页 25 条时依次看到 25、25、3 条，末页禁用下一页。再覆盖零结果、失败重试、快速重复搜索、编辑取消和保存后刷新。保留原四条样本供已有测试使用。

### F · 数据规模与复杂布局

- [x] 拆分 `bench/data-table/scroll.fixture.tsx` 的数据生成与挂载入口。10k、100k、1M 分别运行原生与框架版本，使用相同数据、窗口、行高和动作。分别记录构造数据、首屏、滚动、排序、选择、列固定/移动/调整和切主题的耗时、帧时间分布、内存峰值与关闭后占用。
- [x] 单独复现大跨度滚动超时。先比较短滚动、连续短滚动和一次长滚动，再区分输入耗时、可见行通知延迟与数据构造。对照实际首尾行和选中 ID，记录空行、错行、重复激活。先建立同机基线，再定性能阈值。
- [x] 在 `cases/data-surfaces-case.tsx` 和 `tests/layout-flow.test.tsx` 验证 Tree 折叠展开和键盘、List 复用、Table 语义、SplitView 和 ResizablePanelGroup 的最小尺寸、折叠及重开恢复。保留原生对照与框架用例。

### G / H · 完整范围与发布

- [x] 对照[逐项规格](./18-component-detail-matrix.md)补齐其余关键控件。先做 Toggle/Group、TextArea、OtpInput、Slider、Progress、TimeField、DatePicker、Calendar，再做 Link、Collapsible、HoverCard、Command、AvatarGroup、Image、Scroll 和 Overlay。每批独立出案例与交互测试。
- [x] 在 `src/application` 抽取 Sidebar、PageHeader、CommandBar、KpiCard、StatusBadge、Inspector。Overview 刷新后能观察数据更新，Analytics 切 7/30/90 天时指标、图表与表格同步。Performance 从已保存的基准报告读数，无报告显示空状态。Showcase 按公开导出索引提供示例。
- [x] 独立安排 Editor、TextView、DiffView 与绘图适配。RichEditor、DockArea、Carousel、ColorPicker、EmojiPicker 留在实验入口。Window、TitleBar、Tray、媒体等按能力提供平台入口。逐项说明支持范围、降级、生命周期及升级条件。
- [x] 按[包策略](./16-package-api-policy.md)明确根入口导出清单，分离实验和平台入口。独立消费项目只通过公开入口创建设置与订单页。提供模板、最小示例、迁移说明和变更记录。当前版本处于预览阶段。
- [x] 在本地保存类型检查、Release 构建、三端 JUnit 结果、环境和 Windows 截图。在 [CI](../.github/workflows/native-ui.yml) 中配置工作台与独立预览包验证及归档。
- [ ] 在发布提交上核对托管 CI 结果。依照[设备验收清单](./release-candidate-checklist.md)补 Windows 键盘、系统输入法、读屏、系统高对比、多 DPI 和各目标浏览器实测，补 macOS、Linux 验证。移动端另列范围。

## 进度怎么记

每个组件或流程分别记录实现、交互回归、Windows 验收、发布资格四列。每列附测试文件、截图或报告、提交号和已知限制。只有全部满足[质量门禁](./15-testing-quality.md)和该组件目标分级，才进入稳定导出。候选包以消费项目验证与[发布清单](./release-candidate-checklist.md)为准。原有 `1.0.0` 应用版本和 `1.0.0-rc.1` 文档标记不作为验收证据。
