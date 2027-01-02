import { effect, Scroll, signal, Text, token, View } from "nsh";
import { Button, Dialog } from "nsh/base";
import { Tooltip, useTheme } from "maomi-ui";
import { useCopy } from "maomi-ui-designs";
import type { SkeletonAnimation } from "maomi-ui-designs/desktop";
import { Icon, type IconName } from "./Icons";
import type { Item } from "./Catalog";
import examplesUrl from "./Examples.tsx?url";

export const row = { flexDirection: "row", alignItems: "center" } as const;
export const center = { alignItems: "center", justifyContent: "center" } as const;
export const text = () => ({ fontSize: 13, fontWeight: "500", color: token("foreground") } as const);
export const muted = () => token("muted-foreground");
export const focus = "focus-visible:outline-2! focus-visible:outline-ring!";

export function IconButton(props: {
  icon: IconName; label: string; testID: string; onPress: () => void; filled?: boolean; small?: boolean;
}) {
  return <Button testID={props.testID} accessibilityLabel={props.label} class={focus}
    onPress={props.onPress} tooltip={<Tooltip label={props.label} />}
    style={{ ...center, width: props.small ? 26 : 34, height: props.small ? 26 : 34, borderRadius: 8, cursor: "pointer" }}
    hoverStyle={{ backgroundColor: token("secondary") }} activeStyle={{ opacity: .68 }}>
    <Icon name={props.icon} size={props.small ? 15 : 19} fill={props.filled}
      color={props.filled ? token("primary") : props.small ? muted() : token("foreground")} />
  </Button>;
}

function Sample(props: { item: Item; active: boolean; revision: number; height: number; animation?: SkeletonAnimation }) {
  const Demo = props.item.render;
  return <Each of={[props.revision]} key={(n: number) => n}>{() => {
    if (!props.item.skeleton) return <Demo active={props.active} />;
    return <View style={{ width: "84%", maxWidth: 496 }}>
      {props.animation ? <Demo active={props.active} height={props.height} animation={props.animation} /> :
        <Demo active={props.active} height={props.height} />}
    </View>;
  }}</Each>;
}

interface PreviewProps {
  item: Item;
  active: boolean;
  saved: boolean;
  toggle: () => void;
}

export function Tile(props: PreviewProps & { width: number; height: number; open: () => void }) {
  const item = props.item;
  const revision = signal(0);
  const hover = signal(false);
  const focused = signal(false);
  const tools = () => hover() || focused();
  return <View testID={"tile-" + item.key} onMouseEnter={() => hover.set(true)} onMouseLeave={() => hover.set(false)}
    onFocusIn={() => focused.set(true)} onFocusOut={() => focused.set(false)}
    style={{ width: props.width, height: props.height, borderWidth: 1, borderRadius: 13,
      backgroundColor: token("card"), borderColor: tools() ? token("input") : token("border") }}>
    <View style={{ ...row, paddingHorizontal: 8, height: 29, marginTop: 3 }}>
      <Text style={{ ...text(), fontSize: 11, marginLeft: 4, fontVariant: "tabular-nums", flex: 1, color: muted() }}>{item.number}</Text>
      <View style={{ opacity: tools() ? 1 : 0 }}>
        <IconButton small icon="replay" label="重置示例" testID={"reset-" + item.key}
          onPress={() => revision.update(n => n + 1)} />
      </View>
      <View style={{ opacity: tools() || props.saved ? 1 : 0 }}>
        <IconButton small icon="bookmark" label={props.saved ? "取消收藏" : "收藏组件"} filled={props.saved}
          testID={"save-" + item.key} onPress={props.toggle} />
      </View>
    </View>
    <View style={{ ...center, flex: 1, cursor: item.passive ? "pointer" : "auto" }}
      onPress={item.passive ? props.open : undefined}>
      <Sample item={item} active={props.active} revision={revision()} height={props.height - 97} />
    </View>
    <Button class={focus} onPress={props.open} testID={"code-" + item.key} accessibilityLabel={item.name + "，查看代码"}
      style={{ ...row, ...center, height: 45, paddingBottom: 6, borderRadius: 10, cursor: "pointer" }}>
      <Text style={{ fontWeight: "600", fontSize: 14, color: token("foreground") }}>{item.name}</Text>
      <View style={{ position: "absolute", right: 12, opacity: tools() ? 1 : 0 }}>
        <Icon name="code" size={16} color={token("primary")} />
      </View>
    </Button>
  </View>;
}

// Examples are packaged as source assets too. Select the same named function and only its imports.
function snippet(source: string, key: string) {
  const start = source.indexOf("export function " + key + "(");
  const end = source.indexOf("\n}", start);
  if (start < 0 || end < 0) throw Error("Missing example " + key);
  const body = source.slice(start, end + 2);
  const words = new Set(body.match(/[A-Za-z]+/g));
  const imports = [];
  for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*"([^"]+)";/g)) {
    const names = match[1].split(",").map(n => n.trim()).filter(n => words.has(n.replace(/^type /, "")));
    if (names.length) imports.push('import { ' + names.join(", ") + ' } from "' + match[2] + '";');
  }
  return imports.join("\n") + "\n\n" + body.replace("function " + key + "(", "function Example(");
}

