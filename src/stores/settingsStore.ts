import { computed, signal } from "nsh";

export interface SettingsDraft {
  locale: "zh-CN" | "en-US";
  density: "compact" | "standard" | "comfortable";
  notifications: boolean;
}

export function createSettingsStore(initial: SettingsDraft) {
  const draft = signal<SettingsDraft>({ ...initial });
  const saved = signal<SettingsDraft>({ ...initial });
  const status = signal<"pristine" | "dirty" | "submitting" | "saved" | "failed">("pristine");
  const dirty = computed(() => JSON.stringify(draft()) !== JSON.stringify(saved()));

  const updateDraft = (patch: Partial<SettingsDraft>) => {
    draft.update((value) => ({ ...value, ...patch }));
    status.set(dirty() ? "dirty" : "pristine");
  };

  const reset = () => {
    draft.set({ ...saved() });
    status.set("pristine");
  };

  const submit = async (save: (draft: SettingsDraft) => Promise<void>) => {
    if (status() === "submitting") return;
    status.set("submitting");
    try {
      await save({ ...draft() });
      saved.set({ ...draft() });
      status.set("saved");
    } catch {
      status.set("failed");
    }
  };

  return {
    draft,
    saved,
    status,
    dirty,
    updateDraft,
    reset,
    submit,
  };
}

