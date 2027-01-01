# Maomi Editor 多文档编辑器

从仓库根目录运行 `nsh run apps/editor-studio`。使用 NSH 0.11.1 和仓库内的 `maomi-ui`、`maomi-ui-editor`。主窗口直接打开可编辑的《山谷手记》。点击左侧的示例或「我的文档」切换，每份文档有独立的草稿、选区、撤销历史和阅读位置。窗口缩窄后从「文档目录」打开侧栏。

## 逐页验收

| 页面 | 可试操作 | 对应源码 |
| --- | --- | --- |
| 图文笔记 | 选中文字，试标题、粗体、斜体、删除线、列表和链接。滚动到照片下的表格，在单元格内增删行列 | [RichEditor](../apps/editor-studio/Note.tsx) |
| 代码编辑 | 在 [light.ts](../apps/editor-studio/samples/light.ts) 中查找「山脊晨光」，替换后查看审阅，返回后撤销。可切换行号、空格与换行 | [Editor](../apps/editor-studio/Source.tsx) |
| Markdown | 在宽窗口分栏编辑[山谷拍摄指南](../apps/editor-studio/samples/field-notes.md)，右侧实时排版。切换源码和阅读核对列表、表格、代码块和链接 | [Editor 与 TextView](../apps/editor-studio/Reader.tsx) |
| HTML 阅读 | 把[信件](../apps/editor-studio/samples/letter.html)切到源码，修改标题后切回阅读。只排版基础标记，不执行脚本或应用页面 CSS | [TextView 的 html 输入](../apps/editor-studio/Reader.tsx) |
| 差异审阅 | 查看示例原稿与草稿的 6 行新增和 5 行删除，在双栏和单栏间切换，展开上下文，跳到前后修改处 | [DiffView](../apps/editor-studio/Review.tsx) |
| 使用指南 | 查看按操作系统生成的快捷键、文件格式与限制 | [TextView 的 document 输入](../apps/editor-studio/Reader.tsx) |

点击右上角「示例代码」进入只读视图，默认定位到当前组件。用文件下拉框切换到其他模块，点击「复制代码」复制当前源文件。「返回」继续原来的操作。源码从应用资源读取，断网可用。样例数据由 [Samples.ts](../apps/editor-studio/Samples.ts) 和 [samples](../apps/editor-studio/samples) 提供。样式对应的 `.css.ts` 由 Gallery 的 CSS 文件生成，修改样式后在仓库根目录执行 `node scripts/check-gallery.mjs --write`。

## 自定义工具栏

