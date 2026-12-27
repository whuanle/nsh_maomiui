import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button } from "../src/framework";
import { Video } from "../src/extensions/video";
import { SvgExample } from "../cases/controls-interaction";
import clip from "../cases/media/dawn.mp4";
import still from "../cases/media/dawn.png";

function Media() {
  const source = signal("");
  const attempt = signal(0);
  const failures = signal(0);
  const loaded = signal(false);
  return (
    <View style={{ gap: 10 }}>
      <SvgExample />
      <Video src={source()} paused muted controls retryKey={attempt()} testID="player"
        style={{ width: 320, aspectRatio: 16 / 9 }} fallback={<Text>Still</Text>}
        onError={() => failures.update(n => n + 1)} onLoad={() => loaded.set(true)} />
      <Text>{"Failures " + failures()}</Text>
      <Text>{loaded() ? "Ready" : "Waiting"}</Text>
      <Button label="Invalid" onPress={() => source.set(still.url)} />
      <Button label="Retry" onPress={() => attempt.update(n => n + 1)} />
      <Button label="Restore" onPress={() => source.set(clip)} />
    </View>
  );
}

mount(() => <Window id="main"><Media /></Window>);
