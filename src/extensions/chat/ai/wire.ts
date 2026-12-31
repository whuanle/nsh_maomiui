import { AgentError, ensure, isObject, json, type Call, type Dict, type Json, type Request } from "./core.ts";

export function dict(value: unknown): Dict {
  ensure(isObject(value), "invalid_object");
  return value;
}
export function str(value: unknown): string {
  ensure(typeof value === "string", "invalid_string");
  return value;
}
export function list(value: unknown): Dict[] {
  if (value == null) return [];
  ensure(Array.isArray(value), "invalid_array");
  return value.map(dict);
}
export function parsed(text: string): Json {
  try {
    return json(JSON.parse(text));
  } catch {
    throw new AgentError("invalid_json");
  }
}
export function toolCall(req: Request, id: string, name: string, raw: string | Dict): Call {
  const schema = req.tools.find((t) => t.name === name)?.parameters;
  const empty =
    schema?.type === "object" && !Object.keys(schema.properties ?? {}).length && !schema.required?.length;
  const value = typeof raw === "string" ? parsed(raw || (empty ? "{}" : "")) : raw;
  return { id, name, args: dict(value === null && empty ? {} : value) };
}
export function turns(req: Request) {
  return [...req.history, { id: req.taskId, prompt: req.prompt, extras: req.extras, exchanges: req.rounds }];
}
export function streamText(req: Request) {
  let text = "";
  let thinkingId = "";
  function thinking(active: boolean) {
    if (!!thinkingId === active) return;
    if (active) thinkingId = crypto.randomUUID();
    req.emit({ type: "part", part: { kind: "thinking", id: thinkingId, text: active ? "running" : "done" } });
    if (!active) thinkingId = "";
  }
  return {
    thinking,
    append(delta: Json | undefined, id = "main") {
      if (typeof delta === "string" && delta) {
        thinking(false);
        text += delta;
        req.emit({ type: "text", id, delta });
      }
    },
    text: () => text,
  };
}
export function patch(state: Json, changes: Dict[]): Json {
  let root = json(state);
  const keys = (path: string) => {
    if (!path) return [];
    ensure(path.startsWith("/") && !/~(?![01])/.test(path), "invalid_patch");
    const parts = path
      .slice(1)
      .split("/")
      .map((x) => x.replace(/~1/g, "/").replace(/~0/g, "~"));
    ensure(
      parts.length <= 64 && !parts.some((x) => ["__proto__", "constructor", "prototype"].includes(x)),
      "invalid_patch"
    );
    return parts;
  };
  const at = (path: string[]) =>
    path.reduce<Json>((v, key) => {
      ensure((Array.isArray(v) || isObject(v)) && Object.hasOwn(v, key), "invalid_patch");
      if (Array.isArray(v)) {
        ensure(/^(0|[1-9]\d*)$/.test(key), "invalid_patch");
        return v[Number(key)];
      }
      return v[key];
    }, root);
  function edit(path: string[], op: string, value?: Json) {
    ensure(["add", "remove", "replace"].includes(op) && (op === "remove" || value !== undefined), "invalid_patch");
    if (!path.length) {
      root = op === "remove" ? null : json(value);
      return;
    }
    const name = path.at(-1)!;
    const parent = at(path.slice(0, -1));
    if (Array.isArray(parent)) {
      const i = name === "-" && op === "add" ? parent.length : /^(0|[1-9]\d*)$/.test(name) ? Number(name) : -1;
      ensure(i >= 0 && (op === "add" ? i <= parent.length : i < parent.length), "invalid_patch");
      if (op === "remove") parent.splice(i, 1);
      else parent.splice(i, op === "add" ? 0 : 1, json(value));
    } else {
      ensure(isObject(parent) && (op === "add" || Object.hasOwn(parent, name)), "invalid_patch");
      if (op === "remove") delete parent[name];
      else parent[name] = json(value);
    }
  }
  ensure(changes.length <= 1024, "patch_limit");
  for (const change of changes) {
    const path = keys(str(change.path)),
      op = str(change.op);
    if (op === "test") ensure(JSON.stringify(at(path)) === JSON.stringify(change.value), "patch_test");
    else if (op === "copy" || op === "move") {
      const src = keys(str(change.from)),
        value = json(at(src));
      if (op === "move") edit(src, "remove");
      edit(path, "add", value);
    } else edit(path, op, change.value);
    if (op === "copy") json(root);
  }
  return json(root);
}
