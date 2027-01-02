import { Scroll, signal, Text, token, View } from "nsh";
import { Button, Svg, TextField } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import type { MediaDecoder } from "maomi-ui-video";
import { MediaOptions, useMediaDesk, type OpenLocal } from "../../cases/media-desk";
import { Icon, muted, row, Tool } from "./Icons";
import { CommentBar, ReviewPanel, useReview } from "./Review";
import { Stage } from "./Stage";

type PlayerProps = {
  logo?: string;
  dawn: string;
  decoder?: MediaDecoder;
  openLocal?: OpenLocal;
  samples?: { label: string; src: string }[];
};

const shortcuts = [["Space", "播放 / 暂停"], ["← →", "跳转 5 秒"], ["↑ ↓", "音量"], ["D", "弹幕"], ["W", "宽屏"], ["F", "全屏"]];

function Desktop(props: PlayerProps) {
  const p = useMediaDesk({ ...props, playOnOpen: !props.decoder });
  const review = useReview(p, props.dawn);
  const size = signal({ width: 1190, height: 758 });
  const theater = signal(false);
  const panel = signal(true);
  const focus = () => theater() || p.full();
  const narrow = () => size().width < 730;
  const side = () => size().width >= 940;
  const padding = () => narrow() ? 14 : 24;
  const body = () => Math.min(1680, size().width - 2 * padding());
  const screenWidth = () => body() - (panel() && side() ? 318 : 0);
  const height = () => focus() ? size().height : Math.round(Math.min(screenWidth() * 9 / 16, Math.max(258, size().height - 236)));
  const extraSamples = (props.samples?.length ?? 0) > 2;
  const format = () => p.item().kind === "hls" ? "HLS" : p.item().src === props.dawn ? "MP4"
    : /\.(mp4|mov|avi|mkv|webm|m4v|mp3|wav|ogg|flac)$/i.exec(p.item().title)?.[1].toUpperCase();
  const sampleButton = (label: string, id: string, src: string, action: () => void) => {
    const selected = () => p.item().src === src;
    return <View testID={id} role="button" focusable accessibilityState={{ selected: selected() }} onPress={action}
      class="focus-visible:outline-2! focus-visible:outline-ring!" hoverStyle={{ backgroundColor: "#ffffff12" }}
      style={{ paddingHorizontal: 12, justifyContent: "center", height: 29, borderRadius: 6, cursor: "pointer",
        backgroundColor: selected() ? token("accent") : "transparent" }}>
      <Text style={{ fontSize: 13, color: selected() ? token("primary") : muted(), fontWeight: "500" }}>{label}</Text>
    </View>;
  };
  return <View testID="media-studio" onFileDrop={e => p.drop(e.uris, e.links)}
    onLayout={e => size.set(e.bounds.size)} style={{ flex: 1, backgroundColor: token("background") }}>
    <If when={!focus()}>
      <View style={{ ...row, paddingHorizontal: padding(), gap: narrow() ? 8 : 14, height: 68, borderColor: token("border"), borderBottomWidth: 1 }}>
        {props.logo ? <Svg src={props.logo} alt="" fadeDuration={0} style={{ width: 32, height: 32 }} /> : null}
        {!narrow() ? <Text style={{ fontSize: 19, color: token("foreground"), fontWeight: "700", marginRight: 12 }}>Maomi Player</Text> : null}
        <View style={{ flex: 1, minWidth: 0, ...row, gap: 8, paddingHorizontal: 9, height: 37, borderWidth: 1, borderRadius: 9,
          backgroundColor: token("card"), borderColor: token("border") }} focusWithinStyle={{ borderColor: token("ring") }}>
          <Icon name="link" color={muted()} size={17} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <TextField testID="media-address" type={p.addressType()} value={p.input()} onChange={p.input.set}
              class="bg-transparent! border-0! px-0! focus:outline-0!" accessibilityLabel="媒体地址"
              placeholder={narrow() ? "粘贴播放地址" : "粘贴视频或播放列表地址，或拖入本地文件"}
              onSubmit={value => void p.open(value)} submitBehavior="submit" />
          </View>
          <View style={{ height: 15, width: 1, backgroundColor: token("border") }} />
          <View testID="media-open" role="button" focusable disabled={!p.input().trim()} onPress={() => void p.open(p.input())}
            style={{ padding: 4, cursor: p.input().trim() ? "pointer" : "default" }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: p.input().trim() ? token("primary") : muted() }}>载入</Text>
          </View>
        </View>
        <Button testID="media-file" label="打开文件" class="h-[36px]!" iconStart={<Icon name="folder" color={token("primary-foreground")} size={17} />}
          onPress={() => void p.pick()} />
        <Tool id="review-toggle" label={panel() ? "收起侧栏" : "显示笔记和弹幕"} icon="panel" size={20} active={panel()} action={() => panel.set(!panel())} />
      </View>
    </If>
    <Scroll testID="player-scroll" style={{ flex: 1 }} contentStyle={{ alignItems: "center", paddingBottom: focus() ? 0 : 18 }}>
      <View style={{ width: focus() ? "100%" : body() }}>
        <If when={!focus()}>
          <View style={{ ...row, justifyContent: "space-between", flexWrap: "wrap", gap: 12, paddingVertical: 18, minHeight: 74 }}>
            <View style={{ ...row, gap: 12, flex: narrow() || extraSamples ? undefined : 1, width: narrow() || extraSamples ? "100%" : undefined, minWidth: 0 }}>
              <Text testID="media-title" style={{ fontWeight: "700", fontSize: 21, color: token("foreground"), minWidth: 0, flexShrink: 1,
                numberOfLines: 1, textOverflow: "ellipsis-middle" }}>{p.item().title}</Text>
              {format() ? <Text style={{ color: muted(), fontSize: 11, fontWeight: "600", paddingHorizontal: 6, paddingVertical: 2,
                borderWidth: 1, borderRadius: 4, borderColor: token("border") }}>{format()}</Text> : null}
              {p.resolution() && !narrow() ? <Text style={{ color: muted(), fontSize: 13 }}>{p.resolution()}</Text> : null}
              <View style={{ width: 1, height: 13, backgroundColor: token("border") }} />
              <View style={{ ...row, gap: 6 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: p.phase() === "error" ? token("destructive")
                  : !p.paused() ? token("primary") : muted() }} />
                <Text testID="media-phase" style={{ fontSize: 13, color: muted() }} accessibilityLiveRegion="polite">{p.state()}</Text>
              </View>
            </View>
            <View style={{ ...row, padding: 3, borderRadius: 8, backgroundColor: token("card"), flexWrap: "wrap" }}>
              {sampleButton("日出样片", "media-sample", props.dawn, p.sample)}
              {props.samples?.map((s, i) => sampleButton(s.label, "media-sample-" + i, s.src, () => void p.open(s.src)))}
            </View>
          </View>
        </If>
        <View style={{ flexDirection: side() ? "row" : "column", alignItems: "flex-start", gap: focus() ? 0 : 18 }}>
          <View style={{ width: focus() ? "100%" : screenWidth(), minWidth: 0 }}>
            <Stage player={p} review={review} theater={theater} height={height()} />
            <If when={!focus()}><CommentBar review={review} compact={screenWidth() < 630} /></If>
          </View>
          <If when={panel() && !focus()}>
            <View style={{ width: side() ? 300 : "100%", height: side() ? height() + 60 : 380 }}>
              <ReviewPanel review={review} />
            </View>
          </If>
        </View>
        <If when={!focus()}>
          {p.message() && p.phase() !== "error" ? <Text testID="media-notice" accessibilityLiveRegion="polite"
            style={{ color: token("foreground"), marginTop: 12, fontSize: 13 }}>{p.message()}</Text> : null}
          <View style={{ gap: 12, marginTop: 16 }}>
            <MediaOptions player={p} />
            <View style={{ ...row, flexWrap: "wrap", gap: 17 }}>
              {shortcuts.map(([key, label]) => <View style={{ ...row, gap: 6 }}>
                <Text style={{ color: muted(), backgroundColor: token("card"), borderRadius: 4, fontSize: 11, fontWeight: "500", paddingHorizontal: 6, paddingVertical: 3 }}>{key}</Text>
                <Text style={{ color: muted(), fontSize: 12 }}>{label}</Text>
              </View>)}
            </View>
          </View>
        </If>
      </View>
    </Scroll>
  </View>;
}

export function Player(props: PlayerProps) {
  return <Window id="main" title="Maomi Player" defaultSize={{ width: 1190, height: 758 }} restoreBounds minSize={{ width: 480, height: 520 }}>
    <Desktop {...props} />
  </Window>;
}
