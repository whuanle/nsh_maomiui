import * as css from "./Toggle.css.ts";
import { signal } from "nsh";
import { Text, Toggle, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ToggleExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const bold = signal(false);
  const italic = signal(false);
  return (
    <ExampleList testID="demo-Toggle">
      <ExampleCard title={["按下状态与文字格式", "Formatting text"]}>
        {/* @demo */}
        <View style={css.row}>
          <Toggle testID="toggle-bold" label={t("加粗", "Bold")} pressed={bold()} onPressedChange={bold.set} />
          <Toggle testID="toggle-italic" label={t("斜体", "Italic")} pressed={italic()} onPressedChange={italic.set} />
        </View>
        <View style={css.preview()}>
          <Text testID="toggle-preview" variant="title" style={{ ...(bold() ? css.bold : {}), ...(italic() ? css.italic : {}) }}>
            {t("在这里预览文字", "Preview your text")}
          </Text>
        </View>
        {props.footer?.("Toggle")}
      </ExampleCard>
      <ExampleCard title={["外观与禁用状态", "Variants and disabled state"]}>
        {/* @demo */}
        <View style={css.row}>
          <Toggle label="Solid" variant="solid" defaultPressed />
          <Toggle label="Outlined" variant="outlined" color="cyan" />
          <Toggle label="Filled" variant="filled" color="purple" defaultPressed />
          <Toggle label="Text" variant="text" />
          <Toggle label={t("已锁定", "Locked")} disabled defaultPressed />
        </View>
        {props.footer?.("ToggleVariants")}
      </ExampleCard>
    </ExampleList>
  );
}
