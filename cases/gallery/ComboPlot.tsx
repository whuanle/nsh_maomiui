import * as css from "./ComboPlot.css.ts";
import { computed, token, Clipboard, signal } from "nsh";
import { Button, Image, Switch, Text, View, useI18n } from "maomi-ui";
import { ComboPlot, type PlotInterval } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ComboPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stacked = signal(true);
  const selection = signal<PlotInterval | null>(null);
  const days = [31, 42, 28, 39, 52, 61, 44].map((store, i) => {
    const key = "06/" + (10 + i);
    return { key, label: key, values: { store, online: [22, 32, 19, 27, 35, 40, 32][i], target: 70 + 3 * i } };
  });
  const total = () => {
    const range = selection();
    return days.filter(day => !range || day.key >= range.from && day.key <= range.to)
      .reduce((sum, day) => sum + day.values.store + day.values.online, 0);
  };
  const areas = signal(true);
  const log = signal(true);
  const readings = [1,4,16,12,580,1500,840,2500].map((n,i) => {
    const minute = [0,2,4,7,18,35,40,50][i];
    return { key: String(i), label: "09:" + String(minute).padStart(2,"0"),
      time: Date.UTC(2026,5,10,9,minute), values: { n } };
  });
  const history = Array.from({ length: 24 }, (_, i) => ({
    key: String(i), label: String(i).padStart(2,"0") + ":00",
    values: { flow: 80 + Math.round(42 * Math.sin(i * .64)) + i * 2 },
  }));
  const snapshot = signal("");
  const feedback = signal("");
  async function preview(png: Blob) {
    feedback.set("");
    snapshot.set("data:image/png;base64," + Buffer.from(await png.arrayBuffer()).toString("base64"));
  }
  async function copyImage() {
    try {
      await Clipboard.writeImage(snapshot());
      feedback.set(t("已复制图片", "Image copied"));
    } catch {
      feedback.set(t("当前环境无法复制图片", "Image copy unavailable"));
    }
  }
  const alerts = signal(true);
  const peak = history.reduce((a,b) => a.values.flow > b.values.flow ? a : b);
  const bridge = signal(false);
  const levels = [15,38,31,null,null,50,37,24].map((load,i) => ({
    key: String(i), label: (8+i) + "h", values: { load, plan: 20 + 3 * i },
  }));
  const brush = signal<PlotInterval | null>({ from: "8", to: "12" });
  const view = signal<PlotInterval | null>(null);
  const sales = history.map((d,i) => ({ ...d, values: { amount: d.values.flow * (i % 3 + 2) } }));
  const dense = signal(false);
  const samples = computed(() => Array.from({length: dense() ? 10000 : 240}, (_, i) => ({
    key: String(i), label: String(i), values: { v: i % 1200 === 39 ? 96 : i % 1600 === 63 ? 5 : Math.round(40 + 9 * Math.sin(i / 16)) },
  })));
  const cash = [80,65,44,57,89].map((amount,i) => ({key:String(i),label:"W"+(i+1),
    values:{in:amount,bulk:30,fee:-12,refund:-5-i*6}}));
  return (
    <ExampleList testID="demo-ComboPlot">
      <ExampleCard title={["门店与线上订单 · 拖动框选日期", "Store and online orders · Drag to select dates"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="combo-stack" label={t("堆叠柱形", "Stack bars")} checked={stacked()} onChange={stacked.set} />
            <Text testID="combo-orders" style={css.readout()}>{t("订单合计", "Total orders")} · {total()}</Text>
            <Button size="small" appearance="secondary" testID="combo-clear" disabled={!selection()}
              label={t("清除选区", "Clear selection")} onPress={() => selection.set(null)} />
          </View>
          <ComboPlot legend testID="combo-orders-chart" summary={t("两种渠道的订单与目标", "Orders by channel and target")}
            data={days} height={222} interval={selection()} onBrush={selection.set} selected="06/13"
            series={[
              { key: "store", label: t("门店", "Store"), kind: "bar", stack: stacked() ? "orders" : undefined },
              { key: "online", label: t("线上", "Online"), kind: "bar", stack: stacked() ? "orders" : undefined },
              { key: "target", label: t("目标", "Target"), kind: "line" },
            ]} />
          <Text style={css.note()}>{t("折线表示每日目标。按住 Shift 并使用左右方向键也能框选。",
            "The line shows the daily target. Shift + arrow keys also selects a range.")}</Text>
        </View>
        {props.footer?.("ComboPlot")}
      </ExampleCard>
      <ExampleCard title={["按渠道看占比 · 图例联动归一化", "Channel mix · Recalculate after filtering"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="percent-area" label={t("堆叠面积", "Stacked areas")} checked={areas()} onChange={areas.set} />
          <ComboPlot testID="channel-percent" legend percent data={days} height={196} selected="06/10"
            summary={t("各渠道订单占当天总量的百分比", "Each channel as a share of the daily total")}
            formatTick={n => n + "%"}
            series={[
              { key: "store", label: t("门店", "Store"), kind: areas() ? "area" : "bar", stack: "sales" },
              { key: "online", label: t("线上", "Online"), kind: areas() ? "area" : "bar", stack: "sales" },
            ]} />
          <Text style={css.note()}>{t("隐藏一个渠道后，仅用可见渠道计算占比。", "Only visible channels contribute to the denominator.")}</Text>
        </View>
        {props.footer?.("ComboPercent")}
      </ExampleCard>
      <ExampleCard title={["不等间隔时间轴与对数刻度", "Irregular timestamps and logarithmic scaling"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="use-log" checked={log()} onChange={log.set} label={t("对数纵轴", "Log scale")} />
          <ComboPlot testID="time-requests" data={readings} xScale="time" yScale={log() ? "log" : "linear"}
            series={[{ key: "n", label: t("请求数", "Requests"), kind: "line" }]}
            summary={t("采样间隔从 2 分钟到 17 分钟不等", "Intervals range from 2 to 17 minutes")} />
        </View>
        {props.footer?.("ComboTime")}
      </ExampleCard>
      <ExampleCard title={["放大、平移和导出当前视图", "Zoom, pan and export the current view"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ComboPlot testID="flow-history" zoomable data={history} onExportImage={preview} height={198}
            series={[{ key: "flow", label: t("访客","Visitors"), kind: "area" }]}
            summary={t("每小时访问量，导出当前可见范围", "Hourly visitors. Export the current window.")} />
          {snapshot() ? <View style={css.sample}>
            <Image testID="plot-png" src={snapshot()} objectFit="contain" style={css.snapshot}
              alt={t("上次导出的图表", "Last exported chart")} />
            <View style={css.row}>
              <Button testID="copy-plot-png" size="small" label={t("复制上次导出的 PNG","Copy last PNG")} onPress={copyImage} />
              <Text style={css.note()}>{feedback()}</Text>
            </View>
          </View> : null}
        </View>
        {props.footer?.("ComboZoom")}
      </ExampleCard>
      <ExampleCard title={["阈值线与峰值标注", "Threshold and peak annotations"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="threshold-mode" label={t("标注告警", "Show alert")} checked={alerts()} onChange={alerts.set} />
          <ComboPlot testID="ComboThreshold" summary={t("阈值线与峰值标注", "Threshold and peak annotations")}
            data={history} height={228} selected={peak.key}
            annotations={alerts() ? [
              { value: 140, label: t("预警 140", "Warning 140"), color: token("chart-4") },
              { at: peak.key, series: "flow", label: t("峰值 ", "Peak ") + peak.values.flow },
            ] : []}
            series={[{ key: "flow", label: t("客流", "Visits"), kind: "line" }]} />
        </View>
        {props.footer?.("ComboThreshold")}
      </ExampleCard>
      <ExampleCard title={["阶梯线与缺失值处理", "Step line and missing values"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="connect-gaps" label={t("连接缺测两侧", "Connect across gaps")} checked={bridge()} onChange={bridge.set} />
          <ComboPlot testID="ComboGaps" summary={t("阶梯线与缺失值处理", "Step line and missing values")}
            data={levels} selected="3" series={[
              { key: "load", label: t("设定值", "Setpoint"), kind: "line", curve: "stepAfter", connectNulls: bridge() },
              { key: "plan", label: t("计划", "Plan"), kind: "line", dashed: true },
            ]} />
          <Text style={css.note()}>{t("虚线为计划值。连线不会给缺测时段补值。","Dashed line shows the plan. Connecting gaps does not impute values.")}</Text>
        </View>
        {props.footer?.("ComboGaps")}
      </ExampleCard>
      <ExampleCard title={["框选放大与同步视窗", "Brush to zoom and share the window"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ComboPlot testID="ComboBrushZoom" summary={t("框选放大与同步视窗", "Brush to zoom and share the window")}
            zoomable data={history} window={view()} onWindowChange={view.set}
            interval={brush()} onBrush={brush.set} height={170}
            series={[{ key: "flow", label: t("客流", "Visits"), kind: "area" }]} />
          <ComboPlot testID="linked-sales" data={sales} window={view()} height={144}
            summary={t("销售额跟随客流的时间窗口", "Revenue follows the selected hours")}
            series={[{ key: "amount", label: t("销售额", "Revenue"), kind: "bar", color: token("chart-2") }]} />
          <Text testID="shared-window" style={css.readout()}>{view()
            ? history[Number(view()!.from)].label + " – " + history[Number(view()!.to)].label : t("全天", "All day")}</Text>
        </View>
        {props.footer?.("ComboBrushZoom")}
      </ExampleCard>
      <ExampleCard title={["万点折线与瞬时尖峰", "10,000 samples with single-point spikes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="dense-count" checked={dense()} onChange={dense.set} label={t("加载一万点", "Load 10,000 samples")} />
          <ComboPlot testID="ComboDense" summary={t("万点折线与瞬时尖峰", "10,000 samples with single-point spikes")}
            data={samples()} selected="39" labelAngle={0} zoomable
            series={[{key: "v", label: t("压力","Pressure"), kind: "line", unit: " kPa"}]} />
          <Text style={css.note()}>{t("每个像素保留极值，读数仍按原始数据查询。","Extrema survive sampling. The cursor reads the original samples.")}</Text>
        </View>
        {props.footer?.("ComboDense")}
      </ExampleCard>
      <ExampleCard title={["正负堆叠与独立百分比", "Normalize inflows and outflows separately"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ComboPlot testID="ComboSigned" summary={t("正负堆叠与独立百分比", "Normalize inflows and outflows separately")}
            data={cash} legend percent formatTick={n => n + "%"} selected="1"
            series={[
              {key:"in", label:t("零售","Retail"), kind:"bar", stack:"net"},
              {key:"bulk", label:t("批发","Trade"), kind:"bar", stack:"net"},
              {key:"fee", label:t("费用","Fees"), kind:"bar", stack:"net"},
              {key:"refund", label:t("退款","Refunds"), kind:"bar", stack:"net"},
            ]} />
        </View>
        {props.footer?.("ComboSigned")}
      </ExampleCard>
    </ExampleList>
  );
}
