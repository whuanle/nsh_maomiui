import * as css from "./PlotAppearScope.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { Line, Bar, Plot, PlotAppearScope, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotAppearScopeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const visible = signal(true);
  const generation = signal(1);
  const data = [24, 45, 33, 56, 78, 64, 82, 73].map(value => ({ value }));
  const runScopeStagger = signal(1);
  const delay = signal(true);
  const runScopeLine = signal(1);
  const runScopeOverlay = signal(1);
  return (
    <ExampleList testID="demo-PlotAppearScope">
      <ExampleCard title={["隐藏后恢复图表，或重新播放入场动效", "Restore a chart or replay its entrance"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="scope-visible" label={t("显示图表", "Show chart")} checked={visible()} onChange={visible.set} />
            <Button size="small" testID="scope-replay" disabled={!visible()} label={t("重播动效", "Replay")}
              onPress={() => generation.update(n => n + 1)} />
            <Text testID="scope-generation" style={css.readout()}>{t("播放序号", "Generation")} · {generation()}</Text>
          </View>
          <PlotAppearScope id="orders">
            <If when={visible()}>
              <Plot testID="scope-bars" data={data} style={css.plot} summary={t("分批订单量", "Orders per batch")}
                xScale={{ type: "band", paddingInner: 0.32, paddingOuter: 0.16 }} yScale={{ type: "linear", domain: [0, 100] }}
                appearGeneration={generation()} motion={{ appear: { duration: 900 } }}>
                <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
                <PlotAxis placement="bottom" format={i => "#" + (i + 1)} labelStyle={css.axis()} />
                <Bar value="value" cornerRadii={5} stagger={0.5} class={css.bar} />
              </Plot>
            </If>
          </PlotAppearScope>
          <Text style={css.note()}>{t("等动效结束后隐藏再显示，图表会直接恢复。重播会更新播放序号。开启「减少动效」时会跳过动画。",
            "After playback, hide and show the chart to restore it instantly. Replay changes the generation. Reduced motion skips animation.")}</Text>
        </View>
        {props.footer?.("PlotAppearScope")}
      </ExampleCard>
      <ExampleCard title={["比较逐列与同步入场", "Staggered versus simultaneous bars"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" label={t("重播","Replay")} onPress={() => runScopeStagger.update(n => n+1)} />
            <Switch checked={delay()} onChange={delay.set} label={t("依次入场","Stagger")} />
          </View>
          <PlotAppearScope id="ScopeStagger">
            <Plot summary={t("比较逐列与同步入场", "Staggered versus simultaneous bars")} data={data} style={css.plot} appearGeneration={runScopeStagger()}
              motion={{appear:{duration:850}}} xScale={{type:"band", paddingInner:.22, paddingOuter:.11}} yScale={{type:"linear",domain:[0,100]}}>
              <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
              <Bar value="value" class={css.bar} stagger={delay() ? .7 : 0} />
            </Plot>
          </PlotAppearScope>
        </View>
        {props.footer?.("ScopeStagger")}
      </ExampleCard>
      <ExampleCard title={["折线入场与重播", "Replay line appearance"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" label={t("重播","Replay")} onPress={() => runScopeLine.update(n => n+1)} />
          </View>
          <PlotAppearScope id="ScopeLine">
            <Plot summary={t("折线入场与重播", "Replay line appearance")} data={data} style={css.plot} appearGeneration={runScopeLine()}
              motion={{appear:{duration:850}}} xScale={{type:"band", paddingInner:.22, paddingOuter:.11}} yScale={{type:"linear",domain:[0,100]}}>
              <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
              <Line y="value" class="stroke-chart-2 stroke-2" curve="linear" />
            </Plot>
          </PlotAppearScope>
        </View>
        {props.footer?.("ScopeLine")}
      </ExampleCard>
      <ExampleCard title={["柱线同步进场", "Reveal bars and line together"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" label={t("重播","Replay")} onPress={() => runScopeOverlay.update(n => n+1)} />
          </View>
          <PlotAppearScope id="ScopeOverlay">
            <Plot summary={t("柱线同步进场", "Reveal bars and line together")} data={data} style={css.plot} appearGeneration={runScopeOverlay()}
              motion={{appear:{duration:850}}} xScale={{type:"band", paddingInner:.22, paddingOuter:.11}} yScale={{type:"linear",domain:[0,100]}}>
              <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
              <Bar value="value" class={css.bar} />
              <Line y={(_,i) => 40+5*i} class="stroke-chart-3 stroke-2" />
            </Plot>
          </PlotAppearScope>
        </View>
        {props.footer?.("ScopeOverlay")}
      </ExampleCard>
    </ExampleList>
  );
}
