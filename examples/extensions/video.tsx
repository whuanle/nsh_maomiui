import { mount, signal, Text, View } from "nsh";
import { PlatformGate, Window } from "maomi-ui/platform";
import { canMountVideo, Video } from "maomi-ui-video";
import clip from "./dawn.mp4";

function Player(props: { fail: () => void }) {
  const loaded = signal(false);
  return (
    <View>
      <Video testID="clip" accessibilityLabel="Dawn" src={clip} paused muted controls
        style={{ width: "100%", aspectRatio: 16 / 9 }}
        onLoad={() => loaded.set(true)} onError={props.fail} />
      <Text>{loaded() ? "Clip loaded" : "Loading clip"}</Text>
    </View>
  );
}

mount(() => (
  <Window id="main">
    <PlatformGate feature={canMountVideo} fallback={<Text>Video unavailable</Text>}
      render={fail => <Player fail={fail} />} />
  </Window>
));
