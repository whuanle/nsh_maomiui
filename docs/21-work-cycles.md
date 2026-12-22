# Native Shell UI 框架工作周期与任务拆分

## 规划单位

本计划按单人并行执行能力拆分为 9 个工作周期，每个周期为 5 个工作日：

- 周一：确认任务、冻结依赖、搭建验收夹具
- 周二至周四：实现、测试、文档同步
- 周五：合并、截图、性能或回归检查、周期回顾

每个周期应只产生一个可验证交付，不允许把多个不相关组件合并成一次大提交。

总周期：9 周。

```text
C0 架构冻结
C1 Theme 与环境
C2 基础 Primitive 和基础控件
C3 表单与选择控件
C4 浮层、导航和窗口容器
C5 数据表面与复杂布局
C6 Application Shell 与真实页面
C7 OpsBoard 页面迁移与组件案例
C8 测试、文档、性能与首个正式候选包
```

## 依赖关系

```text
C0
 ├─ C1 Theme/I18n/Platform
 │   └─ C2 Primitive/Button/Basic Controls
 │       ├─ C3 Form/Selection
 │       ├─ C4 Overlay/Nav/Window
 │       └─ C5 Data Surface
 └────────────────────────────┬────────────
                              C6 Application Shell
                              └─ C7 页面迁移
                                  └─ C8 发布门槛
```

关键规则：

- C1 完成前不得实现依赖 theme token 的正式组件。
- C2 完成前不得实现依赖 Button、Text、Field 的复合组件。
- C4 中的 Dialog/Window 完成后才能开始跨窗口真实案例。
- C5 完成前不迁移 Orders、Analytics 等含表格的数据页面。
- C6 完成前不要求所有业务页面迁移完成。
- C8 是质量门槛，不作为功能堆叠周期。

## C0：架构冻结

周期目标：工程结构、接口规则、文档目录和验收标准无歧义。

入口条件：

- 当前 `docs/` 规范已存在。
- 已确认 NSH 本机类型和示例工程可读取。
- 未定义或未确认的组件不得进入实现任务。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C0.1 | 冻结目录分层 | `src/framework/{theme,primitives,controls,composites,application}` | 依赖方向可用工具或文件检查发现 |
| C0.2 | 冻结状态所有权 | Store、Domain、View、Context、Resource 的职责 | 每个状态能回答所有者、生命周期和取消方式 |
| C0.3 | 冻结受控 API 命名 | `value/onChange/open/onOpenChange` 模板 | 不再出现混乱的双字段语义 |
| C0.4 | 冻结组件规范模板 | 组件类型、状态机、a11y、测试、性能字段 | 新组件按模板评审，不需要口头补充 |
| C0.5 | 冻结质量门禁 | lint、types、unit、interaction、snapshot、bench | 每个组件合并前有明确勾选项 |

周期产出：

- 可开始新组件实现的目录结构
- 可开始新 Store 实现的状态规范
- 明确不允许的依赖和 render 副作用

退出标准：

- 文档和代码目录约定一致
- 一个示例组件的规格能够独立指导实现和测试
- 没有未分配的公共架构决策

## C1：Theme、I18n 与环境

周期目标：建立 theme、density、locale、direction、platform 和 motion 的共享环境。

入口条件：C0 目录与架构冻结完成。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C1.1 | 实现语义 theme token | Light/Dark/High Contrast 表 | 三主题无硬编码组件色 |
| C1.2 | 实现 density token | Compact/Standard/Comfortable | 三密度控件高度和间距可切换 |
| C1.3 | 实现 `ThemeContext` | appearance、density、motion、tokens | 切换不丢失页面草稿 |
| C1.4 | 实现 I18n 接口 | messages、plural、number、date、list、relative time | 可切换中英文且不缓存过期文案 |
| C1.5 | 实现方向和平台 Context | LTR/RTL、OS、capability、scale、safeArea | Portal 和独立组件能读取环境 |
| C1.6 | 增加环境 Provider | 根组合 Provider 与局部覆盖 | 子树覆盖完整但不污染全局 Store |
| C1.7 | 建立主题和 locale 测试夹具 | Light/Dark、LTR/RTL、三密度案例 | 切换和卸载不残留订阅 |

退出标准：

