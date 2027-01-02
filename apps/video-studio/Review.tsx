import { Clipboard, computed, Scroll, signal, Text, token, View } from "nsh";
import { Button, Popover, Slider, Switch, TextField, useTheme } from "maomi-ui";
import { formatMediaTime as clock, type DanmakuItem, type MediaItem } from "maomi-ui-video";
import type { Playback } from "../../cases/media-desk";
import { Icon, muted, row, Tool } from "./Icons";

type Mark = DanmakuItem & { id: number };
function notebook(sample: boolean) {
  const marks = signal<Mark[]>(sample ? [
    { id: 1, time: 0, text: "片头 · 群山剪影" },
    { id: 2, time: 2, text: "天空开始变亮" },
    { id: 3, time: 4, text: "日出 · 山脊上方" },
  ] : []);
  return { marks, comments: signal<Mark[]>([]), draft: signal(""), comment: signal(""), message: signal("") };
}

const inks = ["#ffffff", "#67f6d3", "#72d7ff", "#ffc862", "#ff92ba"];

export function useReview(player: Playback, sample: string) {
  // Bookmarks and comments belong to a queue entry, including across retries.
  const books = new WeakMap<MediaItem, ReturnType<typeof notebook>>();
  const book = computed(() => {
    const item = player.item();
    if (!books.has(item)) books.set(item, notebook(item.src === sample));
    return books.get(item)!;
  });
  let serial = 3;
  const visible = signal(true);
  const opacity = signal(90);
  const ink = signal(inks[0]);
  const pinned = signal(false);
  const commentsTab = signal(false);
  const markers = computed(() => book().marks().map(mark => mark.time));
  function add(text: string, comment = false) {
    if (!player.canSeek() || !text.trim()) return;
    const time = player.playhead();
    const mark: Mark = { id: ++serial, text: text.trim(), time };
    if (comment) {
      mark.color = ink();
      mark.mode = pinned() ? "top" : "scroll";
      visible.set(true);
    }
    const list = comment ? book().comments : book().marks;
    list.set([...list(), mark].sort((a, b) => a.time - b.time));
    (comment ? book().comment : book().draft).set("");
    book().message.set(comment ? "" : "已添加 " + clock(time) + " 的笔记");
  }
  return { player, book, markers, visible, opacity, ink, pinned, commentsTab, add };
}
type Review = ReturnType<typeof useReview>;

