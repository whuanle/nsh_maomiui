# 官方 NSH 参考审计

审查基线：Native Shell 官方源码 `F:\sourcecode\nsh`，重点是 `examples/nsh-gallery-ui`、`examples/gallery` 和 `examples/gallery/tests`。本文件只总结可复刻的接口与设计模式，不复制官方组件的私有实现。

## 结论摘要

- 官方源码把“原生行为”和“视觉样式”明确分层：`nsh/base` 提供无外观的功能组件，`nsh-gallery-ui` 提供 Gallery 与网站演示共享的视觉规则。
- 官方 Gallery 不包含可发布的主题框架或控件包：`nsh-gallery-ui/package.json` 是私有包；它只供官方示例和网站复用。
- 可复刻的是公开组件、主题 token、状态 props、事件对象、响应式读取和 `nsh/test` 测试模式，不是其内部算法或私有样式实现。
- 现有项目文档大量描述了未来框架接口，但不能直接等同于当前官方源码的公开 API。需要以官方 `nsh/base` 类型和示例为准。

## 官方视觉模式

### 主题来源

官方主题来自两处：

- `examples/nsh-gallery-ui/theme.json`：Light/Dark token 和公共圆角、品牌色、窗口控制色；Gallery 的 `nsh.json` 通过 `theme` 指向该文件。
- `examples/nsh-gallery-ui/theme.ts`：把主题 token 映射为响应式调色板，并附加 finish、tone、radius、motion、hover、focus ring 和终端适配。

可复刻的原则：

- 颜色优先读取语义 token，不把颜色散落在组件里。
- Light/Dark 必须通过独立 token 平衡，不能只做颜色取反。
- finish 可描述渐变、阴影、边框和毛玻璃，但颜色仍来自主题。
- `colorScheme()` 和 `token()` 的读取应在响应式绑定中发生，主题切换会自然刷新依赖它们的样式。
- 终端模式不是普通平台的缩小版：图标、装饰、图表、阴影等可移除；间距按整行/整列的 Cell 对齐。

### 主要视觉 token

官方当前主题的关键语义包括：

- 页面与表面：`background`、`card`、`inset`、`raised`、`popover`、`sidebar`
- 文本与边线：`foreground`、`muted-foreground`、`faint`、`border`、`line`、`input`
- 品牌与状态：`brand`、`brand-fill`、`on-brand`、`primary`、`destructive`、`info`、`warn`、`up`、`down`
- 控件与选择：`field`、`track`、`knob`、`ring`、`accent`
- 图表：`chart-1` 到 `chart-5`
- 尺寸：`radius-card`、`radius`、`radius-control`

圆角以官方主题为准：当前主题是 card `12`、inset `10`、control `7`；按钮用 `radius.control`，不是现有文档中的固定 `radius.control=6`。

### 表面与密度

官方共享层的密度不是通用 Context 注入，而是按 `platform.desktop` 与触摸设备分支：

- 桌面按钮：small `24`、regular `28`、large `34` pt。
- 触摸按钮：small `36`、regular `40`、large `48` pt。
- 小控件会用 `hitSlop` 把实际触摸目标补到至少 `44` pt，不必须把控件视觉尺寸改大。
- Card 使用一个扁平表面：颜色、hairline、圆角，不叠加厚重阴影。
- 列表行、设置行、菜单项和弹出层分别使用各自的看齐规则；不要把一套页面容器的圆角叠加到内层控件上。

这些尺寸是官方 Gallery 的可复刻视觉模式，不是 NSH 全局强制密度。应用仍可覆盖共享组件的 `class`、`style` 或 parts。

### 状态反馈

- Hover：桌面使用低对比的文本色覆盖或组件自己的 finish，不用于禁用项。
- Active：视觉压下或不透明度变化，布局尺寸不变。
- Focus-visible：使用主题 ring、`outlineStyle` 和 halo；不是 JS 绘制光标或自行实现焦点。
- Disabled：原生组件负责不接收 Press 和不进入焦点；视觉层可降透明度或替换 finish。
- Selected/Checked：同时表达视觉和可访问状态，不只改背景色。
- Reduced motion：不位移、不弹跳、不缩放；离散状态可保留必要透明度或即时切换。

