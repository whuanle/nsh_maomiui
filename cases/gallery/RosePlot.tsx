import * as css from "./RosePlot.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { RosePlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RosePlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const area = signal(true);
  const winds = () => [42,64,55,82,74,90,51,77].map((value,i) => ({
    key: String(i), value, label: (i18n.locale().startsWith("zh")
      ? ["北","东北","东","东南","南","西南","西","西北"] : ["N","NE","E","SE","S","SW","W","NW"])[i],
  }));
  return (
    <ExampleList testID="demo-RosePlot">
      <ExampleCard title={["按八个方向查看风频", "Compare frequencies across eight wind directions"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="rose-area" checked={area()} onChange={area.set} label={t("按面积映射风频","Encode frequency by area")} />
          <RosePlot testID="wind-rose" data={winds()} scale={area() ? "area" : "radius"} height={252}
            summary={t("从正北起顺时针排列，悬停查看次数", "Clockwise from north. Hover for observations.")} />
          <Text style={css.note()}>{area() ? t("扇区面积与次数成正比", "Sector area is proportional to count")
            : t("半径与次数成正比，面积差异会放大", "Radius is proportional to count, exaggerating area differences")}</Text>
        </View>
        {props.footer?.("RosePlot")}
      </ExampleCard>
      <ExampleCard title={["环形玫瑰图展示季节性", "Seasonality in a hollow rose"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RosePlot testID="RoseSeason" summary={t("环形玫瑰图展示季节性", "Seasonality in a hollow rose")}
            innerRadius={.38} scale="area" height={254} data={[26,35,53,57,73,81,92,88,76,44,39,27]
              .map((value,i) => ({ key:String(i),label:"M"+(i+1),value }))} />
        </View>
        {props.footer?.("RoseSeason")}
      </ExampleCard>
      <ExampleCard title={["风频阈值与方向高亮", "Highlight prevailing wind directions"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RosePlot testID="RoseThreshold" summary={t("风频阈值与方向高亮", "Highlight prevailing wind directions")}
            data={winds().map(d => ({...d,color:token(d.value>=75 ? "chart-4" : "chart-1")}))}
            formatTooltip={(_,i,text) => text + (winds()[i].value>=75 ? t(" · 高频"," · High") : "")} />
        </View>
        {props.footer?.("RoseThreshold")}
      </ExampleCard>
      <ExampleCard title={["按时间顺序查看客流", "Traffic by time of day"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RosePlot testID="RoseClock" summary={t("按时间顺序查看客流", "Traffic by time of day")}
            scale="radius" data={[8,4,21,65,78,46,93,42].map((value,i) => ({
              key:String(i),label:(i*3)+"h",value,color:token(i>=2 && i<=6 ? "chart-2" : "chart-5"),
            }))} selected="6" />
        </View>
        {props.footer?.("RoseClock")}
      </ExampleCard>
    </ExampleList>
  );
}
