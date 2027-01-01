import * as css from "./ApplicationProvider.css.ts";
import { ApplicationProvider, Text, View, createApplication, useApplication, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ApplicationProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const app = createApplication({
    initial: "/", locale: i18n.locale(),
    modules: [{ name: "sample", routes: { home: "/", detail: "/detail" },
      pages: { home: () => <Text>Home</Text>, detail: () => <Text>Detail</Text> } }],
  });
  function Pages() {
    const current = useApplication();
    return <Text testID="registered-pages">{Object.keys(current.pages).join(" · ")}</Text>;
  }
  return (
    <ExampleList testID="demo-ApplicationProvider">
      <ExampleCard title={["读取已注册的模块页面", "Read registered module pages"]}>
        {/* @demo */}
        <View style={css.paper()}>
          <Text>{t("当前应用注册的页面", "Pages registered by this application")}</Text>
          <ApplicationProvider app={app}><Pages /></ApplicationProvider>
        </View>
        {props.footer?.("ApplicationProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