官方的按压反馈是原生的 `activeStyle` 加短过渡：离散状态可 spring，直接跟随指针的拖拽、滑块和滚动条不能为了动画而滞后。

## 可复刻组件模式

### Button

官方 `nsh/base` 的 `Button` 是行为组件：

- Props：`disabled`、`selected`、`selectedStyle`、`busy`、`expanded`、`hasPopup`、`accessibilityLabel`、`accessibilityHint`、`role`、`accessibilityState`、`hitSlop`。
- Events：`onPress`、`onPressDown`、`onPressUp`。
- 原生不定义颜色、尺寸、label 文案或主次外观。
- 应用通过 `style`、`hoverStyle`、`activeStyle`、`focusVisibleStyle`、`selectedStyle`、`disabledStyle` 和 `class` 绘制外观。

官方 Gallery 在其基础上提供：

- `primary`、`accent`、`secondary`、`ghost`、`danger`。
- small、regular、large。
- 图标按钮、圆形按钮、分割按钮和 ToggleButton。
- busy 时保留尺寸并展示 spinner；busy 本身不等于 disabled，应用仍应设置禁用以防重复 Press。
- selected 时 raised/ghost/filled 使用不同的“保持选中”反馈，而不是只叠加 hover。

复刻应从公开 `nsh/base` Button 开始，再添加应用或设计系统层；不要把外观逻辑移回 `nsh/base`。

### Choice：Checkbox、Radio 和选择卡片

官方共享模式：

- Checkbox 和 Radio 使用低于表面的井状轨道；选中时使用 citrus light finish。
- Checkbox 的 check/dash 会跨越填充和图标，避免不同状态之间突然替换。
- Radio 使用同心圆和 spring 放大的圆点。
- Choice 卡片是整个表面：off 为 raised，on 为 accent edge + accent tint。
- 可复刻入口是 `checkboxLook()`、`CheckboxMark`、`RadioRing` 和 `choiceTileLook()`；它们组合公开的 Checkbox/Radio，不替代其状态机。

应用接口应保留受控语义：`checked`/`value` 与 `onChange({ checked })`/相应对象回调，不把状态藏在视觉层。

### Color

官方 `nsh/base` 已提供 `ColorPicker`、`ColorArea`、`ColorSlider`、`ColorField`、`ColorSwatch` 和 `ColorEyeDropper`。官方共享层只负责布局和视觉：

- 饱和度/亮度区域使用色域面板和白环缩略；Track、Thumb、Copy、Dropper 使用统一控件 finish。
- HEX、RGB、HSL、HSB、OKLCH 的字段和格式菜单组成一组 joined field。
- 透明度为独立通道或独立字段，格式化文本使用 tabular 数字。
- 预设色块使用主题之外的实际内容色；它们是内容，不属于界面主题 token。
- Popover 触发器是一个字面量颜色 chip、格式化值和 chevron。

可复刻入口包括 `colorAreaLook()`、`colorSliderLook()`、`ColorFields`、`ColorPanel`、`ColorTrigger` 和 `ColorPopover`。复制、吸管和格式切换应继续由公开 base Component 或 NSH runtime 能力完成。

### DataTable

官方 `nsh/base` 的 `DataTable` 已提供双向虚拟化、固定列、排序、行/列/单元格选择、列宽、列移动、滚动、加载和键盘操作。数据只提供视口附近的行：

