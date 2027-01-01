import * as css from "./Select.css.ts";
import { signal } from "nsh";
import { Select, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SelectExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const language = signal<string | null>("zh");
  const city = signal<string | null>(null);
  return (
    <ExampleList testID="demo-Select">
      <ExampleCard title={["清除选择与禁用选项", "Clearable selection and disabled items"]}>
        {/* @demo */}
        <View style={css.field}>
          <Select testID="select-language" value={language()} onChange={language.set} cleanable
            placeholder={t("选择语言", "Choose a language")} items={[
              { value: "zh", title: "中文" }, { value: "en", title: "English" },
              { value: "ja", title: "日本語", disabled: true },
            ]} />
          <Text style={css.note()}>{language() ?? t("尚未选择", "No selection")}</Text>
        </View>
        {props.footer?.("Select")}
      </ExampleCard>
      <ExampleCard title={["按分组搜索城市", "Search grouped cities"]}>
        {/* @demo */}
        <View style={css.field}>
          <Select testID="select-city" searchable searchTestID="select-city-search" value={city()} onChange={city.set}
            placeholder={t("选择城市", "Select a city")} searchPlaceholder={t("输入城市名称", "Search cities")} items={[
              { value: "sha", title: t("上海", "Shanghai"), group: t("亚洲", "Asia") },
              { value: "tyo", title: t("东京", "Tokyo"), group: t("亚洲", "Asia") },
              { value: "par", title: t("巴黎", "Paris"), group: t("欧洲", "Europe") },
              { value: "lon", title: t("伦敦", "London"), group: t("欧洲", "Europe") },
            ]} />
        </View>
        {props.footer?.("SelectSearch")}
      </ExampleCard>
    </ExampleList>
  );
}
