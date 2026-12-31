import { createWebDocument } from "maomi-ui-webview";

/** Only this bundled page gets a channel. User files and remote pages never use it. */
export function sampleDocument(onNote: (text: string) => void) {
  return createWebDocument({
    decode(value: unknown) {
      if (typeof value !== "string" || !value.trim() || value.length > 100) throw Error("invalid note");
      return value.trim();
    },
    handle(note: string) {
      onNote(note);
      return "已同步到应用";
    },
    render: key => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${key}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-src 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>通信示例</title>
<style>
  :root{color-scheme:light dark;--ink:#142235;--dim:#55687d;--paper:#fff;--edge:#dde5f0;--accent:#225cce;--wash:#edf4ff;--back:#f4f7fb}
  @media (prefers-color-scheme:dark){:root{--ink:#edf4ff;--dim:#b5c3d9;--paper:#182132;--edge:#304057;--accent:#94beff;--wash:#243855;--back:#0e1725}}
  *{box-sizing:border-box}
  body{margin:0;padding:clamp(18px,6vw,76px);font:16px/1.6 system-ui,sans-serif;background:var(--back);color:var(--ink)}
  main{max-width:820px;margin:auto}
  header{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600;color:var(--accent)}
  header:before{content:"";display:block;width:10px;height:10px;background:#11a673;border-radius:50%}
  h1{margin:14px 0 8px;font-size:clamp(26px,4vw,38px);letter-spacing:-.03em;line-height:1.25}
  p{margin:0;color:var(--dim)}
  article{background:var(--paper);border:1px solid var(--edge);border-radius:18px;margin-top:32px;padding:26px;box-shadow:0 12px 32px #13205107}
  label,strong{display:block;font-weight:600}
  section{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}
  input,button{font:inherit;border-radius:10px;padding:10px 15px;border:1px solid var(--edge)}
  input{flex:1;min-width:150px;background:var(--back);color:var(--ink)}
  button{cursor:pointer;background:#235fd1;border-color:transparent;color:white;font-weight:600}
  button:hover{background:#134ab2}button:active{transform:translateY(1px)}
  :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
  small{color:var(--dim)}output{display:block}
  footer{margin-top:24px;padding:18px 20px;border-radius:12px;background:var(--wash);color:var(--accent)}
  @media(max-width:460px){article{padding:16px}section>*{width:100%}}
</style></head><body>
<main>
<header>内置文档　/　仅限本机</header>
<h1>在网页与应用间传递消息</h1>
<p>在这里发送便签，或从上方工具栏向网页发送一条消息。</p>
<article>
<label for="note">网页发给应用</label>
<section><input id="note" maxlength="100" value="你好，Maomi" aria-label="便签"><button id="send">发送便签</button></section>
<small id="result" role="status">发送后，便签将显示在窗口底部。</small>
<footer><strong>来自应用</strong><output id="inbox">等待接收</output></footer>
</article>
</main>
<script nonce="${key}">
(() => {
  const channel="${key}", note=document.getElementById("note"), result=document.getElementById("result");
  let seq=0, waiting="", timer;
  const post=frame=>window.nsh.postMessage(JSON.stringify({...frame,channel}));
  function submit() {
    const payload=note.value.trim();
    if(!payload){result.textContent="请先输入便签。";return;}
    if(waiting)post({type:"cancel",id:waiting});
    waiting="page-"+(++seq);
    result.textContent="等待应用确认…";
    clearTimeout(timer);
    timer=setTimeout(()=>{post({type:"cancel",id:waiting});waiting="";result.textContent="未收到回复，请重试。";},3500);
    post({type:"request",id:waiting,payload});
  }
  document.getElementById("send").onclick=submit;
  note.onkeydown=e=>{if(!e.isComposing&&e.key==="Enter")submit()};
  window.addEventListener("message",e=>{
    let frame;
    try{frame=JSON.parse(e.data)}catch{return}
    if(!frame||frame.channel!==channel)return;
    if(frame.type==="reply"&&frame.id===waiting){
      clearTimeout(timer);waiting="";
      result.textContent=frame.error?"应用拒绝了消息":frame.payload;
    }
    if(frame.type==="request"&&typeof frame.payload==="string"){
      document.getElementById("inbox").textContent=frame.payload;
      post({type:"reply",id:frame.id,payload:frame.payload});
    }
  });
})();
</script>
</body></html>`,
  });
}
