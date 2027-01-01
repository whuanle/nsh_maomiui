import { cleanup, Clipboard, computed, signal, Text, token, View } from "nsh";
import { Button, typography, useI18n } from "maomi-ui";

type Cell = string | number | null;
function quote(cell: Cell) {
  if (cell == null) return "";
  if (typeof cell === "number") return Number.isFinite(cell) ? String(cell) : "";
  const safe = /^\s*[=+@-]/.test(cell) ? "'" + cell : cell;
  return '"' + safe.replace(/"/g, '""') + '"';
}

/** A local, selectable export. The clipboard is used only on explicit request. */
export function PlotExport(props: { id: string; columns: string[]; rows: Cell[][] }) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selection = computed(() => [props.columns, ...props.rows].map(row => row.map(quote).join(",")).join("\r\n"));
  const visible = signal(false);
  const feedback = signal("");
  const copied = signal("");
  let revision = 0;
  cleanup(() => { revision++; });
  async function copy() {
    const snapshot = selection();
    const key = ++revision;
    try {
      const result = await Clipboard.writeText(snapshot);
      if (key !== revision || snapshot !== selection()) return;
      copied.set(snapshot);
      feedback.set(result === "written" ? t("已复制 CSV", "Copied CSV") : result === "requested"
        ? t("已请求复制", "Copy requested") : t("请选中文字复制", "Select and copy the text"));
    } catch {
      if (key === revision && snapshot === selection()) {
        copied.set(snapshot);
        feedback.set(t("请选中文字复制", "Select and copy the text"));
      }
    }
  }
  return <View style={{ gap: 6 }}>
    <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <Button testID={props.id + "-toggle"} size="small" appearance="secondary"
        label={(visible() ? t("收起 CSV", "Hide CSV") : t("导出 CSV", "Export CSV")) + " · " + props.rows.length}
        disabled={!props.rows.length} onPress={() => { revision++; feedback.set(""); visible.set(!visible()); }} />
      {visible() ? <Button testID={props.id + "-copy"} size="small" label={t("复制 CSV", "Copy CSV")} onPress={copy} /> : null}
      {visible() && feedback() && copied() === selection() ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{feedback()}</Text> : null}
    </View>
    {visible() ? <View selectable><Text testID={props.id + "-text"} style={{ ...typography.caption, color: token("foreground"),
      fontFamily: "monospace", padding: 10, backgroundColor: token("muted"), borderRadius: 6 }}>{selection()}</Text></View> : null}
  </View>;
}
