import { expect, open, test } from "nsh/test";
import {
  createWebDocument, createWebPage, webAddress, WebMessageError, type WebViewRef, type WebViewNavigation,
} from "maomi-ui-webview";

function instrument() {
  const log: string[] = [];
  const messages: string[] = [];
  const ref = {
    reload: () => log.push("reload"), stopLoading: () => log.push("stop"),
    goBack: () => log.push("back"), goForward: () => log.push("forward"),
    load: (p: {src: string}) => log.push("load " + p.src),
    postMessage: (data: string) => messages.push(data),
  } as unknown as WebViewRef;
  return { ref, log, messages };
}
const navigation = (url: string): WebViewNavigation => ({
  url, title: "Test", loading: false, canGoBack: false, canGoForward: false,
});
const string = (value: unknown) => {
  if (typeof value !== "string") throw Error();
  return value;
};

test("addresses never grant script, data, credential or wildcard hosts", () => {
  expect(webAddress(" docs.python.org/3/ ")?.href).toBe("https://docs.python.org/3/");
  expect(webAddress("http://127.0.0.1:4000/test")?.origin).toBe("http://127.0.0.1:4000");
  for (const raw of ["javascript:alert(1)", "data:text/plain,Hi", "file:///dir", "https://*.org",
    "https://alice:password@example.org/", "https://bad host/", "https://invalid..host", "", "foo\\bar.test"]) {
    expect(webAddress(raw)).toBe(undefined);
  }
});

test("controlled src remains stable while an internal navigation, history and error update state", () => {
  const page = createWebPage({kind:"url", url:"https://example.org/a"});
  const host = instrument();
  const props = page.props;
  if (typeof props.ref === "function") props.ref(host.ref);
  expect(props.allowNavigation).toEqual(["example.org"]);
  expect(props.incognito).toBe(true);
  expect(props.onMessage).toBe(undefined);
  expect(props.onDownload).toBe(undefined);
  expect(page.load("https://example.org/a")).toBe(true);
  expect(host.log).toEqual([]);
  props.onLoad?.(navigation("https://example.org/a"));
  expect(page.load("https://elsewhere.org/")).toBe(false);
  expect(page.load("https://example.org/b")).toBe(true);
  props.onLoad?.({...navigation("https://example.org/b"),canGoBack:true});
  expect(props.src).toBe("https://example.org/a");
  expect(page.state().url).toBe("https://example.org/b");
  expect(page.back()).toBe(true);
  props.onNavigationStateChange?.({...navigation("https://example.org/a"),canGoForward:true});
  expect(page.state().phase).toBe("ready");
  expect(page.state().canGoForward).toBe(true);
  props.onNavigationStateChange?.(navigation("https://other.example.org/"));
  expect(page.state().error).toBe("ERR_ACCESS_DENIED");
  expect(host.log).toEqual(["load https://example.org/b","back","stop"]);
  page.dispose();
  props.onLoad?.(navigation("https://example.org/b"));
  props.onError?.({message:"late"});
  expect(page.state().phase).toBe("disposed");
  expect(page.native()).toBe(undefined);
});

test("local files are scriptless and abandoned loads cannot report success", async () => {
  const page = createWebPage({kind:"html",title:"picked.html",html:"<p>hello</p>"}, {timeoutMs: 10});
  const props = page.props;
  expect(props.javaScriptEnabled).toBe(false);
  expect(props.allowNavigation).toEqual([]);
  expect(props.onMessage).toBe(undefined);
  expect(props.html?.includes("Content-Security-Policy")).toBe(true);
  if (typeof props.ref === "function") props.ref(instrument().ref);
  await new Promise(resolve => setTimeout(resolve, 30));
  props.onLoad?.(navigation("about:blank"));
  expect(page.state().error).toBe("timeout");
  page.dispose();
});

test("local RPC checks channel and schema, settles once, handles cancellation and times out", async () => {
  const errors: string[] = [];
  const sent: string[] = [];
  const document = createWebDocument({
    render: key => key, decode:string, handle:value => value.toUpperCase(), onError:code=>errors.push(code),
  });
  document.connect(value=>sent.push(value));
  const receive = (frame: object) => document.receive(JSON.stringify({channel:document.html,...frame}));
  await receive({channel:"untrusted", type:"request",id:"1",payload:"x"});
  await document.receive("not-json");
  await receive({type:"request",id:"1",payload:5});
  expect(errors).toEqual(["untrusted","malformed","rejected"]);
  expect(sent.length).toBe(1);
  await receive({type:"request",id:"2",payload:"ok"});
  expect(JSON.parse(sent[1]).payload).toBe("OK");
  const pending = document.request("ping", string);
  const next = JSON.parse(sent.at(-1)!);
  await receive({type:"reply", id:next.id, payload:"pong"});
  await receive({type:"reply", id:next.id, payload:"late"});
  expect(await pending).toBe("pong");
  const controller = new AbortController();
  const cancelled = document.request("abort",string,{signal:controller.signal}).catch((e:WebMessageError)=>e.code);
  controller.abort();
  expect(await cancelled).toBe("cancelled");
  expect(JSON.parse(sent.at(-1)!).type).toBe("cancel");
  expect(await document.request("wait",string,{timeoutMs:10}).catch((e:WebMessageError)=>e.code)).toBe("timeout");
  document.close();
});

