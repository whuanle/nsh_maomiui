export function render({ head, nonce }: { head: string; nonce: string }) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">${head}
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{color-scheme:light dark;font:15px/1.55 system-ui,sans-serif}
*{box-sizing:border-box}
body{margin:0;padding:28px 22px;border-top:1px solid #879bbc55;background:#849ac118}
label{font-weight:600}small{display:block;opacity:.75;margin-top:14px}
textarea{font:18px/1.5 system-ui,sans-serif;display:block;resize:vertical;width:100%;height:100px;border:1px solid #879bbc88;border-radius:4px;margin:12px 0;padding:12px}
button{background:#095db1;color:white;border:0;border-radius:4px;font:inherit;padding:7px 16px;cursor:pointer;margin-right:14px}
output{font-variant-numeric:tabular-nums}
</style></head>
<body><label for="draft">网页里的草稿</label>
<textarea maxlength="1024" id="draft">猫 UI</textarea>
<button id="send">统计文本</button><output id="stats" aria-live="polite"></output>
<small>可以编辑草稿再试。统计由本机 Rust 函数完成，字符数按 Unicode 标量值计算。</small>
<script nonce="${nonce}">
  const draft = document.getElementById("draft"), stats = document.getElementById("stats");
  function show(value) {
    stats.textContent = value.symbols + " 个字符 · " + value.bytes + " 字节";
    return stats.textContent.length > 0;
  }
  async function analyze() {
    try { return show(await maomi.invoke("analyze", draft.value)); }
    catch { stats.textContent = "请填写有效的草稿。"; return false; }
  }
  document.getElementById("send").onclick = analyze;
  maomi.handle("analyze", analyze);
  maomi.handle("readDraft", async () => draft.value);
  maomi.handle("showStats", show);
  // Exercise the pre-load queue as well as a normal button click.
  analyze();
</script></body></html>`;
}
