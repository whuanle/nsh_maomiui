import { colorScheme, token, type JSX, type ViewStyle } from "nsh";
import { Slider, Tooltip } from "nsh/base";
import { Text, View, useLayoutWidth } from "maomi-ui";
import { Icon, type Glyph } from "./Icons";
import { efforts, imageSizes, visionModes, type Effort, type Generation, type Vision } from "./generation";

export const dark = () => colorScheme() === "dark";
export const activeInk = () => dark() ? "#91ccff" : "#1465ca";
export const hovered = () => dark() ? "#ffffff18" : "#0000000d";
export const secondary = () => dark() ? "#b4b4b4" : "#707070";
export const popupStyle = (): ViewStyle => ({
  borderRadius: 16, borderWidth: 0.6, borderColor: dark() ? "#ffffff21" : "#0000001a",
  backgroundColor: dark() ? "#2b2b2bfa" : "#fffffff9", backdropFilter: "blur(20px)",
  boxShadow: dark() ? "0px 7px 19px rgba(0,0,0,0.23)" : "0px 6px 18px rgba(0,0,0,0.13)",
});

export function Hint(p: { label: string; keys?: string; disabled?: boolean }) {
  return (
    <Tooltip placement="top" offset={5} delay={410} disabled={p.disabled}
      style={{ ...popupStyle(), borderRadius: 18, paddingHorizontal: p.keys ? 9 : 12, paddingVertical: 5 }}>
      <View class="flex-row items-center gap-2">
        <Text color="default" style={{ fontSize: 13, lineHeight: 18 }}>{p.label}</Text>
        {p.keys ? <View class="rounded-full" style={{ backgroundColor: dark() ? "#666666" : "#ebebeb", paddingHorizontal: 7 }}>
          <Text color="default" style={{ fontSize: 12, lineHeight: 18 }}>{p.keys}</Text>
        </View> : null}
      </View>
    </Tooltip>
  );
}

export function SmallIcon(p: {
  id: string; label: string; icon: Glyph; click: () => void; active?: boolean; disabled?: boolean;
  size?: number; ink?: string; keys?: string; diameter?: number;
}) {
  return (
    <View role="button" testID={p.id} accessibilityLabel={p.label} focusable={!p.disabled} disabled={p.disabled}
      onPress={p.click} tooltip={<Hint label={p.label} keys={p.keys} disabled={p.active} />}
      style={{ width: p.diameter ?? 28, height: p.diameter ?? 28, alignItems: "center", justifyContent: "center",
        backgroundColor: p.active ? hovered() : "transparent", cursor: p.disabled ? "default" : "pointer",
        opacity: p.disabled ? 0.45 : 1, borderRadius: 20 }}
      hoverStyle={{ backgroundColor: hovered() }} focusVisibleStyle={{ backgroundColor: hovered() }}>
      <Icon name={p.icon} color={p.ink ?? secondary()} size={p.size ?? 16} />
    </View>
  );
}

const levels: Effort[] = ["none", "minimal", "low", "medium", "high", "xhigh"];
export const effortLabel = (value: Effort) => value === "none" ? "快速" : efforts[value];

// The native slider owns keyboard, click, drag and accessibility. Tick positions match the thumb's travel.
export function EffortSlider(p: { value: Effort; change: (value: Effort) => void; disabled?: boolean }) {
  const layout = useLayoutWidth();
  const index = () => levels.indexOf(p.value);
  const stop = (i: number) => 13 + i * (layout.width() - 26) / (levels.length - 1);
  function update(n: number) {
    if (!p.disabled && levels[n] && p.value !== levels[n]) p.change(levels[n]);
  }
  return (
    <View style={{ height: 30, justifyContent: "center", opacity: p.disabled ? 0.46 : 1 }} onLayout={layout.onLayout}>
      <View style={{ position: "absolute", top: 3, left: 0, right: 0, height: 24, borderRadius: 12,
        backgroundColor: dark() ? "#464646" : "#e3e5ea", pointerEvents: "none" }}>
        {index() > 0 ? <View style={{ position: "absolute", width: stop(index()), height: 24,
          backgroundColor: "#3885ff", borderTopLeftRadius: 12, borderBottomLeftRadius: 12 }} /> : null}
        {levels.map((id, i) => <View testID={"tick-" + id} style={{ position: "absolute", left: stop(i) - 2,
          top: 10, width: 4, height: 4, borderRadius: 2, backgroundColor: i < index() ? "#88bcff" :
            dark() ? "#818181" : "#a7acb4" }} />)}
      </View>
      <Slider testID="effort-slider" min={0} max={levels.length - 1} step={1} value={Math.max(0, index())}
        accessibilityLabel="思考深度" disabled={p.disabled}
        trackStyle={{ height: 30, justifyContent: "center", paddingHorizontal: 13, cursor: "pointer" }}
        indicatorStyle={{ height: 24 }} rangeStyle={{ backgroundColor: "transparent" }}
        thumbStyle={{ width: 28, height: 28, borderRadius: 14,
          backgroundColor: index() < 0 ? "transparent" : "#ffffff",
          boxShadow: index() < 0 ? "none" : "0px 1px 4px rgba(0,0,0,0.18)" }}
        thumbClass="focus-visible:border-2 focus-visible:border-blue-400"
        onChange={e => update(Number(e.value))} onChangeEnd={e => update(Number(e.value))} />
    </View>
  );
}

