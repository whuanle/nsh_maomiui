import * as css from "./PlotEditor.css.ts";
import { signal } from "nsh";
import { Text, View, useI18n } from "maomi-ui";
import { PlotEditor, createPlotConfig, type PlotConfig } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotEditorExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const orders: PlotConfig = {
    title:t("渠道订单与目标","Orders by channel and goal"),categories:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    series:[
      {label:t("门店","Store"),kind:"bar",values:[33,49,41,48,58,71,62],stacked:true},
      {label:t("线上","Online"),kind:"bar",values:[25,24,38,31,42,47,29],stacked:true},
      {label:t("目标","Goal"),kind:"line",values:[65,66,72,75,88,98,102],dashed:true},
    ],
  };
  const last = signal(orders);
  const input = createPlotConfig("X,East,West\nA,18,12\nB,24,16\nC,21,\nD,32,25\nE,30,21",t("区域销售","Regional sales"));
  const load: PlotConfig = {
    title:t("设备负载与上限","Load and threshold"),categories:["08h","10h","12h","14h","16h","18h"],
    series:[{label:t("负载","Load"),kind:"area",color:"#16A085",unit:"%",values:[41,56,84,73,62,48]}],threshold:75,
  };
  const dual: PlotConfig = {
    title:t("进店人数与成交率","Visitors and conversions"),categories:["W1","W2","W3","W4","W5"],
    series:[
      {label:t("客流","Visits"),kind:"bar",values:[380,420,510,460,610]},
      {label:t("转化率","Conversion"),kind:"line",unit:"%",axis:"right",values:[7.2,8.4,9.5,8.1,10.3]},
    ],
  };
  return (
    <ExampleList testID="demo-PlotEditor">
      <ExampleCard title={["实时配置 · 切换图形、配色和堆叠", "Live chart styling, colors and stacking"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotEditor testID="order-editor" initial={orders} onChange={last.set} />
          <Text testID="editor-result" style={css.note()}>{t("当前图形","Current marks")} · {last().series.map(s => s.kind).join(" / ")}</Text>
        </View>
        {props.footer?.("PlotEditor")}
      </ExampleCard>
      <ExampleCard title={["粘贴 CSV 或 Excel 表格 · 保留空值", "Paste CSV or Excel data with gaps"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotEditor testID="csv-editor" initialTab="data" initial={input} />
          <Text style={css.note()}>{t("编辑表格后点应用。调换两列的顺序，样式会跟随列名。","Apply the edited table. Styles follow column names when columns move.")}</Text>
        </View>
        {props.footer?.("EditorTable")}
      </ExampleCard>
      <ExampleCard title={["导入 JSON 配置 · 修改阈值并撤销", "Import JSON, edit the threshold and undo"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotEditor testID="json-editor" initialTab="json" initial={load} />
          <Text style={css.note()}>{t("将 threshold 从 75 改为 90，点应用后观察参考线。","Change threshold from 75 to 90 and apply to move the reference line.")}</Text>
        </View>
        {props.footer?.("EditorJson")}
      </ExampleCard>
      <ExampleCard title={["生成双轴图 TSX · 复制到项目", "Generate TSX for a dual-axis chart"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotEditor testID="code-editor" initialTab="tsx" initial={dual} />
          <Text style={css.note()}>{t("在样式中修改轴或配色，再回到 TSX 查看新代码。","Edit the series axis or color in Style, then return to TSX for the new code.")}</Text>
        </View>
        {props.footer?.("EditorCode")}
      </ExampleCard>
    </ExampleList>
  );
}
