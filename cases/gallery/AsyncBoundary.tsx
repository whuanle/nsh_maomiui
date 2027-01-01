import * as css from "./AsyncBoundary.css.ts";
import { resource } from "nsh";
import { AsyncBoundary, Button, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AsyncBoundaryExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  let request = 0;
  const result = resource(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 600));
    return ++request;
  });
  return (
    <ExampleList testID="demo-AsyncBoundary">
      <ExampleCard title={["加载数据与重新请求", "Load and refetch data"]}>
        {/* @demo */}
        <View style={css.field}>
          <AsyncBoundary resource={result} keepPrevious={false}
            loading={() => <Text>{t("加载中…", "Loading…")}</Text>}
            render={value => <Text testID="request-result">{t("请求完成", "Request complete")} · {value}</Text>} />
          <Button testID="refetch" label={t("重新请求", "Refetch")} onPress={() => void result.refetch()} />
        </View>
        {props.footer?.("AsyncBoundary")}
      </ExampleCard>
    </ExampleList>
  );
}
