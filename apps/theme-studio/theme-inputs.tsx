import * as css from "./theme-inputs.css.ts";
import { Text, View } from "nsh";
import { Button, NumberInput, Slider, useI18n } from "maomi-ui";
import { ColorArea, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "maomi-ui/experimental";
import { isHex } from "../../cases/theme-project";

export const row = css.row;
export const label = () => css.label();
export const help = () => css.help();
export function Measure(props: {
  name: string; id: string; value: number; min?: number; max: number; step?: number; unit?: string;
  set: (n: number) => void; reset?: () => void;
}) {
  const min = () => props.min ?? 0;
  const change = (n: number | null | number[]) => {
    if (typeof n === "number" && Number.isFinite(n)) props.set(Math.max(min(), Math.min(n, props.max)));
  };
  return <View style={css.stack}>
    <View style={row}>
      <Text style={{ ...label(), ...css.grow }}>{props.name}</Text>
      <Text style={help()}>{min() + "–" + props.max + (props.unit ?? " px")}</Text>
      <If when={!!props.reset}>
        <Button label="↺" size="small" accessibilityLabel={props.name + " ↺"} testID={props.id + "-reset"} variant="text" onPress={props.reset} />
      </If>
    </View>
    <View style={{ ...row, ...css.measureRow }}>
      <View style={css.fill}>
        <Slider testID={props.id} accessibilityLabel={props.name} value={props.value} onChange={change}
          min={min()} max={props.max} step={props.step ?? 1} />
      </View>
      <View style={css.measureField}>
        <NumberInput testID={props.id + "-value"} value={props.value} accessibilityLabel={props.name}
          min={min()} max={props.max} step={props.step ?? 1} onChange={change} />
      </View>
    </View>
  </View>;
}

export function Swatches(props: { id: string; value: string; set: (value: string) => void; alpha?: boolean }) {
  const i18n = useI18n();
  const thumb = css.thumb;
  return <ColorPicker value={props.value} format="hex" style={css.colorPicker}
    onChange={({ formatted }) => { if (isHex(formatted)) props.set(props.alpha ? formatted : formatted.slice(0, 7)); }}>
    <ColorArea testID={props.id + "-area"} accessibilityLabel="S / V" style={css.colorArea} panelStyle={css.colorAreaPanel}
      fillThumb thumbStyle={thumb} />
    <ColorSlider channel="hue" accessibilityLabel={i18n.locale().startsWith("zh") ? "色相" : "Hue"} style={css.colorSlider}
      trackStyle={css.colorSliderTrack} fillThumb thumbStyle={thumb} />
    <If when={!!props.alpha}>
      <ColorSlider channel="alpha" accessibilityLabel="Alpha" style={css.colorSlider} trackStyle={css.colorSliderTrack}
        fillThumb thumbStyle={thumb} />
    </If>
    <View style={row}>
      <ColorField testID={props.id + "-hex"} format="hex" class={css.foregroundClass} accessibilityLabel="Hex"
        style={css.colorField()} />
      {["#1961ce", "#57745e", "#7845c9", "#c63559", "#c87812"].map((value, i) =>
        <ColorSwatch color={value} testID={props.id + "-" + i} accessibilityLabel={value} style={css.colorSwatch}
          selectedStyle={css.colorSwatchSelected()} />)}
    </View>
  </ColorPicker>;
}
