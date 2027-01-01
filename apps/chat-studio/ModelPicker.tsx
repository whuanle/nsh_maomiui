import { cleanup, computed, effect, signal, token, windowSize } from "nsh";
import { Scroll, Text, TextField, View } from "maomi-ui";
import { ComposerPopup, type PopupLayer } from "./ComposerPopup";
import { Icon } from "./Icons";
import { activeInk, ChoiceRow, effortLabel, EffortSlider, Hint, hovered, popupStyle, secondary, SmallIcon, VisionChoices } from "./GenerationControls";
import { efforts, visionModes } from "./generation";
import { isPicture } from "./documents";
import { credentials, fetchModels } from "./remotes";
import { offline, type Service } from "./services";
import type { Workspace } from "./workspace";

type PickerProps = { workspace: Workspace; services: Service[]; manage: () => void };
const title = (s: Service) => s.kind === "gateway" ? s.model : s.label;
type Item = { name: string; label?: string; select: () => void; chosen?: boolean };

// Only the explicit model menu may query the active endpoint. Opening the slider is entirely local.
function ModelList(p: PickerProps & { close: () => void; back: () => void }) {
  const current = p.workspace.current().service;
  const source = p.workspace.source(current);
  const ids = signal<string[]>([]);
  const loading = signal(false);
  const failed = signal(false);
  const search = signal(false);
  const filter = signal("");
  const request = new AbortController();
  if (current.kind === "gateway") {
    loading.set(true);
    const timer = setTimeout(() => request.abort(), 12000);
    const target = credentials(current.endpoint, current.key ?? "");
    void fetchModels(target, request.signal).then(list => ids.set(list), () => failed.set(true))
      .finally(() => { clearTimeout(timer); loading.set(false); });
    cleanup(() => { clearTimeout(timer); request.abort(); });
  }
  const items = computed(() => {
    const entries: Item[] = [{ name: title(current), select: p.close, chosen: true }];
    const models = new Set<string>([title(source), ...ids()]);
    models.delete(title(current));
    if (current.kind === "gateway") {
      for (const id of models) entries.push({ name: id, select() { p.close(); p.workspace.switchModel(id); } });
    }
    const saved = p.workspace.remotes.items().filter(s => !s.needsKey || s.key);
    for (const service of [...saved, ...p.services, offline]) {
      if (service === source) continue;
      const label = service.kind === "gateway" && title(service) !== service.label ? service.label : undefined;
      entries.push({ name: title(service), label, select() { p.close(); p.workspace.change(service); } });
    }
    return entries;
  });
  const visible = computed(() => {
    const term = filter().trim().toLowerCase();
    return items().filter(item => (item.name + " " + (item.label ?? "")).toLowerCase().includes(term));
  });
  const height = () => Math.min(9 * 28.5, Math.max(87, windowSize().height - 235), visible().length * 28.5);
  return (
    <View class="gap-1">
      <View class="flex-row items-center">
        {current.kind === "gateway" ?
          <SmallIcon id="back-effort" icon="back" size={13} diameter={22} label="返回思考深度" click={p.back} /> : null}
        <Text style={{ flex: 1, fontSize: 13, color: secondary(), fontWeight: "600", paddingLeft: current.kind === "gateway" ? 1 : 7 }}>选择模型</Text>
        {items().length > 9 ? <SmallIcon id="open-search" icon="search" size={15} label="搜索模型" active={search()}
          click={() => { search.update(v => !v); filter.set(""); }} /> : null}
        <SmallIcon id="manage-connections" label="管理模型连接" icon="settings" size={16} click={p.manage} />
      </View>
      {search() ? <TextField size="small" type="search" testID="quick-filter" autoFocus
        placeholder="搜索模型" value={filter()} onChange={filter.set} /> : null}
      {visible().length ? (
        <Scroll testID="quick-model-list" style={{ height: height() }} keyboardShouldPersistTaps="always">
          <View role="menu" accessibilityLabel="选择模型">
            {visible().map((item, i) => <ChoiceRow id={"quick-model-" + i} label={item.name}
              chosen={!!item.chosen} caption={item.label?.slice(0, 11)} click={item.select} />)}
          </View>
        </Scroll>
      ) : <Text class="px-2 py-1" variant="caption" style={{ color: secondary() }}>没有匹配的模型</Text>}
      {loading() || failed() ? <Text testID={loading() ? "loading-models" : "model-list-error"} variant="caption" class="px-2 py-1" style={{ color: secondary() }}>
        {loading() ? "正在获取模型…" : "无法读取列表，仍可切换已保存的连接"}
      </Text> : null}
    </View>
  );
}

