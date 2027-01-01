import { Clipboard, colorScheme, computed, openUrl, Scroll, setColorScheme, signal, Storage, Text, token, View } from "nsh";
import { Button, Image, Sheet, Svg, TextField, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { categories, demos, matches, type Demo, type DemoId } from "./catalog";
import { icons, previews } from "./assets";
import logo from "./icon.svg?url";

type Card = Demo & { id: DemoId };
type StudioOptions = {
  launch: (demo: Demo) => void;
  running?: string[];
  notice: string;
  quit: () => void;
};

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const label = () => ({ color: token("foreground"), fontSize: 14, lineHeight: 21 });
const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 });

function useFavorites() {
  const key = "maomi.studio.favorites";
  const ids = signal<string[]>([]);
  const busy = signal(true);
  const error = signal("");
  void Storage.getItem(key).then(raw => {
    const saved = raw && JSON.parse(raw);
    if (Array.isArray(saved)) ids.set(demos.filter(d => saved.includes(d.id)).map(d => d.id));
  }).catch(() => error.set("未能读取本机收藏。")).finally(() => busy.set(false));
  const has = (item: Demo) => ids().includes(item.id);
  async function toggle(item: Demo) {
    if (busy()) return;
    busy.set(true);
    const next = has(item) ? ids().filter(id => id !== item.id) : [...ids(), item.id];
    try {
      await Storage.setItem(key, JSON.stringify(next));
      ids.set(next);
      error.set("");
    } catch { error.set("未能保存收藏，请检查本机存储。"); }
    finally { busy.set(false); }
  }
  return { has, toggle, busy, error };
}

function Command(props: { command: string; id: string; label: string }) {
  const copied = signal("");
  const failed = signal("");
  async function copy() {
    const text = props.command;
    try {
      const status = await Clipboard.writeText(text);
      if (status !== "written" && status !== "requested") throw Error();
      failed.set("");
      copied.set(text);
    } catch { failed.set(text); }
  }
  return <View style={{ ...row, borderRadius: 8, backgroundColor: token("secondary"), padding: 8, paddingLeft: 12 }}>
    <View selectable style={{ flex: 1 }}><Text testID={props.id} style={{ ...note(), fontSize: 12, color: token("foreground") }}>{props.command}</Text></View>
    <Button testID={props.id + "-copy"} appearance="subtle" size="small" accessibilityLabel={"复制" + props.label}
      label={failed() === props.command ? "请手动复制" : copied() === props.command ? "已复制" : "复制"} onPress={copy} />
  </View>;
}

