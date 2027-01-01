import * as css from "./ThemeProvider.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, ThemeProvider, View, createThemeEnvironment, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ThemeProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const dark = signal(true);
  const local = createThemeEnvironment(() => ({
    appearance: dark() ? "dark" : "light", density: "standard", motion: "reduced",
  }));
  return (
    <ExampleList testID="demo-ThemeProvider">
      <ExampleCard title={["对子树应用独立主题", "Apply a local theme"]}>
        {/* @demo */}
        <Switch label={t("局部深色模式", "Local dark mode")} checked={dark()} onChange={dark.set} />
        <ThemeProvider value={local}>
          <View style={css.panel()}>
            <Text style={css.label()}>{t("这里跟随局部主题", "This section uses the local theme")}</Text>
            <Button appearance="secondary" label={t("切换局部主题", "Toggle local theme")} onPress={() => dark.set(!dark())} />
          </View>
        </ThemeProvider>
        {props.footer?.("ThemeProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
