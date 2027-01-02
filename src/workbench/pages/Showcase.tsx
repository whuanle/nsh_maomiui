import { Scroll, signal, token, type ScrollRef } from "nsh";
import { Button, Menu, Select, Text, View, useTheme, useI18n, useLayoutWidth, typography } from "maomi-ui";
import { useGlassWorkspace } from "../../../cases/glass-studio";
import { isTarget } from "../../../cases/theme-components";
import { useGalleryTheme } from "../application/GalleryTheme";
import { PlaygroundSettings } from "../application/PlaygroundSettings";
import type { createAppStore } from "../stores/appStore";
import { useBasicsExample } from "./BasicsExample";
import { DemoLinks, GalleryCode } from "./GalleryCode";
import { plotDemos, type PlotDemo } from "./gallerySources";
import { useExampleFilter } from "../../../cases/gallery/ExampleCard";
import { GalleryNavigation } from "./GalleryNavigation";
import { showcaseGroups, workbenchGroups, type ShowcaseGroup } from "./showcaseCatalog";
import { ShowcaseExamples } from "./ShowcaseExamples";
import { StyleLab, styleTarget } from "./StyleLab";

export interface ShowcasePageProps {
  gallery?: boolean;
  onGuard?: (next?: () => Promise<boolean>) => void;
  store?: ReturnType<typeof createAppStore>;
}