test("navigation and unmount cancel pending calls in both directions and discard stale replies", async () => {
  let caught = false;
  let finish!: (value:string)=>void;
  const document = createWebDocument({
    render:key=>key, decode:string,
    handle:(_,signal) => new Promise<string>(resolve => {
      finish = resolve;
      signal.addEventListener("abort",()=>caught=true);
    }),
  });
  const page = createWebPage({kind:"document", title:"Sample", document});
  const host = instrument();
  const props = page.props;
  if (typeof props.ref === "function") props.ref(host.ref);
  props.onLoadStart?.(navigation("about:blank"));
  props.onLoad?.(navigation("about:blank"));
  const pending = document.request("outgoing",string).catch((e:WebMessageError)=>e.code);
  const incoming = document.receive(JSON.stringify({channel:document.html,id:"a",type:"request",payload:"incoming"}));
  props.onLoadStart?.(navigation("about:blank"));
  expect(page.state().phase).toBe("failed");
  expect(caught).toBe(true);
  expect(await pending).toBe("closed");
  finish("late");
  await incoming;
  page.dispose();
  props.onMessage?.({data:JSON.stringify({channel:document.html,id:"b",type:"request",payload:"stale"})});
  expect(host.messages.length).toBe(1);
  expect(page.state().phase).toBe("disposed");
});

test("studio validates input and confirms before delegating a public URL to the OS", async () => {
  const app = await open("../cases/webview-studio-case.tsx", {width:1050,height:780});
  await app.type("id:web-address","file:///invalid");
  await app.submit("id:web-address");
  await app.waitFor("id:web-alert");
  await app.keyboard.press("mod+t");
  await app.waitFor("id:web-tab-2");
  await app.keyboard.press("mod+l");
  await app.paste("id:web-address",{text:"https://docs.python.org/3/"});
  await app.press("id:web-external");
  await app.waitFor("使用系统浏览器打开？");
  await app.press("id:web-cancel");
  await app.press("id:web-close-2");
  expect(app.shows("id:web-tab-2")).toBe(false);
  expect(app.value("id:web-address")).toBe("");
});

test("history recovery accepts only the expected completed page and drops a disposed probe", async () => {
  const previous = "https://docs.python.org/3/library/pathlib.html";
  const target = "https://docs.python.org/3/search.html";
  let evaluations = 0;
  let release!: () => void;
  let requestStarted!: () => void;
  const requested = new Promise<void>(resolve => requestStarted = resolve);
  const setup = (behavior: "complete" | "wrong" | "delayed" | "native") => {
    const page = createWebPage({kind:"url", url:previous}, {verifyHistory:behavior !== "native"});
    const host = instrument();
    host.ref.evaluate = async () => {
      evaluations++;
      if (behavior === "delayed") {
        requestStarted();
        await new Promise<void>(resolve => release = resolve);
      }
      return { value: [behavior === "wrong" ? previous : target, "complete", "Recovered"] };
    };
    if (typeof page.props.ref === "function") page.props.ref(host.ref);
    page.props.onLoad?.({...navigation(previous), canGoBack:true});
    page.back();
    page.props.onLoadStart?.({...navigation(target), title:"Previous", loading:true, canGoForward:true});
    return page;
  };
  const restored = setup("complete");
  const mismatch = setup("wrong");
  const nativeOnly = setup("native");
  const cancelled = setup("delayed");
  await requested;
  cancelled.dispose();
  release();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(restored.state().phase).toBe("ready");
  expect(restored.state().title).toBe("Recovered");
  expect(cancelled.state().phase).toBe("disposed");
  expect(nativeOnly.state().phase).toBe("loading");
  expect(mismatch.state().phase).toBe("loading");
  expect(evaluations).toBe(3);
  restored.dispose();
  nativeOnly.dispose();
  mismatch.dispose();
});