- 任意占位组件都能切换主题、密度和语言。
- RTL 不依赖组件散落的 left/right 硬编码。
- 环境切换可由一批次更新，不触发逐组件 reload。

## C2：Primitive 与基础控件

周期目标：交付可复用基础组件和组件状态基线。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C2.1 | 封装 View、Text、Icon | primitive package 与语义类型级别 | 无业务文案和无随机像素 |
| C2.2 | 实现 Separator、Spacer、Badge、Avatar | 展示 primitive | 尺寸、密度、主题和 fallback 正确 |
| C2.3 | 实现 Button | variants、sizes、loading、disabled、selected、popup | 键盘、a11y、重复提交和三主题通过 |
| C2.4 | 实现 Checkbox | controlled checked/indeterminate/invalid | 三种值、keyboard、label 和 error 描述通过 |
| C2.5 | 实现 Switch | controlled checked 与事件回调 | off/on、disabled、a11y 和即时设置语义通过 |
| C2.6 | 实现 TextField | controlled value、草稿、校验、clear、submit | IME、blur、submit、invalid 和错误文案通过 |
| C2.7 | 实现 Tooltip | NSH 原生 anchor、hover/focus、dismiss | LTR/RTL、鼠标、键盘、关闭和描述通过 |
| C2.8 | 建立基础组件案例页 | 三主题、三密度、核心状态矩阵 | 截图可审查、无随机数据 |

退出标准：

- 以上组件全部是受控或明确为非受控初始值组件。
- 所有组件有规格、测试、案例和 testID。
- 组件不直接创建资源或注册全局监听。

## C3：表单与选择控件

周期目标：覆盖真实表单和选择场景，建立校验与草稿模型。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C3.1 | 实现 Radio/RadioGroup | 分组、方向键、受控值 | checked、disabled、invalid 和读屏通过 |
| C3.2 | 实现 Select | open/value/query 分离、搜索、清除 | highlight 与 selected 分离，关闭原因完整 |
| C3.3 | 实现 Combobox | query、候选、异步、IME、选择和取消 | 旧请求不覆盖新请求，空结果可恢复 |
| C3.4 | 实现 NumberInput/OtpInput/TimeField | 草稿、边界、分段、格式化、完成事件 | 输入中不提前提交，提交值与草稿分离 |
| C3.5 | 实现 Slider/Progress | range、步进、值文本、indeterminate | keyboard、drag、a11y、disabled 和状态通过 |
| C3.6 | 实现 DatePicker/Calendar | 单选、范围、最小最大、今天、预览 | 日期语义保留，RTL 和方向键通过 |
| C3.7 | 建立 Form Store 模板 | pristine、dirty、valid、invalid、submitting、failed | 重复提交合并，校验时机明确 |
| C3.8 | 增加表单案例页 | 受控表单、远程搜索、校验和提交失败 | 三主题、三密度、IME 与键盘可测试 |

退出标准：

- 所有正式值可由 Store 控制。
- 草稿、校验、提交和持久值状态明确。
- 异步输入不会残留旧请求或卸载后更新。

## C4：浮层、导航与窗口容器

周期目标：建立无原生交互重复实现的 Overlay、导航和 Window 层。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C4.1 | 实现 Portal/Overlay Root | 单一窗口 Overlay Host、层级和焦点所有权 | 弹窗只挂在当前 Window root |
| C4.2 | 实现 Popover/Menu/ContextMenu | anchor、placement、open reason、focus return | Escape、outside、快捷键、嵌套和焦点恢复通过 |
| C4.3 | 实现 Dialog/Sheet/AlertDialog | 受控 open、关闭原因、提交、取消、错误 | modal Tab 不逃逸，关闭后焦点恢复 |
| C4.4 | 实现 Toast/ToastStack | 队列、时长、pause、action、dismiss | 不抢焦点，切 locale 时文案更新，卸载清理 |
| C4.5 | 实现 Tabs/Toolbar/Accordion/Pagination | roving focus、自动激活、指示器、方向键 | Tab、Toolbar 和 Accordion 键盘行为通过 |
| C4.6 | 实现 Window adapter | open、close、placement、modal、result、reason | 同一 id 不重复打开，关闭原因完整 |
| C4.7 | 实现环境在子窗体中的传递 | 主题、locale、direction、平台和草稿规则 | 已打开子窗体切换 locale/theme 不丢草稿 |
| C4.8 | 建立跨窗口测试案例 | 传参、确认结果、关闭、parent close、resource 取消 | 父子窗口通信不传闭包和 native ref |

