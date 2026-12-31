import { cleanup, computed, effect, signal, untracked } from "nsh";
import { usePlatformServices } from "maomi-ui/platform";

export interface LikeOptions {
  liked?: boolean;
  defaultLiked?: boolean;
  /** Initial total in uncontrolled mode. Supply the server total alongside liked in controlled mode. */
  count?: number;
  onChange?: (next: boolean) => void | Promise<void>;
  onError?: (error: unknown) => void;
}

/** A failed request never commits local state. Controlled state belongs to the caller. */
export function useLike(options: LikeOptions = {}) {
  const initial = untracked(() => options.defaultLiked ?? false);
  const local = signal(initial);
  const busy = signal(false);
  const failed = signal(false);
  let disposed = false;
  cleanup(() => { disposed = true; });
  const liked = computed(() => options.liked ?? local());
  const count = computed(() => Math.max(0, (options.count ?? 0)
    + (options.liked === undefined ? Number(local()) - Number(initial) : 0)));
  async function toggle() {
    if (disposed || busy()) return;
    const next = !liked();
    busy.set(true);
    failed.set(false);
    try {
      await options.onChange?.(next);
      if (!disposed && options.liked === undefined) local.set(next);
    } catch (error) {
      if (!disposed) {
        failed.set(true);
        options.onError?.(error);
      }
    } finally {
      if (!disposed) busy.set(false);
    }
  }
  return { liked, count, busy, failed, toggle };
}

export type CopyStatus = "idle" | "pending" | "copied" | "requested" | "failed";

export interface CopyOptions {
  value: string;
  resetAfter?: number;
  onCopied?: (text: string) => void;
  onError?: (error: unknown) => void;
}

/** Read the app's clipboard adapter once. Stale completions cannot update new content. */
export function useCopy(options: CopyOptions) {
  const { clipboard } = usePlatformServices();
  const status = signal<CopyStatus>("idle");
  let timer: number | undefined;
  let generation = 0;
  let disposed = false;
  function cancel() {
    generation++;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }
  effect(() => {
    void options.value;
    cancel();
    status.set("idle");
  });
  cleanup(() => { disposed = true; cancel(); });
  async function copy() {
    if (disposed || status() === "pending") return;
    cancel();
    const id = generation;
    const text = options.value;
    status.set("pending");
    const result = await clipboard.writeText(text);
    if (id !== generation || disposed || options.value !== text) return;
    status.set(!result.ok ? "failed" : result.value === "requested" ? "requested" : "copied");
    const delay = options.resetAfter ?? 1600;
    if (Number.isFinite(delay) && delay > 0) {
      timer = setTimeout(() => { if (id === generation) status.set("idle"); }, delay);
    }
    if (!result.ok) options.onError?.(result.error ?? result.reason);
    else if (result.value === "written") options.onCopied?.(text);
  }
  return { status, copy };
}
