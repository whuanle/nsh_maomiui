import * as css from "./PullToRefresh.css.ts";
import { signal } from "nsh";
import { PullToRefresh, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PullToRefreshExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const version = signal(1);
  async function refresh() {
    await new Promise<void>(resolve => setTimeout(resolve, 400));
    version.set(version() + 1);
  }
  return (
    <ExampleList testID="demo-PullToRefresh">
      <ExampleCard title={["手势刷新与按钮刷新", "Refresh by gesture or button"]}>
        {/* @demo */}
        <PullToRefresh style={css.scroll} showButton buttonLabel={t("刷新列表", "Refresh list")} onRefresh={refresh}>
          <View style={css.stack}>
            <Text testID="refresh-round" variant="subtitle">{t("数据批次", "Batch")} · {version()}</Text>
            {Array.from({ length: 8 }, (_, i) => <Text>{"MO-" + (1000 + version() * 10 + i)}</Text>)}
          </View>
        </PullToRefresh>
        {props.footer?.("PullToRefresh")}
      </ExampleCard>
    </ExampleList>
  );
}
