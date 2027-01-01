import { Text, token, View } from "nsh";
import { Button, NumberInput, Slider, typography, useI18n } from "maomi-ui";
import { ColorArea, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "maomi-ui/experimental";
import { isHex } from "../../cases/theme-project";

export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const label = () => ({ ...typography.body, color: token("foreground") });
export const help = () => ({ ...typography.caption, color: token("muted-foreground") });
export function Measure(props: {
  name: string; id: string; value: number; min?: number; max: number; step?: number; unit?: string;
  set: (n: number) => void; reset?: () => void;
}) {
  const min = () => props.min ?? 0;
  const change = (n: number | null | number[]) => {
    if (typeof n === "number" && Number.isFinite(n)) props.set(Math.max(min(), Math.min(n, props.max)));
  };
  return <View style={{ gap: 4 }}>
    <View style={row}>
      <Text style={{ ...label(), flexGrow: 1 }}>{props.name}</Text>
      <Text style={help()}>{min() + "–" + props.max + (props.unit ?? " px")}</Text>
      <If when={!!props.reset}>
        <Button label="↺" size="small" accessibilityLabel={props.name + " ↺"} testID={props.id + "-reset"} variant="text" onPress={props.reset} />
      </If>
    </View>
    <View style={{ ...row, flexWrap: "nowrap" }}>
      <View style={{ flex: 1 }}>
        <Slider testID={props.id} accessibilityLabel={props.name} value={props.value} onChange={change}
          min={min()} max={props.max} step={props.step ?? 1} />
      </View>
      <View style={{ width: 112 }}>
        <NumberInput testID={props.id + "-value"} value={props.value} accessibilityLabel={props.name}
          min={min()} max={props.max} step={props.step ?? 1} onChange={change} />
      </View>
    </View>
  </View>;
}

export function Swatches(props: { id: string; value: string; set: (value: string) => void; alpha?: boolean }) {
  const i18n = useI18n();
  const thumb = { width: 14, height: 14, borderWidth: 2, borderRadius: 7, borderColor: "#fff" };
  return <ColorPicker value={props.value} format="hex" style={{ gap: 9 }}
    onChange={({ formatted }) => { if (isHex(formatted)) props.set(props.alpha ? formatted : formatted.slice(0, 7)); }}>
    <ColorArea testID={props.id + "-area"} accessibilityLabel="S / V" style={{ height: 105 }} panelStyle={{ borderRadius: 9 }}
      fillThumb thumbStyle={thumb} />
    <ColorSlider channel="hue" accessibilityLabel={i18n.locale().startsWith("zh") ? "色相" : "Hue"} style={{ height: 18 }}
      trackStyle={{ height: 10, borderRadius: 6 }} fillThumb thumbStyle={thumb} />
    <If when={!!props.alpha}>
      <ColorSlider channel="alpha" accessibilityLabel="Alpha" style={{ height: 18 }} trackStyle={{ height: 10, borderRadius: 6 }}
        fillThumb thumbStyle={thumb} />
    </If>
    <View style={row}>
      <ColorField testID={props.id + "-hex"} format="hex" class="text-foreground" accessibilityLabel="Hex"
        style={{ height: 32, minWidth: 96, flex: 1, borderWidth: 1, borderColor: token("border"), paddingHorizontal: 8, borderRadius: 6 }} />
      {["#1961ce", "#57745e", "#7845c9", "#c63559", "#c87812"].map((value, i) =>
        <ColorSwatch color={value} testID={props.id + "-" + i} accessibilityLabel={value} style={{ width: 24, height: 24, borderRadius: 6 }}
          selectedStyle={{ borderWidth: 2, borderColor: token("foreground") }} />)}
    </View>
  </ColorPicker>;
}