export function ChoiceRow(p: {
  id: string; label: string; chosen: boolean; click: () => void; caption?: string;
  disabled?: boolean; trailing?: JSX.Element;
}) {
  return (
    <View role="menuitemradio" accessibilityState={{ checked: p.chosen, disabled: !!p.disabled }}
      accessibilityLabel={p.label + (p.caption ? " · " + p.caption : "")} testID={p.id} focusable={!p.disabled}
      disabled={p.disabled} onPress={p.click} class="flex-row items-center gap-2"
      hoverStyle={{ backgroundColor: hovered() }} focusVisibleStyle={{ backgroundColor: hovered() }}
      style={{ height: 28.5, borderRadius: 8, paddingHorizontal: 7, opacity: p.disabled ? 0.46 : 1, cursor: p.disabled ? "default" : "pointer" }}>
      <Text color="default" style={{ fontSize: 13, fontWeight: "400", flex: 1, lineHeight: 19, numberOfLines: 1 }}>{p.label}</Text>
      {p.caption ? <Text style={{ color: secondary(), fontSize: 12 }}>{p.caption}</Text> : null}
      {p.chosen ? <Icon name="check" color={dark() ? "#dadada" : "#232323"} size={16} /> : p.trailing ?? <View style={{ width: 16 }} />}
    </View>
  );
}

export function VisionChoices(p: { value: Vision; change: (mode: Vision) => void; locked?: boolean; hasImage?: boolean }) {
  return (
    <View role="menu" accessibilityLabel="视觉输入">
      {(Object.keys(visionModes) as Vision[]).map(id => (
        <ChoiceRow id={"vision-" + id} label={visionModes[id]} chosen={p.value === id}
          caption={id === "off" ? p.hasImage ? "请先移除待发图片" : "仅文本" : "最长边 " + imageSizes[id] + " px"}
          disabled={p.locked || (id === "off" && p.hasImage)} click={() => p.change(id)} />
      ))}
    </View>
  );
}

export function GenerationControls(p: { value: Generation; onChange: (value: Generation) => void; locked?: boolean }) {
  const setEffort = (effort: Effort) => p.onChange({ ...p.value, effort });
  return (
    <View class="gap-3">
      <View class="flex-row items-center">
        <Text color="default" variant="body" class="font-semibold flex-1">思考深度</Text>
        <Text style={{ color: activeInk(), fontSize: 14 }}>{effortLabel(p.value.effort)}</Text>
        <SmallIcon id="effort-default" label="使用模型默认值" icon="undo" disabled={p.locked} click={() => setEffort("default")} />
      </View>
      <EffortSlider value={p.value.effort} change={setEffort} disabled={p.locked} />
      <Text variant="caption" class="text-muted-foreground">快速模式关闭思考。部分模型仅区分开关。</Text>
      <Text color="default" variant="body" class="font-semibold pt-2">视觉输入</Text>
      <View style={{ borderRadius: 12, padding: 5, backgroundColor: token("card") }}>
        <VisionChoices value={p.value.vision} change={vision => p.onChange({ ...p.value, vision })} locked={p.locked} />
      </View>
    </View>
  );
}
