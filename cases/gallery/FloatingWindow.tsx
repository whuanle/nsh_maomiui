import * as css from "./FloatingWindow.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { FloatingWindow } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FloatingWindowExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const count = signal(0);
  return (
    <ExampleList testID="demo-FloatingWindow">
      <ExampleCard title={["打开与隐藏悬浮工具", "Show or hide a floating tool"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("显示计数器", "Show counter")} checked={open()} onChange={open.set} />
          <Text>{t("计数", "Count")} · {count()}</Text>
          <FloatingWindow id="gallery-counter" title={t("计数器", "Counter")} open={open()}
            defaultSize={{ width: 154, height: 86 }} onOpenChange={event => open.set(event.open)}
            fallback={<Button label="+1" onPress={() => count.set(count() + 1)} />}>
            <View style={css.center}>
              <Button label={count() + "  +1"} onPress={() => count.set(count() + 1)} />
            </View>
          </FloatingWindow>
        </View>
        {props.footer?.("FloatingWindow")}
      </ExampleCard>
    </ExampleList>
  );
}
