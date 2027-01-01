import * as css from "./Text.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TextExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const expanded = signal(false);
  return (
    <ExampleList testID="demo-Text">
      <ExampleCard title={["字号层级", "Type scale"]}>
        {/* @demo */}
        <View style={css.scale}>
          {(["display", "heading", "title", "subtitle", "body", "caption"] as const).map(variant =>
            <View style={css.row}>
              <Text style={css.role()}>{variant}</Text>
              <Text variant={variant}>{t("山间的清晨", "Morning light")}</Text>
            </View>
          )}
        </View>
        {props.footer?.("Text")}
      </ExampleCard>
      <ExampleCard title={["单行省略与展开", "Ellipsis and expansion"]}>
        {/* @demo */}
        <View style={css.preview}>
          <Text variant="body" testID="text-paragraph" style={expanded() ? undefined : css.truncated}>
            {t("清晨六点，第一班列车驶出站台。透过车窗，远处的山脊、近处的河流和刚刚醒来的小镇慢慢浮现。", "At six the first train pulls out. Through the window, the hills, the river and a small town slowly come into view.")}
          </Text>
          <Button variant="text" size="small" expanded={expanded()} testID="text-expand"
            label={expanded() ? t("收起", "Collapse") : t("展开全文", "Read more")} onPress={() => expanded.set(!expanded())} />
        </View>
        {props.footer?.("TextOverflow")}
      </ExampleCard>
    </ExampleList>
  );
}
