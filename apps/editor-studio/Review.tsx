import { signal, Text, token, View } from "nsh";
import { DiffView, type DiffStats, type ReadOnlyDiffRef } from "maomi-ui-editor";
import { useLayoutWidth } from "maomi-ui";
import type { DocumentState } from "./Documents";
import { Tool } from "./Tools";

// A base64 line can be millions of characters. Assign equal image bytes the same
// local number on both sides, including when a picture moves or is replaced.
function sides(state: DocumentState) {
  const before = state.before(), after = state.doc.text();
  if (!state.rich) return { before, after };
  const images = new Map<string, number>();
  const summarize = (value: string) => value.replace(/data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+/gi,
    (src, kind) => {
      if (!images.has(src)) images.set(src, images.size + 1);
      return "[图片 " + images.get(src) + " · " + kind + "]";
    });
  return { before: summarize(before), after: summarize(after) };
}

export function Review(props: { state: DocumentState; fontSize: number }) {
  const { state } = props;
  const { before, after } = sides(state);
  const measured = useLayoutWidth();
  const split = signal<boolean | undefined>(undefined);
  const sideBySide = () => split() ?? measured.width() >= 680;
  const expand = signal(false);
  const stats = signal<DiffStats>({ added: 0, deleted: 0, hunks: 0 });
  let view: ReadOnlyDiffRef;
  return <View style={{ flex: 1, gap: 10 }} onLayout={measured.onLayout}>
    <View style={{ flexDirection: "row", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
      <Text style={{ fontSize: 13, color: token("muted-foreground") }}>
        {state.sample() ? "示例原稿" : state.doc.path() ? "保存版本" : "新建文档"} → 当前草稿
      </Text>
      <Text testID="review-added" style={{ fontSize: 13, fontWeight: "600", color: token("chart-2") }}>{"+" + stats().added}</Text>
      <Text testID="review-deleted" style={{ fontSize: 13, fontWeight: "600", color: token("destructive") }}>{"−" + stats().deleted}</Text>
      <View style={{ flex: 1 }} />
      <Tool icon="split" label="双栏" testID="review-layout" text pressed={sideBySide()} action={() => split.set(!sideBySide())} />
      <Tool icon="numbers" label="显示全部行" testID="review-expand" pressed={expand()} action={() => expand.set(!expand())} />
      <Tool icon="up" label="上一处修改" testID="review-prev" disabled={!stats().hunks} action={() => void view.previousHunk()} />
      <Tool icon="down" label="下一处修改" testID="review-next" disabled={!stats().hunks} action={() => void view.nextHunk()} />
    </View>
    <If when={before === after}>
      <View testID="review-unchanged" style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 10 }}>
        <Text style={{ fontWeight: "600", fontSize: 18, color: token("foreground") }}>暂无修改</Text>
        <Text style={{ fontSize: 14, color: token("muted-foreground") }}>回到编辑页修改正文，再来对照差异。</Text>
      </View>
    </If>
    <If when={before !== after}>
      <DiffView testID="studio-review" ref={ref => { view = ref; }} language={state.rich ? "json" : state.name()}
        accessibilityLabel="对照原稿和当前草稿" before={before} after={after} expandAll={expand()}
        layout={sideBySide() ? "split" : "unified"} variant="outlined" onStatsChange={stats.set} selectLineOnPress
        fontSize={props.fontSize - 1} lineHeight={props.fontSize + 8} softWrap style={{ flex: 1 }} />
    </If>
  </View>;
}
