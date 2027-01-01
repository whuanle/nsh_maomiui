import { signal, Text, token, View, type ViewRef, type JSX } from "nsh";
import {
  AvatarGroup, Button, Collapsible, Command, HoverCard, Image, Link, Overlay, Scroll, Svg, Toggle,
  typography, useI18n, useTheme, type ImageProps, type ImageStatus, type ScrollRef,
} from "maomi-ui";
import picture from "./media/dawn.png";
import timer from "./media/tray-timer.svg";

function exampleStyles() {
  const theme = useTheme();
  const i18n = useI18n();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const panel = () => ({
    padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: token("border"),
    backgroundColor: token("card"), borderRadius: token("radius"),
  });
  const body = () => ({ ...typography.body, color: token("foreground") });
  const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;
  return { copy, panel, body, row };
}

type DemoProps = { footer?: (name: string) => JSX.Element };

export function InteractionControlsExample(props: DemoProps = {}) {
  const { copy, panel, body, row } = exampleStyles();
  const path = signal("—");
  const reject = signal(false);
  const details = signal(false);
  const preview = signal(false);
  const overlay = signal(false);
  const anchor = signal<ViewRef | null>(null);
  const request = signal("—");
  const mounted = signal(true);
  function accept(value: string) {
    request.set(value);
    return !reject();
  }
  return (
    <View style={panel()} testID="interaction-example">
      {/* @demo */}
      <View style={row}>
        <Link label={copy("阅读说明", "Read guide")} href="/guide" openWith="app" testID="guide" onPress={path.set} />
        <Link label={copy("历史版本", "Archive")} href="/archive" openWith="app" testID="archive" disabled onPress={path.set} />
        <Text style={body()}>{copy("路径 · ", "Path · ") + path()}</Text>
      </View>
      {props.footer?.("Link")}
      {/* @demo */}
      <Collapsible trigger={copy("交付详情", "Delivery details")} open={details()} testID="details"
        onOpenChange={(next) => { if (accept("details " + next)) details.set(next); }}
        content={<Text style={body()}>{copy("负责人已确认交付时间", "Owner confirmed the delivery time")}</Text>} />
      {props.footer?.("Collapsible")}
      {/* @demo */}
      <View style={row}>
        {mounted() ? (
          <HoverCard delay={300} closeDelay={160} open={preview()}
            onOpenChange={(next, reason) => { if (accept(reason + " " + next)) preview.set(next); }}
            trigger={<Button label={copy("预览", "Preview")} testID="preview" expanded={preview()}
              onPress={() => { if (accept("press " + !preview())) preview.set(!preview()); }} />}>
            <Text style={body()}>{copy("预览内容", "Preview content")}</Text>
          </HoverCard>
        ) : null}
        <View ref={anchor.set}>
          <Button label={copy("浮层", "Overlay")} appearance="secondary" expanded={overlay()}
            testID="anchor" onPress={() => overlay.set(!overlay())} />
        </View>
        <Overlay open={overlay()} anchor={anchor()} testID="overlay" accessibilityLabel={copy("提示", "Hint")}
          onOpenChange={(next, reason) => { if (accept(reason + " " + next)) overlay.set(next); }}>
          <Text style={body()}>{copy("按 Esc 关闭", "Press Esc to close")}</Text>
        </Overlay>
        <Toggle pressed={reject()} onPressedChange={reject.set} testID="interaction-reject" label={copy("拒绝修改", "Reject")} />
        <Button appearance="subtle" label={mounted() ? copy("卸载预览", "Remove preview") : copy("恢复预览", "Restore preview")}
          testID="preview-mount" onPress={() => { preview.set(false); mounted.set(!mounted()); }} />
      </View>
      <Text style={body()}>{copy("展开请求 · ", "Open request · ") + request()}</Text>
      {props.footer?.("HoverCard")}
    </View>
  );
}

export function CommandExample() {
  const { copy, panel, body, row } = exampleStyles();
  const query = signal<string | null>(null);
  const highlight = signal<string | null>("create");
  const selected = signal("—");
  const edit = signal("—");
  const request = signal("—");
  const reject = signal(false);
  const loading = signal(false);
  const items = () => [
    { id: "create", label: copy("新建文档", "New document"), keywords: ["create"], group: copy("编辑", "Edit") },
    { id: "delete", label: copy("删除文档", "Delete document"), keywords: ["delete"], disabled: true, group: copy("编辑", "Edit") },
    { id: "save", label: copy("保存副本", "Save a copy"), keywords: ["save"], group: copy("编辑", "Edit") },
    { id: "print", label: copy("打印", "Print"), keywords: ["print"], group: copy("文件", "File") },
  ];
  return (
    <View style={panel()} testID="command-example">
      <Command testID="commands" items={items()} query={query()} loading={loading()} highlight={highlight()}
        onQueryChange={(next) => { edit.set(next); if (!reject()) query.set(next); }}
        onHighlightChange={(next) => { request.set(next ?? "—"); if (!reject()) highlight.set(next); }}
        onSelect={selected.set} onCancel={() => selected.set("cancel")} />
      <View style={row}>
        <Toggle pressed={reject()} onPressedChange={reject.set} testID="command-reject" label={copy("拒绝修改", "Reject")} />
        <Toggle pressed={loading()} onPressedChange={loading.set} testID="command-load" label={copy("搜索中", "Busy")} />
        <Button appearance="secondary" testID="command-reset" label={copy("清空", "Clear")}
          onPress={() => { query.set(null); highlight.set("create"); selected.set("—"); }} />
      </View>
      <Text style={body()}>{copy("高亮 · ", "Highlight · ") + (highlight() ?? "—") + copy("  选择 · ", "  Selected · ") + selected()}</Text>
      <View style={row}>
        <Text style={body()}>{copy("命令请求 · ", "Command request · ") + request()}</Text>
        <Text style={body()}>{copy("搜索请求 · ", "Search request · ") + edit()}</Text>
      </View>
    </View>
  );
}

