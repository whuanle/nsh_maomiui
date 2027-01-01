# 定制编辑器工具栏

在 [Maomi Editor](editor-studio.md) 的图文或源码编辑页，点击「查找替换」右侧的调节图标。试着隐藏斜体，把粗体移到标题前，添加「插入时间」，打开文字标签。点击「完成」后在文档里使用新按钮，按撤销检查正文。代码页还可以添加「切换注释」和「复制到下一行」。设置实时生效，图文和源码分别保存到本机。退出并重新打开应用即可检查恢复结果。查找和设置是示例中固定的末尾控件。

## 把工具栏放到编辑器旁边

每份文档创建一组命令。把要显示的命令按顺序传给 `EditorToolbar`，可插入 `"separator"` 分隔或用 `"spacer"` 把后面的操作推到另一端。按钮顺序与编辑器的生命周期独立，修改列表、隐藏整条工具栏、放到编辑器下方都能保留编辑状态。

下面的例子把签名作为业务命令加入图文工具栏。它直接使用当前选区和原生撤销记录。完整小项目见[图文示例](../examples/extensions/rich-editor.tsx)和[源码示例](../examples/extensions/editor.tsx)。

```tsx
import { cleanup, signal, View } from "nsh";
import { EditorToolbar } from "maomi-ui-editor";
import { createNoteSession, RichEditor, useRichEditorToolbar } from "maomi-ui-editor/rich";

export function Note(props: { readOnly: boolean }) {
  const editor = createNoteSession();
  cleanup(() => editor.dispose());
  const composing = signal(false);
  const tools = useRichEditorToolbar(editor, {
    disabled: () => props.readOnly || composing(),
    labels: { bold: "加粗" },
  });
  const sign = tools.command({
    id: "sign", label: "签名",
    execute: session => session.insertContent("—— 编辑部"),
  });
  return <View style={{ flex: 1, gap: 8 }}>
    <EditorToolbar accessibilityLabel="图文格式"
      items={[tools.bold, tools.italic, "separator", sign, "spacer", tools.undo, tools.redo]} />
    <RichEditor editor={editor} editable={!props.readOnly} accessibilityLabel="正文"
      onCompositionChange={e => composing.set(e.composing)} style={{ flex: 1 }} />
  </View>;
}
```

代码编辑器使用 `useEditorToolbar()`，把返回的 `ref` 交给 `Editor`。挂载前命令自动禁用。需要调用其他原生接口时，`tools.editor()` 返回当前的 `EditorRef`。

```tsx
import { signal, View } from "nsh";
import { Editor, EditorToolbar, useEditorToolbar } from "maomi-ui-editor";

export function Code() {
  const text = signal("");
  const composing = signal(false);
  const tools = useEditorToolbar({ disabled: composing });
  const todo = tools.command({
    id: "todo", label: "待办", execute: view => view.insert("// TODO "),
  });
  return <View style={{ flex: 1 }}>
    <EditorToolbar accessibilityLabel="编辑代码"
      items={[tools.undo, tools.redo, "separator", tools.toggleComment, todo]} />
    <Editor ref={tools.ref} value={text()} onChange={text.set} language="ts" accessibilityLabel="源码"
      onCompositionChange={e => composing.set(e.composing)} style={{ flex: 1 }} />
  </View>;
}
```

## 保存和恢复布局

`EditorToolbar` 只读取传入的 `layout`。应用可以自行读写配置，也可以使用 `useEditorToolbarLayout` 自动保存。现有项目仅传 `items` 时不会读写存储。

### 自动保存到本机或自定义存储

在同时持有多份文档的页面上，每种工具栏调用一次 `useEditorToolbarLayout`。将同一份 `value()` 传给各文档，各自绑定自己的命令。传入不同的键可以区分用户、工作区和编辑器类型。下面的例子接收可选的 `StateStorage`，省略时使用 Maomi 平台存储，默认落在本机的 NSH Storage。

```tsx
import { Button, type StateStorage } from "maomi-ui";
import { EditorToolbar, useEditorToolbarLayout } from "maomi-ui-editor";
import { useRichEditorToolbar, type RichEditorSession } from "maomi-ui-editor/rich";

export function FormatBar(props: { editor: RichEditorSession; storage?: StateStorage }) {
  const tools = useRichEditorToolbar(props.editor);
  const prefs = useEditorToolbarLayout("notes.format", { storage: props.storage, debounce: 120 });
  return <EditorToolbar accessibilityLabel="排版" layout={prefs.value()}
    items={[tools.undo, tools.redo, "separator", tools.bold, tools.italic]}
    extraItems={[tools.code]}
    end={<Button disabled={!prefs.ready()} label={prefs.value().order ? "恢复默认" : "精简"}
      onPress={() => {
        if (prefs.value().order) void prefs.reset();
        else prefs.set({ order: [tools.bold.id, tools.code.id, tools.undo.id] });
      }} />} />;
}
```

自定义存储需要实现三个异步方法。可以把它们接到已有的配置服务、数据库或文件适配器上。使用相同适配器实例和键的状态可同步已提交的变更，用 `sync: false` 关闭同步。

| 方法 | 约定 |
| --- | --- |
| `getItem(key)` | 返回保存的字符串。没有记录时返回 `null` |
| `setItem(key, raw)` | 保存版本化的 JSON 字符串，写入成功后再完成 |
| `removeItem(key)` | 删除指定键。恢复默认时只删除这一条 |

