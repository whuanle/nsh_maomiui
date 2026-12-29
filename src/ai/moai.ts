import { ensure, type Call, type Dict, type Maybe } from "./core.ts";
import { moai, type MoaiOptions } from "./ag-ui.ts";
import { dict, list, str } from "./wire.ts";

export interface SessionOptions extends Pick<
  MoaiOptions,
  "uiTools" | "model" | "teamAgentId" | "maxRuns" | "onEvent"
> {
  server: string;
  appId: string;
  entry: "internal" | "access-point";
  sessionId?: string;
  token?: () => Maybe<string>;
  externalUserId?: string;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
  decide?: (request: {
    call: Call;
    toolName: string;
    argumentsJson: string;
    signal: AbortSignal;
  }) => Promise<boolean>;
  onDecision?: (status: "approved" | "rejected" | "missing") => void;
}

/** Bind one MoAI application session. Discovery never forwards a token to another origin. */
export async function openMoaiSession(options: SessionOptions) {
  const origin = new URL(options.server);
  ensure(["http:", "https:"].includes(origin.protocol) && !origin.username && !origin.password, "invalid_origin");
  const app = encodeURIComponent(options.appId);
  const send = options.fetcher ?? fetch;
  const url = (path: string) => {
    const value = new URL(path, origin);
    ensure(value.origin === origin.origin && !value.username && !value.password, "foreign_endpoint");
    return value.href;
  };
  let anonymous = "";
  const headers = async () => {
    const token = options.token ? await options.token() : anonymous;
    ensure(token, "token_required");
    return { Authorization: "Bearer " + token };
  };
  async function request(endpoint: string, body?: Dict, auth = true, signal = options.signal) {
    const response = await send(url(endpoint), {
      method: body ? "POST" : "GET",
      signal,
      redirect: "error",
      headers: { "Content-Type": "application/json", ...(auth ? await headers() : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    ensure(response.ok, "http_" + response.status);
    return dict(await response.json());
  }
  let session = "/api/app/" + app + "/session";
  let chat = "/api/agent/" + app + "/chat";
  let messages = "/api/app/session/{sessionId}/messages";
  if (options.entry === "access-point") {
    ensure(!options.decide, "approval_endpoint_required");
    const info = await request("/api/teamres/app/" + app + "/access-point", undefined, false);
    const endpoints = dict(info.endpoints);
    session = url(str(endpoints.sessions));
    chat = url(str(endpoints.chat));
    messages = str(endpoints.messages);
    if (!options.token) {
      ensure(info.authMode === "open" && options.externalUserId, "token_required");
      anonymous = str(
        (
          await request(
            "/api/teamres/token",
            { appId: options.appId, externalUserId: options.externalUserId },
            false
          )
        ).accessToken
      );
    }
  }
  const threadId = options.sessionId ?? str((await request(session, {})).value);
  ensure(threadId, "missing_thread");
  const id = encodeURIComponent(threadId);
  const profile = moai({
    endpoint: url(chat),
    headers,
    model: options.model,
    uiTools: options.uiTools,
    maxRuns: options.maxRuns,
    teamAgentId: options.teamAgentId,
    onEvent: options.onEvent,
    transport: async (body, h, signal) => {
      ensure(body.threadId === threadId, "session_mismatch");
      return send(url(chat), { method: "POST", body: JSON.stringify(body), headers: h, signal, redirect: "error" });
    },
    serverApproval: options.decide
      ? async ({ call, signal }) => {
          const toolName = str(call.args.toolName);
          const raw = call.args.argumentsJson;
          const argumentsJson = typeof raw === "string" ? raw : JSON.stringify(raw ?? {});
          const approved = await options.decide!({ call, toolName, argumentsJson, signal });
          ensure(!signal.aborted, "cancelled");
          const decision = await request(
            "/api/app/session/" + id + "/tool-approval",
            { toolName, approved },
            true,
            signal
          );
          const status = decision.status;
          ensure(status === "approved" || status === "rejected" || status === "missing", "invalid_decision");
          options.onDecision?.(status);
        }
      : undefined,
  });
  return {
    threadId,
    profile,
    async history(signal?: AbortSignal) {
      return list((await request(messages.replace("{sessionId}", id), undefined, true, signal)).items);
    },
  };
}
