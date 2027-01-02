import * as css from "./CandlestickPlot.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { ComboPlot, CandlestickPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CandlestickPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("12:00");
  const data = [
    [18, 22, 17, 21], [21, 24, 19, 23], [23, 25, 21, 22], [22, 27, 21, 26],
    [26, 29, 24, 28], [28, 31, 25, 26], [26, 28, 22, 23], [23, 25, 19, 21],
  ].map(([open, high, low, close], i) => {
    const key = String(i + 8).padStart(2, "0") + ":00";
    return { key, label: key, open, high, low, close };
  });
  const peak = data.reduce((a, b) => b.high > a.high ? b : a);
  const paired = data.filter((_,i) => i % 2 === 0).map((row,i) => {
    const second = data[2*i + 1];
    return { ...row, close:second.close, high:Math.max(row.high,second.high), low:Math.min(row.low,second.low) };
  });
  const hour = signal<string | null>(null);
  return (
    <ExampleList testID="demo-CandlestickPlot">
      <ExampleCard title={["每小时温度 · 首值、最高、最低与末值", "Hourly temperature · Open, high, low and close"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button testID="candle-peak" size="small" label={t("定位最高温", "Find peak")} onPress={() => selected.set(peak.key)} />
            <Text testID="candle-hour" style={css.readout()}>{t("已选时段", "Selected hour")} · {selected()}</Text>
          </View>
          <CandlestickPlot testID="temperature-candles" height={218} data={data} selected={selected()} onSelect={selected.set}
            summary={t("八个时段的温度变化，单位为摄氏度", "Temperature over eight hours in °C")} />
          <Text style={css.note()}>{t("空心表示升温，实心表示降温。细线两端是这一小时的最高温和最低温。",
            "Hollow candles show warming, solid candles show cooling. Wicks mark the hourly high and low.")}</Text>
        </View>
        {props.footer?.("CandlestickPlot")}
      </ExampleCard>
      <ExampleCard title={["两小时重采样", "Aggregate into two-hour candles"]}>
        {/* @demo */}
        <View style={css.sample}>
          <CandlestickPlot testID="CandlePeriod" summary={t("两小时重采样", "Aggregate into two-hour candles")}
            data={paired} selected="08:00" />
        </View>
        {props.footer?.("CandlePeriod")}
      </ExampleCard>
      <ExampleCard title={["按首末差读取净变化", "Read the net change per interval"]}>
        {/* @demo */}
        <View style={css.sample}>
          <CandlestickPlot testID="CandleChange" summary={t("按首末差读取净变化", "Read the net change per interval")}
            data={data} selected="13:00"
            formatTooltip={(row,i) => row.label + " · Δ " + (data[i].close - data[i].open) + " °C"} />
        </View>
        {props.footer?.("CandleChange")}
      </ExampleCard>
      <ExampleCard title={["K 线与成交量联动游标", "Synchronize candlesticks and volume"]}>
        {/* @demo */}
        <View style={css.sample}>
          <CandlestickPlot testID="CandleCursor" summary={t("K 线与成交量联动游标", "Synchronize candlesticks and volume")}
            data={data} height={156} cursor={hour()} onCursorChange={hour.set} />
          <ComboPlot summary={t("每小时成交量","Hourly volume")} height={136} cursor={hour()} onCursorChange={hour.set}
            data={data.map((d,i) => ({...d,values:{n:[41,63,50,21,75,29,35,22][i]}}))}
            series={[{key:"n",label:t("成交量","Volume"),kind:"bar"}]} />
        </View>
        {props.footer?.("CandleCursor")}
      </ExampleCard>
    </ExampleList>
  );
}
