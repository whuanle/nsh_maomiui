import { Clipboard, computed, Scroll, signal, Text, token, View } from "nsh";
import { Button, Svg, TextField, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import type { MediaDecoder, MediaItem } from "maomi-ui-video";
import { MediaDesk, type Playback } from "../../cases/media-desk";

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const caption = () => ({ fontSize: 12, lineHeight: 18, color: token("muted-foreground") });
const stamp = (seconds: number) => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
type Mark = { time: number; text: string; id: number };

function notebook(sample: boolean) {
  const marks = signal<Mark[]>(sample ? [
    { id: 1, time: 0, text: "片头 · 群山剪影" },
    { id: 2, time: 2, text: "天空开始变亮" },
    { id: 3, time: 4, text: "日出 · 山脊上方" },
  ] : []);
  return { marks, draft: signal(""), message: signal("") };
}

function Review(props: { player: Playback; sample: string }) {
  // Keep annotations with a queue item through retries and track changes. Do not retain URLs or store paths on disk.
  const books = new WeakMap<MediaItem, ReturnType<typeof notebook>>();
  const player = props.player;
  const book = computed(() => {
    const item = player.item();
    if (!books.has(item)) books.set(item, notebook(item.src === props.sample));
    return books.get(item)!;
  });
  let serial = 3;
  const marks = () => book().marks();
  const active = computed(() => marks().findLast(mark => mark.time <= player.position())?.id);
  function add(value: string) {
    if (!player.canSeek() || !value.trim()) return;
    const mark = { id: ++serial, text: value.trim(), time: player.position() };
    book().marks.set([...marks(), mark].sort((a, b) => a.time - b.time));
    book().draft.set("");
    book().message.set("已添加 " + stamp(mark.time) + " 的笔记");
  }
  async function copy() {
    const current = book();
    const lines = current.marks().map(mark => stamp(mark.time) + "  " + mark.text);
    try {
      const status = await Clipboard.writeText(lines.join("\n"));
      current.message.set(status === "written" ? "已复制 " + lines.length + " 条笔记" : status === "requested" ? "已请求复制" : "剪贴板不可用");
    } catch { current.message.set("复制失败，请检查剪贴板权限"); }
  }
  return <View testID="review-panel" style={{ gap: 16, padding: 18, backgroundColor: token("card"), borderRadius: 14 }}>
    <View style={row}>
      <Text testID="review-count" style={{ color: token("foreground"), fontSize: 16, fontWeight: "600", flex: 1 }}>{"片段笔记   " + marks().length}</Text>
      <Button size="small" label="复制全部" testID="review-copy" appearance="secondary" disabled={!marks().length} onPress={copy} />
    </View>
    <View style={{ gap: 9 }}>
      <TextField testID="review-input" accessibilityLabel="片段笔记" placeholder="记录当前画面…" maxLength={120}
        value={book().draft()} onChange={text => { book().draft.set(text); book().message.set(""); }} onSubmit={add} />
      <Button testID="review-add" label={"＋   标记 " + stamp(player.position())} disabled={!player.canSeek() || !book().draft().trim()}
        onPress={() => add(book().draft())} />
    </View>
    <Text style={caption()} testID="review-status" accessibilityLiveRegion="polite">
      {book().message() || (player.canSeek() ? "选择笔记可跳转。笔记仅在本次播放列表内保留。" : "载入可定位的点播内容后可以标记片段。")}
    </Text>
    <View style={{ gap: 4 }}>
      {marks().map(mark => <View style={{ ...row, gap: 0, paddingRight: 6, borderRadius: 9,
        backgroundColor: active() === mark.id ? token("accent") : "transparent" }}>
        <View role="button" focusable testID={"review-jump-" + mark.id} accessibilityLabel={"跳转到 " + stamp(mark.time) + " " + mark.text}
          disabled={!player.canSeek()} onPress={() => player.seek(mark.time)}
          hoverStyle={{ backgroundColor: token("secondary") }} style={{ flex: 1, minWidth: 0, padding: 11, gap: 4, borderRadius: 8, cursor: "pointer" }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: token("primary") }}>{stamp(mark.time)}</Text>
          <Text style={{ color: token("foreground"), fontSize: 14, lineHeight: 21 }}>{mark.text}</Text>
        </View>
        <Button testID={"review-remove-" + mark.id} label="×" size="small" accessibilityLabel={"删除笔记 " + mark.text}
          appearance="subtle" onPress={() => {
            book().marks.set(marks().filter(entry => entry !== mark));
            book().message.set("已删除笔记");
          }} />
      </View>)}
    </View>
  </View>;
}

type PlayerProps = { logo?: string; dawn: string; decoder?: MediaDecoder; samples?: { label: string; src: string }[] };

export function Player(props: PlayerProps) {
  const layout = useLayoutWidth();
  const playback = signal<Playback | undefined>(undefined);
  const panel = signal(true);
  const wide = () => layout.width() >= 1030;
  const full = () => playback()?.fullscreen() ?? false;
  return <Window id="main" title="Maomi Player" defaultSize={{ width: 1190, height: 800 }} restoreBounds minSize={{ width: 480, height: 520 }}>
    <View style={{ flex: 1, backgroundColor: token("background") }} onLayout={layout.onLayout}>
      <If when={!full()}>
        <View style={{ ...row, height: 62, paddingHorizontal: 22, borderBottomWidth: 1, borderColor: token("border") }}>
          {props.logo ? <Svg src={props.logo} style={{ width: 30, height: 30 }} alt="" /> : null}
          <Text style={{ fontSize: 18, color: token("foreground"), fontWeight: "700" }}>Maomi Player</Text>
          <Text style={{ ...caption(), flex: 1 }}>{props.decoder ? "FFmpeg" : "原生解码"}</Text>
          <Button testID="review-toggle" label={panel() ? "收起笔记" : "片段笔记"} appearance="secondary" onPress={() => panel.set(!panel())} />
        </View>
      </If>
      <Scroll testID="player-scroll" style={{ flex: 1 }} contentStyle={{ padding: full() ? 0 : 22, gap: 20, alignItems: "center" }}>
        <View style={{ width: "100%", maxWidth: full() ? 1500 : panel() && wide() ? 1250 : 920, gap: 22,
          flexDirection: wide() ? "row" : "column", alignItems: "flex-start" }}>
          <View style={{ flex: wide() ? 1 : undefined, width: wide() ? undefined : "100%", minWidth: 0, gap: 20 }}>
            <MediaDesk dawn={props.dawn} decoder={props.decoder} samples={props.samples} aspectRatio={16 / 9} onPlayback={playback.set} />
            <If when={!full()}>
              <Text style={caption()}>空格 播放或暂停　　Alt + ← / → 跳转 5 秒　　Alt + M 静音　　Alt + Enter 全屏</Text>
            </If>
          </View>
          <View style={{ display: panel() && !full() ? "flex" : "none", width: wide() ? 294 : "100%" }}>
            <If when={!!playback()}><Review player={playback()!} sample={props.dawn} /></If>
          </View>
        </View>
      </Scroll>
    </View>
  </Window>;
}
