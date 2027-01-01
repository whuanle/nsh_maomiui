import * as css from "./Radio.css.ts";
import { signal } from "nsh";
import { Radio, Text, View } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RadioExample(props: ExampleProps = {}) {
  const format = signal("PNG");
  const scale = signal("2×");
  return (
    <ExampleList testID="demo-Radio">
      <ExampleCard title={["选择导出格式", "Export format"]}>
        {/* @demo */}
        <View style={css.row}>
          <Radio name="format" label="PNG" value="PNG" checked={format() === "PNG"} onChange={format.set} />
          <Radio testID="radio-jpg" name="format" label="JPG" value="JPG" checked={format() === "JPG"} onChange={format.set} />
          <Radio name="format" label="WebP" value="WebP" checked={format() === "WebP"} onChange={format.set} />
        </View>
        <Text testID="radio-filename" style={css.note()}>cover.{format().toLowerCase()}</Text>
        {props.footer?.("Radio")}
      </ExampleCard>
      <ExampleCard title={["尺寸与不可用选项", "Sizes and unavailable options"]}>
        {/* @demo */}
        <View style={css.row}>
          <Radio name="scale" size="small" label="1×" value="1×" checked={scale() === "1×"} onChange={scale.set} />
          <Radio name="scale" size="medium" color="purple" label="2×" value="2×" checked={scale() === "2×"} onChange={scale.set} />
          <Radio name="scale" size="large" disabled label="4×" value="4×" checked={false} onChange={scale.set} />
        </View>
        {props.footer?.("RadioSizes")}
      </ExampleCard>
    </ExampleList>
  );
}
