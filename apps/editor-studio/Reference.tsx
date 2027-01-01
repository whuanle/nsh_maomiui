import { Clipboard, effect, signal, Text, token, View } from "nsh";
import { Button, Select } from "maomi-ui";
import { Editor } from "maomi-ui-editor";
import { readable, type DocumentState } from "./Documents";
import source from "./Source.tsx?url";
import note from "./Note.tsx?url";
import reader from "./Reader.tsx?url";
import review from "./Review.tsx?url";
import documents from "./Documents.ts?url";
import find from "./FindBar.tsx?url";
import tools from "./Tools.tsx?url";
import toolbar from "./ToolbarSettings.tsx?url";
import samples from "./Samples.ts?url";
import workspace from "./Workspace.tsx?url";
import sidebar from "./Sidebar.tsx?url";
import entry from "./App.tsx?url";
import reference from "./Reference.tsx?url";
import noteStyle from "./Note.css.ts?url";
import sourceStyle from "./Source.css.ts?url";
import findStyle from "./FindBar.css.ts?url";
import toolsStyle from "./Tools.css.ts?url";
import theme from "./theme.json?url";
import manifest from "./nsh.json?url";
import { SymbolIcon } from "./Tools";

const files = {
  "Source.tsx": source, "Note.tsx": note, "Reader.tsx": reader, "Review.tsx": review,
  "Documents.ts": documents, "FindBar.tsx": find, "Tools.tsx": tools, "ToolbarSettings.tsx": toolbar, "Samples.ts": samples,
  "Workspace.tsx": workspace, "Sidebar.tsx": sidebar, "Reference.tsx": reference, "App.tsx": entry,
  "Note.css.ts": noteStyle, "Source.css.ts": sourceStyle, "FindBar.css.ts": findStyle, "Tools.css.ts": toolsStyle,
  "theme.json": theme, "nsh.json": manifest,
};

function exampleFile(state: DocumentState | null) {
  if (state?.mode() === "diff") return "Review.tsx";
  if (state?.rich) return "Note.tsx";
  if (!state || readable(state.name()) && state.mode() !== "edit") return "Reader.tsx";
  return "Source.tsx";
}

// Read packaged files on demand, never the user's document or the network.
export function Reference(props: { state: DocumentState | null; close: () => void }) {
  const file = signal<keyof typeof files>(exampleFile(props.state));
  const sourceText = signal("");
  const failed = signal(false);
  const result = signal("");
  const retry = signal(0);
  effect(() => {
    retry();
    let live = true;
    sourceText.set("");
    failed.set(false);
    result.set("");
    void fetch(files[file()]).then(response => {
      if (!response.ok) throw new Error("Missing source");
      return response.text();
    }).then(text => { if (live) sourceText.set(text); })
      .catch(() => { if (live) failed.set(true); });
    return () => { live = false; };
  });
  async function copy() {
    const text = sourceText();
    try {
      const status = await Clipboard.writeText(text);
      if (text === sourceText()) result.set(status === "written" ? "已复制" : status === "requested" ? "已请求复制" : "请选中复制");
    } catch { result.set("请选中复制"); }
  }
  return <View testID="editor-reference" style={{ flex: 1, gap: 10 }}
    onKeyDown={event => { if (event.key === "Escape") props.close(); }}>
    <View style={{ gap: 10, flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}>
      <Select testID="reference-file" size="small" accessibilityLabel="示例文件" value={file()}
        items={Object.keys(files).map(value => ({ value, title: value }))}
        onChange={name => { if (name) file.set(name as keyof typeof files); }} />
      <Text style={{ flex: 1, color: token("muted-foreground"), fontSize: 12, numberOfLines: 1 }}>apps/editor-studio</Text>
      <Button testID="reference-copy" label={result() || "复制代码"} size="small" disabled={!sourceText()} appearance="secondary"
        iconStart={<SymbolIcon name="copy" size={15} />} onPress={copy} />
    </View>
    <If when={failed()}>
      <Button label="读取失败，重试" onPress={() => retry.update(n => n + 1)} />
    </If>
    <If when={!!sourceText()}>
      <Editor testID="reference-code" accessibilityLabel={file()} language={file()} value={sourceText()}
        style={{ flex: 1 }} readOnly variant="outlined" softWrap fontSize={14} lineHeight={22} />
    </If>
  </View>;
}
