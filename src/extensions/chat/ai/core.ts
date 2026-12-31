export type Json = null | string | boolean | number | Json[] | Dict;
export type Dict = { [key: string]: Json };
export type Maybe<T> = T | Promise<T>;
export type Revision = string | number;
export type Effect = "read" | "draft" | "write";
export type Status =
  "running" | "waiting" | "completed" | "failed" | "cancelled" | "incomplete" | "needs_input" | "unknown";
export interface Schema {
  type: "object" | "string" | "number" | "integer" | "boolean" | "array" | "null";
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: Schema;
  enum?: Json[];
  minimum?: number;
  maximum?: number;
  maxItems?: number;
  minItems?: number;
  maxLength?: number;
  minLength?: number;
  description?: string;
}
export const objectSchema = (
  properties: Record<string, Schema> = {},
  required = Object.keys(properties)
): Schema => ({ type: "object", properties, required, additionalProperties: false });
export const isObject = (v: unknown): v is Dict => v !== null && typeof v === "object" && !Array.isArray(v);
export function ensure(condition: unknown, code: string): asserts condition {
  if (!condition) throw new AgentError(code);
}
export class AgentError extends Error {
  constructor(code: string) {
    super(code);
    this.name = "AgentError";
  }
}
export function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
export function json(value: unknown, limit = 524288): Json {
  const raw = JSON.stringify(value, (key, v) => {
    ensure(!["__proto__", "prototype", "constructor"].includes(key), "unsafe_key");
    ensure(v === null || ["string", "number", "boolean", "object"].includes(typeof v), "not_json");
    ensure(typeof v !== "number" || Number.isFinite(v), "not_json");
    return v;
  });
  ensure(raw.length <= limit, "payload_limit");
  return JSON.parse(raw);
}
export function validate(s: Schema, value: Json, depth = 0): boolean {
  if (depth > 48 || (s.enum && !s.enum.some((x) => JSON.stringify(x) === JSON.stringify(value)))) return false;
  switch (s.type) {
    case "object":
      return (
        isObject(value) &&
        (s.required ?? []).every((k) => Object.hasOwn(value, k)) &&
        Object.entries(value).every(([k, v]) =>
          s.properties && Object.hasOwn(s.properties, k)
            ? validate(s.properties[k], v, depth + 1)
            : s.additionalProperties === true
        )
      );
    case "array":
      return (
        Array.isArray(value) &&
        value.length >= (s.minItems ?? 0) &&
        value.length <= (s.maxItems ?? Infinity) &&
        value.every((v) => !!s.items && validate(s.items, v, depth + 1))
      );
    case "string":
      return (
        typeof value === "string" && value.length >= (s.minLength ?? 0) && value.length <= (s.maxLength ?? Infinity)
      );
    case "boolean":
      return typeof value === "boolean";
    case "number":
    case "integer":
      return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        (s.type !== "integer" || Number.isSafeInteger(value)) &&
        value >= (s.minimum ?? -Infinity) &&
        value <= (s.maximum ?? Infinity)
      );
    case "null":
      return value === null;
    default:
      return false;
  }
}
export interface Definition {
  name: string;
  description: string;
  parameters: Schema;
}
export interface Call {
  id: string;
  name: string;
  args: Dict;
}
export interface Target {
  scope: string;
  resource: string;
  surface: string;
}
export interface Permission extends Target {
  taskId: string;
  operationId: string;
  call: Call;
  effect: Effect;
  revision: Revision;
}
export interface Context extends Permission {
  signal: AbortSignal;
  progress: (fraction: number) => void;
}
export interface Tool extends Definition {
  effect: Effect;
  output?: Schema;
  confirm?: boolean;
  /** Public command description. Never derive from credentials or raw arguments. */
  command?: string;
  execute(args: Dict, context: Context): Maybe<Dict>;
}
export function defineTool(tool: Tool): Tool {
  return tool;
}
export interface Receipt extends Permission {
  source: "server" | "client";
  after: Revision;
  result: Dict;
}
export interface Completion {
  status: "completed" | "failed" | "needs_input";
  summary: string;
  kind: string;
  evidenceCallIds: string[];
}
export interface Surface extends Target {
  tools: readonly Tool[];
  revision(): Revision;
  readContext?(): Dict;
  /** Return true only for receipts that establish the requested business result. */
  evidence?(receipt: Receipt, kind: string): boolean;
}
export interface Part {
  kind: "text" | "tool" | "display" | "activity" | "source" | "approval" | "thinking" | "command" | "compaction";
  started?: number;
  ended?: number;
  interim?: boolean;
  id: string;
  text: string;
  name?: string;
  data?: Json;
}
/** Durable IDs only. Resolve private URLs and bytes in the transport layer. */
export interface FileReference {
  id: string;
  name: string;
  mime: string;
  size: number;
}
export interface InputReference {
  kind: "skill" | "command" | "mention";
  id: string;
  token: string;
}
export interface MessageExtras {
  files: FileReference[];
  references: InputReference[];
}
export function messageExtras(value?: MessageExtras): MessageExtras | undefined {
  if (!value) return;
  ensure(
    Array.isArray(value.files) &&
      Array.isArray(value.references) &&
      value.files.length <= 100 &&
      value.references.length <= 128,
    "invalid_input"
  );
  const files = value.files.map(({ id, name, mime, size }) => {
    ensure(
      typeof id === "string" &&
        id.trim() &&
        typeof name === "string" &&
        name.trim() &&
        typeof mime === "string" &&
        Number.isSafeInteger(size) &&
        size >= 0,
      "invalid_file"
    );
    return { id, name, mime, size };
  });
  const references = value.references.map(({ kind, id, token }) => {
    ensure(
      ["skill", "command", "mention"].includes(kind) &&
        typeof id === "string" &&
        id.trim() &&
        typeof token === "string" &&
        token.trim(),
      "invalid_reference"
    );
    return { kind, id, token };
  });
  if (!files.length && !references.length) return;
  json({ files, references }, 65536);
  return { files, references };
}
export interface Task extends Target {
  id: string;
  threadId: string;
  prompt: string;
  extras?: MessageExtras;
  status: Status;
  started: number;
  parts: Part[];
  receipts: Receipt[];
  runs: number;
  error?: string;
  usage?: Dict;
  pending?: Permission;
  unconfirmed?: string[];
  progress?: number;
  profileId?: string;
  parent?: { threadId: string; taskId: string };
  /** Public AG-UI messages only, with opaque provider context excluded. */
  transcript?: Exchange[];
  awaiting?: Dict[];
}
export interface Store {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}
export type Event =
  { type: "text"; id: string; delta: string } | { type: "part"; part: Part } | { type: "usage"; value: Dict };