export function ModelPicker(p: PickerProps & { narrow: boolean; layer: PopupLayer }) {
  const room = p.workspace.current;
  const service = () => room().service;
  const remote = () => service().kind === "gateway";
  const value = () => room().preferences();
  const locked = () => room().view.busy();
  const hasImage = () => room().view.composer().files().some(file => isPicture(file.name));
  const panel = signal<"effort" | "models" | "vision" | null>(null);
  const close = () => panel.set(null);
  const modelOpen = () => panel() === "effort" || panel() === "models";
  const reset = () => {
    const s = service();
    if (s.kind === "gateway") room().preferences.set({ ...value(), effort: s.generation.effort });
  };
  const canReset = () => {
    const s = service();
    return s.kind === "gateway" && value().effort !== s.generation.effort;
  };
  const visionResetBlocked = () => {
    const s = service();
    return s.kind !== "gateway" || s.generation.vision === value().vision || (hasImage() && s.generation.vision === "off");
  };
  let previous = room();
  effect(() => {
    const next = room();
    if (next !== previous || locked() || next.view.composer().query()) close();
    previous = next;
  });
  return (
    <View class="flex-row items-center" onTouchStart={e => e.stopPropagation()}>
      {remote() ? <SmallIcon id="vision" icon={value().vision === "off" ? "lensOff" : "lens"} size={17}
        label={"视觉输入 · " + visionModes[value().vision]} disabled={locked()} active={panel() === "vision"}
        click={() => panel.set(panel() === "vision" ? null : "vision")} /> : null}
      <View role="button" focusable={!locked()} testID={remote() ? "generation" : "models"} disabled={locked()}
        accessibilityState={{ expanded: modelOpen(), disabled: locked() }}
        accessibilityLabel={remote() ? title(service()) + " · 思考深度 · " + efforts[value().effort] : "选择模型"}
        tooltip={<Hint label={remote() ? "模型与思考深度" : "选择模型"} disabled={!!panel()} />}
        class="flex-row items-center justify-center" hoverStyle={{ backgroundColor: hovered() }}
        focusVisibleStyle={{ backgroundColor: hovered() }}
        style={{ height: 28, gap: 4, borderRadius: 14, paddingHorizontal: p.narrow ? 6 : 10,
          cursor: locked() ? "default" : "pointer", backgroundColor: modelOpen() ? hovered() : "transparent" }}
        onPress={() => panel.set(modelOpen() ? null : remote() ? "effort" : "models")}>
        <Text testID="active-model" style={{ fontSize: 13, fontWeight: "400", lineHeight: 18, color: token("foreground"),
          maxWidth: p.narrow ? 94 : 184, numberOfLines: 1 }}>{title(service())}</Text>
        {remote() ? <Text testID="active-effort" style={{ fontSize: 13, fontWeight: "400", lineHeight: 18, color: secondary() }}>
          {effortLabel(value().effort)}
        </Text> : <Icon name="down" size={13} color={secondary()} />}
      </View>
      {panel() ? (
        <ComposerPopup layer={p.layer} close={close} id="model-popover" label="模型设置" style={{ ...popupStyle(), width: 254,
            paddingHorizontal: panel() === "effort" ? 11 : 6, paddingVertical: panel() === "effort" ? 8 : 6 }}>
          {panel() === "effort" ? (
            <View>
              <View class="flex-row items-center" style={{ height: 20 }}>
                <SmallIcon id="effort-default" label="使用模型默认值" icon="bolt" diameter={21} size={16}
                  ink={value().effort === "default" ? activeInk() : secondary()}
                  click={() => room().preferences.set({ ...value(), effort: "default" })} />
                <Text testID="effort-value" style={{ flex: 1, fontWeight: "500", fontSize: 14, textAlign: "center", color: activeInk() }}>
                  {effortLabel(value().effort)}
                </Text>
                {canReset() ? <SmallIcon id="restore-settings" icon="undo" label="恢复连接的思考深度" diameter={21}
                  click={reset} size={14} /> : <View style={{ width: 21 }} />}
              </View>
              <View role="button" testID="models" focusable accessibilityLabel="选择模型"
                class="flex-row items-center justify-center self-center rounded-lg px-2"
                style={{ cursor: "pointer", height: 22, maxWidth: 226, marginBottom: 7 }}
                hoverStyle={{ backgroundColor: hovered() }} focusVisibleStyle={{ backgroundColor: hovered() }}
                onPress={() => panel.set("models")}>
                <Text style={{ color: secondary(), fontSize: 12, fontWeight: "400", numberOfLines: 1, maxWidth: 190 }}>{title(service())}</Text>
                <Icon name="next" size={11} color={secondary()} />
              </View>
              <EffortSlider value={value().effort} change={effort => room().preferences.set({ ...value(), effort })} />
            </View>
          ) : panel() === "vision" ? (
            <View>
              <View class="flex-row items-center pl-2" style={{ height: 30 }}>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: secondary() }}>视觉输入</Text>
                <SmallIcon id="reset-vision" label="恢复连接的视觉设置" icon="undo" size={14}
                  disabled={visionResetBlocked()}
                  click={() => {
                    const s = service();
                    if (s.kind === "gateway") room().preferences.set({ ...value(), vision: s.generation.vision });
                    close();
                  }} />
              </View>
              <VisionChoices value={value().vision} hasImage={hasImage()}
                change={vision => { room().preferences.set({ ...value(), vision }); close(); }} />
            </View>
          ) : <ModelList workspace={p.workspace} services={p.services} close={close} back={() => panel.set("effort")}
              manage={() => { close(); p.manage(); }} />}
        </ComposerPopup>
      ) : null}
    </View>
  );
}
