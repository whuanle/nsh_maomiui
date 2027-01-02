import { createWebBridge, webCommand } from "maomi-ui-webview/bridge";

function noteText(raw: unknown) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 300) throw TypeError();
  return raw.trim();
}

export function readingPage(save: (text: string) => Promise<boolean>) {
  type Bridge = ReturnType<typeof createWebBridge>;
  const pages = new WeakMap<Bridge["document"], Bridge>();
  return {
    title: "阅读便签",
    create(onNote: (text: string) => void) {
      const bridge = createWebBridge({
        render,
        commands: {
          saveNote: webCommand(noteText, async (text, signal) => {
            if (!(await save(text))) throw Error();
            if (!signal.aborted) onNote("已保存到本机便签");
            return "已保存到本机便签";
          }),
        },
      });
      pages.set(bridge.document, bridge);
      return bridge.document;
    },
    async focus(document: Bridge["document"]) {
      const bridge = pages.get(document);
      if (!bridge) throw Error();
      await bridge.call("focusNote", null, result => {
        if (result !== true) throw Error();
      });
    },
  };
}

function render({ head, nonce }: { head: string; nonce: string }) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${head}
<title>阅读便签</title>
<style>
:root{color-scheme:light dark;--paper:#fff;--ink:#15363b;--dim:#547074;--back:#f2f6f6;--accent:#096b65;--line:#dce6e5;--paperInk:white}
@media(prefers-color-scheme:dark){:root{--paper:#1b282e;--ink:#e3efef;--dim:#a3b8bd;--back:#121e22;--accent:#7ee0c4;--line:#314449;--paperInk:#102822}}
*{box-sizing:border-box}
body{margin:0;background:var(--back);font:15px/1.6 system-ui,sans-serif;color:var(--ink)}
main{width:min(680px,91%);margin:clamp(20px,6vh,78px) auto}
article{overflow:hidden;border-radius:6px;background:var(--paper);box-shadow:0 12px 44px #152f3c0b;border:1px solid var(--line)}
header{position:relative;isolation:isolate;padding:clamp(20px,4vw,36px);height:180px;color:white;background:linear-gradient(112deg,#15474c,#30786d 52%,#c8dfa5)}
svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
h1{font-size:clamp(26px,4.3vw,34px);font-weight:650;letter-spacing:.02em;margin:8px 0}
small{font-size:12px;letter-spacing:.18em;font-weight:600;color:#defff5}
section{padding:clamp(20px,4vw,32px)}
textarea{display:block;resize:vertical;width:100%;min-height:88px;font:17px/1.7 system-ui,sans-serif;color:inherit;background:transparent;border:0;padding:0}
textarea::placeholder{color:var(--dim)}
div,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
div{margin-top:14px;padding-top:20px;border-top:1px solid var(--line)}
output,footer{color:var(--dim);font-size:13px}
button{padding:9px 18px;border-radius:4px;background:var(--accent);color:var(--paperInk);cursor:pointer;border:0;font:600 14px/1.5 system-ui,sans-serif}
button:hover{filter:brightness(1.1)}
button:disabled{cursor:wait;opacity:.65}
:focus-visible{outline:2px solid var(--accent);outline-offset:5px;border-radius:4px}
footer{padding:20px 5px}
kbd{margin-right:5px;border:1px solid var(--line);background:var(--paper);border-radius:5px;padding:3px 6px}
@media(max-width:540px){header{height:145px}footer{justify-content:start}}
</style></head>
<body><main><article>
<header>
<svg viewBox="0 0 680 180" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <defs><linearGradient id="veil"><stop stop-color="#144247"/><stop offset=".66" stop-color="#144247" stop-opacity=".08"/></linearGradient></defs>
  <circle cx="549" cy="65" r="40" fill="#ffe8b7"/>
  <path fill="#9ec4a8" d="M145 152 333 68 390 92 445 73 478 78 510 92 567 86 621 60 680 42V180H145Z"/>
  <path fill="#639f8e" d="M0 173 230 136 381 94 439 109 480 101 524 124 582 96 618 95 680 67V180H0Z"/>
  <path fill="#2f796f" d="M0 130 123 97 225 84 270 93 315 137 396 141 480 112 534 136 584 116 616 112 680 76V180H0Z"/>
  <path fill="#1c5a57" d="M0 136 155 91 222 105 308 143 376 151 452 132 501 145 587 147 680 106V180H0Z"/>
  <path fill="#12464a" d="M0 123Q149 90 231 139T433 162L525 171 616 154 680 120V180H0Z"/>
  <path fill="none" stroke="#15494d" stroke-width="2" stroke-linecap="round" d="M413 53q7-1 11 6 4-9 11-9m14-15q5 0 8 4 2-6 7-7m-72 5q5-1 8 4 2-6 8-8"/>
  <path fill="url(#veil)" d="M0 0H680V180H0Z"/>
</svg>
<small>MAOMI　/　READING ROOM</small>
<h1>阅读便签</h1>
</header>
<section>
<textarea id="note" aria-label="阅读便签" maxlength="300" placeholder="写下一句摘录，或留个稍后要查的问题…" rows="3"></textarea>
<div><output id="feedback" role="status">仅保存在本机，最多 300 字</output><button id="save">保存便签</button></div>
</section></article>
<footer><span><kbd id="address">Ctrl L</kbd>定位网址</span><span><kbd id="new">Ctrl T</kbd>新建标签</span><span><kbd id="submit">Ctrl Enter</kbd>保存便签</span></footer>
</main>
<script nonce="${nonce}">
(() => {
  const el = id => document.getElementById(id);
  const note = el("note"), status = el("feedback"), save = el("save");
  if (/Mac/.test(navigator.platform)) {
    el("address").textContent = "⌘ L";
    el("new").textContent = "⌘ T";
    el("submit").textContent = "⌘ Enter";
  }
  save.onclick = async () => {
    if (save.disabled) return;
    const text = note.value;
    if (!text.trim()) { note.focus(); status.textContent = "请先写下便签内容。"; return; }
    save.disabled = true;
    status.textContent = "正在保存…";
    try {
      status.textContent = await maomi.invoke("saveNote", text);
      if (note.value === text) note.value = "";
    } catch (e) {
      status.textContent = e.message === "timeout" ? "尚未收到确认，请检查侧栏后重试。" : "保存失败，请检查本机存储或移除旧便签。";
    } finally { save.disabled = false; }
  };
  note.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.isComposing) { e.preventDefault(); save.click(); }
  };
  maomi.handle("focusNote", () => { note.focus(); return document.activeElement === note; });
})();
</script></body></html>`;
}