- `rowCount` 表示真实总行数；`data` 是 `dataStart` 开始的窗口。
- `onVisibleRowsChange({ range })` 报告视口所需范围，应用据此刷新窗口，不在 TSX 中手写行回收。
- 排序由 `sort` 和 `onSortChange({ sort })` 受控；表格只报告排序意图，应用负责排序数据并回写。
- `onSelectionChange({ selection })` 的选择是对象，可表示行、列或矩形单元格范围。
- `onRowPress`、`onColumnPress` 是对象载荷，包含行/列、modifier 和 press count。
- `ref` 提供 `scrollToRow`、`scrollToColumn`、`selection()`、`visibleRows()`、`visibleColumns()`、`fitColumn()`、`dump()`、`copy()` 和 `focus()` 等能力。

官方共享表格样式由 `dataTableClasses` 提供，主要模式是：

- 根表面、斑马行、muted header 和选中色都落在主题 token 上。
- 列标题、排序、resize handle 和 fixed edge 有独立 parts。
- `rowSelected`、`cellSelected`、`cellColumnSelected` 与激活态分开。
- 表格不接管应用的复杂多选；官方 demo 在应用侧维护行、单元格或列集合，并通过 `rowClasses`、`cellClasses`/列 `headerClass` 和 `cellClass` 表达。

### Toast

官方是三层组合：

- `nsh/base` 的 `ToastManager`：生命周期、超时、进入/退出状态、暂停和 dismiss 队列。
- `nsh/base` 的 `ToastStack`：锚点、叠放、展开、滑动和 Escape。
- `nsh/base` 的 `Toast`：语义根、swipe、starting/ending/swiping state class 和无障碍告知。

官方 Gallery 在此上添加应用级函数：

- `toast(content)`：显示并返回 `Promise<string | null>`；action 名称是 resolve 结果。
- `updateToast(id, change)`：原地更新类型、进度、文案或 duration。
- `dismissToast(id?)`：关闭指定或全部通知。
- `<Toaster />` 只挂载一次，放置在应用根中。

可复刻布局：

- 桌面：底部右侧，宽度约 `340` pt，最多显示三项，指针悬停展开并暂停。
- Touch：底部居中胶囊，避开安全区和工具栏，向下滑动；桌面向右滑动。
- Terminal：只在状态行展示 newest，不占布局，动作和关闭直接成文本行。
- Toast 不抢焦点；返回键继续由页面处理；Escape 由 ToastStack 关闭 newest。

## 实际可导入的组件和入口

### NSH 公共入口

实际的原生组件来自公开模块：

- 基础组件：`nsh/base`（如 `Button`、`Switch`、`Menu`、`Toast`、`ToastManager`、`ToastStack`、`DataTable`）。
- 原语：`nsh`（如 `View`、`Text`、`Scroll`、`Overlay`、`Image`、`Canvas`、`List`）。
- 桌面能力：`nsh/desktop`（如 `Window`、`TitleBar`、`Application`、`Menu`）。
- 移动能力：`nsh/mobile`。

类型和具体成员以官方声明与组件 spec 为准；不要把文档中的包装接口直接当成公开 NSH 类型。

### 官方 Gallery 共享入口

`examples/nsh-gallery-ui/index.tsx` 是官方示例内部导出入口，包含：

- 共享组件：`Button`、`ToggleButton`、`RoundButton`、`Toggle`、`Card`、`Section`、`Inset`、`Press`、`Sheet`、`Meter`、`Badge`、`Status`、`Stat`、`Segmented`。
- 视觉方法：主题、tone、finish、hover、focus、motion、button look、choice look、field look、menu look、overlay look、color look、data-table classes。
- 辅助模块：icons、popup、slider、scrollbar theme、tree、command、emoji、avatar、photo、sound。

但 `nsh-gallery-ui/package.json` 声明为私有，官方 README 明确它是仓库内部 UI 层，不是应用公开 API。复刻时可以借鉴模式和接口形状，不应声称直接发布或从 npm 导入该私有包。

### App 外观适配入口

`examples/gallery/ui.tsx` 是 Gallery shell 层，不是通用控件包。它可以复刻：