export function CommentBar(props: { review: Review; compact: boolean }) {
  const theme = useTheme();
  const { player, book, visible, opacity, ink, pinned, add } = props.review;
  return <View style={{ ...row, gap: props.compact ? 6 : 12, height: 60, paddingHorizontal: props.compact ? 10 : 16,
    backgroundColor: token("card"), borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
    <Switch testID="danmaku-toggle" size="small" label="弹幕" checked={visible()} onChange={visible.set} />
    <Popover placement="top" trigger={
      <Tool icon="settings" label="弹幕设置" id="danmaku-settings" subdued size={18} />}>
      <View style={{ gap: 12 }}>
        <View style={{ ...row, justifyContent: "space-between" }}>
          <Text style={{ color: token("foreground"), fontWeight: "600" }}>弹幕设置</Text>
          {theme.motion === "reduced"
            ? <Text style={{ fontSize: 12, color: muted() }}>已减少动态，固定显示</Text>
            : <Switch testID="danmaku-pin" size="small" label="顶部固定" checked={pinned()} onChange={pinned.set} />}
        </View>
        <View style={{ ...row, justifyContent: "space-between" }}>
          {inks.map((color, i) => <View role="button" focusable accessibilityLabel={["白色", "薄荷绿", "天蓝", "琥珀", "粉色"][i]}
            accessibilityState={{ selected: ink() === color }} onPress={() => ink.set(color)} testID={"danmaku-ink-" + i}
            style={{ alignItems: "center", justifyContent: "center", width: 24, height: 24, backgroundColor: color, borderRadius: 12, cursor: "pointer" }}>
            {ink() === color ? <Icon name="check" color="#121820" size={16} /> : null}
          </View>)}
        </View>
        <Text style={{ color: token("foreground"), fontSize: 13 }}>{"不透明度  " + opacity() + "%"}</Text>
        <Slider testID="danmaku-opacity" size="small" accessibilityLabel="弹幕不透明度" min={20} max={100} value={opacity()}
          onChange={v => { if (typeof v === "number") opacity.set(v); }} />
      </View>
    </Popover>
    <View style={{ flex: 1, minWidth: 0 }}>
      <TextField testID="danmaku-input" accessibilityLabel="本地弹幕" placeholder={player.live() ? "直播暂不支持弹幕" : "发一条弹幕，仅本次播放可见"}
        disabled={!player.canSeek()} maxLength={40} value={book().comment()} onChange={value => book().comment.set(value)}
        onSubmit={text => add(text, true)} submitBehavior="submit" />
    </View>
    <Button testID="danmaku-send" label="发送" disabled={!player.canSeek() || !book().comment().trim()}
      onPress={() => add(book().comment(), true)} />
  </View>;
}

export function ReviewPanel(props: { review: Review }) {
  const { player, book, commentsTab, add } = props.review;
  const entries = () => commentsTab() ? book().comments : book().marks;
  const list = () => entries()();
  const active = computed(() => list().findLast(mark => mark.time <= player.playhead())?.id);
  async function copy() {
    const current = book();
    const lines = list().map(mark => clock(mark.time) + "  " + mark.text);
    try {
      const status = await Clipboard.writeText(lines.join("\n"));
      current.message.set(status === "written" ? "已复制 " + lines.length + " 条" : status === "requested" ? "已请求复制" : "剪贴板不可用");
    } catch { current.message.set("复制失败，请检查剪贴板权限"); }
  }
  const tab = (comments: boolean) => {
    const chosen = () => commentsTab() === comments;
    return <View testID={comments ? "comments-tab" : "notes-tab"} role="tab" focusable accessibilityState={{ selected: chosen() }}
      onPress={() => { commentsTab.set(comments); book().message.set(""); }}
      style={{ ...row, paddingHorizontal: 2, gap: 6, height: 50, cursor: "pointer", borderBottomWidth: 2,
        borderColor: chosen() ? token("primary") : "transparent" }}>
      <Text style={{ color: chosen() ? token("foreground") : muted(), fontSize: 15, fontWeight: "600" }}>{comments ? "弹幕列表" : "片段笔记"}</Text>
      <Text testID={comments ? "comments-count" : "review-count"} style={{ color: chosen() ? token("primary") : muted(), fontSize: 13 }}>
        {String(comments ? book().comments().length : book().marks().length)}
      </Text>
    </View>;
  };
  return <View testID="review-panel" style={{ flex: 1, backgroundColor: token("card"), borderRadius: 12, overflow: "hidden" }}>
    <View style={{ ...row, gap: 19, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: token("border") }}>
      {tab(false)}{tab(true)}
      <View style={{ flex: 1 }} />
      <Tool id="review-copy" label="复制全部" icon="copy" size={17} subdued action={copy} disabled={!list().length} />
    </View>
    <Scroll testID="review-list" style={{ flex: 1 }} contentStyle={{ gap: 4, padding: 10 }}>
      <If when={!list().length}>
        <View style={{ alignItems: "center", gap: 12, paddingTop: 44, paddingHorizontal: 10 }}>
          <Icon name={commentsTab() ? "message" : "note"} color={muted()} size={28} />
          <Text style={{ color: muted(), lineHeight: 20, fontSize: 13, textAlign: "center" }}>
            {commentsTab() ? "从画面下方发送弹幕\n在这里点击时间回看" : "记下值得回看的瞬间\n点击时间就能跳回来"}
          </Text>
        </View>
      </If>
      {list().map(mark => <View style={{ ...row, borderRadius: 8, backgroundColor: active() === mark.id ? token("accent") : "transparent" }}>
        <View role="button" focusable testID={"review-jump-" + mark.id} accessibilityLabel={"跳转到 " + clock(mark.time) + " " + mark.text}
          disabled={!player.canSeek()} onPress={() => player.seek(mark.time)}
          hoverStyle={{ backgroundColor: "#ffffff0a" }} style={{ flex: 1, minWidth: 0, padding: 12, gap: 6, borderRadius: 8, cursor: "pointer" }}>
          <View style={{ ...row, gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: active() === mark.id ? token("primary") : muted() }}>{clock(mark.time)}</Text>
            {active() === mark.id ? <Icon name="sound" size={14} color={token("primary")} /> : null}
          </View>
          <Text style={{ color: token("foreground"), fontSize: 14, lineHeight: 20 }}>{mark.text}</Text>
        </View>
        <Tool id={"review-remove-" + mark.id} label={"删除 " + mark.text} size={15} subdued icon="close"
          action={() => {
            entries().set(list().filter(entry => entry !== mark));
            book().message.set(commentsTab() ? "已删除弹幕" : "已删除笔记");
          }} />
      </View>)}
    </Scroll>
    <View style={{ gap: 10, padding: 16, borderTopWidth: 1, borderColor: token("border") }}>
      <If when={!commentsTab()}>
        <TextField testID="review-input" accessibilityLabel="片段笔记" placeholder="记录当前画面…" maxLength={120}
          value={book().draft()} onChange={text => { book().draft.set(text); book().message.set(""); }} onSubmit={value => add(value)} />
      </If>
      <View style={{ ...row, gap: 8 }}>
        <Text testID="review-status" style={{ flex: 1, fontSize: 12, lineHeight: 18, color: muted() }} accessibilityLiveRegion="polite">
          {book().message() || (commentsTab() ? "弹幕只在本机显示" : player.canSeek() ? "按 Enter 添加笔记" : "仅点播可打点")}
        </Text>
        <If when={!commentsTab()}>
          <Button testID="review-add" label={"标记 " + clock(player.playhead())} appearance="secondary" size="small"
            iconStart={<Icon name="note" color={muted()} size={14} />} disabled={!player.canSeek() || !book().draft().trim()}
            onPress={() => add(book().draft())} />
        </If>
      </View>
    </View>
  </View>;
}
