import * as css from "./Image.css.ts";
import { signal } from "nsh";
import { Image, Switch, Text, View, useI18n } from "maomi-ui";
import picture from "../media/dawn.png";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ImageExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const fit = signal(false);
  const missing = signal(false);
  return (
    <ExampleList testID="demo-Image">
      <ExampleCard title={["裁切模式与缺图占位", "Fit modes and fallback"]}>
        {/* @demo */}
        <View style={css.stack}>
          <Image testID="landscape" src={missing() ? null : picture} alt={t("山间日出", "Mountain sunrise")}
            objectFit={fit() ? "contain" : "cover"} style={css.landscape()}
            fallback={<Text>{t("暂无预览", "Preview unavailable")}</Text>} />
          <View style={css.row}>
            <Switch testID="image-fit" checked={fit()} onChange={fit.set} label={t("显示整图", "Fit image")} />
            <Switch checked={missing()} onChange={missing.set} label={t("移除图片", "Remove image")} />
          </View>
        </View>
        {props.footer?.("Image")}
      </ExampleCard>
    </ExampleList>
  );
}