- sidebar、page header、desktop/phone 路由、theme toggle、direction、lazy demo page。
- `export * from "../nsh-gallery-ui"` 作为仓库内部聚合，不应当作 NSH 官方根入口。

## Theme、Context 与 Signal 用法

### Theme

官方当前写法：

```tsx
import { colorScheme, setColorScheme, token } from "nsh";

const dark = () => colorScheme() !== "light";
const text = () => token("foreground");
setColorScheme("dark");
```

官方 Gallery 把 `nsh.json` 的主题文件映射为共享对象；其 `colors` 和其他角色使用 getter 返回 `token(...)`，这样读取会进入响应式绑定。外观选择由 `appearance` signal 和 `setAppearance()` 更新 `setColorScheme()`。

官方没有名为 `ThemeContext`、`ThemeProvider` 或 `DensityContext` 的内置公开对象。可自行在应用中建立同名 Context，但这属于框架实现，不是当前 NSH 官方能力。

### Context

官方公开 Context API 是：

```tsx
import { context } from "nsh";

const Market = context("none");

<Market.Provider value="NASDAQ">
  {/* 下树可调用 Market() */}
</Market.Provider>
```

Context 适合稳定的环境或局部配置，也可提供 signal，让下树读取可变值。官方 RichEditor node-view 测试就是由 Provider 包住原生组件，node-view 子组件调用 `Market()`。

不要把高频数据表、数据缓存、平台 ref、Store 和可变服务实例塞进 Context。跨独立 Window 不应假设自动继承；需要时在 Window factory 中重新 Provider。

### Signal

官方模式：

- `signal()` 保存局部或应用状态：调用读取、`.set()` 写入、`.update()` 派生写入。
- `computed()` 派生过滤、排序、聚合和校验结果，不手动维护重复状态。
- `effect()` 负责计时器、网络、ref 命令等副作用，并用 `cleanup()` 释放资源。
- `batch()` 用于一次提交多个相关更新。
- `untracked()` 在追踪作用域中读取不参与依赖的快照。

组件 body 默认只运行一次；jsx 绑定、style getter 和组件 prop 中的闭包才按读取到的 signal 重跑。不要在组件 body 读取 signal 后把普通变量回填到 JSX，再期待它自动更新。

## 测试方式

### 官方 Gallery 测试入口

测试位于 `examples/gallery/tests/*.test.tsx`，fixture 位于 `examples/gallery/tests/fixtures/*.tsx`；共享 UI 另有 `nsh-gallery-ui/tests/App.tsx`。

典型模式：

```tsx
import { beforeEach, expect, open, test } from "nsh/test";

beforeEach(async () => {
  app = await open("../App.tsx", { platform: "macos", width: 1000, height: 700, clock: {} });
  await app.press("role:button[DataTable]");
});
```

官方测试使用真实 NSH headless engine，不在 JS 中模拟原生 host。常用能力包括：

- `open()`：打开入口、指定 platform、viewport、colorScheme、clock、storage。
- `press()`、`longPress()`、`rightClick()`、`drag()`、`hover()`、`scroll()`。
- `keyboard.press/down/up/type/paste`：键盘、快捷键、IME 等交互。
- `waitFor()`、`wait()`、`clock.runFor()`、`clock.pause()`/`resume()`：等待状态或推进受控时钟。
- `texts()`、`shows()`、`count()`、`layout()`、`spanStyle()`、`enabled()`、`selected()`、`clipboard()`。
- selector 形式包括 `role`、`label`、`text`、`id`、组合选择器和正则文本。

测试应覆盖：

- 受控与非受控值。
- disabled/busy/invalid/selected/checked 状态。
- keyboard、IME、drag、swipe、modifier 和关闭原因。
- Toast 时长、暂停、dismiss、action 和退出。
- DataTable 虚拟行、远距离滚动、排序、选择、横向条和列操作。
- Light/Dark、phone/desktop、Terminal 和 high-DPI/viewport 变化。
- 截图与自动化语义检查同时存在；截图不能替代交互。

