import * as css from "./Tooltip.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, Tooltip, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TooltipExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const enabled = signal(true);
  const pinned = signal(false);
  return (
    <ExampleList testID="demo-Tooltip">
      <ExampleCard title={["悬停位置与延迟", "Hover placement and delay"]}>
        {/* @demo */}
        <View style={css.row}>
          <Tooltip placement="top" delay={100} disabled={!enabled()} label={t("上方提示", "Above the trigger")}>
            <View style={css.anchor}><Text color="primary">{t("悬停 100 ms", "Hover 100 ms")}</Text></View>
          </Tooltip>
          <Tooltip placement="bottom" delay={600} disabled={!enabled()} label={t("下方提示", "Below the trigger")}>
            <View style={css.anchor}><Text color="primary">{t("悬停 600 ms", "Hover 600 ms")}</Text></View>
          </Tooltip>
          <Switch label={t("启用提示", "Enable tips")} checked={enabled()} onChange={enabled.set} />
        </View>
        {props.footer?.("Tooltip")}
      </ExampleCard>
      <ExampleCard title={["手动控制显示", "Controlled visibility"]}>
        {/* @demo */}
        <View style={css.row}>
          <Tooltip open={pinned()} placement="right" label={t("再次点击即可关闭", "Click again to hide")}>
            <Button testID="tooltip-pin" label={pinned() ? t("隐藏提示", "Hide tip") : t("显示提示", "Show tip")}
              onPress={() => pinned.set(!pinned())} />
          </Tooltip>
        </View>
        {props.footer?.("TooltipControlled")}
      </ExampleCard>
    </ExampleList>
  );
}
