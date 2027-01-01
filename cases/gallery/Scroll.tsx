import * as css from "./Scroll.css.ts";
import { signal, type ScrollRef } from "nsh";
import { Button, Scroll, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ScrollExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  let list: ScrollRef | undefined;
  const offset = signal(0);
  let strip: ScrollRef | undefined;
  return (
    <ExampleList testID="demo-Scroll">
      <ExampleCard title={["垂直滚动与定位", "Vertical scrolling and position"]}>
        {/* @demo */}
        <Scroll testID="scroll-list" focusable accessibilityLabel={t("编号列表", "Numbered list")}
          style={css.viewport()} scrollRef={ref => { list = ref; }}
          onScroll={({ offset: position }) => offset.set(Math.round(position.y))}>
          {Array.from({ length: 20 }, (_, i) =>
            <View style={css.line}><Text>{t("第 " + (i + 1) + " 项", "Item " + (i + 1))}</Text></View>
          )}
        </Scroll>
        <View style={css.row}>
          <Button size="small" testID="scroll-middle" label={t("定位到第 11 项", "Jump to item 11")}
            onPress={() => list?.scrollTo({ y: css.line.height * 10, animated: false })} />
          <Button size="small" appearance="secondary" testID="scroll-top" label={t("回到顶部", "Back to top")}
            onPress={() => list?.scrollTo({ y: 0, animated: false })} />
          <Text testID="scroll-offset" style={css.note()}>{"Y · " + offset()}</Text>
        </View>
        {props.footer?.("Scroll")}
      </ExampleCard>
      <ExampleCard title={["横向滚动", "Horizontal scrolling"]}>
        {/* @demo */}
        <Scroll direction="horizontal" focusable scrollRef={ref => { strip = ref; }} testID="scroll-strip"
          accessibilityLabel={t("月份", "Months")} style={css.strip} contentStyle={css.items}>
          {Array.from({ length: 12 }, (_, i) =>
            <View style={css.tile()}><Text variant="title" color="primary">{t(i + 1 + " 月", "Month " + (i + 1))}</Text></View>
          )}
        </Scroll>
        <View style={css.row}>
          <Button label={t("年初", "Start")} size="small" onPress={() => strip?.scrollTo({ x: 0, animated: false })} />
          <Button label={t("年末", "End")} size="small" onPress={() => strip?.scrollTo({ x: 12 * (css.tile().width + css.items.gap), animated: false })} />
        </View>
        {props.footer?.("ScrollHorizontal")}
      </ExampleCard>
    </ExampleList>
  );
}
