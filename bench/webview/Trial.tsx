// Mounted only by verify.mjs, with a host-restricted input grant. No page can invoke these controls.
import { effect, mount, signal } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { WebView, type WebPage, WebMessageError } from "maomi-ui-webview";
import { WebViewStudio } from "../../cases/webview-studio";

function Trial() {
  let page: WebPage | undefined;
  const status = signal("准备");
  const observed = signal<WebPage | undefined>(undefined);
  effect(() => {
    const view = observed()?.state();
    if (view && view.url.startsWith("https://docs.python.org/")) {
      console.log("WEB navigation", view.phase, new URL(view.url).pathname, view.canGoBack, view.canGoForward);
    }
  });
  const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

  async function click(selector: string, text?: string) {
    const active = page;
    const ref = active?.native();
    if (!ref || !active || !await WebView.inputAvailable() || !await WebView.evaluateAvailable()) {
      status.set("缺少原生输入或脚本权限");
      return;
    }
    for (let i = 0; i < 40 && active === page; i++) {
      const { value } = await ref.evaluate(`(() => {
        const target = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.getClientRects().length);
        if(!target)return null;
        target.scrollIntoView({block:"center"});
        const rect = target.getBoundingClientRect();
        return [rect.left+rect.width/2,rect.top+rect.height/2];
      })()`, { timeout: 2000 });
      if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) {
        await wait(350);
        continue;
      }
      if (active !== page) return;
      ref.sendInput({ type: "click", x: Number(value[0]), y: Number(value[1]) });
      if (text) {
        await wait(200);
        if (active !== page) return;
        await ref.evaluate("document.activeElement.select();true");
        ref.sendInput({ type: "text", text });
        await wait(230);
      }
      return;
    }
    throw Error("target missing");
  }

  async function step(action: string) {
    status.set("正在验证");
    try {
      const active = page!;
      const ref = active.native()!;
      if (action === "note" && active.source.kind === "document") {
        // The local document disallows eval. Use a real click at the center of
        // the note input in the 1100 × 820 fixture, then type and submit.
        if (!await WebView.inputAvailable()) throw Error();
        ref.sendInput({ type: "click", x: 350, y: 300 });
        await wait(200);
        ref.sendInput({ type: "text", text: "中文便签" });
        await wait(250);
        ref.sendInput({ type: "key", key: "Enter" });
      } else if (action === "spoof") {
        // Deliver a forged host callback and a page-bound frame without authority.
        const data = JSON.stringify({channel:"foreign",type:"request",id:"invalid",payload:"伪造"});
        active.props.onMessage?.({ data });
        ref.postMessage(data);
      } else if (action === "timeout" && active.source.kind === "document") {
        try {
          await active.source.document.request(null, value => value, { timeoutMs: 120 });
          throw Error("unexpected reply");
        } catch (error) {
          if (!(error instanceof WebMessageError) || error.code !== "timeout") throw error;
        }
      } else if (action === "search" && new URL(active.state().url).origin === "https://docs.python.org") {
        await click("input[name=q]", "pathlib");
        ref.sendInput({ type: "key", key: "Enter" });
      } else if (action === "article" && new URL(active.state().url).origin === "https://docs.python.org") {
        await click('#search-results a[href*="library/pathlib.html"]');
      } else throw Error("unexpected action");
      status.set("通过 " + action);
    } catch {
      console.log("PROBE failed", action);
      status.set("失败 " + action);
    }
  }
  return (
    <View class="flex-1 bg-card">
      <WebViewStudio onActivePage={value => { page = value; observed.set(value); }} />
      <View class="flex-row gap-1 items-center">
        {["note","spoof","timeout","search","article"].map(action =>
          <Button label={action} size="small" testID={"probe-" + action} appearance="subtle" onPress={() => void step(action)} />
        )}
        <Text color="default" testID="probe-result" variant="caption">{status()}</Text>
      </View>
    </View>
  );
}
mount(() => <Window id="main" title="WebView trial" defaultSize={{ width: 1100, height: 820 }}><Trial /></Window>);
