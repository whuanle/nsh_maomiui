// Shared by the native settings editor and the optional Node launcher.
export function localHost(host: string) {
  if (host === "localhost" || host.endsWith(".local") || host === "[::1]" || /^\[f[cd][\da-f]{2}:/.test(host)) return true;
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  const [a, b] = host.split(".").map(Number);
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

export function gatewayAddress(value: string) {
  const raw = value.trim();
  const invalid = "请输入完整的 http:// 或 https:// 服务地址，地址中不能包含密钥、参数或片段。";
  if (!/^https?:\/\/[^/]/i.test(raw) || /[\\?#@\s]/.test(raw) || raw.length > 1024) throw Error(invalid);
  let url: URL;
  try { url = new URL(raw); } catch { throw Error(invalid); }
  if (!url.hostname || url.username || url.password || url.port === "0") throw Error(invalid);
  const plain = url.protocol === "http:";
  if (plain && !localHost(url.hostname)) throw Error("公网服务需要 HTTPS。内网 HTTP 请填写局域网 IP 地址。");
  const path = url.pathname.replace(/\/+$/, "");
  const base = url.origin + (path ? path.replace(/\/(?:chat\/completions|models)$/, "") : "/v1");
  const endpoint = base + "/chat/completions";
  // A host alone implies /v1. A full unversioned endpoint must survive an edit and save.
  return { address: base === url.origin ? endpoint : base, endpoint, models: base + "/models" };
}
