import { cleanup, mount, signal } from "nsh";
import { Text } from "maomi-ui";
import { PlatformGate, Window } from "maomi-ui/platform";
import { canMountWebView, createWebPage, WebView } from "maomi-ui-webview";
import { createWebBridge, webCommand } from "maomi-ui-webview/bridge";

mount(() => {
  const message = signal("Ready");
  const bridge = createWebBridge({
    commands: {
      greet: webCommand(value => {
        if (typeof value !== "string" || !value || value.length > 32) throw TypeError();
        return value;
      }, name => {
        message.set("Hello " + name);
        return message();
      }),
    },
    render: ({ head, nonce }) => `<!doctype html><head>${head}</head><body>
      <button id="say">Greet</button><output id="answer"></output>
      <script nonce="${nonce}">
        const answer = document.getElementById("answer");
        document.getElementById("say").onclick = async () => {
          answer.textContent = await maomi.invoke("greet", "Maomi");
        };
      </script></body>`,
  });
  const page = createWebPage({ kind: "document", title: "Hello", document: bridge.document });
  cleanup(page.dispose);
  return <Window id="main">
    <Text testID="bridge-status" color="default">{message()}</Text>
    <PlatformGate feature={canMountWebView} fallback={<Text color="default">Offline</Text>}
      render={() => <WebView {...page.props} style={{ flex: 1 }} />} />
  </Window>;
});