点击「查找替换」右侧的调节图标，试用隐藏、排序、文字标签和自定义命令。图文和源码分别自动保存到本机，修改工具栏无需保存当前文档。开发者可从[工具栏接入指南](editor-toolbar.md#保存和恢复布局)复制最小示例，或在「示例代码」里查看 `Tools.tsx` 和 `ToolbarSettings.tsx`。

1. 在图文笔记中添加「插入时间」，上移到「表格」之前，打开按钮文字。点击「完成」。
2. 切换到代码示例，隐藏「缩进」并添加「切换注释」。退出整个应用，用相同的应用标识重新启动。
3. 打开两个示例，核对按钮顺序及文字显示。只在图文页点击「恢复默认」，再次重启，源码工具栏应保留上次的设置。

独立应用使用 `maomi.editor.toolbar.note` 和 `maomi.editor.toolbar.source` 两个键。设置面板会显示保存结果。写入失败时可重试，正常退出前会等待写入完成。应用支持传入 `<Workspace toolbarStorage={storage} />` 接管读写。

## 使用本地文件

「新建」可创建图文、代码、Markdown、HTML 或纯文本。「打开」使用系统文件选择器，无需设置磁盘根目录。打开已有文件后，第一次保存会再次请求目标位置以取得写入权限。选择原路径会覆盖原稿。建议先用副本体验。示例在首次保存后转入「我的文档」，再次点左侧示例可以打开全新副本。

1. 打开 [greeting.ts](../tests/editor-data/greeting.ts)，按 Ctrl+F 查找“下午好”并替换为“早上好”。点击“审阅”核对改动。回到“编辑”仍可撤销和重做，按 Ctrl+S 保存，Ctrl+Shift+S 另存，Ctrl+O 打开。macOS 对应 Command 组合键。选中多行后，Tab 缩进、Shift+Tab 反向缩进，Ctrl+Z 撤销，macOS 可按 Command+Shift+Z 重做。
2. 打开 [brief.md](../tests/editor-data/brief.md)，选择“阅读”检查标题、加粗、链接、列表、代码块和表格。阅读页使用 TextView，链接只报告地址，返回源码时保留原编辑器，再次阅读会恢复本篇文档的纵向偏移。编辑或缩放导致内容重排时，偏移不跟踪具体段落。Markdown 源文不会转换为富文本树。
3. 点击“新建 → 图文笔记”，输入标题，全选并加粗。选中文字后点击“链接”，输入完整 HTTP(S) 地址，应用后继续写作。地址中不能携带登录信息。按 Ctrl+B 切换粗体，“列表”将选区转为无序列表。使用“图片”插入 PNG、JPEG、GIF 或 WebP，用 Tab 遍历表格。选区进入表格后可插入和删除行列、切换表头。保存到 `.maomi`，重启后重新打开。笔记以版本 1 JSON 保存完整文档树和内嵌图片，单图限制 2 MiB。审阅显示结构化 JSON，内嵌图片按内容分配编号，同一张图在两侧编号相同，磁盘文件保留完整图片数据。请勿把笔记当作普通 Markdown。
4. 源码和图文均支持 Ctrl+F。再次按快捷键会返回已打开的查找框。“上一处”和“下一处”在结果间跳转。图文按正文查找字面文本，保留图片和其他结构。要替换一处，先选中匹配再按“替换”。“全部替换”只需一次撤销。收起查找栏可继续输入。
5. 「•••」菜单提供另存为、字号和关闭文档。按 Ctrl+W 或 Command+W 关闭当前文档。退出窗口时会逐份询问未保存的修改，可以保存、放弃或取消。若在最后一份上取消，先前选择放弃的草稿也仍可编辑。保存失败时保留草稿，另存到其他位置即可恢复。关闭后不自动恢复未保存内容，重启后用「打开」选择已保存的文件。

[独立窗口](../apps/editor-studio/App.tsx) 将退出请求交给 [Documents.ts](../apps/editor-studio/Documents.ts) 检查。[工作台和 Gallery](../cases/editor-studio.tsx) 共享编辑组件，嵌入的是单文档版。在组件演练中搜索 RichEditor，或运行 `nsh run cases/editor-studio-case.tsx`。单文档版新建和打开会替换当前文档，替换和离开页面也会先检查未保存改动。嵌入的应用可在路由守卫中等待 `EditorStudio` 的 `onGuard` 回调提供的异步检查。

## 接入与限制

`maomi-ui-editor` 导出 `createEditorDocument`、`EditorDocument`、`EditorFiles` 和 `EditorFileError`。用 `EditorFiles` 接入自己的读写后端。编辑器接收去掉 BOM 且换行为 LF 的正文，保存时恢复 UTF-8 BOM 与统一的 CRLF 或 LF。拒绝混合换行、含 NUL、非法 UTF-8 或超过 8 MiB 的文件。写回原路径前重新读取并比较原文，写后再次读取核对，只有成功时才推进基线。检查期间若有新编辑，`save` 返回 false，应用应阻止关闭。单路径授权不授予临时文件权限，示例使用 NSH 直接写入，无法保证断电原子性，也不能排除比较与写入之间的外部竞态。需要事务写入时在应用中替换适配器。

```tsx
import { Editor, createEditorDocument, type EditorFiles } from "maomi-ui-editor";
import { Button, View } from "maomi-ui";

export function Draft(props: { files: EditorFiles; target: string; report: (message: string) => void }) {
  const doc = createEditorDocument();
  return <View style={{ flex: 1 }}>
    <Editor value={doc.text()} onChange={doc.text.set} accessibilityLabel="草稿" style={{ flex: 1 }} />
    <Button label="保存" disabled={doc.saving()} onPress={async () => {
      try { props.report(await doc.save(props.files, props.target) ? "已保存" : "仍有改动"); }
      catch { props.report("保存失败，草稿已保留"); }
    }} />
  </View>;
}
```

`maomi-ui-editor/rich` 的 `createNoteSession(source?)`、`serializeNote(session)` 和 `insertNoteImage(session, image)` 处理版本、表格、链接及图像。查找使用 NSH 的 search 插件，按需通过同一包的 setSearchState、findNext、findPrev、replaceNext、replaceAll 命令驱动。会话随当前文档释放。连续输入时仅更新改动标记和工具栏状态，避免每次按键转码图片。重做栈深度变化时会核对整篇图文，撤销或重做回已保存内容后即清除「未保存」。保存、审阅和关闭也会检查实际内容。关闭不保存选区、撤销栈或未保存草稿。

## 独立应用验证

在仓库根目录运行以下命令。最后两条在独立应用目录执行，复制用例使用引擎的测试剪贴板。

```sh
nsh check apps/editor-studio
nsh build --release apps/editor-studio
nsh test tests/editor-app.test.tsx tests/editor-toolbar.test.tsx tests/editor-persistence.test.tsx tests/editor-studio.test.tsx tests/rich-editor.test.tsx
nsh test --target macos --headless tests/editor-app.test.tsx tests/editor-toolbar.test.tsx tests/editor-persistence.test.tsx tests/editor-studio.test.tsx tests/rich-editor.test.tsx
node bench/editor/roundtrip.mjs
node bench/gallery/replay.mjs editorStudio
cd apps/editor-studio
nsh test App.tsx < ../../bench/editor/references.steps
```

2027-01-01，macOS 27.3.1 arm64，NSH 0.11.1。测试引擎与 macOS 原生宿主各通过 32 条用例，覆盖保存目标冲突、取消退出、模式切换、独立撤销栈、主题、窄窗口、工具栏和布局恢复。窗口退出请求在模拟桌面引擎内测试。独立应用的 19 份参考源码均可复制，Gallery 的编辑器示例通过源码比对、编译和独立运行。

磁盘回归在 AppKit 隐藏宿主中启动 10 次独立进程，路径由测试适配器提供，文件由 NSH 读写。核对 TypeScript 原文、图文 JSON、图片字节、拒绝写入后另存和阅读位置恢复。最后一轮同时打开两份长文，四轮交替输入和粘贴，分别另存并核对全部源码、图文树和内嵌图片。输出目录为 `output/editor-*/`，内有 `restored.png`、`denied.png`、`source-selection-light.png`、`rich-selection-dark.png`、`switching.log` 等操作截图和日志。

| 文件 | 打开 | 输入和后续操作 | 进程内存采样（初次 → 峰值 → 末次） |
| --- | --- | --- | --- |
| 10,000 行源码，262.6 KiB | 430 ms | 输入“// 中文”176 ms，10 次 Page Down 共 1,636 ms | 48.5 → 148.5 → 138.8 MB |
| 12 组图文和表格，283,719 字节 | 449 ms | 输入和粘贴 372 ms，查找 436 ms，跳转 5 次共 1,029 ms | 48.7 → 124.9 → 124.9 MB |
| 两份长文同时打开 | 未单独计时 | 4 轮切换、输入、粘贴共 4,568 ms。每次滚动 240 点，源码和图文各 10 次，分别用时 5,452 ms 和 5,548 ms | 48.8 → 176.6 → 164.8 MB |

以上为单次运行，含自动化等待和初始示例。源码和图文滚动结束前最后一次采样的平均帧耗时分别为 0.90 ms 和 1.52 ms。采样只反映这一段渲染开销，不能据此推断单键延迟或连续滚动帧率。明暗主题下能辨认两份文档的选区，切换后选区和正文均保留。

图文封面原来固定为 600 点，500 点窗口会裁掉右侧。现在使用 `createNoteSession(source, { renderImage })` 按正文宽度调整显示，1180 点窗口中显示为 650 × 395，缩到 500 点时为 432 × 262.5。测试核对缩放后文档仍没有改动。源码区去掉多余的行号栏上边距后，行号与正文首行对齐。

## 早期单文档验证记录

```sh
nsh test tests/editor-studio.test.tsx tests/rich-editor.test.tsx
nsh test --target macos --headless tests/editor-studio.test.tsx tests/rich-editor.test.tsx
node bench/editor/roundtrip.mjs
```

2026-12-31，macOS 27.3.1 arm64，NSH 0.11.1。前两组各通过 13 条用例，覆盖窄窗口、表格操作、组合输入、中文查找替换、键盘缩进和撤销、磁盘冲突、保存失败、非法链接和图片等。另有独立工程脚本，每轮创建 `output/editor-*/data` 且只授予该目录读写权限。自动指定测试文件路径，图片选择回调提供仓库的 `dawn.png`。其余编辑、磁盘读写、应用重启和截图使用真实 AppKit 隐藏宿主。脚本分九次启动进程，截图由隐藏宿主在进程内绘制，原始日志和临时文件保留在输出目录。

- 编辑 TypeScript 文件，查找替换、审阅、保存后从新进程打开，和预期源码逐字比较。
- 从空白图文输入中文标题、正文、列表、链接、图片和表格。执行中文替换、撤销、重做，保存后逐项检查链接目标、列表数量、图片原始字节、表格行列和单元格，再启动新进程，验证粗体样式和重存的完整 JSON。
- 对允许目录外的临时副本尝试写入。宿主返回 ERR_ACCESS_DENIED，原文件不变，草稿保留，按 Command+Shift+S 另存至允许目录后与预期一致。此项验证 NSH 文件权限，未改动系统目录权限。
- 在同一窗口将 Markdown 阅读页下滚 420 点，再回到源码和阅读页。修复前预览顶部纵坐标从 −300 回到 120，修复后保持 −300。新建文档独立计数。另用六份巡检简报拼接的长文核对暗色主题中的代码块、列表、表格和链接。

一次 10,000 行、262.6 KiB 源码运行中，点打开至文件名可见 416 ms，自动输入“// 中文”303 ms，十次 Page Down 用时 1,637 ms。宿主内存采样从启动期 32.9 MB 增至翻页结束 108.1 MB，翻页期间记录的最大帧耗时 14.79 ms。这些墙钟时间包括自动化等待，不代表单键延迟或连续滚动帧率。macOS 的 NSH 轮滚输入步骤不可用，改用翻页键。

另一次混排测试打开 283,719 字节的文档，内含 12 组图文和表格。打开耗时 408 ms，输入“新稿”并粘贴“记录”耗时 506 ms，查找“远山”得到 12 处结果耗时 438 ms，五次跳转共 805 ms。采样内存从 33.4 MB 增至 117.6 MB。此组同样包含自动化等待，结果按单次观察记录。

## Issue #3 验收核对

2027-01-01 对照 [Issue #3](https://github.com/whuanle/nsh_maomiui/issues/3) 的五项条件。编辑器案例、工具栏定制和布局恢复已通过用户验收。

| 验收项 | 本地结果 | 证据和缺口 |
| --- | --- | --- |
| 工作台入口、启动、示例和本地文件 | 已具备 | [工作台入口](../cases/editor-studio.tsx)、[示例文件](../apps/editor-studio/samples)和上方使用说明 |
| 桌面编辑、图文创作、保存和重启 | 已验证 | [磁盘回归](../bench/editor/roundtrip.mjs)与前台文件对话框复核均通过。覆盖源码、中文、格式、链接、表格和图片 |
| 输入、快捷键、焦点及写入失败恢复 | 部分验证 | 已验证撤销重做、切换、拒绝写入后另存和系统粘贴。待核对真实拼音候选、系统复制到粘贴的完整操作 |
| 性能、优化对比与截图 | 已有实测记录 | 上方记录文件规模、耗时、内存和采样范围。保留明暗主题选区、滚动和修复对比截图。单键显示延迟和长时滚动可继续细测 |
| 回归、文档和关联问题 | 部分完成 | 上方列出回归命令和接入文档。下方为待拆分的问题，尚未发布到 GitHub |

### 前台复核与修复对比

在独立应用标识的 macOS 前台窗口，用系统对话框打开 `greeting.ts` 的临时副本。通过系统剪贴板粘贴两行中英文，撤销、重做，首次保存确认覆盖测试副本，核对磁盘全文。新建图文后先取消一次选图，正文保持不变。再从系统对话框选择 `dawn.png`，保存笔记，核对内嵌图片与原文件字节。退出进程再打开两份文件，中文、换行与图片显示均保留。

| 操作 | 修复前 | 修复后 |
| --- | --- | --- |
| 从侧栏切回源码或图文，直接键入一个字符 | 焦点停在窗口，首键丢失 | 焦点回到该文档的原选区。宽窗口和 500 点抽屉下都可续写，查找框仍可接收输入 |
| 图文撤销或重做回保存版本 | 「未保存」一直显示到审阅或关闭检查 | 标记即时清除。撤销后另写内容仍显示「未保存」 |

### 待拆分的复测项

- **源码组合事件**。在测试窗口调用 `app.compose("id:studio-code", "guangzhou")`，预览中会出现拼音，源码值不变。AppKit 隐藏宿主未发出可观察的源码 onCompositionChange。图文同一操作可触发事件，选字时暂停保存和关闭，取消后恢复。已测组合开始、取消和后续中文输入。请在前台用真实拼音候选确认提交、取消和切换焦点，期望未确认部分不写入磁盘，已确认内容只写一次。源码保存前请先确认候选。
- **复制与粘贴快捷键**。用测试宿主新建源码，输入两行中文，按 `mod+a`、`mod+c`，再按 `mod+n`、`mod+v`。测试剪贴板与原文一致，但第二份文档仍为空。把复制结果交给 `app.paste` 可以保留全部字符和换行。前台已验证系统粘贴，仍需完整复测从编辑器复制到另一份文档、粘贴、保存和重开。预期原文不变，目标文档逐字一致。
- **长时输入与滚动采样**。打开脚本生成的 `large.ts` 和 `mixed.maomi`，持续交替输入、搜索和滚动，记录按键到画面更新的延迟、滚动掉帧和内存变化。预期无丢字、跳位或持续增长的内存占用。跨屏缩放及 Windows 可另做平台复核。
