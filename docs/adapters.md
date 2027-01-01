# 编辑、绘图、实验控件和平台入口

适用 NSH 0.11.1。从项目根目录运行 `nsh run cases/adapters-case.tsx`。也可以把 [EditingExample、PlotExample、PlatformExample、ExperimentalExample](../cases/adapter-views.tsx) 单独放进自己的页面。示例只读写内存，链接指向本页锚点。

[独立扩展](packaging.md#按需添加扩展)与核心包分开安装。编辑和绘图提供框架约定，实验控件、平台控件保留宿主 API。下表最后一列是扩大支持范围前还要补的验证。macOS、Linux、移动设备、终端界面和自定义宿主未实测。裁剪版运行时要在构建时保留所导入的 `editor`、`rich-editor`、`term`、`plot` 等特性。运行时的降级组件无法挽救模块导入失败。

## 文档和差异

```tsx
import { signal, View } from "nsh";
import { Editor, DiffView } from "maomi-ui-editor";
import { TextView } from "maomi-ui-editor/view";

export function Review() {
  const draft = signal("待发货");
  return (
    <View style={{ gap: 8 }}>
      <Editor accessibilityLabel="发货说明" value={draft()} onChange={draft.set} style={{ height: 120 }} />
      <TextView markdown="**核对** 发货时间后再提交。" />
      <DiffView accessibilityLabel="发货说明修改前后" before="待发货" after={draft()} style={{ height: 120 }} />
    </View>
  );
}
```

| 入口 | 行为、降级和生命周期 | 进一步验证 |
| --- | --- | --- |
| Editor | 父级同步接受 `onChange(text)`，保留旧值即可拒绝。无回调或 `readOnly` 时只能读取和选择。用 `onSelectionChange(selections)` 观察原生选区，行和 UTF-16 列从零开始。通过挂载期的 `EditorRef` 定位、执行命令，切换文档时清理补全请求及旧 ref。缺少编辑模块可在构建时改用 TextArea。 | 长文档、撤销、粘贴、IME、诊断、补全和读屏。只读限制用户输入，程序仍可替换内容。 |
| TextView | `markdown`、`html`、`document` 三选一，默认可选择，`links="report"` 固定只回报链接。可用 `onTaskPress` 更新上游文档。图片可能触发资源加载，外来内容可用 `renderImage` 显示替代文字。离开页面时结束流式请求，无法展示富文档时使用纯文本。 | 复制、复杂表格、长文档、图片失败和流式增量渲染。 |
| DiffView | `before/after` 为外部快照。通过 `layout="split"` 或 `"unified"` 切换展示，`onStatsChange` 给出新增、删除和块数，`onSelectionChange` 返回行范围或 null。宿主没有只读开关，框架只暴露比较用途的类型，ref 类型排除接受和撤销差异。卸载后丢弃 ref，缺少编辑模块时并排展示两段原文。 | 行选择、折叠、长文件滚动、注释和键盘操作。 |

Windows 0.8.1 连续输入时，原样回传每个旧的 `onChange` 值可能覆盖下一次输入。独立案例中可用 `app.type("id:adapter-editor", "Maomi UI")` 检查，旧写法曾显示 `Momi UIa`。当前适配器用初始值启动，只发送父级替换、转换或拒绝后的文本。原生宿主管光标、选区与历史。拒绝时的回写可能成为一次可撤销的编辑，保存和校验应在业务层独立完成。

## 图表

[RevenueChart](../src/workbench/application/RevenueChart.tsx) 从 [maomi-ui-plot](../src/extensions/plot/index.tsx) 导入 `Plot`、`PlotAxis`、`Bar` 和 `Line`。由调用方提供 `data` 和本地化的 `summary`，同时更新横轴格式化函数。两个周期的点数相同时也要更换函数，否则宿主可能复用旧标签。

| 入口 | 行为、降级和生命周期 | 进一步验证 |
| --- | --- | --- |
| Plot | 有数据时将摘要交给原生图表，`onHoverChange` 和 `accessibilityValue` 可报告当前点。优先展示 `loading`，其次为空数组展示空态，状态文字可用 `loadingLabel/emptyLabel` 覆盖。两种占位都卸载原生图表，保留 testID，加载时标记 busy。减少动态效果时禁用 motion。缺少绘图模块时使用摘要或数据表。 | 键盘浏览与 Escape、读屏逐点播报、大数据量、动画、对比度及 DPI。 |
| PlotAxis、PlotLabel、PlotAppearScope、Grid、Rule | 原生透传，随 Plot 子树卸载。坐标、格式、标注和动画作用域由调用方提供。标签太密时减少刻度并保留数据表。 | 轴标签有工作台回归，其余需验证缩放、双轴和标签重叠。 |
| Bar、Line、Area、Dot、Cell、Arc、Pie、RadialGrid、RadialLine、Sankey、Treemap | 保留各自的字段、比例尺和图元类型。数据层生成摘要，必要时使用明细表替代。卸载时释放业务层订阅。 | 营收柱状和折线图有业务覆盖，其余为原生导出，需逐项验证缺失值、交互和性能。 |

## 实验入口

DockArea、Carousel、ColorPicker 由 [experimental](../src/framework/experimental.ts) 导出。富文本从 `maomi-ui-editor/rich` 导入，表情从 `maomi-ui/emoji` 导入。没有统一的弹出、持久化和自动播放策略。

| 入口 | 行为、降级和生命周期 | 进一步验证 |
| --- | --- | --- |
| RichEditor | `createRichEditor` 建立会话，`editor` 绑定实例，`editable={false}` 供阅读。用 `cleanup` 解除订阅并释放自建会话。共享会话由创建方释放。降级为 TextView 或纯文本。 | 已测输入、全选加粗、撤销与重做、只读和 JSON 快照恢复。还要验证 schema 迁移、插件、复杂选区和文件粘贴。 |
| DockArea | 由外部保存布局，中心根节点用 split，tab 绑定稳定面板 ID。面板之外保存需要保留的草稿。 | 已测切换标签、关闭和重开编辑面板、恢复活动标签与左右分栏，以及[标签拖放与手柄调整](dock-drag.md)。键盘导航和跨版本布局迁移待测。 |
| Carousel | 配合 Content、Item、Next、Previous、Pagination、PaginationItem，名称都带 Carousel 前缀。一屏一张时 Item 宽度设为 100%。通过 `index/onChange` 同步，不启动定时器。可降级为静态列表。 | 已测下一页。还要验证拖动、循环、焦点、方向键及自动播放暂停。 |
| ColorPicker | `value/onChange` 更新预览，按 `onChangeEnd` 提交。ColorArea、ColorField、ColorSlider、ColorSwatch 共享父级颜色，关闭时丢弃未确认草稿。系统无取色器时 ColorEyeDropper 禁用，保留色值输入。 | 已测色板点击和选中态。还要验证通道转换、透明度、键盘和系统取色器。 |
| EmojiPicker | `query/onQueryChange`、`recent` 由外部维护，按 `onSelect` 返回的 base 更新最近项。关闭时释放查询、清理临时状态，缺字时可显示名称。 | 已测最近项显示。还要验证查询、键盘、肤色、字体回退和本地化。 |

### 富文本便笺

在仓库根目录运行 `nsh run cases/rich-editor-case.tsx`。在[便笺](../cases/rich-editor-case.tsx)中输入 `Plan`，按 Ctrl+A 后点击“加粗”。正文变粗，下方显示 `**Plan**`。点击“撤销”和“重做”，检查正文和 Markdown 一起变化。NSH 0.8.1 的 StarterKit 提供粗体标记，示例还通过 `styles.marks.bold` 显式指定字重 700。

点击“保存快照”，全选并删除正文，再点“恢复快照”。文字和粗体一起恢复。“更新快照”会覆盖前一份。快照通过 `getJSON()` 读取文档，用 `setContent()` 写回同一会话。它仅存于当前窗口，不包含选区和撤销栈。连续删除和恢复可能合并为一次历史操作。开启“只读”后，全选按退格键不会清空正文，工具栏同时禁用编辑和快照操作。

[专项回归](../tests/rich-editor.test.tsx)覆盖上述操作及正文实际解析字重。在 NSH 0.8.1 的 Headless、Windows、Web 各通过 2 项。运行 `nsh test tests/rich-editor.test.tsx`，加 `--target windows` 或 `--target web` 可检查对应宿主。

### 稿件工作区

运行 `nsh run cases/dock-area-case.tsx`。在[稿件工作区](../cases/dock-area-case.tsx)输入标题，切到“预览”并点“保存布局”。关闭编辑面板后再打开，标题仍在。点“恢复布局”，活动标签回到“预览”。

点“左右对照”和“更新布局”，再改标题。点“默认布局”回到单组标签，再恢复布局。此时左右两栏重新出现，预览显示的是刚改过的标题。关闭独立编辑栏再重新打开时，`addPanel` 把编辑标签加到现有标签组，需点“恢复布局”才能回到保存的分栏。

示例用 `layout` 和 `onLayoutChange` 管理 DockArea，草稿归工作区所有。只保留当前窗口内最近一次布局快照，关闭窗口会丢弃快照和草稿。[专项回归](../tests/dock-area.test.tsx)检查标签切换、两种布局下的关闭与重开、最新稿件内容和分栏坐标。运行 `nsh test tests/dock-area.test.tsx`，加 `--target windows` 或 `--target web` 复测对应宿主。

## 自定义窗体

从 `maomi-ui/platform` 导入 `CustomWindow`。它负责创建窗口、绘制边框和标题栏，并把拖拽、双击、调整大小和控制按钮交给桌面宿主。下面的保存操作可直接替换成业务回调。

```tsx
import { mount, signal } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { CustomWindow } from "maomi-ui/platform";

mount(() => {
  const saved = signal(false);
  return (
    <CustomWindow id="main" title="项目笔记" logo={<Text>猫</Text>}
      defaultSize={{ width: 720, height: 480 }} minSize={{ width: 420, height: 260 }}
      backdrop="popover" tintOpacity={0.62} shadow
      borderWidth={1} borderColor="#768eac" cornerRadius={10}
      actions={<Button label="保存" size="small" onPress={() => saved.set(true)} />}>
      <View style={{ flex: 1, padding: 20 }}>
        <Text>{saved() ? "已保存" : "待保存"}</Text>
      </View>
    </CustomWindow>
  );
});
```

| 需求 | 接入方式 |
| --- | --- |
| 标题与操作 | `title` 同步到系统窗口名。用 `subtitle`、`logo`、`menu`、`actions` 放置副标题、图标、菜单和按钮。用 `titleBarHeight`、`titleBarColor` 调整高度与颜色。见[工作台](../src/workbench/application/AppShell.tsx)。 |
| 边框与缩放 | `borderWidth={0}` 隐藏描边，`resizable={false}` 禁止用户缩放。普通窗口有四边和四角共八个缩放区。最大化、全屏时收起边框、圆角和缩放区。 |
| 窗口控制 | `minimizable`、`maximizable`、`closable`、`movable` 分别控制最小化、最大化、关闭和移动。设置 `closeOnPress={false}` 后可在 `onClosePress` 中询问是否保存。设置 `systemControls` 可让宿主负责按钮、外框与缩放区域，见[订单编辑窗](../src/workbench/application/OrderEditorWindow.tsx)。 |
| 系统材质 | Windows 11 22H2 及以上由 DWM 提供 `window`（Mica）、`sidebar`（Mica Alt）、`popover` 或 `hud`（Acrylic）。`backdrop="none"` 关闭材质。实际效果由系统和用户的透明效果设置决定。内容区铺满实色时，材质只在露出的区域可见。 |
| 透明窗体 | 创建窗口时传 `transparent`，使用自绘外框。Windows 切换透明通道需要重新打开窗口。运行中可用 `tintColor` 和 `tintOpacity`（0 到 1）调整背景，文字与按钮保持各自的不透明度。透明窗口的阴影由平台决定。见[透明窗体演示](../cases/adapter-views.tsx)。 |
| 主题与回退 | `ThemeProvider` 放在窗体外层。高对比度模式使用不透明背景。Web 使用页内标题和操作区，隐藏桌面按钮和缩放区。 |

已有 `<Window frame="none">` 可单独挂载 `<WindowTitleBar title="项目笔记" />`，由调用方布置缩放区域。已有 `titleBar={{ style: "hidden" }}` 的原生窗口可配合 `<WindowTitleBar systemControls title="项目笔记" />` 为系统按钮留出空间。

在 macOS 上，单击自绘的最大化按钮会放大到桌面可用区域，再点一次回到原来的位置和大小。为支持最小化，`CustomWindow` 会保留系统外框并隐藏系统标题栏。单独使用 `WindowTitleBar` 且需要最小化时，给外层 `Window` 设置 `frame="default"` 和 `titleBar={{ style: "hidden", controls: "app" }}`。运行 `nsh test --target macos --headless tests/custom-window.test.tsx` 可验证 Gallery 的三个操作。

在 Windows 用 PowerShell 7 运行 `./scripts/check-window-chrome.ps1` 检查原生命中区域、拖动位移、双击最大化、还原、最小化、子窗关闭和 DWM 材质。脚本启动测试专用窗口，截图在 `output/verification/window-chrome/`。运行 `nsh test tests/custom-window.test.tsx` 检查菜单、输入保留、主题与透明度，追加 `--target windows` 或 `--target web` 可复测对应宿主。

## 平台能力与资源

从 [platform](../src/framework/platform.tsx) 导入原生组件及 `PlatformGate`。直接导入的控件遵循宿主契约，不会自动套用守卫。WebView、Terminal、Video 和 Shader 从[独立扩展包](packaging.md#按需添加扩展)导入。预检时将扩展提供的函数传给 `PlatformGate`，例如 `feature={canMountWebView}`。也可单独调用 `await canMountWebView()` 或 `canMountTerminal()`。终端界面及名称和系统不匹配的自定义平台采取保守降级。预检只决定是否尝试挂载。宿主未提供媒体解码、可选模块或系统托盘的完整探测，构建配置或业务条件不满足时传 `enabled={false}`。

```tsx
import { Text } from "nsh";
import { PlatformGate } from "maomi-ui/platform";
import { canMountVideo, Video } from "maomi-ui-video";

export function LocalPreview(props: { src: string; mediaEnabled: boolean; title: string }) {
  return (
    <PlatformGate feature={canMountVideo} enabled={props.mediaEnabled} resourceKey={props.src}
      fallback={<Text>{props.title}</Text>}
      render={(fail) => <Video src={props.src} paused controls onError={fail} style={{ height: 180 }} />} />
  );
}
```

只有通过检查才调用 `render`。检查中可用 `pending` 占位。调用 `fail()`、禁用或替换资源会卸载旧子树。用 `resourceKey` 区分文件、网址或重试次数，旧回调不会使新资源降级。业务订阅在 `render` 所属作用域中注册 `cleanup`。适配器测试用模拟错误验证清理、重试和旧回调。独立消费工程另行验证本地视频与离线网页。

| 入口 | 平台条件、降级和生命周期 | 进一步验证 |
| --- | --- | --- |
| Window | 桌面窗口能力取 `nsh/desktop.isAvailable`。Windows、macOS、Linux 可尝试独立窗口，Web 使用页面内编辑器。用稳定 id 管理开关，关闭、父窗退出和卸载时都要能取消任务。 | Windows 和 Web 已核对守卫，另见[窗口流程](../tests/overlay-flow.test.tsx)。补多屏恢复、缩放和父子焦点。 |
| TitleBar | 仅桌面隐藏标题栏窗口使用，让宿主处理拖拽和窗口控制。其他场景保留系统标题栏。随窗口释放。 | 拖拽、双击、全屏和控制区避让。 |
| [CustomWindow、WindowTitleBar](#自定义窗体) | 桌面自绘窗体或保留系统控制区。Web 显示页内标题和操作。 | Windows 已验证拖动、双击和按钮，跨屏 DPI、macOS、Linux 待测。 |
| MenuBar | Windows、Linux 自绘标题栏读取 `Menu.setApplicationMenu`。macOS 用系统菜单，Web 用页内菜单。由应用统一设置并在结束时恢复。 | 守卫已测，菜单项、快捷键和系统角色待测。 |
| Tray | 桌面系统托盘存在时使用。Linux 还依赖桌面面板。应用根调用一次 `useTray(() => options)`，卸载时执行 `Tray.set(null)`。保留窗口内入口。 | [托盘计时器](tray.md)已测 Windows 图标注册、移除和重开，临时隐藏及恢复，Web 页内回退。Explorer 的图标和菜单点击待测。 |
| maomi-ui-terminal | 图形宿主并保留 term 特性。只负责显示和 `onData`，通过 ref 写入和读取。无会话时可显示静态日志。外部连接和进程由创建方关闭。 | 仅测试本地缓冲区读写。输入转发、复制、滚动、缩放和进程退出待测。 |
| maomi-ui-webview | 额外检查 `WebView.available()`，Windows 缺 WebView2 仍可能在挂载时失败。限制来源和导航，脚本与输入另查 `evaluateAvailable/inputAvailable`。失败显示摘要，离开时停止加载并解除消息订阅。 | 独立扩展与兼容包均在 Windows 和 Web 收到离线 HTML 的 onLoad，Headless 只验证挂载。授权拒绝、引擎缺失、导航和跨源消息待测。 |
| Video | 图形宿主、运行时媒体模块和可用编解码器，显式控制 paused，错误退回海报或说明。离开时卸载，忽略过期回调。 | [本地视频](local-video.md)已测 Windows、Web 解码、暂停、跳转播放、结束重播、切源失败与恢复。声音、系统音频焦点和长期资源占用待测。 |
| Canvas | 图形宿主按尺寸或读取的信号重绘。不要保留 draw 上下文。禁用时给出相同含义的文本，卸载时停掉外部动画。 | [双热源分布](graphics.md)已测 Windows 和 Web 的参数更新及缩放重绘。重绘性能和内存待测。 |
| Shader、ShaderEffect、ShaderTransition、ScreenEffect、ScreenTransition | 用 `feature={canMountShader}` 读取响应式 `shadersAvailable()`。复用源代码并只更新 uniforms，减少动态效果时停用，回退到静态内容。 | Windows 已观察到 Shader 等值线。Web 预检通过但曾显示空白，示例固定使用 Canvas。未验证其他效果、设备丢失或硬件加速。 |
| Scrollbar | 图形宿主通过 `scroll` 绑定目标 ref。自绘时关闭目标原生指示器，降级时恢复。不要跨页面保留失效 ref。 | 原生导出。拖拽、方向、长列表及键盘待测。 |
| NavStack、NavPage | 图形宿主可用 `createNavStack` 管理路由。桌面和 Web 自行提供 header，移动端有系统导航。栈内页面保持挂载，隐藏时暂停订阅，移出后清理。可降级为单页切换。 | 已测 push、pop 和 onChange。系统返回、浏览器历史、恢复和移动端手势待测。 |

## 复测

2026-12-26 在 Windows 使用 NSH 0.8.1 完成 `nsh check`。Headless 全量 107/107，Windows 和 Web 各通过 [10 个适配用例](../tests/adapters.test.tsx)及 [4 个工作台用例](../tests/workbench-flow.test.tsx)。Windows 连续输入额外复测 4 次，另在 1050 × 660 窗口检查了编辑器、差异文本、柱状图和画布。两端开发宿主仍提示忽略 Tokens，尚未逐控件验证主题对比度。报告及截图在本机 `output/verification/g4`，未提交。

运行 `nsh check` 和 `nsh test`。分别用 `nsh test tests/adapters.test.tsx --target windows`、`nsh test tests/workbench-flow.test.tsx --target windows` 检查独立视图和工作台，把目标改成 `web` 可复测浏览器端。自动化检查无障碍树及状态，实际读屏和对比度仍需人工验收。
