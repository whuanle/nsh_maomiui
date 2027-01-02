import {
  cleanup, computed, keymap, mount, reduceMotion, Scroll, signal, Storage, Text, token, View,
  type InputRef, type ScrollRef,
} from "nsh";
import { Button, Input, Tab, Tabs } from "nsh/base";
import { createThemeEnvironment, ThemeProvider, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { useDesktopMotionActive } from "maomi-ui-designs/desktop";
import { catalog, categories, type Item } from "./Catalog";
import { Icon } from "./Icons";
import { center, Detail, focus, IconButton, muted, row, text, Tile } from "./Preview";

function useBookmarks() {
  const key = "maomi.transfer.bookmarks";
  const ids = signal<string[]>([]);
  const error = signal(false);
  const changed = new Set<string>();
  // A slow initial read must not discard a click made while the app opens.
  const ready = Storage.getItem(key).then(raw => {
    if (!raw) return;
    const stored = JSON.parse(raw);
    if (Array.isArray(stored)) ids.set(catalog.map(item => item.key)
      .filter(id => changed.has(id) ? ids().includes(id) : stored.includes(id)));
  }).catch(() => error.set(true));
  let writes = ready;
  const has = (item: Item) => ids().includes(item.key);
  function toggle(item: Item) {
    changed.add(item.key);
    ids.set(has(item) ? ids().filter(id => id !== item.key) : [...ids(), item.key]);
    writes = writes.then(() => Storage.setItem(key, JSON.stringify(ids())))
      .then(() => error.set(false)).catch(() => error.set(true));
  }
  return { has, toggle, error, count: () => ids().length };
}

function Library(props: { dark: boolean; toggleTheme: () => void; paused: boolean; toggleMotion: () => void }) {
  const layout = useLayoutWidth();
  const width = layout.width;
  const height = signal(880);
  const viewport = signal(750);
  const compact = () => width() < 920;
  const small = () => width() < 715;
  const short = () => compact() || height() < 850;
  const padding = () => compact() ? 18 : Math.min(48, Math.round(width() * .023));
  const gap = () => compact() ? 10 : 12;
  const page = useDesktopMotionActive();
  const favorites = useBookmarks();
  const favoritesOnly = signal(false);
  const category = signal<string>("全部");
  const query = signal("");
  const detail = signal<Item | null>(null);
  const offset = signal(0);
  let scroll: ScrollRef | undefined;
  let search: InputRef | undefined;
  const results = computed(() => {
    const terms = query().trim().toLowerCase().split(/\s+/);
    return catalog.filter(item => (!favoritesOnly() || favorites.has(item)) &&
      (category() === "全部" || item.category === category() || (category() === "加载动效" && item.skeleton)) &&
      terms.every(q => item.search.includes(q) || item.number === q));
  });
  const largePreviews = computed(() => results().length > 0 && results().every(item => item.skeleton));
  const columns = computed(() => largePreviews() ? (width() < 820 ? 2 : 3) :
    Math.max(1, Math.floor((width() - padding() * 2 + gap()) / (145 + gap()))));
  const cardWidth = computed(() => Math.floor((width() - padding() * 2 + gap()) / columns()) - gap());
  const cardHeight = computed(() => {
    if (largePreviews()) return Math.max(192, Math.min(288, Math.floor((viewport() - 24 - gap() * 2) / 3)));
    const fourRows = Math.floor((viewport() - gap() * 4) / 4);
    return Math.max(161, Math.min(196, Math.round(cardWidth() * 1.15), fourRows >= 158 ? fourRows : 196));
  });
  const motion = () => !props.paused && !reduceMotion();
  function top() {
    offset.set(0);
    scroll?.scrollTo({ y: 0, animated: false });
  }
  function reset() {
    category.set("全部");
    favoritesOnly.set(false);
    query.set("");
    top();
  }
  function inView(index: number) {
    const y = Math.floor(index / columns()) * (cardHeight() + gap());
    return page() && !detail() && y < offset() + viewport() && y + cardHeight() > offset();
  }
  cleanup(keymap.bind("mod+k", () => {
    if (!detail()) { search?.focus(); search?.selectAll(); }
  }, { when: "always" }));

  return <View style={{ flex: 1, backgroundColor: token("background") }}
    onLayout={e => { layout.onLayout(e); height.set(e.bounds.size.height); }}>
    <View style={{ ...row, gap: compact() ? 8 : 12, paddingHorizontal: padding(), height: short() ? 62 : 74,
      borderBottomWidth: 1, borderColor: token("border") }}>
      <Icon name="layers" color={token("primary")} size={compact() ? 26 : 31} />
      <Text style={{ ...text(), fontSize: compact() ? 18 : 21, letterSpacing: -.45, fontWeight: "700" }}>Maomi Transfer</Text>
      <If when={!compact()}>
        <View style={{ height: 17, width: 1, marginHorizontal: 3, backgroundColor: token("input") }} />
        <Text style={{ ...text(), color: muted(), fontSize: 14 }}>复合组件库</Text>
      </If>
      <View style={{ flex: 1 }} />
      <View style={{ ...row, gap: 8, paddingLeft: 12, paddingRight: 8, height: 36, width: compact() ? 187 : 266,
        backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), borderRadius: 10 }}
        focusWithinStyle={{ borderColor: token("ring") }}>
        <Icon name="search" size={17} />
        <Input testID="component-search" ref={node => { search = node; }} accessibilityLabel="搜索组件"
          placeholder="搜索组件" value={query()} onChange={e => { query.set(e.value); top(); }}
          onSubmit={() => { if (results().length === 1) detail.set(results()[0]); }}
          style={{ flex: 1, minWidth: 0, height: 32, fontSize: 13, color: token("foreground"),
            caretColor: token("primary"), placeholderColor: muted() }} />
        <If when={!!query()}>
          <IconButton icon="close" small label="清空搜索" testID="clear-search" onPress={() => { query.set(""); top(); }} />
        </If>
        <If when={!query() && !compact()}>
          <View style={{ ...center, borderWidth: 1, borderColor: token("input"), paddingHorizontal: 6, height: 21, borderRadius: 5 }}>
            <Text style={{ ...text(), fontSize: 11, color: muted() }}>{keymap.label("mod+k")}</Text>
          </View>
        </If>
      </View>
      <Button testID="motion-toggle" class={focus} onPress={props.toggleMotion} disabled={reduceMotion()}
        accessibilityLabel={motion() ? "暂停动效" : "开启动效"} hoverStyle={{ backgroundColor: token("secondary") }}
        style={{ ...row, ...center, gap: 7, height: 36, paddingHorizontal: compact() ? 10 : 13, borderRadius: 10,
          borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), cursor: "pointer" }}>
        <Icon name={motion() ? "pause" : "play"} size={15} color={token("foreground")} fill />
        <If when={!compact()}><Text style={text()}>{reduceMotion() ? "已减少动态效果" : motion() ? "暂停动效" : "开启动效"}</Text></If>
      </Button>
      <IconButton icon={props.dark ? "sun" : "moon"} label={props.dark ? "切换浅色" : "切换深色"} testID="theme-toggle" onPress={props.toggleTheme} />
    </View>
    <View style={{ ...row, gap: 10, paddingHorizontal: padding(), paddingVertical: short() ? 12 : 18 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Tabs orientation="horizontal" accessibilityLabel="组件分类" style={{ ...row, flexWrap: "wrap", gap: compact() ? 3 : 6 }}>
          {categories.map((name, index) => {
            const selected = () => category() === name;
            return <Tab testID={"category-" + index} selected={selected()} class={focus}
              onPress={() => { category.set(name); top(); }}
              hoverStyle={{ backgroundColor: selected() ? token("foreground") : token("muted") }}
              selectedStyle={{ backgroundColor: token("foreground") }}
              style={{ ...row, ...center, height: 33, paddingHorizontal: small() ? 4 : compact() ? 8 : width() < 1030 ? 11 : 14,
                gap: 6, borderRadius: 18, cursor: "pointer" }}>
              <Text style={{ ...text(), fontSize: compact() ? 12 : 13.5, fontWeight: selected() ? "600" : "500",
                color: selected() ? token("background") : muted() }}>{name}</Text>
              <If when={index === 0}>
                <Text style={{ ...text(), fontSize: 12, opacity: .78, color: selected() ? token("background") : muted() }}>{catalog.length}</Text>
              </If>
            </Tab>;
          })}
        </Tabs>
      </View>
      <Button testID="favorites" class={focus} selected={favoritesOnly()} accessibilityLabel="我的收藏"
        hoverStyle={{ backgroundColor: token("muted") }} selectedStyle={{ backgroundColor: token("accent") }}
        style={{ ...row, gap: 6, borderRadius: 9, height: 34, paddingHorizontal: 10, cursor: "pointer" }}
        onPress={() => { favoritesOnly.set(!favoritesOnly()); top(); }}>
        <Icon name="bookmark" size={16} fill={favoritesOnly()} color={favoritesOnly() ? token("primary") : muted()} />
        <If when={!small()}><Text style={{ ...text(), color: favoritesOnly() ? token("primary") : muted() }}>
          {compact() ? "收藏" : "我的收藏"}{favorites.count() ? " " + favorites.count() : ""}
        </Text></If>
      </Button>
    </View>
    <If when={favorites.error()}><Text role="alert" style={{ ...text(), paddingLeft: padding() }}>本机收藏暂时不可用</Text></If>
    <Scroll ref={ref => { scroll = ref; }} style={{ flex: 1 }} testID="components-grid"
      onLayout={({ bounds }) => viewport.set(bounds.size.height)} onScroll={e => offset.set(e.offset.y)}
      contentStyle={{ width: "100%", paddingHorizontal: padding(), paddingBottom: 24 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: gap() }}>
        <Each of={results()} key={(item: Item) => item.key}>{(read, index) => {
          const item = read();
          return <Tile item={item} width={cardWidth()} height={cardHeight()} active={inView(index())}
            open={() => detail.set(item)} saved={favorites.has(item)} toggle={() => favorites.toggle(item)} />;
        }}</Each>
      </View>
      <If when={!results().length}>
        <View style={{ ...center, gap: 16, padding: 60 }}>
          <Icon name={favoritesOnly() ? "bookmark" : "search"} size={32} />
          <Text testID="empty-results" style={{ ...text(), color: muted(), fontSize: 15 }}>
            {favoritesOnly() && !favorites.count() ? "还没有收藏的组件" : "没有匹配的组件"}
          </Text>
          <Button class={focus} testID="reset-search" style={{ padding: 10, borderRadius: 9, backgroundColor: token("secondary") }}
            onPress={reset}><Text style={text()}>查看全部组件</Text></Button>
        </View>
      </If>
    </Scroll>
    <If when={detail()}>{read => {
      const item = read();
      return <Detail item={item} active={page()} height={height()}
        saved={favorites.has(item)} toggle={() => favorites.toggle(item)} close={() => detail.set(null)} />;
    }}</If>
  </View>;
}

mount(() => {
  const dark = signal(true);
  const paused = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: dark() ? "dark" : "light", density: "standard", motion: paused() ? "reduced" : "normal",
  }));
  return <Window id="main" title="Maomi Transfer" defaultSize={{ width: 1370, height: 904 }}
    minSize={{ width: 620, height: 490 }} restoreBounds>
    <ThemeProvider value={theme}>
      <Library dark={dark()} toggleTheme={() => dark.set(!dark())} paused={paused()} toggleMotion={() => paused.set(!paused())} />
    </ThemeProvider>
  </Window>;
});