export function SvgExample() {
  const { copy, panel, body, row } = exampleStyles();
  const sunset = signal(false);
  const status = signal<ImageStatus>("idle");
  const clock = signal<ImageStatus>("idle");
  const xml = () => '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="100" viewBox="0 0 240 100">' +
    '<rect width="240" height="100" fill="' + (sunset() ? "#ffdfba" : "#d4e7ff") + '"/>' +
    '<circle cx="182" cy="' + (sunset() ? 54 : 28) + '" r="17" fill="#f97316"/>' +
    '<path d="M0 80L65 23L138 90L198 52L240 88V100H0Z" fill="#246973"/></svg>';
  return (
    <View style={panel()} testID="svg-example">
      <View style={row}>
        <Svg src={timer} style={{ width: 52, backgroundColor: "#e0f2fe" }} shape="rounded"
          alt={copy("计时器", "Timer")} onStatusChange={clock.set} />
        <Svg xml={xml()} style={{ width: "70%", maxWidth: 240 }} aspectRatio={2.4}
          alt={sunset() ? copy("山间日落", "Sunset") : copy("山间晴天", "Daylight")}
          onStatusChange={status.set} />
      </View>
      <View style={row}>
        <Toggle testID="svg-sunset" label={copy("日落", "Sunset")} pressed={sunset()} onPressedChange={sunset.set} />
        <Text style={body()}>{".svg · " + clock() + " / XML · " + status()}</Text>
      </View>
    </View>
  );
}

export function MediaControlsExample(props: DemoProps = {}) {
  const { copy, panel, body, row } = exampleStyles();
  const members = ["Ada Stone", "林溪", "Sam Moon", "Mira Liu"].map((name) => ({ name }));
  const expanded = signal(false);
  const src = signal<ImageProps["src"]>(picture);
  const full = signal(false);
  const status = signal<ImageStatus>("idle");
  const scrolled = signal(false);
  let scroll: ScrollRef | undefined;
  return (
    <View style={panel()} testID="media-example">
      {/* @demo */}
      <View style={row}>
        <AvatarGroup items={members} max={expanded() ? 4 : 2} accessibilityLabel={copy("团队成员", "Team members")} />
        <Toggle label={copy("显示全部", "Show all")} testID="members" pressed={expanded()} onPressedChange={expanded.set} />
      </View>
      {props.footer?.("AvatarGroup")}
      {/* @demo */}
      <Image testID="landscape" src={src()} alt={copy("山间日出", "Sunrise in the mountains")}
        objectFit={full() ? "contain" : "cover"}
        aspectRatio={2.4} style={{ width: "100%" }} onStatusChange={status.set}
        loading={<Text style={body()}>{copy("图片加载中", "Loading image")}</Text>}
        fallback={<Text style={body()}>{copy("暂无预览", "No preview")}</Text>} />
      <View style={row}>
        <Toggle testID="image-fit" label={copy("显示整图", "Fit image")} pressed={full()} onPressedChange={full.set} />
        <Button appearance="secondary" testID="bad-source" label={copy("损坏图片", "Broken image")}
          onPress={() => src.set("data:image/png;base64,YWJj")} />
        <Button appearance="secondary" testID="clear-source" label={copy("移除", "Remove")} onPress={() => src.set(null)} />
        <Button appearance="secondary" testID="local-source" label={copy("恢复", "Restore")} onPress={() => src.set(picture)} />
        <Text style={body()}>{copy("资源 · ", "Image · ") + status()}</Text>
      </View>
      {props.footer?.("Image")}
      {/* @demo */}
      <Scroll testID="activity" accessibilityLabel={copy("历史记录", "History")} focusable scrollRef={(ref) => { scroll = ref; }}
        onScroll={({ offset }) => scrolled.set(offset.y > 0)} style={{ height: 148 }}
        contentStyle={{ gap: 6 }}>
        {Array.from({ length: 24 }, (_, i) => (
          <Text style={body()}>{copy("记录 ", "Record ") + (i + 1)}</Text>
        ))}
      </Scroll>
      <View style={row}>
        <Button label={copy("回到顶部", "Back to top")} testID="activity-top" onPress={() => scroll?.scrollTo({ y: 0 })} />
        <Text style={body()}>{scrolled() ? copy("已滚动", "Scrolled") : copy("位于顶部", "At top")}</Text>
      </View>
      {props.footer?.("Scroll")}
    </View>
  );
}
