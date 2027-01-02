import { cleanup, mount, signal, token } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { createWebPage, WebView } from "maomi-ui-webview";
import { createWebBridge, webCommand, withAsyncCallbacks } from "maomi-ui-webview/bridge";
import { Notebook, type Stats } from "app/notebook";
import { render } from "./Page";

function draft(value: unknown) {
  if (typeof value !== "string" || value.length > 1024 || !value.trim()) throw TypeError();
  return value;
}
function acknowledged(value: unknown) {
  if (typeof value !== "boolean") throw TypeError();
  return value;
}
const summary = (stats: Stats) => stats.symbols + " 个字符 · " + stats.bytes + " 字节";
const inspect = withAsyncCallbacks(Notebook.inspect);

function Lab() {
  const status = signal("等待本地页面");
  const busy = signal(false);
  const bridge = createWebBridge({
    render,
    commands: {
      analyze: webCommand(draft, text => {
        const result = Notebook.analyze(text);
        status.set("网页 → Rust    " + summary(result));
        return result;
      }),
    },
  });
  const page = createWebPage({ kind: "document", title: "草稿", document: bridge.document });
  let alive = true;
  cleanup(() => { alive = false; page.dispose(); });
  const ready = () => page.state().phase === "ready" && !busy();
  async function run(fromRust: boolean) {
    if (!ready()) return;
    busy.set(true);
    try {
      if (fromRust) {
        const stats = await inspect(
          () => bridge.call("readDraft", null, draft),
          value => bridge.call("showStats", value, acknowledged),
        );
        if (alive) status.set("Rust → 网页    " + summary(stats) + " · 已确认显示");
      } else if (!await bridge.call("analyze", null, acknowledged)) {
        throw Error();
      }
    } catch {
      if (alive) status.set("调用失败，请检查草稿和页面状态");
    } finally {
      if (alive) busy.set(false);
    }
  }
  return <View style={{ flex: 1, backgroundColor: token("card") }}>
    <View style={{ padding: 20, gap: 14 }}>
      <Text variant="title" color="default">WebView 双向调用</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="网页调用 Rust" testID="page-action" appearance="secondary" disabled={!ready()} onPress={() => void run(false)} />
        <Button label="Rust 读取并回写网页" testID="rust-action" disabled={!ready()} onPress={() => void run(true)} />
      </View>
      <Text testID="result" variant="body" color="default">{page.state().phase === "failed" ? "无法载入本地页面" : status()}</Text>
    </View>
    <WebView {...page.props} testID="draft" style={{ flex: 1 }} />
  </View>;
}
mount(() => <Window id="main" title="Maomi WebView" defaultSize={{ width: 710, height: 575 }}>
  <Lab />
</Window>);