读写失败时抛出异常。可通过 `ready()`、`dirty()` 和 `error()` 显示状态，等待 `loaded` 确认首次读取结束。调用 `set` 或 `update` 后自动合并短时间内的修改。关闭设置面板或退出应用前可等待 `flush()` 写完，失败时它返回 `false` 并保留待写配置。可重试 `flush()`，读取失败则用 `reload()`。本地有未保存修改时，迟到的读取结果不会覆盖它。用 `initial` 指定默认值，`reset()` 恢复默认并清除对应键。

### 应用自行控制格式与时机

应用也可以直接把 `EditorToolbarLayout` 传给 `layout`，自行决定何时从账户配置恢复、何时提交。建议用 `parseEditorToolbarLayout(rawObject)` 校验读入的对象，并在保存前只提取支持的字段。格式错误会抛出 `TypeError`，应用可保留当前布局并提供重试。下面是布局对象，自动存储时会多一层 `{ version: 1, value: ... }`。

```json
{ "order": ["bold", "code", "undo"], "showLabels": true }
```

- `order` 是可见命令的 ID，省略时保留默认 `items` 和分隔符。显式空数组隐藏全部可配置按钮，`start` 和 `end` 仍显示。自定义顺序从 `items` 与 `extraItems` 选择命令，忽略重复和失效 ID。非空列表全部失效时回退到默认工具栏。
- `showLabels` 供自绘图标按钮决定是否显示文字。默认的文字按钮始终保留标签。命令 ID 需在同一组中唯一，且在语言切换和版本升级后保持稳定。
- 完全自绘时可用 `resolveEditorToolbarItems(items, layout, extraItems)` 取得当前文档的命令。存储中只保留布局数据，文档、回调、选区、撤销栈和编辑器实例都不会写入。

[独立案例](../apps/editor-studio/ToolbarSettings.tsx) 展示了两份配置、重试与退出前写入。[自定义适配器测试](../tests/editor-persistence.fixture.tsx) 演示了如何转换业务数据并模拟写入失败。[重启测试](../tests/editor-persistence.test.tsx) 覆盖顺序、文字标签、重置和损坏记录。

## 复用命令

| 场景 | 可直接使用的成员 |
| --- | --- |
| 两类编辑器 | `undo`、`redo`、`command(definition)` |
| 代码 | `indent`、`outdent`、`toggleComment`、`duplicateLinesDown` |
| 图文格式 | `heading`、`bold`、`italic`、`strike`、`code`、`list`、`numbered` |
| 图文表格 | `table`、`addRow`、`addColumn`、`toggleHeader`、`deleteRow`、`deleteColumn` |
| 图文上下文 | `tools.active("table")` 可控制表格工具栏的显示。内置命令使用会话的 `can` 和 `isActive`，跟随选区和历史更新 |

- 两个工厂都在组件内调用。传入 `disabled` 读取只读、保存中、输入法选字等状态，同时设置编辑器自身的 `readOnly` 或 `editable`。工具栏上的 `disabled` 仅控制这一处界面。若要同时拦截快捷键和其他入口，在工厂或命令上设置条件。
- `tools.command` 接收唯一的 `id`、`label` 和 `execute`。可加 `checked` 表示选中，`canExecute` 控制可用性。三个操作回调都接收当前的代码视图或图文会话。内置名称可由 `labels` 按命令 ID 覆盖，标签支持字符串或返回字符串的函数。
- 同步操作结束后默认把焦点还给编辑器。要弹出链接输入框，可用 `focus: false`。异步操作默认保留当前焦点，`focus: true` 可在成功后返回。执行中的同一条命令会阻止重复触发。失败可由命令自身的 `onError(error)` 或工厂的 `onError(error, id)` 处理。等待文件选择器后，应用仍应检查目标文档是否有效、是否允许修改。
- 返回的命令是核心库的 `CommandAction`。可直接使用 `<Button command={tools.bold} />`，也可以通过 `CommandScope` 绑定有 `shortcut` 的自定义命令。多文档界面只为当前文档启用快捷键。跨文档共享布局时只保存命令 ID，再从当前文档取命令对象。

## 自绘按钮和其他控件

`start`、`end` 可放标题、查找、菜单或任意 JSX。用 `class`、`itemClass`、`labelClass` 或 `EditorToolbar.styles(...)` 设置样式。默认横排换行，也可以在挂载时指定 `orientation="vertical"`。内置工具栏使用原生方向键导航和无障碍分组。

需要替换单个按钮时，给 `renderItem` 传入渲染函数。下面的代码在前面图文示例的 `tools` 上使用，`Toggle` 从 `maomi-ui` 导入。

```tsx
<EditorToolbar accessibilityLabel="格式" items={[tools.bold, tools.italic, tools.undo]}
  renderItem={(action, renderDefault) => action.id === "bold"
    ? <Toggle label={action.label()} pressed={!!action.definition.checked?.()}
        disabled={!action.enabled()} onPressedChange={() => void action.execute()} />
    : renderDefault()} />
```

也可以只使用命令，完全自行排版。自绘时读取 `action.enabled()`、`action.busy()` 和 `action.definition.checked?.()`，执行时调用 `action.execute()` 以保留禁用和防重复检查。

[图标与文字按钮](../apps/editor-studio/Tools.tsx) · [可调整的布局](../apps/editor-studio/ToolbarSettings.tsx) · [链接、图片和表格](../apps/editor-studio/Note.tsx) · [行号、换行与查找](../apps/editor-studio/Source.tsx) · [快捷键与异步命令测试](../tests/editor-toolbar.fixture.tsx)
