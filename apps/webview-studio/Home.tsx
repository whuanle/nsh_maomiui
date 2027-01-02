import { cleanup, computed, signal } from "nsh";
import { Button as Press } from "nsh/base";
import { Image, Text, TextField, Tooltip, useLayoutWidth, View } from "maomi-ui";
import { Icon, Logo, ring, row, SiteIcon } from "./Icons";
import type { Bookmark } from "./Library";
import dawn from "./media/vista-0.jpg";
import sunset from "./media/vista-3.jpg";

const sites: Bookmark[] = [
  { title: "微软", url: "https://www.microsoft.com/" },
  { title: "必应", url: "https://www.bing.com/" },
  { title: "GitHub", url: "https://github.com/" },
  { title: "维基百科", url: "https://www.wikipedia.org/" },
  { title: "Python 文档", url: "https://docs.python.org/3/" },
  { title: "MDN", url: "https://developer.mozilla.org/zh-CN/" },
];
const white = { color: "#fff", textShadow: "0 1px 5px #060f29aa" };
const pad = (n: number) => String(n).padStart(2, "0");

export function Home(p: {
  query: string; edit: (input: string) => void; submit: (input: string) => void;
  shortcuts: Bookmark[]; add: () => void; showLinks: boolean;
  sunset: boolean; wallpaper: () => void; settings: () => void;
}) {
  const layout = useLayoutWidth();
  const height = signal(600);
  const now = signal(new Date());
  const timer = setInterval(() => now.set(new Date()), 10000);
  cleanup(() => clearInterval(timer));
  const compact = () => layout.width() < 620;
  const short = () => height() < 440;
  const width = () => Math.max(0, Math.min(668, layout.width() - (compact() ? 36 : 88)));
  const tiles = computed(() => {
    const pinned = p.shortcuts;
    return [...pinned, ...sites.filter(site => !pinned.some(item => item.url === site.url))]
      .slice(0, Math.max(2, Math.min(6, Math.floor(width() / 76) - 1)));
  });
  return <View testID="browser-start" style={{ flex: 1, overflow: "hidden", backgroundColor: "#303c57" }}
    onLayout={e => { layout.onLayout(e); height.set(e.bounds.size.height); }}>
    <Image src={p.sunset ? sunset : dawn} shape="square" alt="" fadeDuration={0} objectFit="cover"
      style={{ position: "absolute", width: "100%", height: "100%", aspectRatio: "auto" }} />
    <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#10194220" }} />
    <View style={{ ...row, paddingHorizontal: compact() ? 18 : 26, height: short() ? 52 : 74, gap: 12 }}>
      <Text style={{ ...white, fontSize: 22, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
        {pad(now().getHours()) + ":" + pad(now().getMinutes())}
      </Text>
      <View style={{ width: 1, height: 15, backgroundColor: "#ffffff80" }} />
      <Text style={{ ...white, fontSize: 14 }}>
        {now().getMonth() + 1 + "月" + now().getDate() + "日  星期" + "日一二三四五六"[now().getDay()]}
      </Text>
      <View style={{ flex: 1 }} />
      <Press testID="browser-personalize" class={ring} accessibilityLabel="页面设置" onPress={p.settings}
        tooltip={<Tooltip label="页面设置" />} hoverStyle={{ backgroundColor: "#12203f80" }}
        style={{ ...row, justifyContent: "center", width: 36, height: 36, borderRadius: 4, backgroundColor: "#14234155" }}>
        <Icon name="customize" color="#fff" size={20} />
      </Press>
    </View>
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: Math.max(0, (height() - 340) * 0.37) }}>
      <View style={{ ...row, gap: 10, marginBottom: short() ? 14 : 26 }}>
        <Logo size={short() ? 38 : 50} />
        <Text style={{ ...white, fontSize: short() ? 32 : 42, fontWeight: "700", letterSpacing: -1.4 }}>Maomi</Text>
      </View>
      <View style={{ ...row, gap: 12, paddingLeft: 20, paddingRight: 7, width: width(), height: 56,
        borderRadius: 7, backgroundColor: "#fff", boxShadow: "0 5px 22px #11193542" }}>
        <SiteIcon url="https://www.bing.com" size={25} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <TextField testID="browser-search" accessibilityLabel="搜索网页或输入网址" placeholder="搜索网页或输入网址"
            autoComplete="off" placeholderColor="#596474"
            class="h-10 bg-transparent text-[#192435] text-[16px] p-0 border-0 focus-visible:outline-0"
            maxLength={4096} value={p.query} onChange={p.edit} onSubmit={p.submit} />
        </View>
        <Press testID="browser-search-go" accessibilityLabel="搜索" onPress={() => p.submit(p.query)}
          class={ring} hoverStyle={{ backgroundColor: "#e5f2ff" }}
          style={{ ...row, width: 43, height: 43, borderRadius: 4, justifyContent: "center" }}>
          <Icon name="search" size={23} color="#1467b4" />
        </Press>
      </View>
      <If when={p.showLinks}>
        <View style={{ ...row, marginTop: short() ? 12 : 24, width: width(), justifyContent: "space-evenly" }}>
          <Each of={[...tiles(), undefined]}>{(link, index) =>
            <Press testID={link() ? "browser-quick-" + index() : "browser-quick-add"}
              accessibilityLabel={link()?.title ?? "添加快捷方式"}
              tooltip={<Tooltip label={link()?.url ?? "添加快捷方式"} />}
              onPress={() => link() ? p.submit(link()!.url) : p.add()}
              class={ring} style={{ alignItems: "center", width: 76, borderRadius: 5, gap: 9, paddingVertical: 9 }}
              hoverStyle={{ backgroundColor: "#ffffff28" }}>
              <View style={{ width: 49, height: 49, borderRadius: 6, backgroundColor: link() ? "#fff" : "#ffffffe6",
                alignItems: "center", justifyContent: "center", boxShadow: "0 2px 7px #10183126" }}>
                <If when={link()} else={<Icon name="plus" size={23} color="#283a54" />}>
                  {item => <SiteIcon url={item().url} size={27} />}
                </If>
              </View>
              <Text style={{ ...white, fontSize: 12, fontWeight: "500", numberOfLines: 1, maxWidth: 76 }}>
                {link()?.title ?? "添加网站"}
              </Text>
            </Press>
          }</Each>
        </View>
      </If>
    </View>
    <View style={{ ...row, paddingHorizontal: 22, paddingBottom: short() ? 12 : 22 }}>
      <Press testID="browser-wallpaper" accessibilityLabel="切换壁纸" class={ring} onPress={p.wallpaper}
        style={{ ...row, paddingHorizontal: 12, gap: 9, height: 34, borderRadius: 4, backgroundColor: "#0a142f65" }}
        hoverStyle={{ backgroundColor: "#0a142fb0" }}>
        <Icon name="image" color="#fff" size={16} />
        <Text style={{ color: "#fff", fontSize: 12 }}>{p.sunset ? "赤金山谷" : "霞光湖畔"}</Text>
        <Icon name="next" color="#fff" size={13} />
      </Press>
    </View>
  </View>;
}
