import type { SshTarget } from "../../../examples/terminal/bridge";

export interface Profile extends SshTarget { name: string }
export const blank: Profile = { name: "", host: "", port: "", user: "", identity: "" };

export function endpoint(p: SshTarget) {
  const host = p.host.includes(":") ? "[" + p.host + "]" : p.host;
  return (p.user ? p.user + "@" : "") + host + (p.port ? ":" + p.port : "");
}

export function normalize(p: Profile): Profile {
  return {
    name: p.name.trim(), host: p.host.trim().replace(/^\[([:\da-fA-F.]+)\]$/, "$1"),
    port: p.port.trim(), user: p.user.trim(), identity: p.identity.trim(),
  };
}

function ipv6(host: string) {
  if (!/^[a-f0-9:.]+$/i.test(host) || !host.includes(":")) return false;
  try { return new URL("ssh://[" + host + "]/").hostname.length > 0; }
  catch { return false; }
}

export function issue(p: Profile) {
  const name = /^(?!-)[\w.-]+$/;
  if (p.host.length > 253 || !(name.test(p.host) || ipv6(p.host))) return "请输入主机名、IP 地址或 SSH 配置别名。";
  if (p.port && (!/^\d{1,5}$/.test(p.port) || Number(p.port) < 1 || Number(p.port) > 65535)) return "端口范围为 1 至 65535。";
  if (p.user && (p.user.length > 128 || !name.test(p.user))) return "请检查用户名，不能包含空格、密码或 @。";
  if (p.identity && (p.identity.length > 1024 || !/^(?:~?\/|[a-z]:[\\/])/i.test(p.identity) ||
      /[\x00-\x1f\x7f]/.test(p.identity))) return "请填写私钥的绝对路径，或以 ~/ 开头的路径。";
  if (p.name.length > 60 || /[\x00-\x1f\x7f]/.test(p.name)) return "请使用不超过 60 个字符的会话名。";
  return "";
}

/** Quick connect accepts destinations only, never a command line or URL credentials. */
export function destination(raw: string): Profile | undefined {
  const text = raw.trim().replace(/^ssh:\/\//i, "");
  const parsed = /^(?:([\w.-]+)@)?(\[[\da-fA-F:.]+\]|[\w.-]+)(?::(\d+))?$/.exec(text);
  const profile = parsed ? normalize({ ...blank, user: parsed[1] || "", host: parsed[2], port: parsed[3] || "" })
    : { ...blank, host: text };
  return issue(profile) ? undefined : profile;
}

export function validProfiles(list: unknown): list is Profile[] {
  return Array.isArray(list) && list.every(item => item && typeof item === "object" &&
    Object.keys(item).length === Object.keys(blank).length &&
    Object.keys(blank).every(key => typeof item[key] === "string") && !issue(item));
}
