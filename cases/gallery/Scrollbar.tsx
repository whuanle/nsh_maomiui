import * as css from "./Scrollbar.css.ts";
import { signal, type ScrollRef } from "nsh";
import { Button, Scroll, Text, View, useI18n } from "maomi-ui";
import { canMount, Scrollbar } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ScrollbarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const scroll = signal<ScrollRef | undefined>(undefined);
  return (
    <ExampleList testID="demo-Scrollbar">
      <ExampleCard title={["滚动条与内容联动", "Attach a scrollbar to a scroll view"]}>
        {/* @demo */}
        <View style={css.layout}>
          <Scroll scrollRef={scroll.set} style={css.viewport} scrollbar={!canMount("Scrollbar")}>
            {Array.from({ length: 32 }, (_, i) => <View style={css.line}><Text>{t("章节", "Chapter")} {i + 1}</Text></View>)}
          </Scroll>
          <If when={canMount("Scrollbar")}>
            <Scrollbar testID="attached-bar" mode="always" scroll={scroll()} accessibilityLabel={t("章节滚动条", "Chapter scrollbar")}
              style={css.track()} thumbStyle={css.thumb()} />
          </If>
        </View>
        <View style={css.row}>
          <Button label={t("开头", "Top")} onPress={() => scroll()?.scrollTo({ y: 0 })} />
          <Button label={t("末尾", "Bottom")} onPress={() => scroll()?.scrollTo({ y: 32 * css.line.height })} />
        </View>
        {props.footer?.("Scrollbar")}
      </ExampleCard>
    </ExampleList>
  );
}
