import { cleanup, Clipboard, computed, effect, signal, Text, View } from "nsh";
import { Button, Editor, Tooltip, type EditorRef } from "nsh/base";
import { useInspectorText, type InspectorKey } from "./inspector-i18n";
import { useTheme } from "./framework/ui/design/theme";
import { InspectorIcon, type Glyph } from "./InspectorIcon";
import { documents, locations } from "./source-index";
import type { Node } from "./tree";

const small = { fontSize: 12, lineHeight: 18 } as const;
const row = { flexDirection: "row", alignItems: "center" } as const;

export function SourcePane(props: {
  node?: Node;
  caller?: Node;
  revision: number;
  close: () => void;
}) {
  const t = useTheme().tokens;
  const tr = useInspectorText();
  const business = signal(false);
  const wrap = signal(true);
  const copied = signal(false);
  const showCaller = () => business() && !!props.caller;
  const origin = () => showCaller() ? props.caller : props.node;
  // Ignore layout samples and hover previews while the developer reads or selects text.
  const site = computed(() => origin()?.site);
  const path = computed(() => origin()?.path ?? "");
  const source = computed(() => documents[path()] ?? "");
  const location = computed(() => {
    const id = site();
    if (id === undefined || !locations[id]) return;
    const [from, to, line, column, last, end] = locations[id];
    return { from, to, start: { line, column }, end: { line: last, column: end } };
  });
  const decorations = computed(() => {
    const range = location();
    if (!range) return [];
    const marker = { style: { backgroundColor: t.accent } };
    return [{ range: { start: range.start, end: range.end }, lineStyle: { backgroundColor: t.selected },
      gutter: marker, overviewRuler: marker }];
  });
  const editor = signal<EditorRef | null>(null);
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => { disposed = true; if (timer) clearTimeout(timer); });
  function reveal() {
    const range = location(), ref = editor();
    if (!range || !ref || disposed) return;
    ref.revealPosition(range.start, false);
    ref.revealLineAtTop(Math.max(0, range.start.line - 5));
  }
  effect(() => {
    const range = location();
    const ref = editor();
    props.revision;
    wrap();
    copied.set(false);
    if (!range || !ref) return;
    // The controlled editor must receive the new file before revealing its line.
    const pending = setTimeout(reveal, 0);
    cleanup(() => clearTimeout(pending));
  });
  async function copy() {
    const range = location();
    if (!range) return;
    const result = await Clipboard.writeText(source().slice(range.from, range.to));
    if (disposed || range !== location()) return;
    copied.set(result === "written");
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => copied.set(false), 1500);
  }
  const tool = (id: string, glyph: () => Glyph, label: () => string, press: () => void, active?: () => boolean) => (
    <Button testID={"dev-source-" + id} accessibilityLabel={label()} onPress={press} selected={active?.()}
      tooltip={<Tooltip delay={320} placement="bottom" style={{ backgroundColor: t.text, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}>
        <Text style={{ ...small, color: t.base }}>{label()}</Text>
      </Tooltip>}
      style={{ width: 30, height: 30, justifyContent: "center", alignItems: "center", borderRadius: 6,
        backgroundColor: active?.() ? t.selected : "transparent" }}
      hoverStyle={{ backgroundColor: t.selected }} focusVisibleStyle={{ borderWidth: 1, borderColor: t.accent }}>
      <InspectorIcon name={glyph()} color={active?.() ? t.accent : t.text} />
    </Button>
  );
  const tab = (id: string, title: InspectorKey, caller: boolean) => (
    <Button testID={"dev-source-" + id} selected={showCaller() === caller} accessibilityLabel={tr(title)}
      onPress={() => { business.set(caller); reveal(); }}
      style={{ justifyContent: "center", height: 47, paddingHorizontal: 10, borderBottomWidth: 2,
        borderColor: showCaller() === caller ? t.accent : "transparent" }} hoverStyle={{ backgroundColor: t.canvas }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: showCaller() === caller ? t.accent : t.textSecondary }}>{tr(title)}</Text>
    </Button>
  );
  return <View testID="dev-source" style={{ flex: 1, minWidth: 0, borderLeftWidth: 1, borderColor: t.border, backgroundColor: t.base }}>
    <View style={{ ...row, paddingHorizontal: 8, gap: 2, height: 48, borderBottomWidth: 1, borderColor: t.border }}>
      {tab("node", "nodeSource", false)}
      <If when={!!props.caller}>{tab("caller", "caller", true)}</If>
      <View style={{ flex: 1 }} />
      {tool("wrap", () => "wrap", () => wrap() ? tr("wrapOff") : tr("wrapOn"), () => wrap.set(!wrap()), wrap)}
      {tool("reveal", () => "locate", () => tr("revealSource"), reveal)}
      {tool("copy", () => copied() ? "done" : "copy", () => copied() ? tr("copied") : tr("copyCode"), () => { void copy(); }, copied)}
      {tool("close", () => "close", () => tr("closeSource"), props.close)}
    </View>
    <If when={!!location() && !!source()}>
      <View style={{ ...row, paddingHorizontal: 14, paddingVertical: 9, gap: 9, backgroundColor: t.canvas,
        borderBottomWidth: 1, borderColor: t.border }}>
        <Text style={{ ...small, fontWeight: "700", color: t.accent }}>TSX</Text>
        <Text testID="dev-source-path" style={{ ...small, flex: 1, color: t.text }}>
          {path() + ":" + ((location()?.start.line ?? 0) + 1) + ":" + ((location()?.start.column ?? 0) + 1)}
        </Text>
      </View>
      <Editor testID="dev-source-editor" accessibilityLabel={tr("editor", { path: path() })}
        ref={ref => editor.set(ref)} language="tsx" readOnly value={source()}
        decorations={decorations()} softWrap={wrap()} tabSize={2} lineNumbers indentGuides
        activeLine={false} lineHeight={21} fontSize={13} scrollBeyondLastLine={6}
        style={{ flex: 1, minHeight: 0, backgroundColor: t.base }}
        styles={{ gutter: { backgroundColor: t.canvas }, lineNumber: { color: t.textSecondary } }} />
      <View style={{ ...row, gap: 10, paddingHorizontal: 12, height: 25, borderTopWidth: 1, borderColor: t.border }}>
        <Text testID="dev-source-owner" style={{ ...small, flex: 1, numberOfLines: 1, color: t.textSecondary }}>
          {origin()?.owner + "   /   " + (!origin()?.measured && origin()?.role === "row" ? tr("template") : origin()?.kind)}
        </Text>
        <Text testID="dev-source-range" style={{ ...small, color: t.textSecondary }}>
          {tr(location()?.start.line === location()?.end.line ? "line" : "range",
            { start: (location()?.start.line ?? 0) + 1, end: (location()?.end.line ?? 0) + 1 })}
        </Text>
      </View>
    </If>
    <If when={!location() || !source()}>
      <Text style={{ ...small, padding: 18, color: t.textSecondary }}>{tr("noSource")}</Text>
    </If>
  </View>;
}
