import { useGlassWorkspace } from "../../../cases/glass-studio";
import manifest from "../../../nsh.json";
import { Tab, Tabs } from "nsh/base";
import { GalleryCode } from "./GalleryCode";
import { useBasicsExample } from "./BasicsExample";
import { computed, Scroll, signal, token } from "nsh";
import { Button, Text, View, TextField, Select, Switch, useTheme, useI18n, useLayoutWidth, typography } from "maomi-ui";
import type { createAppStore } from "../stores/appStore";
import { findComponents, galleryPackages, galleryPath, showcaseGroups, showcaseIndex, type ShowcaseGroup } from "./showcaseCatalog";
import { ShowcaseExamples } from "./ShowcaseExamples";
import { StyleLab, styleTarget } from "./StyleLab";

export interface ShowcasePageProps {
  gallery?: boolean;
  onGuard?: (next?: () => Promise<boolean>) => void;
  store?: ReturnType<typeof createAppStore>;
}

function ComponentIndex(props: { group: ShowcaseGroup; select: (group: ShowcaseGroup, reset?: boolean, confirmed?: () => void) => void }) {
  const i18n = useI18n();
  const theme = useTheme();
  const copy = (pair: readonly [string, string]) => pair[i18n.locale().startsWith("zh") ? 0 : 1];
  const workspace = useGlassWorkspace();
  const query = signal("");
  const groupQuery = signal("");
  const pkg = signal("*");
  const visiblePackage = () => galleryPath(props.group).split("/")[0] === pkg() ? pkg() : "*";
  const accepted = (group: ShowcaseGroup) => visiblePackage() === "*" || galleryPath(group).split("/")[0] === visiblePackage();
  const groups = computed(() => showcaseGroups.filter(accepted));
  const matches = computed(() => findComponents(query()).filter(match => accepted(match.group)));
  const lab = signal(false);
  const target = signal(styleTarget(props.group.names));
  const choose = (group: ShowcaseGroup, name?: string) => {
    lab.set(false);
    target.set(styleTarget(name ? [name, ...group.names] : group.names));
    query.set("");
    props.select(group);
  };
  const imports = computed(() => {
    const paths = new Map<string, string[]>();
    for (const name of props.group.names) {
      const path = galleryPath(props.group, name);
      if (!paths.has(path)) paths.set(path, []);
      paths.get(path)!.push(name === "PlotGrid" ? "Grid as PlotGrid" : name === "CoreMotionView" ? "MotionView as CoreMotionView" : name);
    }
    return [...paths].map(([path, names]) => path + "   /   " + names.join(" · ")).join("\n");
  });
  const search = () => copy(["按组件名查找，如 Slider", "Find a component, e.g. Slider"]);
  return (
    <View testID="playground-index" style={{ gap: 8, padding: 12, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>
          {copy(["组件索引", "Component index"]) + " · " + showcaseIndex.length}
        </Text>
        <Select testID="gallery-package" accessibilityLabel={copy(["按包浏览", "Package"])} value={visiblePackage()}
          items={[{ value: "*", title: copy(["全部包", "All packages"]) }, ...galleryPackages.map(name => ({ value: name, title: name }))]}
          onChange={value => {
            const next = showcaseGroups.find(group => galleryPath(group).split("/")[0] === value);
            if (!next || value === galleryPath(props.group).split("/")[0]) pkg.set(value ?? "*");
            else props.select(next, false, () => { pkg.set(value!); query.set(""); lab.set(false); });
          }} />
        <Select testID="playground-group" searchable searchTestID="gallery-filter"
          query={groupQuery()} onQueryChange={groupQuery.set} onOpenChange={open => { if (!open) groupQuery.set(""); }}
          searchPlaceholder={copy(["查找分组", "Find a group"])} value={props.group.id} accessibilityLabel={copy(["组件分组", "Component group"])}
          items={groups().map(group => ({ value: group.id, title: copy(group.title) }))}
          onChange={id => {
            const next = showcaseGroups.find(group => group.id === id);
            if (next) choose(next);
          }} />
        <View style={{ minWidth: 220, flex: 1 }}>
          <TextField type="search" value={query()} onChange={query.set} testID="playground-search"
            accessibilityLabel={search()} placeholder={search()} submitBehavior="submit"
            onSubmit={() => { if (matches().length) choose(matches()[0].group, matches()[0].name); }} />
        </View>
        {query() ? <Button testID="playground-clear" label={copy(["清除查找", "Clear search"])}
          appearance="secondary" onPress={() => query.set("")} /> : null}
        {workspace?.enabled() ? <Button testID="gallery-disable-glass" appearance="secondary"
          label={copy(["关闭全局玻璃", "Disable glass"])} onPress={() => workspace.set(false)} /> : null}
        <Button testID="playground-styles" variant={lab() ? "solid" : "filled"} expanded={lab()}
          label={lab() ? copy(["收起样式调试", "Hide style editor"]) : copy(["样式调试", "Style editor"])}
          onPress={() => lab.set(!lab())} />
      </View>
      {query().trim() ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {matches().length ? matches().map(({ name, group }) => (
            <Button label={name} appearance="secondary" size="small" testID={"playground-match-" + name}
              accessibilityHint={copy(group.title)} onPress={() => choose(group, name)} />
          )) : <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: theme.tokens.textSecondary }}>
            {copy(["没有匹配的组件", "No matching components"])}
          </Text>}
        </View>
      ) : null}
      <Text testID="playground-components" style={{ ...typography.body, color: theme.tokens.accent }}>
        {props.group.id === "themeStudio" ? "cases/theme-studio.tsx" : imports()}
      </Text>
      <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{copy(props.group.hint)}</Text>
      {lab() ? <StyleLab initial={target()} /> : null}
    </View>
  );
}

