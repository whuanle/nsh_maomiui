import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button } from "maomi-ui";
import { Danmaku, VideoTimeline, formatMediaTime } from "maomi-ui-video";

mount(() => {
  const position = signal(0);
  const commits = signal(0);
  const disabled = signal(false);
  const comments = [
    { time: 7, text: "Second" },
    { time: 0, text: "First", mode: "top" as const },
    { time: -1, text: "Invalid" },
    { time: 2, text: "Moving" },
  ];
  return <Window id="main" defaultSize={{ width: 440, height: 480 }}>
    <View style={{ padding: 20, gap: 8 }}>
      <View style={{ height: 240, backgroundColor: "#142538" }}>
        <Danmaku testID="bullets" items={comments} position={position()} />
      </View>
      <VideoTimeline testID="seek" position={position()} duration={20} accessibilityLabel="Seek"
        markers={[0, 7, 20]} disabled={disabled()} onSeek={seconds => { position.set(seconds); commits.update(n => n + 1); }} />
      <Text testID="now">{formatMediaTime(position()) + " • " + commits()}</Text>
      <Button label="Next" onPress={() => position.set(7)} />
      <Button label="Back" onPress={() => position.set(2)} />
      <Button label="Live" onPress={() => disabled.set(true)} />
    </View>
  </Window>;
});