export interface Exchange {
  text: string;
  calls: Call[];
  results: { id: string; name: string; value: Dict }[];
  /** Model-native blocks stay in memory. Only explicit AG-UI archive profiles store public messages. */
  native?: Dict[];
}
export interface HistoryTurn {
  id?: string;
  prompt: string;
  extras?: MessageExtras;
  exchanges: Exchange[];
}
export interface Request {
  taskId: string;
  threadId: string;
  runId: string;
  signal: AbortSignal;
  history: HistoryTurn[];
  prompt: string;
  extras?: MessageExtras;
  rounds: Exchange[];
  tools: Definition[];
  context: Dict;
  emit(event: Event): void;
  resume?: Dict[];
}
export interface Round {
  text: string;
  calls: Call[];
  server?: { call: Call; value: Dict }[];
  native?: Dict[];
  interrupts?: Dict[];
  incomplete?: string;
}
export interface Profile {
  id: string;
  surface?: string;
  historyMode?: "client" | "server" | "memory";
  /** Non-secret, stable identity for persistent client-side history. */
  archiveKey?: string;
  maxRuns?: number;
  taskProtocol?: boolean;
  clientPrefix?: string;
  reserved?: (name: string) => boolean;
  singleCall?: boolean;
  run(input: Request): Promise<Round>;
}
export interface Handle {
  id: string;
  snapshot(): Task;
  subscribe(listener: (snapshot: Task) => void): () => void;
  cancel(): void;
  done(): Promise<Task>;
}
export interface Options {
  store?: Store;
  authorize?: (permission: Permission) => Maybe<boolean>;
  approve?: (permission: Permission, signal: AbortSignal) => Maybe<boolean>;
  interrupt?: (requests: Dict[], signal: AbortSignal) => Maybe<Dict[]>;
  timeoutMs?: number;
  historyLimit?: number;
  /** Summarize older public turns into one user-level context note. */
  compactHistory?: (turns: { prompt: string; answer: string }[], signal: AbortSignal) => Maybe<string>;
  cacheThreads?: number;
  onError?: (error: unknown) => void;
}
export interface Start {
  target: string;
  profile: Profile;
  prompt: string;
  extras?: MessageExtras;
  threadId?: string;
  history?: HistoryTurn[];
  confirmChanges?: boolean;
}
export interface PlanStep {
  tool: string;
  args: (input: Dict, receipts: Receipt[], version: Revision) => Dict;
  next?: (receipt: Receipt) => number | "finish";
}
export interface Plan {
  id: string;
  steps: PlanStep[];
  finish(receipts: Receipt[], revision: Revision): Completion;
  maxSteps?: number;
}