退出标准：

- Dialog、Popover、Menu 的状态机和关闭原因一致。
- 子窗体不从全局变量读取私有页面数据。
- 所有 Overlay 都能在 Light/Dark/High Contrast 和 RTL 下截图。

## C5：数据表面与复杂布局

周期目标：交付虚拟化、数据选择、树、分页和可调布局的稳定基线。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C5.1 | 实现 Table | 静态表格、caption、header、footer、row/cell | 语义角色和密集布局通过 |
| C5.2 | 实现 DataTable | columns、sort、fixed、resize、move、selection、range | 选择、激活、排序和列操作互不混淆 |
| C5.3 | 实现虚拟化行和稳定 key | key、row recycle、visible window | 滚动基准无空行、错行或无意重排 |
| C5.4 | 实现 Tree | 展开、选择、方向键、拖拽、虚拟化 | 稳定 node id，折叠和选择状态可恢复 |
| C5.5 | 实现 Pagination/List/Empty/Skeleton | 列表状态、分页、空状态和加载占位 | loading 保留尺寸，resource 状态一致 |
| C5.6 | 实现 SplitView/ResizablePanel | visibility、resize、collapse、layout持久化 | compact/double/detail only 和恢复布局通过 |
| C5.7 | 建立性能基准夹具 | bench 10k/100k row、排序、滚动、切主题 | 输出机器、DPI、DPI scale、后端和版本 |

退出标准：

- 长列表和表格使用原生虚拟化能力。
- row selection 与 row activation 分离。
- 性能基准可重复生成，不伪造跨平台结论。

## C6：Application Shell 与示例应用

周期目标：建立真实页面骨架和统一应用结构。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C6.1 | 实现 AppShell/Sidebar/PageHeader | 页面导航、标题、主区、侧栏和 overflow | 页面切换不重复主题和环境 Provider |
| C6.2 | 实现 CommandBar/FilterBar | 页面工具栏、筛选、重置、dirty | Store 派生筛选，不直接操作原生 Host |
| C6.3 | 实现 KpiCard/StatusBadge/Inspector | Overview 和详情组合组件 | 无硬编码业务文案和主题色 |
| C6.4 | 建立 route/store/domain 页面模板 | 新页面最小骨架和依赖方向检查 | 新页面只组合 framework + store + domain |
| C6.5 | 实现组件 Playground | 按组件切换主题、密度、locale 和状态 | 所有基础组件可单独展示和截图 |
| C6.6 | 完成第一版 Showcase 页面 | 展示 Primitive、Control、Composite、Overlay | Showcase 可用于视觉审查和组件回归 |

退出标准：

- 新页面不直接操作原生宿主。
- AppShell 和页面组合不创建重复 Context。
- Playground 支持三主题、三密度和中英文切换。

## C7：OpsBoard 页面迁移与窗口案例

周期目标：用真实页面验证全部状态和交互，而不是停留在组件演示。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C7.1 | 迁移 Overview | Kpi、Chart、Activity、Filter、CommandBar | 新组件无硬编码布局和文案 |
| C7.2 | 迁移 Orders | DataTable、筛选、分页、详情 Inspector | 选择与激活分离、筛选可恢复 |
| C7.3 | 迁移 Analytics | 图表、筛选、日期、表格 | 图表数据由 computed 派生，a11y 摘要可读 |
| C7.4 | 迁移 Settings | Form、Switch、Radio、Select、确认 Dialog | 草稿、提交、取消、失败和重试正确 |
| C7.5 | 增加子窗体案例 | 独立详情、编辑器、确认窗和 placement | 环境、关闭原因、资源取消和返回结果通过 |
| C7.6 | 完成 Showcase 与案例审查 | 页面截图、交互录像、缺陷清单 | 关键流程跨主题、locale 和窗口一致 |

退出标准：

- Overview、Orders、Analytics、Settings 至少完成迁移骨架。
- 每个页面都有 Store、Domain、View 和测试边界。
- 页面切换、主题切换和 locale 切换不丢数据。

