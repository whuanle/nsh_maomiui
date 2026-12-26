import { mount, token, View } from "nsh";
import { Window } from "nsh/desktop";
import { CommandExample, InteractionControlsExample, MediaControlsExample } from "./controls-interaction";

mount(() => (
  <Window id="main">
    <View style={{ flex: 1, padding: 20, flexDirection: "row", gap: 20, backgroundColor: token("background") }}>
      <View style={{ flex: 1, gap: 16 }}>
        <InteractionControlsExample />
        <CommandExample />
      </View>
      <View style={{ flex: 1 }}><MediaControlsExample /></View>
    </View>
  </Window>
));