官方建议用入口命令运行：

```powershell
nsh test examples/gallery/App.tsx --trace
nsh test examples/gallery/tests/button.test.tsx
nsh test examples/gallery/tests/data-table.test.tsx
nsh test examples/gallery/tests/toasts.test.tsx
```

具体测试文件是否能直接传给 CLI，以仓库当前 CLI 能力为准；若只跑整个 Gallery，仍可使用入口应用和环境变量选择 demo。

## 禁止事项

- 不抄官方源码的私有实现、核心算法、内部数据结构或私有协议。
- 不把 `nsh-gallery-ui` 声称为已发布的公共组件库或直接发布其私有包入口。
- 不在 `nsh/base` 增加外观、默认颜色、固定尺寸、品牌图标或内置文案。
- 不把 base Component 的功能逻辑重新写成 JS；焦点、滚动、虚拟化、编辑和选择优先交给 NSH。
- 不手写 `d.ts`、协议常量或按钮/表格/Toast 的状态枚举；公开声明应由 Rust spec 或官方类型生成。
- 不用硬编码颜色替代 theme token，也不要把高频状态表和业务 Store 放进 ThemeContext。
- 不用 `visible/onRequestClose`、裸值事件或多个位置参数替代官方的受控和对象事件形状。
- 不给普通组件散落未定义的随机像素；尺寸和间距应有语义或共享视觉规则。
- 不把所有浮层都实现成模态 Dialog；Toast/Popover/Menu/Sheet 的焦点和生命周期语义不能互相混同。
- 不假设独立 Window 自动继承父窗口 Context；跨窗口不要传递 JSX、闭包、Signal、ViewRef 或私有组件实例。
- 不在测试里用 JS 模拟 native host、全局鼠标或键盘；使用 `nsh/test`。
- 不把截图快照当成唯一验收标准。

## 与现有项目文档冲突的地方

### 主题和密度

- `docs/12-theme-tokens.md` 提出的 `ThemeContext`、`DensityContext`、`ThemeProvider` 和三密度数值不是官方当前公开 API。
- 现有文档把 radius 固定为 small `4`、control `6`、panel `8`、overlay `10`；官方 Gallery 当前主题是 control `7`、inset `10`、card `12`，并允许 terminal 和平台分支调整。
- 现有文档中的 medium 按钮尺寸等数值与官方 Gallery 的 desktop/touch 分支和官方 `nsh/base` 无外观原则不完全一致。
- `docs/12-theme-tokens.md` 要求 High Contrast；官方示例明确展示 system/light/dark 的外观切换，但未形成可复刻的完整 High Contrast Gallery 模式。若项目要做三主题，需要另作工程规格并验证官方是否提供相应环境能力。
- 文档使用“px”，官方公开运行时长度概念是 points；在用户复刻 TSX 视觉时应按 point 写，并保持平台自适应。

结论：保留语义 ThemeContext 的架构意图可行，但需要明确为应用自建 Context，不应写成现成 NSH Provider；密度应先按 pointer/touch/terminal 建立共享规则，再决定是否增加完整密度 Context。

### Button 回调和状态

- `docs/11-core-component-specs.md` 使用包装 Props `loading`、`appearance`、`size=medium`；官方 NSH 原生 Props 是 `busy`、`disabled`、`selected`，应用层负责 `variant/kind/size`。
- 项目文档中的 `onChange` 在有些示例写成裸 bool；官方 `Switch.onChange` 的示例载荷是对象 `{ checked }`，NSH 的事件规则要求一个对象，即使只有一个字段。
- 官方 Button 的 busy 由应用按需要同时设置 disabled；文档仅说“busy 映射为 disabled”，容易丢失官方允许保留焦点但拒绝 Press 的语义。

结论：下一版组件规格应区分原生类型和应用包装类型，不把官方 `nsh/base` 的状态名改成另一个框架词汇。

### Checkbox、Switch 和受控语义

