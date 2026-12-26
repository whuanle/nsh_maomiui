import { batch, cleanup, computed, signal, Storage } from "nsh";

export interface SettingsDraft {
  locale: "zh-CN" | "en-US";
  density: "compact" | "standard" | "comfortable";
  notifications: boolean;
}

export type SettingsStorage = Pick<typeof Storage, "getItem" | "setItem">;
const key = "maomi.settings.v1";

function parseSettings(raw: string): SettingsDraft | null {
  const value = JSON.parse(raw);
  if (!value || !["zh-CN", "en-US"].includes(value.locale)
    || !["compact", "standard", "comfortable"].includes(value.density)
    || typeof value.notifications !== "boolean") return null;
  const { locale, density, notifications } = value;
  return { locale, density, notifications };
}

export function createSettingsStore(
  initial: SettingsDraft,
  storage: SettingsStorage = Storage,
  apply: (settings: SettingsDraft, source: "restore" | "save") => void = () => {},
) {
  const draft = signal({ ...initial });
  const saved = signal({ ...initial });
  const status = signal<"pristine" | "dirty" | "submitting" | "saved" | "failed">("pristine");
  const dirty = computed(() => draft().locale !== saved().locale
    || draft().density !== saved().density || draft().notifications !== saved().notifications);

  // Keep startup results pending during writes. Only a successful save supersedes them.
  let startup: { edits: Partial<SettingsDraft>; restored?: SettingsDraft } | null = { edits: {} };
  let disposed = false;
  cleanup(() => {
    disposed = true;
    startup = null;
  });

  const mergeStartup = () => {
    if (!startup?.restored || status() === "submitting") return;
    const { restored, edits } = startup;
    startup = null;
    batch(() => {
      saved.set(restored);
      draft.set({ ...restored, ...edits });
      if (status() !== "failed") status.set(dirty() ? "dirty" : "pristine");
      apply(restored, "restore");
    });
  };

  const restore = async () => {
    let restored: SettingsDraft | null = null;
    try {
      const raw = await storage.getItem(key);
      if (raw) restored = parseSettings(raw);
    } catch {
      // Unreadable preferences leave defaults and current edits intact.
    }
    if (!startup) return;
    if (!restored) {
      startup = null;
      return;
    }
    startup.restored = restored;
    mergeStartup();
  };

  const updateDraft = (patch: Partial<SettingsDraft>) => {
    if (startup) Object.assign(startup.edits, patch);
    draft.update((value) => ({ ...value, ...patch }));
    if (status() !== "submitting") status.set(dirty() ? "dirty" : "pristine");
  };

  const reset = () => {
    if (status() === "submitting") return;
    if (startup) startup.edits = {};
    draft.set({ ...saved() });
    status.set("pristine");
  };

  const submit = async () => {
    if (disposed || status() === "submitting" || !dirty()) return;
    const snapshot = { ...draft() };
    status.set("submitting");
    try {
      await storage.setItem(key, JSON.stringify(snapshot));
    } catch {
      if (!disposed) {
        status.set("failed");
        mergeStartup();
      }
      return;
    }
    if (disposed) return;
    startup = null;
    batch(() => {
      saved.set(snapshot);
      status.set(dirty() ? "dirty" : "saved");
      apply(snapshot, "save");
    });
  };

  void restore();
  return { draft, saved, status, dirty, updateDraft, reset, submit };
}
