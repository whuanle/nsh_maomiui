import * as css from "./PlatformGate.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { PlatformGate } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlatformGateExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const enabled = signal(true);
  return (
    <ExampleList testID="demo-PlatformGate">
      <ExampleCard title={["在原生能力和备用内容间切换", "Switch between a capability and fallback"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch checked={enabled()} onChange={enabled.set} label={t("允许使用画布", "Enable canvas")} />
          <PlatformGate feature="Canvas" enabled={enabled()}
            fallback={<Text testID="feature-off">{t("备用内容 · 暂不使用画布", "Fallback · Canvas disabled")}</Text>}
            render={() => <Text testID="feature-on">{t("当前宿主支持画布", "This host supports Canvas")}</Text>} />
        </View>
        {props.footer?.("PlatformGate")}
      </ExampleCard>
    </ExampleList>
  );
}
