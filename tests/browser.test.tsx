import { expect, test } from "nsh/test";
import { createWebDocument, createWebPage, type WebPage, type WebViewRef } from "maomi-ui-webview";
import { createBrowser, resolveWebInput } from "maomi-ui-webview/browser";

function mount(page: WebPage) {
  const log: string[] = [];
  const node = {
    reload: () => log.push("reload"), stopLoading: () => log.push("stop"),
    goBack: () => log.push("back"), goForward: () => log.push("forward"),
    load: ({ src }: { src: string }) => log.push(src),
  } as unknown as WebViewRef;
  if (typeof page.props.ref === "function") page.props.ref(node);
  function loaded(url: string, canGoBack = false, canGoForward = false) {
    page.props.onLoad?.({ url, title: url, loading: false, canGoBack, canGoForward });
  }
  return { log, loaded };
}

test("address or opt-in search, never search rejected URLs or credentials", () => {
  const queries: string[] = [];
  function search(terms: string) {
    queries.push(terms);
    return "https://example.org/?q=" + encodeURIComponent(terms);
  }
  expect(resolveWebInput(" localhost:9000/a ", search)?.href).toBe("https://localhost:9000/a");
  expect(resolveWebInput("http://example.org", search)?.href).toBe("http://example.org/");
  for (const text of ["", "  ", "javascript:alert(0)", "data:text/html,Hi", "file:///private",
    "bad..host", "https://example.org/a b", "https://name:secret@example.org", "a@b.com", "//bad",
    "https://*.test", "x".repeat(4097)]) expect(resolveWebInput(text, search)).toBe(undefined);
  expect(queries).toEqual([]);
  expect(resolveWebInput("关键词")).toBe(undefined);
  expect(resolveWebInput("  猫 & dog?  ", search)?.searchParams.get("q")).toBe("猫 & dog?");
  expect(resolveWebInput("2027", search)?.searchParams.get("q")).toBe("2027");
  expect(resolveWebInput("word", () => "file:///test")).toBe(undefined);
});

test("cross-site navigation is explicit and confined to unbridged URL pages", () => {
  const document = createWebDocument({ render: () => "<p>app</p>", decode: value => value, handle: () => true });
  const local = createWebPage({ kind: "document", title: "App", document }, { navigation: "browser" });
  expect(local.props.allowNavigation).toEqual([]);
  expect(local.load("https://example.org")).toBe(false);
  local.dispose();
  const browser = createBrowser();
  expect(browser.navigate("https://example.org/a")).toBe(true);
  const first = browser.page()!;
  expect(first.props.allowNavigation).toEqual(["*"]);
  expect(first.props.onMessage).toBe(undefined);
  expect(first.props.incognito).toBe(true);
  const { loaded, log } = mount(first);
  loaded("https://example.org/a");
  browser.edit("draft");
  loaded("https://another.org/redirect");
  expect(browser.address()).toBe("draft");
  browser.resetAddress();
  expect(browser.address()).toBe("https://another.org/redirect");
  expect(browser.navigate("docs.python.org/3/")).toBe(true);
  loaded("https://docs.python.org/3/", true);
  expect(browser.tabs().length).toBe(1);
  expect(browser.page()).toBe(first);
  expect(first.props.src).toBe("https://example.org/a");
  expect(browser.back()).toBe(true);
  loaded("https://another.org/redirect", false, true);
  expect(browser.back()).toBe(true);
  expect(browser.page()).toBe(undefined);
  expect(browser.canForward()).toBe(true);
  expect(browser.forward()).toBe(true);
  expect(browser.page()).toBe(first);
  expect(browser.forward()).toBe(true);
  expect(log).toEqual(["https://docs.python.org/3/", "back", "forward"]);
  loaded("https://docs.python.org/3/", true);
  expect(browser.home()).toBe(true);
  expect(browser.back()).toBe(true);
  expect(browser.history().map(item => item.url)).toEqual([
    "https://docs.python.org/3/", "https://another.org/redirect", "https://example.org/a",
  ]);
  loaded("file:///untrusted");
  expect(first.state().error).toBe("ERR_ACCESS_DENIED");
  browser.dispose();
});

test("tabs keep their identity, enforce limits, isolate local HTML and discard stale visits", () => {
  const browser = createBrowser({ maxTabs: 2 });
  browser.navigate("a.test");
  const first = browser.page()!;
  const host = mount(first);
  host.loaded("https://a.test/");
  browser.setJavaScript(false);
  expect(first.state().phase).toBe("disposed");
  expect(browser.selected().id).toBe(1);
  expect(browser.page()!.props.javaScriptEnabled).toBe(false);
  expect(browser.openLocal(() => ({ kind: "html", title: "file", html: "<p>ok</p>" }))).toBe(true);
  expect(browser.page()!.props.allowNavigation).toEqual([]);
  expect(browser.page()!.props.javaScriptEnabled).toBe(false);
  expect(browser.navigate("b.test")).toBe(false);
  expect(browser.newTab()).toBe(false);
  expect(browser.close(1)).toBe(true);
  expect(browser.selected().id).toBe(2);
  expect(browser.reopen()).toBe(true);
  expect(browser.address()).toBe("https://a.test/");
  expect(browser.page()!.props.javaScriptEnabled).toBe(false);
  browser.clearHistory();
  host.loaded("https://a.test/late");
  expect(browser.history().length).toBe(0);
  expect(browser.canReopen()).toBe(false);
  browser.close();
  browser.close();
  expect(browser.tabs().length).toBe(1);
  expect(browser.page()).toBe(undefined);
  browser.dispose();
  expect(browser.newTab()).toBe(false);
});

test("the default controller has no fixed tab cap and disposes closed pages only", () => {
  const browser = createBrowser();
  for (let i = 1; i <= 128; i++) {
    expect(browser.navigate("https://example.org/" + i, i > 1)).toBe(true);
  }
  expect(browser.tabs().length).toBe(128);
  const last = browser.page()!;
  browser.select(1);
  const first = browser.page()!;
  expect(browser.address()).toBe("https://example.org/1");
  browser.close(128);
  expect(first.state().phase).toBe("idle");
  expect(last.state().phase).toBe("disposed");
  expect(browser.selected().id).toBe(1);
  expect(browser.reopen()).toBe(true);
  expect(browser.address()).toBe("https://example.org/128");
  browser.dispose();
  expect(first.state().phase).toBe("disposed");
  expect(browser.canAdd()).toBe(false);
});
