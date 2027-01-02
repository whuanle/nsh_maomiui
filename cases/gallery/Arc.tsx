import * as css from "./Arc.css.ts";
import { signal } from "nsh";
import { Slider, Text, View, useI18n } from "maomi-ui";
import { Arc, Plot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ArcExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const percent = signal(68);
  return (
    <ExampleList testID="demo-Arc">
      <ExampleCard title={["用两段圆弧绘制进度环", "Build a progress ring with two arcs"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="arc-ring" style={css.radial} data={[{ value: percent() }]} interactive={false}
            summary={t("当前进度 ", "Current progress ") + percent() + "%"} motion={{ update: { duration: 160 } }}>
            <Arc innerRadius="72%" outerRadius="92%" class={css.track} />
            <Arc innerRadius="72%" outerRadius="92%" class={css.progress} cornerRadius={12}
              startAngle={0} endAngle={2 * Math.PI * percent() / 100} />
          </Plot>
          <Text testID="arc-value" style={css.value()}>{percent()}%</Text>
          <Slider testID="arc-slider" accessibilityLabel={t("调整进度", "Change progress")} step={1} min={0} max={100}
            value={percent()} onChange={next => { if (typeof next === "number") percent.set(next); }} />
        </View>
        {props.footer?.("Arc")}
      </ExampleCard>
      <ExampleCard title={["半圆进度 75%", "Semicircular progress at 75%"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="ArcHalf" summary={t("半圆进度 75%", "Semicircular progress at 75%")} style={css.radial}
            data={[{value:1}]} interactive={false}>
            <Arc startAngle={-Math.PI/2} endAngle={Math.PI/2} innerRadius="68%" outerRadius="92%" class={css.track} />
            <Arc startAngle={-Math.PI/2} endAngle={Math.PI/4} innerRadius="68%" outerRadius="92%" class={css.progress} />
          </Plot>
        </View>
        {props.footer?.("ArcHalf")}
      </ExampleCard>
      <ExampleCard title={["同心弧比较双目标进度", "Two goals on concentric arcs"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="ArcRings" summary={t("同心弧比较双目标进度", "Two goals on concentric arcs")} style={css.radial}
            data={[{value:1}]} interactive={false}>
            <Arc innerRadius="75%" outerRadius="90%" class={css.track} />
            <Arc innerRadius="52%" outerRadius="67%" class={css.track} />
            <Arc innerRadius="75%" outerRadius="90%" endAngle={1.7*Math.PI} class={css.progress} />
            <Arc innerRadius="52%" outerRadius="67%" endAngle={1.1*Math.PI} class="fill-chart-2" />
          </Plot>
        </View>
        {props.footer?.("ArcRings")}
      </ExampleCard>
      <ExampleCard title={["十段式完成进度", "Ten-segment progress ring"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="ArcSteps" summary={t("十段式完成进度", "Ten-segment progress ring")} style={css.radial}
            data={[{value:1}]} interactive={false}>
            {Array.from({length:10},(_,i) => (
              <Arc innerRadius="68%" outerRadius="88%" startAngle={i*Math.PI/5} endAngle={(i+.9)*Math.PI/5}
                cornerRadius={4} class={i<7 ? css.progress : css.track} />
            ))}
          </Plot>
        </View>
        {props.footer?.("ArcSteps")}
      </ExampleCard>
    </ExampleList>
  );
}
