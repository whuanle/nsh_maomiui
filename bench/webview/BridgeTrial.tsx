// Offline integration fixture. Exercise the generated client in a real JS engine.
import { cleanup, mount, signal } from "nsh";
import { Button, Text } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { createWebPage, WebView, WebMessageError } from "maomi-ui-webview";
import { createWebBridge, webCommand } from "maomi-ui-webview/bridge";

function decoder(raw: unknown) {
  if (typeof raw !== "string") throw TypeError();
  return raw;
}
mount(() => {
  let cancelled = false;
  const status = signal("Waiting");
  const bridge = createWebBridge({
    commands: {
      echo: webCommand(decoder, async text => {
        if (text === "first") await new Promise(resolve => setTimeout(resolve, 40));
        return text;
      }),
      wait: webCommand(decoder, (_, signal) => new Promise<void>(resolve => {
        signal.addEventListener("abort", () => { cancelled = true; resolve(); }, { once: true });
      })),
    },
    render: ({ head, nonce }) => `<!doctype html><head>${head}</head><body>
<script nonce="${nonce}">
  const initial = maomi.invoke("echo", "ready");
  let stopped = false;
  const dispose = maomi.handle("removed", () => true);
  dispose();
  maomi.handle("wait", (_, signal) => new Promise(resolve => {
    signal.addEventListener("abort", () => { stopped = true; resolve(); });
  }));
  maomi.handle("verify", async () => {
    const error = p => p.then(() => "unexpected", e => e.message);
    const results = await Promise.all([
      initial, maomi.invoke("echo", "first"), maomi.invoke("echo", "second"),
      error(maomi.invoke("constructor")), error(maomi.invoke("echo", 42)),
      error(maomi.invoke("echo", "x".repeat(16384))),
      error(maomi.invoke("wait", "", {timeoutMs: 160}))
    ]);
    return [stopped, ...results].join("/");
  });
</script></body>`,
  });
  const page = createWebPage({ kind: "document", title: "Test", document: bridge.document });
  cleanup(page.dispose);
  const failure = (error: unknown) => error instanceof WebMessageError ? error.code : "unexpected";
  async function verify() {
    try {
      const removed = await bridge.call("removed", null, decoder).catch(failure);
      const wait = await bridge.call("wait", null, decoder, { timeoutMs: 200 }).catch(failure);
      const data = await bridge.call("verify", null, decoder);
      status.set([removed, wait, cancelled, data].join("/"));
    } catch (error) { status.set(failure(error)); }
  }
  return <Window id="main" title="Bridge test">
    <Button testID="exchange" disabled={page.state().phase !== "ready"} label="Verify" onPress={() => void verify()} />
    <Text testID="status" color="default">{status()}</Text>
    <WebView {...page.props} style={{ flex: 1 }} />
  </Window>;
});
