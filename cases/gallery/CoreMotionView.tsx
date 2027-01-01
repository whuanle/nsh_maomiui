import * as css from "./CoreMotionView.css.ts";
import { signal } from "nsh";
import { MotionView as CoreMotionView, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CoreMotionViewExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const visible = signal(true);
  return (
    <ExampleList testID="demo-CoreMotionView">
      <ExampleCard title={["显示与隐藏时的过渡", "Enter and leave transitions"]}>
        {/* @demo */}
        <Switch testID="motion-visible" label={t("显示内容", "Show content")} checked={visible()} onChange={visible.set} />
        <View style={css.stage}>
          <CoreMotionView preset="rise" visible={visible()}>
            <View style={css.paper()}><Text>{t("从下方进入", "Rise into view")}</Text></View>
          </CoreMotionView>
        </View>
        {props.footer?.("CoreMotionView")}
      </ExampleCard>
    </ExampleList>
  );
}
