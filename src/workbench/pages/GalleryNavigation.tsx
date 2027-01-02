import { computed, effect, Scroll, signal, Text, token, View, type JSX, type ScrollRef, type ViewRef } from "nsh";
import { Button as Row } from "nsh/base";
import { Button, Icon, Select, Sheet, TextField, typography, useI18n, useTheme } from "maomi-ui";
import { useGalleryTheme } from "../application/GalleryTheme";
import {
  findComponents, galleryMenu, galleryPackages, galleryPath, showcaseGroups, themeStudioGroup, workbenchGroups, type ShowcaseCategory, type ShowcaseGroup,
} from "./showcaseCatalog";

import { plotDemos, type PlotDemo } from "./gallerySources";

type Destination = (group: ShowcaseGroup, name?: string, confirmed?: () => void, demo?: PlotDemo) => void;

// Component pages already include the component name in their localized title.
const componentPage = (group: ShowcaseGroup) => group.names.length === 1 && group.title[1] === group.names[0] && group.title[0].startsWith(group.names[0] + " ");

export function GalleryNavigation(props: {
  group: ShowcaseGroup;
  select: Destination;
  tools: () => JSX.Element;
  wide?: boolean;
  embedded?: boolean;
}) {
  const i18n = useI18n();
  const theme = useTheme();
  const gallery = useGalleryTheme();
  const mac = () => theme.hasKit("macos");
  const fluent = () => theme.hasKit("fluent");
  const material = () => theme.hasKit("material");
  const platformSidebar = () => mac() || fluent() || material();
  const surface = () => material() ? theme.tokens.raised : platformSidebar() ? theme.tokens.canvas : theme.tokens.base;
  const hover = () => platformSidebar() ? theme.tokens.selected : theme.tokens.canvas;
  const copy = (pair: readonly [string, string]) => pair[i18n.locale().startsWith("zh") ? 0 : 1];
  const query = signal("");
  const key = () => query().trim().toLowerCase();
  const pkg = signal("*");
  const drawer = signal(false);
  let list: ScrollRef | undefined;
  const nodes = new Map<ShowcaseCategory, ViewRef>();
  const expanded = signal<readonly ShowcaseCategory[]>([props.group.category]);
  const accepted = (group: ShowcaseGroup) => pkg() === "*" || galleryPath(group).split("/")[0] === pkg();
  const sections = computed(() => galleryMenu.map(item => ({ ...item, groups: item.groups.filter(accepted) }))
    .filter(item => item.groups.length));
  const components = computed(() => findComponents(query()).filter(match => accepted(match.group)));
  const menus = computed(() => {
    if (!key()) return [];
    const matches = (label: string) => label.toLowerCase().includes(key());
    const direct = new Set(components().filter(match => componentPage(match.group)).map(match => match.group.id));
    return sections().flatMap(item => item.title.some(matches) ? item.groups
      : item.groups.filter(group => group.title.some(matches) || ("keywords" in group && group.keywords.some(matches))))
      .filter(group => !direct.has(group.id));
  });
  const searchLabel = () => copy(["搜索菜单和组件", "Search menus and components"]);
  const demos = computed(() => !key() ? [] : showcaseGroups.filter(accepted).flatMap(group =>
    (plotDemos[group.id] ?? []).filter(demo => demo.title.some(title => title.toLowerCase().includes(key()))
      || demo.id.toLowerCase() === key()).map(demo => ({group, demo}))));
  const empty = () => !menus().length && !components().length && !demos().length;
  function choose(group: ShowcaseGroup, name?: string, demo?: PlotDemo) {
    if (gallery && group === themeStudioGroup) {
      drawer.set(false);
      query.set("");
      gallery.designer.set("open");
      return;
    }
    props.select(group, name, () => {
      drawer.set(false);
      if (!expanded().includes(group.category)) expanded.set([...expanded(), group.category]);
      query.set("");
    }, demo);
  }
  function submit() {
    const first = components()[0];
    const menu = menus()[0];
    if (menu && (!first || (first.name.toLowerCase() !== key() && menu.title.some(title => title.toLowerCase() === key())))) {
      choose(menu);
    } else if (first) choose(first.group, first.name);
    else if (demos().length) {
      const {group, demo} = demos()[0];
      choose(group, group.id, demo);
    }
  }
  function toggle(id: ShowcaseCategory) {
    expanded.update(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    if (expanded().includes(id)) nodes.get(id)?.reveal({ vertical: "nearest", animated: false });
  }
  function changePackage(value: string | null) {
    const next = showcaseGroups.find(group => galleryPath(group).split("/")[0] === value);
    const apply = () => {
      pkg.set(value ?? "*");
      expanded.set(next ? sections().map(item => item.id) : [props.group.category]);
    };
    if (next && galleryPath(props.group).split("/")[0] !== value) props.select(next, undefined, apply);
    else apply();
  }

  const search = () => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <View style={{ flex: 1 }}>
        <TextField type="search" testID="playground-search" value={query()} onChange={value => {
          query.set(value);
          if (value.trim()) list?.scrollTo({ y: 0, animated: false });
        }}
          placeholder={pkg() === "maomi-ui-plot" ? copy(["搜索图表和示例", "Search charts and examples"]) : searchLabel()}
          accessibilityLabel={searchLabel()} submitBehavior="submit" onSubmit={submit} />
      </View>
      <If when={!!query()}>
        <Button testID="playground-clear" size="small" appearance="subtle" label="×"
          accessibilityLabel={copy(["清除查找", "Clear search"])} onPress={() => query.set("")} />
      </If>
    </View>
  );
  const packages = () => (
    <Select testID="gallery-package" accessibilityLabel={copy(["按包浏览", "Package"])} value={pkg()}
      size={props.embedded ? "medium" : "small"} triggerClass={props.embedded ? undefined : "w-full"}
      items={[{ value: "*", title: copy(["全部包", "All packages"]) }, ...galleryPackages.map(name => ({ value: name, title: name }))]}
      onChange={changePackage} />
  );

  // The workbench already has its own application sidebar.
  if (props.embedded) {
    const filter = signal("");
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {packages()}
          <Select testID="playground-group" searchable searchTestID="gallery-filter"
            query={filter()} onQueryChange={filter.set} onOpenChange={open => { if (!open) filter.set(""); }}
            searchPlaceholder={copy(["查找分组", "Find a group"])} value={props.group.id}
            accessibilityLabel={copy(["组件分组", "Component group"])}
            items={workbenchGroups.filter(accepted).map(group => ({ value: group.id, title: copy(group.title) }))}
            onChange={id => {
              const item = workbenchGroups.find(group => group.id === id);
              if (item) choose(item);
            }} />
          <View style={{ minWidth: 220, flex: 1 }}>{search()}</View>
          {props.tools()}
        </View>
        <If when={!!key()}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {components().map(({ name, group }) => (
              <Button label={name} appearance="secondary" size="small" testID={"playground-match-" + name}
                accessibilityHint={copy(group.title)} onPress={() => choose(group, name)} />
            ))}
            <If when={!components().length}>
              {menus().map(group => <Button size="small" label={copy(group.title)} onPress={() => choose(group)} />)}
            </If>
            {demos().map(({group,demo}) => <Button testID={"gallery-demo-" + demo.id} size="small"
              appearance="secondary" label={copy(demo.title)} onPress={() => choose(group, group.id, demo)} />)}
            <If when={empty()}>
              <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: theme.tokens.textSecondary }}>
                {copy(["没有匹配的组件", "No matching components"])}
              </Text>
            </If>
          </View>
        </If>
      </View>
    );
  }

  effect(() => { if (props.wide) drawer.set(false); });
  const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
  const row = () => ({ flexDirection: "row", alignItems: "center", borderRadius: material() ? 9999 : fluent() ? 4 : 7, paddingHorizontal: 10,
    gap: 8, minHeight: material() ? theme.metrics.row.large + 4 : mac() ? theme.metrics.control.small : theme.metrics.row.medium } as const);
  const caption = () => ({ ...typography.caption, color: theme.tokens.textSecondary });
  // Keep the translated label together when it needs a second line.
  function componentLabel(group: ShowcaseGroup, selected: boolean, fallback: () => string) {
    const style = () => ({ ...typography.body, fontSize: fluent() || material() ? 14 : typography.body.fontSize,
      fontWeight: material() ? "500" : selected && !fluent() ? "600" : "400",
      color: !selected || fluent() ? theme.tokens.text : material() ? token("secondary-foreground")
        : mac() ? theme.tokens.accentText : theme.tokens.accent } as const);
    if (!componentPage(group)) return <Text style={{ ...style(), flexShrink: 1 }}>{fallback()}</Text>;
    const [chinese, name] = group.title;
    return (
      <View style={{ width: "100%", flexDirection: "row", flexWrap: "wrap", columnGap: 5, alignItems: "center" }}>
        <Text style={style()}>{name}</Text>
        <If when={i18n.locale().startsWith("zh")}>
          <Text style={style()}>{chinese.slice(name.length + 1)}</Text>
        </If>
      </View>
    );
  }
  const item = (group: ShowcaseGroup, nested: boolean) => (
    <Row testID={"gallery-nav-" + group.id} class={ring} selected={props.group.id === group.id}
      accessibilityLabel={copy(group.title)} onPress={() => choose(group)}
      ref={node => {
        if (nested && (props.wide || drawer()) && props.group.id === group.id) node.reveal({ vertical: "nearest", animated: false });
      }}
      style={{ ...row(), paddingLeft: nested ? platformSidebar() ? 26 : 15 : 10, paddingVertical: mac() ? 4 : 6 }}
      hoverStyle={{ backgroundColor: hover() }}
      selectedStyle={{ backgroundColor: material() ? token("secondary") : mac() ? theme.tokens.accent : theme.tokens.selected }}>
      <If when={fluent() && props.group.id === group.id}>
        <View accessibilityElementsHidden style={{ position: "absolute", start: 0, width: 3, height: 16,
          borderRadius: 1.5, backgroundColor: theme.tokens.accent, pointerEvents: "none" }} />
      </If>
      {componentLabel(group, props.group.id === group.id, () => copy(group.title))}
    </Row>
  );
  const heading = (value: string) => (
    <Text style={{ ...caption(), fontWeight: "600", paddingHorizontal: 10, paddingVertical: 6 }}>{value}</Text>
  );
  const results = () => (
    <View testID="gallery-results" style={{ gap: 2 }}>
      <If when={menus().length > 0}>
        {heading(copy(["菜单", "Menus"]) + " · " + menus().length)}
        {menus().map(group => item(group, false))}
      </If>
      <If when={components().length > 0}>
        {heading(copy(["组件", "Components"]) + " · " + components().length)}
        {components().map(({ name, group }) => (
          <Row testID={"playground-match-" + name} class={ring} accessibilityLabel={name}
            accessibilityHint={copy(group.title)} onPress={() => choose(group, name)}
            style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7, gap: 1 }}
            hoverStyle={{ backgroundColor: theme.tokens.selected }}>
            {componentLabel(group, false, () => name)}
            <If when={!componentPage(group)}><Text style={caption()}>{copy(group.title)}</Text></If>
          </Row>
        ))}
      </If>
      <If when={demos().length > 0}>
        {heading(copy(["图表示例", "Chart examples"]) + " · " + demos().length)}
        {demos().map(({group,demo}) => (
          <Row testID={"gallery-demo-" + demo.id} class={ring} accessibilityLabel={copy(demo.title)}
            accessibilityHint={copy(group.title)} onPress={() => choose(group, group.id, demo)}
            style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, gap: 3 }}
            hoverStyle={{ backgroundColor: theme.tokens.selected }}>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{copy(demo.title)}</Text>
            <Text style={caption()}>{group.id}</Text>
          </Row>
        ))}
      </If>
      <If when={empty()}>
        <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: theme.tokens.textSecondary, padding: 10 }}>
          {copy(["没有匹配的菜单或组件", "No matching menus or components"])}
        </Text>
      </If>
    </View>
  );
  const tree = () => (
    <View testID="gallery-tree" style={{ gap: 3 }}>
      {sections().map(category => (
        <View ref={node => { nodes.set(category.id, node); }} style={{ gap: 2 }}>
          <Row class={ring} testID={"gallery-category-" + category.id} expanded={expanded().includes(category.id)}
            accessibilityLabel={copy(category.title)} onPress={() => toggle(category.id)}
            style={{ ...row(), height: mac() ? theme.metrics.row.small : theme.metrics.row.large }} hoverStyle={{ backgroundColor: hover() }}>
            <Icon glyph={expanded().includes(category.id) ? "▾" : "▸"} size={14} color={theme.tokens.textSecondary} />
            <Text style={{ ...typography.body, flex: 1, fontWeight: "600",
              fontSize: mac() ? 12 : 13, color: mac() ? theme.tokens.textSecondary : category.id === props.group.category ? theme.tokens.accent : theme.tokens.text }}>{copy(category.title)}</Text>
            <Text style={caption()}>{String(category.groups.length)}</Text>
          </Row>
          <If when={expanded().includes(category.id)}>
            <View style={{ marginLeft: platformSidebar() ? 0 : 14, paddingLeft: platformSidebar() ? 0 : 7,
              gap: mac() ? 1 : 2, borderLeftWidth: platformSidebar() ? 0 : 1, borderColor: theme.tokens.border }}>
              {category.groups.map(group => item(group, true))}
            </View>
          </If>
        </View>
      ))}
    </View>
  );
  const panel = () => (
    <View testID="gallery-sidebar" style={{ flex: 1, gap: 10 }}>
      <View style={{ paddingHorizontal: 12, paddingTop: 12, gap: 9 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between",
          gap: 4, minHeight: theme.metrics.control.small }}>
          <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.title")}</Text>
          <If when={props.wide}>{props.tools()}</If>
          <If when={!props.wide}>
            <Button testID="gallery-close-navigation" size="small" label="×" appearance="subtle"
              accessibilityLabel={copy(["关闭菜单", "Close menu"])} onPress={() => drawer.set(false)} />
          </If>
        </View>
        {search()}
        {packages()}
      </View>
      <Scroll testID="gallery-navigation" ref={node => { list = node; }}
        style={{ flex: 1, marginBottom: 8, borderTopWidth: 1, borderColor: theme.tokens.border }}
        contentStyle={{ padding: 8 }}>
        {key() ? results() : tree()}
      </Scroll>
    </View>
  );
  return (
    <View style={{ backgroundColor: surface(), borderColor: theme.tokens.border,
      ...(props.wide ? { width: 252, borderEndWidth: 1 } : { borderBottomWidth: 1 }) }}>
      <If when={props.wide}>{panel()}</If>
      <If when={!props.wide}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
          <Button testID="gallery-open-navigation" size="small" label={copy(["☰  目录", "☰  Browse"])}
            expanded={drawer()} onPress={() => drawer.set(true)} appearance="secondary" />
          <Text style={{ ...typography.body, color: theme.tokens.text, flex: 1, numberOfLines: 1 }}>
            {copy(props.group.title)}
          </Text>
          {props.tools()}
        </View>
        <Sheet testID="gallery-drawer" open={drawer()} onOpenChange={drawer.set} side="left">
          {panel()}
        </Sheet>
      </If>
    </View>
  );
}
