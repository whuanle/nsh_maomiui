import * as css from "./PlotNavigator.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { PlotNavigator, SignalPlot, plotViewport } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotNavigatorExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const bounds = { from: 0, to: 60000 };
  const range = signal(plotViewport(bounds, 15000));
  const samples = Array.from({ length: 121 }, (_, i) => ({
    time: i * 500, value: i === 36 ? 96 : Math.round(40 + Math.sin(i / 4) * 20 + Math.cos(i / 2) * 8),
  }));
  const seconds = (ms: number) => +(ms / 1000).toFixed(1) + "s";
  const long = signal(false);
  const end = signal(45000);
  const scope = () => plotViewport(bounds,long() ? 30000 : 10000,end());
  const sync = signal(plotViewport(bounds,20000));
  const part = () => samples.filter(p => p.time >= sync().from && p.time <= sync().to);
  const scan = signal(plotViewport(bounds,10000,20000));
  return (
    <ExampleList testID="demo-PlotNavigator">
      <ExampleCard title={["拖动滑块查看最近一分钟的历史波形", "Drag to browse the last minute of readings"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button testID="nav-spike" size="small" label={t("定位尖峰", "Find spike")}
              onPress={() => range.set(plotViewport(bounds, 15000, 25000))} />
            <Button testID="nav-latest" size="small" appearance="secondary" label={t("回到最新", "Latest")}
              onPress={() => range.set(plotViewport(bounds, 15000))} />
            <Text testID="nav-window" style={css.readout()}>{seconds(range().from)} – {seconds(range().to)}</Text>
          </View>
          <SignalPlot testID="history-wave" height={170} range={range()} domain={[0, 100]} formatTime={seconds}
            summary={t("当前 15 秒内的读数", "Readings in the current 15-second window")}
            data={samples.filter(p => p.time >= range().from && p.time <= range().to)} />
          <PlotNavigator testID="history-slider" label={t("浏览历史", "Browse history")}
            bounds={bounds} value={range()} onChange={range.set} />
        </View>
        {props.footer?.("PlotNavigator")}
      </ExampleCard>
      <ExampleCard title={["切换历史窗口长度", "Change the window duration"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("查看三十秒","Show 30 seconds")} checked={long()} onChange={long.set} />
          <Text>{seconds(scope().from)} – {seconds(scope().to)}</Text>
          <PlotNavigator label={t("切换历史窗口长度", "Change the window duration")} bounds={bounds} value={scope()} onChange={v => end.set(v.to)} />
        </View>
        {props.footer?.("WindowLength")}
      </ExampleCard>
      <ExampleCard title={["一个滑块同步两路波形", "Drive two waveforms with a single slider"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotNavigator label={t("一个滑块同步两路波形", "Drive two waveforms with a single slider")} bounds={bounds} value={sync()} onChange={sync.set} />
          <SignalPlot height={128} summary="A" data={part()} range={sync()} formatTime={seconds} />
          <SignalPlot height={128} summary="B" data={part().map(p => ({...p,value:100-p.value}))} range={sync()} formatTime={seconds} />
        </View>
        {props.footer?.("WindowSync")}
      </ExampleCard>
      <ExampleCard title={["计算可见窗口最大值", "Find the maximum inside the window"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Text>{seconds(scan().from)} – {seconds(scan().to)} · {t("最大值","Max")} {Math.max(...samples
            .filter(p => p.time >= scan().from && p.time <= scan().to).map(p => p.value))}</Text>
          <PlotNavigator label={t("计算可见窗口最大值", "Find the maximum inside the window")} bounds={bounds} value={scan()} onChange={scan.set} />
        </View>
        {props.footer?.("WindowPeak")}
      </ExampleCard>
    </ExampleList>
  );
}
