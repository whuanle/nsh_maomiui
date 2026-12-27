import { cleanup, Image, signal, Text, token, View } from "nsh";
import { Button, typography, useI18n } from "../src/framework";
import { PlatformGate } from "../src/framework/platform";
import { canMountVideo, Video, type VideoRef } from "../src/extensions/video";
import clip from "./media/dawn.mp4";
import still from "./media/dawn.png";

function videoCopy() {
  const i18n = useI18n();
  return (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
}

function Player(props: { invalid: boolean; fail: () => void }) {
  const copy = videoCopy();
  const invalid = props.invalid;
  const paused = signal(true);
  const preview = signal(true);
  const ended = signal(false);
  const time = signal(0);
  const duration = signal(0);
  const size = signal("");
  let video: VideoRef | undefined;
  let active = true;
  cleanup(() => {
    active = false;
    video = undefined;
  });
  const toggle = () => {
    if (!duration() || !video) return;
    preview.set(false);
    if (ended()) {
      video.seek(0);
      ended.set(false);
      time.set(0);
    }
    paused.set(!paused());
  };
  const status = () => !duration() ? copy("正在加载", "Loading") : ended() ? copy("已结束", "Ended")
    : paused() ? copy("已暂停", "Paused") : copy("播放中", "Playing");
  return (
    <View style={{ gap: 12 }}>
      <View style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: "#111d55" }}>
        <Video ref={ref => { video = ref; }} src={invalid ? still.url : clip}
          testID={invalid ? "invalid-clip" : "clip"} accessibilityLabel={copy("山间日出", "Mountain sunrise")}
          poster={still.url} paused={paused()} muted controls={false} progressUpdateInterval={300}
          style={{ flex: 1 }}
          onLoad={e => {
            if (!active) return;
            size.set(e.size.width + " × " + e.size.height);
            duration.set(e.duration);
          }}
          onProgress={e => { if (active && !ended()) time.set(e.currentTime); }}
          onEnd={() => {
            if (!active) return;
            ended.set(true);
            paused.set(true);
            time.set(duration());
          }}
          onError={() => { if (active) props.fail(); }} />
        <If when={preview()}>
          <Image src={still} testID="cover" accessible={false}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }} />
        </If>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <Button testID="play" label={ended() ? copy("重播", "Replay") : paused() ? copy("播放", "Play") : copy("暂停", "Pause")}
          disabled={!duration()} onPress={toggle} />
        <Button testID="seek" appearance="secondary" label={copy("从中点播放", "Play from middle")} disabled={!duration()}
          onPress={() => {
            if (!video) return;
            preview.set(false);
            ended.set(false);
            // NSH 0.8.1 on Windows may keep the old frame until playback resumes.
            video.seek(duration() / 2);
            time.set(duration() / 2);
            paused.set(false);
          }} />
        <Text style={{ ...typography.body, color: token("foreground") }}>{status()}</Text>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>
          {time().toFixed(1) + " / " + duration().toFixed(1) + copy(" 秒", " s")}
        </Text>
        <View style={{ flex: 1 }} />
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>
          {duration() ? size() + " · " + duration().toFixed(1) + copy(" 秒", " s") : ""}
        </Text>
      </View>
    </View>
  );
}

export function VideoExample() {
  const copy = videoCopy();
  const enabled = signal(true);
  const invalid = signal(false);
  const attempt = signal(0);
  const source = (bad: boolean) => {
    invalid.set(bad);
    attempt.update(n => n + 1);
  };
  return (
    <View style={{ width: "100%", maxWidth: 760, gap: 14, alignSelf: "center" }}>
      <Text style={{ ...typography.heading, color: token("foreground"), fontWeight: "600" }}>{copy("山间日出", "Mountain sunrise")}</Text>
      <PlatformGate feature={canMountVideo} enabled={enabled()} resourceKey={attempt()}
        render={fail => <Player invalid={invalid()} fail={fail} />}
        fallback={
          <View style={{ gap: 12 }}>
            <Image src={still} testID="still" accessibilityLabel={copy("日出静帧", "Sunrise still")} style={{ width: "100%", aspectRatio: 16 / 9 }} />
            <Text style={{ ...typography.body, color: token("foreground") }}>{enabled() ? copy("视频无法播放", "Video unavailable") : copy("静帧预览", "Still image")}</Text>
          </View>
        } />
      <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
        <Button testID="toggle-player" label={enabled() ? copy("仅看静帧", "Show still") : copy("启用视频", "Enable video")} appearance="secondary"
          onPress={() => enabled.set(!enabled())} />
        <Button testID="bad-source" label={copy("测试无效片源", "Try invalid source")} appearance="secondary" disabled={!enabled() || invalid()}
          onPress={() => source(true)} />
        <Button testID="restore" label={copy("重新加载原片", "Reload video")} appearance="secondary" disabled={!enabled()}
          onPress={() => source(false)} />
      </View>
    </View>
  );
}
