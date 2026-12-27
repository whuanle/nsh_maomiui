export type Failure = "unsupported" | "denied" | "unavailable" | "failed";
export type PlatformResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: Failure | "cancelled"; error?: unknown };

export function failure(error: unknown): Failure {
  if ((error as { name?: string } | null)?.name === "NotAllowedError") return "denied";
  switch ((error as { code?: string } | null)?.code) {
    case "ERR_FEATURE_UNAVAILABLE_ON_PLATFORM": return "unsupported";
    case "ERR_ACCESS_DENIED": return "denied";
    case "ERR_FEATURE_UNAVAILABLE": return "unavailable";
    default: return "failed";
  }
}

export async function invoke<T>(
  run: (() => T | Promise<T>) | undefined,
  rejected?: (value: T) => Failure | "cancelled" | undefined,
): Promise<PlatformResult<T>> {
  if (!run) return { ok: false, reason: "unsupported" };
  try {
    const value = await run();
    const reason = rejected?.(value);
    return reason ? { ok: false, reason } : { ok: true, value };
  } catch (error) {
    if ((error as { name?: string } | null)?.name === "AbortError") return { ok: false, reason: "cancelled" };
    return { ok: false, reason: failure(error), error };
  }
}
