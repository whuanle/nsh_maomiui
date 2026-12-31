import { AgentError, ensure, isObject, json, type Dict, type Maybe, type Profile } from "./core.ts";

export type Transport = (body: Dict, headers: Record<string, string>, signal: AbortSignal) => Promise<Response>;
export interface Connection {
  endpoint?: string;
  headers?: () => Maybe<Record<string, string>>;
  transport?: Transport;
}
export interface Frame {
  event: string;
  data: string;
  id?: string;
}

/** SSE is delimited by blank lines, never by TCP chunks. Keep CRLF pairs together. */
export async function* parseSse(chunks: AsyncIterable<Uint8Array>, max = 1048576): AsyncGenerator<Frame> {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let line = "",
    data: string[] = [],
    event = "",
    id: string | undefined,
    cr = false,
    size = 0;
  for await (const chunk of chunks) {
    const text = decoder.decode(chunk, { stream: true });
    for (const ch of text) {
      const skip = cr && ch === "\n";
      cr = ch === "\r";
      if (skip) continue;
      ensure(++size <= max, "frame_limit");
      if (ch !== "\n" && !cr) {
        line += ch;
        continue;
      }
      if (line === "") {
        if (data.length) yield { event: event || "message", data: data.join("\n"), id };
        event = "";
        data = [];
        size = 0;
      } else {
        const colon = line.indexOf(":");
        const key = colon < 0 ? line : line.slice(0, colon);
        const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
        if (key === "data") data.push(value);
        if (key === "event") event = value;
        if (key === "id" && !value.includes("\0")) id = value;
      }
      line = "";
    }
  }
  decoder.decode();
  // An unterminated frame must not dispatch any calls.
  ensure(!line && !data.length, "missing_terminal");
}

async function* bytes(response: Response, signal: AbortSignal) {
  ensure(response.body, "empty_stream");
  const reader = response.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    while (!signal.aborted) {
      const next = await reader.read();
      if (next.done) return;
      yield next.value;
    }
    throw new AgentError("cancelled");
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
    reader.releaseLock();
  }
}

export async function* frames(
  options: Connection,
  body: Dict,
  signal: AbortSignal,
  extra: Record<string, string> = {}
) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
    ...extra,
    ...(await options.headers?.()),
  };
  ensure(!signal.aborted, "cancelled");
  ensure(options.transport || options.endpoint, "missing_endpoint");
  const response = options.transport
    ? await options.transport(body, headers, signal)
    : await fetch(options.endpoint!, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal,
        redirect: "error",
      });
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new AgentError("http_" + response.status);
  }
  for await (const f of parseSse(bytes(response, signal))) {
    if (f.data === "[DONE]") {
      yield { type: "[DONE]" } as Dict;
      return;
    }
    let v: unknown;
    try {
      v = JSON.parse(f.data);
    } catch {
      throw new AgentError("invalid_frame");
    }
    ensure(isObject(v), "invalid_frame");
    const obj = json(v, 1048576) as Dict;
    if (obj.error || obj.type === "error" || f.event === "error") throw new AgentError("stream_error");
    if (!obj.type && f.event !== "message") obj.type = f.event;
    yield obj;
  }
}

/** Stream timing for one provider round. Never records headers, prompts, deltas or tool arguments. */
export interface ModelTiming {
  round: number;
  firstTextMs?: number;
  elapsedMs: number;
  chunks: number;
  characters: number;
  outcome: "ok" | "error" | "cancelled";
}

/** Measure a profile at the transport boundary, separately from approvals, execution and painting. */
export function measureProfile(
  profile: Profile,
  record: (sample: ModelTiming) => void,
  clock: () => number = Date.now
): Profile {
  return {
    ...profile,
    async run(req) {
      const start = clock();
      let firstTextMs: number | undefined;
      let chunks = 0, characters = 0;
      let outcome: ModelTiming["outcome"] = "error";
      try {
        const result = await profile.run({
          ...req,
          emit(event) {
            if (event.type === "text" && event.delta && !req.signal.aborted) {
              firstTextMs ??= clock() - start;
              chunks++;
              characters += event.delta.length;
            }
            req.emit(event);
          },
        });
        if (!result.incomplete) outcome = "ok";
        return result;
      } finally {
        if (req.signal.aborted) outcome = "cancelled";
        try {
          record({ round: req.rounds.length + 1, firstTextMs, elapsedMs: clock() - start, chunks, characters, outcome });
        } catch { /* Diagnostics must not affect tool dispatch. */ }
      }
    },
  };
}