- 项目文档的受控回调示例仍包含 `onCheckedChange(next)`、`onSelectedChange(keys)` 等裸参数写法，与官方主流事件形状不一致。
- 官方切换事件应向 `onChange({ checked })` 对齐；值选择组件按组件字段命名载荷，如 `onSelectionChange({ selection })`。
- 文档要求包装组件提供 `indeterminate`、`invalid` 等状态，但具体字段需以官方组件声明核对，不应先假设字段存在再实现。

结论：现有文档的受控语义方向正确；参数形状和具体字段需要按官方声明修正。

### DataTable

- `docs/11-core-component-specs.md` 的 `rows/getRowId/selection=readonly string[]/onSelectionChange(keys)` 与官方实际接口不一致。
- 官方接口是 `data + dataStart + rowCount`、`DataTableSelection` 对象、对象式 press event、`onVisibleRowsChange({ range })` 和 `ref` 方法。
- 文档说筛选由 Store 完成、但官方 DataTable 本身没有固定筛选模型；筛选仍由应用维护或结合原生能力实现。

结论：需要重写项目 DataTable 包装规格，以官方事件对象和虚拟分页契约为核心，并保留应用侧 row/cell/column selection 分离。

### Toast

- `docs/09-component-inventory.md`、`docs/18-component-detail-matrix.md`、`docs/20-overlay-window.md` 对 Toast 的队列状态描述方向正确，但把架构硬定为 `ToastStore` / titleKey 等应用接口。
- 官方提供的是 `ToastManager + ToastStack + Toast`，生命周期和入口函数可由应用模块封装，不要求 `ToastStore` 名称或全局 Context。
- 官方的 action 是关闭并 resolve 返回 `string | null`；现有文档未记录这一 Promise/undo 交互形态。
- 官方 Toast 明确支持 swipe、悬停暂停、至多可见项、terminal 状态行和非模态回退；这些应优先纳入验收，不只是队列状态机。

结论：保留 Toast 不抢焦点、文案可国际化、资源释放等约束，但不要把官方三层组件和项目 Store 当成互斥或必须替代关系。

### Context、Portal 和跨 Window

- 项目文档对 Context 分层、跨窗口重新 Provider 和不跨窗口传 Signal 的方向与官方一致。
- 但现有文档中未记录官方实际的 `context(defaultValue)`、`<Ctx.Provider value>` 和调用 Context getter 的用法，应补充到项目架构文档。
- “弹窗、Sheet、Popover、Toast 使用统一 Overlay Host”可能过度表达；官方上层组件本身可组成各自 overlay，`nsh/base` 管理行为，应用或框架再提供统一宿主。

结论：保留跨 Window 环境快照原则，补充实际 Context 代码，不强加不存在的全局 Overlay/Environment 类名。

### 测试规格

- `docs/15-testing-quality.md` 的目录建议与官方 Gallery 布局不完全一致；官方参考是 `examples/gallery/tests/*.test.tsx` + `fixtures/`，不是组件源码旁的 `.spec.ts`。
- 文档要求截图矩阵和 JS 模拟 host 是辅助或补充，官方的主方法是真实 `nsh/test` headless app 和 `clock` 控制。
- 项目测试规格应补充官方已有的 `waitFor`、`clock`、`layout`、`spanStyle`、`clipboard`、`drag`、`hover`、`scroll` 和 selector 能力。

结论：保留质量门禁，目录和 runner 以官方 Gallery 实践为模板后再落地。

### 包和兼容策略

- `docs/16-package-api-policy.md` 可以保留为项目框架包策略，但不能把官方私有 `nsh-gallery-ui` 误写成稳定公开入口。
- 官方不复制 `.d.ts`、不手写协议常量、公开 Rust 组件使用 spec/宏生成；项目包策略应遵循同一方向。
- 项目文档中的依赖方向和拆包是框架目标，不是 `nsh-gallery-ui` 当前的包结构。