function Source(props: { code: string }) {
  const color = (s: string) => s.startsWith('"') ? token("chart-2") : /^[A-Z]/.test(s) ?
    token("chart-1") : /^\d/.test(s) ? token("chart-4") : token("chart-3");
  return <View selectable>
    <Text testID="source-text" style={{ fontSize: 13, lineHeight: 21, fontFamily: "monospace", color: token("foreground") }}>
      {props.code.split(/("[^"\n]*"|\b(?:import|export|from|return|const|function|true|false|new|[A-Z]\w*|\d+)\b)/g)
        .map((s, i) => i % 2 ? <Text style={{ color: color(s) }}>{s}</Text> : s)}
    </Text>
  </View>;
}

const animations = [
  { value: "shimmer", label: "扫光" }, { value: "pulse", label: "呼吸" }, { value: "wave", label: "逐行" },
] as const;

export function Detail(props: PreviewProps & { height: number; close: () => void }) {
  const item = props.item;
  const theme = useTheme();
  const revision = signal(0);
  const attempt = signal(0);
  const source = signal("");
  const chosen = signal<SkeletonAnimation | undefined>(undefined);
  const animation = () => chosen() ?? animations.find(a => source().includes('animation="' + a.value + '"'))?.value ?? "shimmer";
  const code = () => item.skeleton ? source().replace(/animation="\w+"/, 'animation="' + animation() + '"') : source();
  const stage = () => item.skeleton ? Math.min(250, Math.max(115, props.height - 430)) : props.height < 670 ? 120 : 170;
  const failed = signal(false);
  effect(() => {
    attempt();
    let live = true;
    failed.set(false);
    void fetch(examplesUrl).then(response => {
      if (!response.ok) throw Error("Missing asset");
      return response.text();
    }).then(raw => { if (live) source.set(snippet(raw, item.key)); })
      .catch(() => { if (live) failed.set(true); });
    return () => { live = false; };
  });
  const copy = useCopy({ get value() { return code(); } });
  const label = () => ({ idle: "复制代码", pending: "复制中", copied: "已复制", failed: "重试复制", requested: "已请求复制" })[copy.status()];
  return <Dialog open testID="example-dialog" animation={theme.motion === "reduced" ? "none" : "fade"}
    accessibilityLabel={item.name} onOpenChange={({ open }) => { if (!open) props.close(); }}
    backdropStyle={{ backgroundColor: "rgba(0,0,0,0.64)" }}
    style={{ margin: "auto", width: 710, maxWidth: "92%", height: Math.min(640, props.height - 56), maxHeight: "94%",
      backgroundColor: token("popover"), borderRadius: 18, borderColor: token("input"), borderWidth: 1, overflow: "hidden" }}>
    <View style={{ ...row, height: 62, paddingHorizontal: 18, gap: 8 }}>
      <Text style={{ ...text(), color: muted() }}>{item.number}</Text>
      <Text style={{ ...text(), fontSize: 18, fontWeight: "600" }}>{item.name}</Text>
      <Text style={{ ...text(), color: muted(), fontFamily: "monospace", flex: 1 }}>{item.component}</Text>
      <If when={item.skeleton}>
        <View style={{ ...row, gap: 2, padding: 3, backgroundColor: token("background"), borderRadius: 9 }}>
          {animations.map(({ value, label }) => <Button testID={"skeleton-" + value} class={focus}
            selected={animation() === value} onPress={() => chosen.set(value)} accessibilityLabel={label}
            style={{ ...center, paddingHorizontal: 12, height: 26, cursor: "pointer", borderRadius: 6,
              backgroundColor: animation() === value ? token("secondary") : "transparent" }}>
            <Text style={{ ...text(), fontSize: 12, color: animation() === value ? token("foreground") : muted() }}>{label}</Text>
          </Button>)}
        </View>
      </If>
      <IconButton icon="bookmark" label={props.saved ? "取消收藏" : "收藏组件"} filled={props.saved}
        onPress={props.toggle} testID="detail-save" />
      <IconButton icon="close" testID="detail-close" label="关闭" onPress={props.close} />
    </View>
    <View style={{ ...center, height: stage(), marginHorizontal: 18,
      borderRadius: 12, backgroundColor: token("card"), borderWidth: 1, borderColor: token("border") }}>
      <Sample item={item} active={props.active} revision={revision()} height={stage() - 36}
        animation={item.skeleton ? animation() : undefined} />
      <View style={{ position: "absolute", right: 8, top: 8 }}>
        <IconButton icon="replay" label="重置示例" testID="detail-replay" onPress={() => revision.update(n => n + 1)} />
      </View>
    </View>
    <Text style={{ ...text(), color: muted(), lineHeight: 20, paddingHorizontal: 21, paddingVertical: 14 }}>{item.hint}</Text>
    <View style={{ flex: 1, backgroundColor: token("background"), borderTopWidth: 1, borderColor: token("border") }}>
      <View style={{ ...row, height: 52, paddingHorizontal: 20, gap: 9, borderBottomWidth: 1, borderColor: token("border") }}>
        <Icon name="code" color={token("primary")} size={17} />
        <Text style={{ ...text(), flex: 1 }}>Example.tsx</Text>
        <Button testID="detail-copy" disabled={!code() || copy.status() === "pending"} class={focus}
          onPress={copy.copy} style={{ ...row, gap: 6, paddingHorizontal: 12, height: 30,
            backgroundColor: token("foreground"), borderRadius: 8, cursor: "pointer" }} activeStyle={{ opacity: .72 }}>
          <Icon name={copy.status() === "copied" ? "check" : "copy"} color={token("background")} size={14} />
          <Text accessibilityLiveRegion="polite" style={{ ...text(), fontSize: 12, color: token("background") }}>{label()}</Text>
        </Button>
      </View>
      <Scroll testID="detail-code" style={{ flex: 1 }} contentStyle={{ padding: 20, width: "100%" }}>
        <If when={!!code()}><Source code={code()} /></If>
        <If when={failed()}><Button onPress={() => attempt.update(n => n + 1)}><Text style={text()}>读取失败，点击重试</Text></Button></If>
      </Scroll>
    </View>
  </Dialog>;
}