## C8：质量、生态与候选发布

周期目标：达到可发布的首个框架候选包，不再增加主功能范围。

任务：

| 编号 | 任务 | 产出 | 验收 |
| --- | --- | --- | --- |
| C8.1 | 建立完整回归矩阵 | unit、interaction、a11y、snapshot、bench | CI 可重复运行并保存报告 |
| C8.2 | 补全组件文档和示例 | Props、状态机、keyboard、a11y、迁移说明 | 无组件没有公开入口和最小案例 |
| C8.3 | 冻结包和导出入口 | primitives、controls、composites、application、theme、testing | 根入口和 Experimental 子入口规则明确 |
| C8.4 | 添加模板和脚手架 | 页面、表格、表单、Dialog、Window 模板 | 模板生成后可直接通过类型检查 |
| C8.5 | 完成跨平台兼容矩阵 | Windows 主路径与 macOS/Linux/Web 限制 | 平台差异不伪装成同构 API |
| C8.6 | 完成首个候选发布清单 | changelog、breaking change、迁移说明、版本号 | 无未解释的 deprecated 或重大 API 变更 |
| C8.7 | 发布前复核 | 自审、快照、性能和资源泄漏复核 | 没有严重交互、a11y、生命周期或性能缺陷 |

退出标准：

- 所有 Foundation 组件达到稳定状态。
- 所有 Stable 组件通过回归门槛。
- Experimental 和 Platform-specific 在文档中明确限制。
- 可以生成第一个可供示例应用使用的包或 workspace 候选。

## 每周例行活动

| 活动 | 时间 | 产出 |
| --- | --- | --- |
| 周一任务评审 | 30 分钟 | 本周任务、依赖、验收和风险冻结 |
| 每日集成检查 | 15 分钟 | types、lint 和主案例是否通过 |
| 周三中期审查 | 30 分钟 | 检查交互、API、文档和平台风险 |
| 周五验收评审 | 60 分钟 | 代码、截图、测试、文档和基准一起审查 |
| 周五周期回顾 | 30 分钟 | 延期原因、风险、下周期优先级和未完成任务 |

## 风险与应对

| 风险 | 触发信号 | 应对 |
| --- | --- | --- |
| NSH 原生能力与文档预期不一致 | 类型或示例无法映射规格 | 回退到原生能力，不在 JS 模拟 |
| 组件范围膨胀 | 一个组件同时承载多个数据和业务职责 | 拆分 Primitive、Control、Composite 或 Application |
| 国际化切换丢失草稿 | 新 locale/provider 重新挂载页面 | 切环境快照，不重建业务 Store |
| 子窗体通信耦合 | 互相持有 window/store/ref | 改为 window result 或 domain event |
| 表格和树性能不达标 | 高帧率下降、重复渲染、无稳定 key | 先修数据派生和 row identity，再调整视觉 |
| 主题切换逐组件异步 | 切换花费数帧或出现局部闪烁 | 统一 Provider 快照和原生/批量 token 更新 |
| 测试只覆盖快照 | 截图通过但键盘和关闭失效 | 补 interaction、a11y 和 lifecycle 测试 |

## 持续任务清单

从 C1 开始，每个周期持续执行：

- [ ] 新组件有规格和最小案例
- [ ] 新组件有受控语义和 testID
- [ ] 新组件有 Light/Dark/High Contrast 状态
- [ ] 新组件有 Compact/Standard/Comfortable 或平台例外说明
- [ ] 新组件有 I18n/RTL 或明确不含文案的说明
- [ ] 新组件有 mount/update/unmount 生命周期测试
- [ ] 新组件没有 render 副作用
- [ ] 新组件没有未清理的监听、timer 或 resource
- [ ] 文档和公开导出同步更新
- [ ] 每周至少保存一份性能或回归基线

## 周期成功标准

一个周期只有在以下条件同时满足后才算完成：

1. 功能和交互完成。
2. 类型、lint 和测试通过。
3. 主题、密度、locale 和 a11y 已验证或平台限制明确。
4. 文档和案例同步更新。
5. 无新增资源泄漏或未取消异步任务。
6. 退出标准和已知风险都已经记录。

