import * as css from "./Combobox.css.ts";
import { signal } from "nsh";
import { Combobox, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ComboboxExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const city = signal<string | null>("SHA");
  return (
    <ExampleList testID="demo-Combobox">
      <ExampleCard title={["输入筛选与清除选择", "Filter and clear a selection"]}>
        {/* @demo */}
        <View style={css.field}>
          <Combobox testID="city-combo" cleanable value={city()} onChange={city.set}
            placeholder={t("输入城市名称", "Type a city")} items={[
              { value: "SHA", title: t("上海", "Shanghai") },
              { value: "SZX", title: t("深圳", "Shenzhen") },
              { value: "SIN", title: t("新加坡", "Singapore") },
            ]} />
          <Text style={css.note()}>{t("城市代码", "City code")} · {city() || "—"}</Text>
        </View>
        {props.footer?.("Combobox")}
      </ExampleCard>
    </ExampleList>
  );
}
