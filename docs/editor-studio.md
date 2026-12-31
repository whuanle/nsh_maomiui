# 编辑器工作台

运行 `nsh run cases/editor-studio-case.tsx`。使用桌面系统文件选择器，无需在项目中配置磁盘根目录。将已有文件打开后，第一次保存会再次请求目标位置，以便取得该路径的写入权限。选择原路径可覆盖原稿。建议先用副本体验。

1. 打开 [greeting.ts](../tests/editor-data/greeting.ts)，按 Ctrl+F 查找“下午好”并替换为“早上好”。点击“审阅”核对改动。回到“编辑”仍可撤销和重做，按 Ctrl+S 保存，Ctrl+Shift+S 另存，Ctrl+O 打开。macOS 对应 Command 组合键。选中多行后，Tab 缩进、Shift+Tab 反向缩进，Ctrl+Z 撤销，macOS 可按 Command+Shift+Z 重做。
2. 打开 [brief.md](../tests/editor-data/brief.md)，选择“阅读”检查标题、加粗、链接、列表、代码块和表格。阅读页使用 TextView，链接只报告地址，返回源码时保留原编辑器，再次阅读会恢复本篇文档的纵向偏移。编辑或缩放导致内容重排时，偏移不跟踪具体段落。Markdown 源文不会转换为富文本树。
3. 点击“新建图文”，输入标题，全选并加粗。选中文字后点击“链接”，输入完整 HTTP(S) 地址，应用后继续写作。地址中不能携带登录信息。按 Ctrl+B 切换粗体，“列表”将选区转为无序列表。使用“图片”插入 PNG、JPEG、GIF 或 WebP，用 Tab 遍历表格。选区进入表格后可插入和删除行列、切换表头。保存到 `.maomi`，重启后重新打开。笔记以版本 1 JSON 保存完整文档树和内嵌图片，单图限制 2 MiB。审阅显示结构化 JSON，包括图片数据，适合核查格式变更。请勿把笔记当作普通 Markdown。
4. 源码和图文均支持 Ctrl+F。再次按快捷键会返回已打开的查找框。“上一处”和“下一处”在结果间跳转。图文按正文查找字面文本，保留图片和其他结构。要替换一处，先选中匹配再按“替换”。“全部替换”只需一次撤销。收起查找栏可继续输入。
5. 新建、替换文档、关闭和独立示例的退出操作会先询问如何处理未保存改动。取消保留编辑状态，放弃后切换到独立的撤销栈。保存失败不会清空草稿。切换到其他工具页的应用应在路由守卫中等待 `EditorStudio` 的 `onGuard` 回调提供的异步检查。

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

`maomi-ui-editor/rich` 的 `createNoteSession(source?)`、`serializeNote(session)` 和 `insertNoteImage(session, image)` 处理版本、表格、链接及图像。查找使用 NSH 的 search 插件，按需通过同一包的 setSearchState、findNext、findPrev、replaceNext、replaceAll 命令驱动。会话随当前文档释放。输入时仅更新改动标记和工具栏状态，保存、审阅和离开才获取整棵树，避免每次按键转码图片。撤销回基线后，下一次审阅或关闭检查会清除多余的改动标记。关闭不保存选区、撤销栈或未保存草稿。

## 验证记录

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

## 与 #3 关联的宿主复测项

- **源码组合事件**。在测试窗口调用 `app.compose("id:studio-code", "guangzhou")`，预览中会出现拼音，源码值不变。AppKit 隐藏宿主未发出可观察的源码 onCompositionChange。图文同一操作可触发事件，选字时暂停保存和关闭，取消后恢复。已测组合开始、取消和后续中文输入。请在前台用真实拼音候选确认提交、取消和切换焦点，期望未确认部分不写入磁盘，已确认内容只写一次。源码保存前请先确认候选。
- **系统剪贴板**。测试通过 `app.paste` 注入内容，不修改系统剪贴板。隐藏宿主中的系统复制、粘贴组合键未稳定复现原选区。请在前台复制含中文的多行片段，粘贴并重开，核对字符和换行。
- **平台复核**。仍需在 Windows 和前台 macOS 验证系统文件选择器、跨显示器缩放和长时滚动。早期测试强制模拟 Windows，macOS 将 Ctrl+A 解释为移到行首，回归改由运行宿主决定全选修饰键。