export function ShowcasePage(props: ShowcasePageProps = {}) {
  const theme = useTheme();
  const i18n = useI18n();
  const copy = (pair: readonly [string, string]) => pair[i18n.locale().startsWith("zh") ? 0 : 1];
  const BasicsExample = useBasicsExample();
  const layout = useLayoutWidth();
  const rail = () => !!props.gallery && layout.width() >= 930;
  const revision = signal(0);
  const group = signal<ShowcaseGroup>(props.gallery ? showcaseGroups[0] : workbenchGroups[0]);
  const session = useGalleryTheme()?.session;
  session?.showExample(group().names.find(isTarget));
  const workspace = useGlassWorkspace();
  const lab = signal(false);
  const reader = signal<string | null>(null);
  const body = useLayoutWidth();
  // Three 240-point cards share a row with two 12-point gaps. A fixed-height
  // dock also needs its code outside the panel so the editor isn't clipped.
  const belowRow = () => group().id === "basics" ? body.width() - 2 * theme.metrics.gutter >= 3 * 240 + 2 * 12
    : group().id === "lab" && (reader() === "ColorPicker" || reader() === "EmojiPicker");
  const component = signal("");
  const focusedDemo = signal<PlotDemo | undefined>(undefined);
  const cards = () => plotDemos[group().id] ?? [];
  function filterDemo(id: string | null) {
    reader.set(null);
    focusedDemo.set(cards().find(card => card.id === id));
    content?.scrollTo({y: 0, animated: false});
  }
  let content: ScrollRef | undefined;
  let guard: (() => Promise<boolean>) | undefined;
  const onGuard = (next?: () => Promise<boolean>) => {
    guard = next;
    props.onGuard?.(next);
  };
  let pending = false;
  function confirmChange(apply: () => void, leaving = true) {
    if (pending) return;
    if (!guard || !leaving) apply();
    else {
      pending = true;
      void guard().then(ok => { if (ok) apply(); }, () => {}).finally(() => { pending = false; });
    }
  }
  function choose(next: ShowcaseGroup, name?: string, confirmed?: () => void, demo?: PlotDemo) {
    confirmChange(() => {
      reader.set(null);
      lab.set(false);
      component.set(name ?? "");
      focusedDemo.set(demo);
      group.set(next);
      session?.showExample(name && isTarget(name) ? name : next.names.find(isTarget));
      confirmed?.();
      content?.scrollTo({ y: 0, animated: false });
    }, group() !== next);
  }
  const reset = () => confirmChange(() => {
    reader.set(null);
    if (group().id === "basics") BasicsExample.reset();
    revision.update(n => n + 1);
  });
  const styles = () => lab() ? copy(["收起样式调试", "Hide style editor"]) : copy(["样式调试", "Style editor"]);
  const toggleStyles = () => {
    lab.set(!lab());
    if (props.gallery) content?.scrollTo({ y: 0, animated: false });
  };
  const tools = () => (
    <View style={{ flexDirection: "row", gap: 4, alignItems: "center" }}>
      <If when={!!workspace?.enabled()}>
        <Button testID="gallery-disable-glass" size="small" appearance="secondary"
          label={copy(["关闭全局玻璃", "Disable glass"])} onPress={() => workspace?.set(false)} />
      </If>
      {props.gallery ? (
        <Menu align="end" trigger={<Button testID="gallery-tools" size="small" appearance="subtle" label="•••"
          accessibilityLabel={copy(["更多示例操作", "More example actions"])} />}
          items={[
            { id: "reset", testID: "gallery-reset", label: copy(["重置示例", "Reset example"]) },
            { id: "styles", testID: "playground-styles", label: styles(), checked: lab() },
          ]}
          onSelect={id => { if (id === "reset") reset(); else toggleStyles(); }} />
      ) : (
        <>
          <Button size="small" label={copy(["重置示例", "Reset"])} testID="gallery-reset" onPress={reset} appearance="secondary" />
          <Button testID="playground-styles" size="small" variant={lab() ? "solid" : "filled"} expanded={lab()}
            label={styles()} onPress={toggleStyles} />
        </>
      )}
    </View>
  );
  const footer = (name = "", snippet?: () => string) => (
    <DemoLinks group={group()} name={name} snippet={snippet} expanded={reader() === name} inline={!belowRow()}
      onCode={() => reader.update(current => current === name ? null : name)} />
  );

  return (
    <View style={{ flex: 1, flexDirection: rail() ? "row" : "column" }} onLayout={layout.onLayout}>
      <If when={!!props.gallery}>
        <GalleryNavigation wide={rail()} group={group()} select={choose} tools={tools} />
      </If>
      <Scroll testID="component-showcase" ref={node => { content = node; }} style={{ flex: 1 }}>
        <View style={{ padding: theme.metrics.gutter, gap: 12 }} onLayout={body.onLayout}>
          <If when={!props.gallery}>
            <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.title")}</Text>
            <Text style={{ ...typography.body, color: token("muted-foreground") }}>{i18n.t("playground.description")}</Text>
            {props.store ? <PlaygroundSettings store={props.store} /> : null}
            <GalleryNavigation embedded group={group()} select={choose} tools={tools} />
          </If>
          <If when={rail()}>
            <Text testID="gallery-heading" style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>
              {copy(group().title)}
            </Text>
          </If>
          <If when={lab()}><StyleLab initial={styleTarget([component(), ...group().names])} /></If>
          <If when={cards().length > 1}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ flex: 1, maxWidth: 452 }}>
                <Select testID="plot-demo-filter" triggerClass="w-full" size="small"
                  accessibilityLabel={copy(["选择图表示例", "Choose chart example"])}
                  value={focusedDemo()?.id ?? "*"} onChange={filterDemo}
                  items={[{value: "*", title: copy(["全部示例", "All examples"]) + " · " + cards().length},
                    ...cards().map(card => ({ value: card.id, title: copy(card.title) }))]} />
              </View>
              <If when={!!focusedDemo()}>
                <Button size="small" appearance="subtle" testID="plot-demo-all"
                  label={copy(["显示全部", "Show all"])} onPress={() => filterDemo(null)} />
              </If>
            </View>
          </If>
          <useExampleFilter.Provider value={() => focusedDemo()?.title[0] ?? ""}>
          <Each of={[revision()]} key={n => n}>{() =>
            <ShowcaseExamples footer={footer} onGuard={onGuard} group={group()} selectedComponent={component()}
              openOrders={props.store ? () => props.store?.navigate("orders") : undefined}>
              <BasicsExample footer={footer} />
            </ShowcaseExamples>
          }</Each>
          </useExampleFilter.Provider>
          <Each of={reader() !== null && belowRow() ? [reader()!] : []} key={name => name}>{name =>
            <GalleryCode group={group()} name={name()} close={() => reader.set(null)} />
          }</Each>
        </View>
      </Scroll>
    </View>
  );
}