export function Studio(props: StudioOptions) {
  const favorites = useFavorites();
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 850;
  const sidebar = () => Math.min(470, Math.round(layout.width() * 0.38));
  const listWidth = () => layout.width() - (compact() ? 0 : sidebar());
  const columns = () => listWidth() >= 955 ? 3 : listWidth() >= 575 ? 2 : 1;
  const search = signal("");
  const category = signal("全部");
  const saved = signal(false);
  const selected = signal<string>("plot");
  const sheet = signal(false);
  const warning = signal("");
  const filtered = computed<Card[]>(() => demos.filter(demo =>
    (!saved() || favorites.has(demo)) && (category() === "全部" || category() === demo.category) && matches(demo, search())));
  const active = computed(() => filtered().find(d => d.id === selected()) ?? filtered()[0]);
  const running = (item: Demo) => props.running?.includes(item.id) ?? false;
  function reset() { search.set(""); category.set("全部"); saved.set(false); }
  function pick(item: Demo) {
    selected.set(item.id);
    warning.set("");
    sheet.set(compact());
  }
  async function issue(id: number) {
    try {
      if (!(await openUrl("https://github.com/whuanle/nsh_maomiui/issues/" + id)).opened) throw Error();
    } catch { warning.set("无法打开浏览器，仓库地址为 github.com/whuanle/nsh_maomiui/issues/" + id); }
  }

  function Detail() {
    return <Scroll testID="studio-detail" style={{ flex: 1 }} contentStyle={{ gap: 16, padding: compact() ? 14 : 24 }}>
      <View style={{ ...row, gap: 12 }}>
        <Svg alt="" src={icons[active().id]} style={{ width: 48, height: 48 }} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text testID="studio-name" style={{ ...label(), fontWeight: "700", fontSize: 19, lineHeight: 25 }}>{active().name}</Text>
          <Text style={note()}>{active().module}</Text>
        </View>
        <Button testID="studio-save" size="small" appearance="subtle" disabled={favorites.busy()}
          selected={favorites.has(active())} label={favorites.has(active()) ? "★ 已收藏" : "☆ 收藏"} onPress={() => favorites.toggle(active())} />
      </View>
      <View style={{ borderRadius: 11, overflow: "hidden", borderWidth: 1, borderColor: token("border") }}>
        <Image testID="studio-preview" src={previews[active().id]} alt={active().name + " 界面预览"} aspectRatio={1160 / 816}
          style={{ width: "100%" }} objectFit="contain" />
      </View>
      <View style={row}>
        <View style={{ flex: 1 }}>
          <Button testID="studio-open" size="large" disabled={running(active())}
            label={running(active()) ? "正在运行" : "启动应用  ↗"} onPress={() => props.launch(active())} />
        </View>
        {active().issue ? <Button testID="studio-issue" size="large" appearance="secondary" label={"Issue #" + active().issue}
          onPress={() => void issue(active().issue!)} /> : null}
      </View>
      <View style={{ gap: 10 }}>
        <Text style={{ ...label(), fontWeight: "600" }}>试一试</Text>
        {active().steps.map((step, index) => <View style={{ ...row, alignItems: "flex-start" }}>
          <Text style={{ ...note(), width: 18, fontWeight: "600", color: token("primary") }}>{"0" + (index + 1)}</Text>
          <Text style={{ ...label(), fontSize: 13, flex: 1 }}>{step}</Text>
        </View>)}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ ...label(), fontWeight: "600" }}>源码启动命令</Text>
        <Command command={"nsh run " + active().entry} id="studio-command" label="启动命令" />
      </View>
      {active().extra ? <View style={{ gap: 8 }}>
        <Text style={note()}>{active().extra!.label}</Text>
        <Command command={active().extra!.command} id="studio-extra" label="扩展命令" />
      </View> : null}
    </Scroll>;
  }

  return <Window id="main" title="Maomi Studio" restoreBounds defaultSize={{ width: 1190, height: 830 }}
    minSize={{ width: 460, height: 510 }} closeOnPress={false} onClosePress={props.quit}>
    <View testID="studio" style={{ flex: 1, backgroundColor: token("background") }} onLayout={layout.onLayout}>
      <View style={{ ...row, flexWrap: "wrap", paddingHorizontal: 24, paddingVertical: 16,
        backgroundColor: token("card"), borderBottomWidth: 1, borderColor: token("border") }}>
        <Svg src={logo} alt="" style={{ width: 36, height: 36 }} />
        <Text style={{ ...label(), fontSize: 21, lineHeight: 28, fontWeight: "700" }}>Maomi Studio</Text>
        <View style={{ flexGrow: 1 }} />
        <View style={{ width: layout.width() < 680 ? "100%" : 300 }}>
          <TextField testID="studio-search" type="search" accessibilityLabel="搜索案例" placeholder="搜索应用、组件包或 #编号"
            value={search()} onChange={search.set} onSubmit={() => { if (active()) pick(active()); }} />
        </View>
        <Button testID="studio-theme" label={colorScheme() === "dark" ? "浅色" : "深色"} appearance="secondary"
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
      </View>
      {props.notice || favorites.error() || warning() ? <Text accessibilityLiveRegion="polite" testID="studio-notice"
        style={{ ...note(), color: token("destructive"), padding: 10 }}>{props.notice || favorites.error() || warning()}</Text> : null}
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ paddingHorizontal: 24, paddingTop: 21, gap: 14 }}>
            <View style={row}>
              <Text style={{ ...label(), fontSize: 23, lineHeight: 32, fontWeight: "700" }}>桌面案例库</Text>
              <Text testID="studio-count" style={{ ...note(), flex: 1 }}>{filtered().length + " 个应用"}</Text>
              <Button testID="studio-favorites" label={saved() ? "★ 已收藏" : "☆ 只看收藏"}
                size="small" selected={saved()} appearance={saved() ? "primary" : "subtle"} onPress={() => saved.set(!saved())} />
            </View>
            <View style={{ ...row, gap: 4, flexWrap: "wrap" }}>
              {categories.map((name, i) => <Button testID={"studio-tab-" + i} label={name} selected={category() === name}
                appearance={category() === name ? "primary" : "subtle"} onPress={() => category.set(name)} />)}
            </View>
          </View>
          <Scroll testID="studio-list" style={{ flex: 1 }} contentStyle={{ padding: 24, paddingTop: 18, gap: 12, flexDirection: "row", flexWrap: "wrap" }}>
            {filtered().map(demo =>
              <View role="button" focusable testID={"studio-item-" + demo.id} accessibilityLabel={demo.name + " " + demo.title}
                onPress={() => pick(demo)} hoverStyle={{ borderColor: token("primary") }}
                style={{ ...row, gap: 13, cursor: "pointer", padding: 14, height: 78, borderRadius: 12, borderWidth: 1.5,
                  width: Math.floor((listWidth() - 50 - (columns() - 1) * 12) / columns()),
                  backgroundColor: demo === active() ? token("accent") : token("card"),
                  borderColor: demo === active() ? token("primary") : token("border") }}>
                <Svg src={icons[demo.id]} alt="" style={{ width: 45, height: 45 }} />
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={{ ...label(), fontSize: 15, fontWeight: "600", numberOfLines: 1 }}>{demo.name}</Text>
                  <Text style={{ ...note(), numberOfLines: 1 }}>{demo.title}</Text>
                </View>
                <Text style={{ color: token(running(demo) || favorites.has(demo) ? "primary" : "muted-foreground"), fontSize: 16 }}>
                  {running(demo) ? "●" : favorites.has(demo) ? "★" : "›"}
                </Text>
              </View>)}
            {!filtered().length ? <View style={{ width: "100%", alignItems: "center", gap: 14, padding: 38 }}>
              <Text testID="studio-empty" style={note()}>{saved() ? "当前范围内没有收藏" : "没有找到匹配的案例"}</Text>
              <Button label="查看全部" testID="studio-reset" appearance="secondary" onPress={reset} />
            </View> : null}
          </Scroll>
        </View>
        <If when={Boolean(active()) && !compact()}>
          <View style={{ width: sidebar(), borderLeftWidth: 1, borderColor: token("border"), backgroundColor: token("card") }}>
            <Detail />
          </View>
        </If>
        <If when={Boolean(active()) && compact()}>
          <Sheet side="right" open={sheet()} onOpenChange={sheet.set} testID="studio-sheet">
            <Button label="返回列表" testID="studio-back" appearance="subtle" onPress={() => sheet.set(false)} />
            <Detail />
          </Sheet>
        </If>
      </View>
    </View>
  </Window>;
}
