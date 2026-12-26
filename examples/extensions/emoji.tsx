import { mount, Text } from "nsh";
import { Window } from "maomi-ui/platform";
import { EmojiPicker } from "maomi-ui-emoji";

mount(() => (
  <Window id="main">
    <EmojiPicker groups={["recent"]} recent={["🐱"]} searchable={false} style={{ height: 120 }}
      itemStyle={{ width: 120, height: 40 }} renderItem={({ emoji }) => <Text>{"Recent " + emoji}</Text>} />
  </Window>
));
