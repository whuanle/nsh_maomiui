import * as css from "./SearchBox.css.ts";
import { signal } from "nsh";
import { SearchBox, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SearchBoxExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const query = signal("");
  const items = ["Button", "Text", "TextField", "Icon", "Toggle", "ToggleGroup"];
  const matches = () => items.filter(item => item.toLowerCase().includes(query().trim().toLowerCase()));
  const draft = signal("");
  const last = signal("");
  return (
    <ExampleList testID="demo-SearchBox">
      <ExampleCard title={["即时筛选与清空", "Live filtering and clear"]}>
        {/* @demo */}
        <View style={css.field}>
          <SearchBox testID="live-filter" label={t("筛选组件", "Filter components")} query={query()} onQueryChange={query.set}
            placeholder={t("试试 Text", "Try Text")} clearLabel={t("清空", "Clear")} />
          <Text testID="live-results" style={css.note()}>{matches().join(" · ") || t("没有匹配项", "No matches")}</Text>
        </View>
        {props.footer?.("SearchBox")}
      </ExampleCard>
      <ExampleCard title={["按回车提交", "Submit with Enter"]}>
        {/* @demo */}
        <View style={css.field}>
          <SearchBox testID="submit-search" label={t("搜索历史", "Search history")} query={draft()}
            onQueryChange={draft.set} onSubmit={last.set} onClear={() => last.set("")} clearLabel={t("清空", "Clear")} />
          <Text style={css.note()}>{t("上次提交", "Last submitted")} · {last() || "—"}</Text>
        </View>
        {props.footer?.("SearchBoxSubmit")}
      </ExampleCard>
    </ExampleList>
  );
}
