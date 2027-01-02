import { signal } from "nsh";
import type { TerminalExit } from "maomi-ui-terminal";
import type { Profile } from "./Profiles";

function localAddress(host: string) {
  if (/\.local\.?$/i.test(host)) return true;
  if (host.includes(":")) return /^(?:f[cd][\da-f]{2}|fe[89ab][\da-f]):/i.test(host);
  const octets = host.split(".").map(Number);
  if (octets.length !== 4 || !octets.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return false;
  const [a, b] = octets;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}

// Only inspect the client's initial diagnostic. Never retain terminal history,
// interpret a remote shell's later output as an error, or replay any input.
export function createSshStartup(profile: Profile, mac: boolean) {
  const local = mac && localAddress(profile.host);
  const phase = signal<"connecting" | "fingerprint" | "interactive">("connecting");
  const hint = signal("");
  const pending = signal(false);
  let attempt = 0;
  let started = 0;
  let prefix: string | undefined;
  function begin() {
    attempt++;
    started = Date.now();
    prefix = "";
    phase.set("connecting");
    hint.set("");
    pending.set(false);
  }
  function output(data: string) {
    if (prefix === undefined) return;
    if (prefix.length + data.length > 1024) {
      prefix = undefined;
      phase.set("interactive");
      return;
    }
    // OpenSSH can return the cursor to column zero before its prompt.
    prefix = (prefix + data).replace(/^\r+/, "");
    const fingerprint = "The authenticity of host ";
    if (prefix.startsWith(fingerprint)) {
      phase.set("fingerprint");
      prefix = undefined;
    } else if (!fingerprint.startsWith(prefix) && !"ssh: ".startsWith(prefix) && !prefix.startsWith("ssh: ")) {
      phase.set("interactive");
      prefix = undefined;
    }
  }
  function input(submitted: boolean) {
    prefix = undefined;
    if (submitted || phase() !== "fingerprint") phase.set("interactive");
  }
  function exit(result: TerminalExit) {
    const text = prefix?.trimEnd() ?? "";
    prefix = undefined;
    if (result.code !== 255 || result.signal || result.error) return;
    const error = /^ssh: connect to host (\S+) port (\d+): (.+)$/i.exec(text);
    if (error && /^(No route to host|Local network prohibited|Network is unreachable)$/i.test(error[3])) {
      hint.set(local ? "请在「系统设置 → 隐私与安全性 → 本地网络」允许 Maomi Terminal Shell，并检查网络和主机地址。" :
        "无法到达主机，请检查主机地址、网络连接和 VPN。");
      // The macOS permission alert can outlive the first TCP connect.
      if (local && attempt === 1 && Date.now() - started < 3000 &&
        error[1].toLowerCase() === profile.host.toLowerCase() && (!profile.port || profile.port === error[2]) &&
        !/Network is unreachable/i.test(error[3])) pending.set(true);
    } else if (error && /Connection refused/i.test(error[3])) {
      hint.set("目标端口拒绝连接，请检查 SSH 服务和端口号。");
    } else if (error && /timed out/i.test(error[3])) {
      hint.set("连接超时，请检查目标主机是否在线、端口和防火墙设置。");
    } else if (/^ssh: Could not resolve hostname/i.test(text)) {
      hint.set("无法解析主机名，请检查地址、SSH 配置别名和 DNS。");
    }
  }
  return { local, phase, hint, pending, begin, output, input, exit };
}