export function ShowcasePage(props: ShowcasePageProps = {}) {
  const theme = useTheme();
  const i18n = useI18n();
  const BasicsExample = useBasicsExample();
  const layout = useLayoutWidth();
  const rail = () => props.gallery && layout.width() >= 930;
  const revision = signal(0);
  const group = signal<ShowcaseGroup>(showcaseGroups[0]);
  let guard: (() => Promise<boolean>) | undefined;
  const onGuard = (next?: () => Promise<boolean>) => {
    guard = next;
    props.onGuard?.(next);
  };
  let pending = false;
  function choose(next: ShowcaseGroup, reset = false, confirmed?: () => void) {
    if (pending) return;
    const apply = () => {
      if (reset) {
        if (next.id === "basics") BasicsExample.reset();
        revision.update(n => n + 1);
      }
      group.set(next);
      confirmed?.();
    };
    if (!guard) apply();
    else {
      pending = true;
      void guard().then(ok => { if (ok) apply(); }, () => {}).finally(() => { pending = false; });
    }
  }
  const appearance = () => props.store?.environment().appearance ?? "light";
  const density = () => props.store?.environment().density ?? "standard";
  const locale = () => props.store?.environment().locale ?? i18n.locale();

  return (
    <View style={{ flex: 1, flexDirection: "row" }} onLayout={layout.onLayout}>
    <If when={rail()}>
      <Scroll style={{ width: 224, backgroundColor: theme.tokens.base, borderEndWidth: 1, borderColor: theme.tokens.border }}
        contentStyle={{ gap: 12, padding: 12 }}>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary, paddingHorizontal: 8 }}>
          {"MAOMI UI   /   " + manifest.version}
        </Text>
        <Tabs orientation="vertical" accessibilityLabel={i18n.t("playground.title")} style={{ gap: 3 }}>
          {showcaseGroups.map(item => <Tab testID={"gallery-nav-" + item.id} selected={group() === item}
            onPress={() => choose(item)} accessibilityLabel={item.title[i18n.locale().startsWith("zh") ? 0 : 1]}
            class="focus-visible:outline-2! focus-visible:outline-ring!"
            style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, height: theme.metrics.row.large,
              gap: 6, borderRadius: 8, backgroundColor: group() === item ? theme.tokens.selected : "transparent" }}
            hoverStyle={{ backgroundColor: theme.tokens.selected }}>
            <Text style={{ ...typography.body, numberOfLines: 1, flex: 1, fontWeight: group() === item ? "700" : "500",
              color: group() === item ? theme.tokens.accent : theme.tokens.text }}>
              {item.title[i18n.locale().startsWith("zh") ? 0 : 1]}
            </Text>
            <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{String(item.names.length)}</Text>
          </Tab>)}
        </Tabs>
      </Scroll>
    </If>
    <Scroll testID="component-showcase" style={{ flex: 1 }}>
      <View style={{ padding: theme.metrics.gutter, gap: 12 }}>
        <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.title")}</Text>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{i18n.t("playground.description")}</Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Select
            value={appearance()}
            onChange={(value) => {
              if (value && props.store) props.store.setAppearance(value as "light" | "dark" | "highContrast");
            }}
            items={[
              { value: "light", title: i18n.t("theme.light") },
              { value: "dark", title: i18n.t("theme.dark") },
              { value: "highContrast", title: i18n.t("theme.highContrast") },
            ]}
            accessibilityLabel={i18n.t("theme.appearance")}
            testID="playground-appearance"
          />
          <Select
            value={density()}
            onChange={(value) => {
              if (value && props.store) props.store.setDensity(value as "compact" | "standard" | "comfortable");
            }}
            items={[
              { value: "compact", title: i18n.t("density.compact") },
              { value: "standard", title: i18n.t("density.standard") },
              { value: "comfortable", title: i18n.t("density.comfortable") },
            ]}
            accessibilityLabel={i18n.t("density.title")}
            testID="playground-density"
          />
          <Select
            value={locale()}
            onChange={(value) => {
              if (value && props.store) props.store.setLocale(value as "zh-CN" | "en-US");
            }}
            items={[
              { value: "zh-CN", title: i18n.t("locale.zh") },
              { value: "en-US", title: i18n.t("locale.en") },
            ]}
            accessibilityLabel={i18n.t("locale.title")}
            testID="playground-locale"
          />
          <Switch
            checked={theme.motion === "reduced"}
            label={i18n.t("playground.motion")}
            onChange={(enabled) => props.store?.setMotion(enabled ? "reduced" : "normal")}
            testID="playground-reduced-motion"
          />
        </View>

        <ComponentIndex group={group()} select={choose} />
        <GalleryCode group={group()} reset={() => choose(group(), true)} />
        <Each of={[revision()]} key={n => n}>{() =>
        <ShowcaseExamples onGuard={onGuard} group={group()} openOrders={props.store ? () => props.store?.navigate("orders") : undefined}>
          <BasicsExample />
        </ShowcaseExamples>
        }</Each>
      </View>
    </Scroll>
    </View>
  );
}
