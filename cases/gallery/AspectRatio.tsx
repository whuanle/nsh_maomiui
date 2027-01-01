import * as css from "./AspectRatio.css.ts";
import { signal } from "nsh";
import { AspectRatio, Switch, Text, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AspectRatioExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const wide = signal(true);
  return (
    <ExampleList testID="demo-AspectRatio">
      <ExampleCard title={["固定宽度下的画幅", "Change frame proportions"]}>
        {/* @demo */}
        <Switch testID="ratio-mode" label={t("宽屏", "Widescreen")} checked={wide()} onChange={wide.set} />
        <AspectRatio testID="ratio-frame" ratio={wide() ? 16 / 9 : 1} style={css.preview()}>
          <Text variant="title">{wide() ? "16 ∶ 9" : "1 ∶ 1"}</Text>
        </AspectRatio>
        {props.footer?.("AspectRatio")}
      </ExampleCard>
    </ExampleList>
  );
}
