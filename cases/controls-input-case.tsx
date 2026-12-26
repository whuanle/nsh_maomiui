import { mount, token, View } from "nsh";
import { Window } from "nsh/desktop";
import { DateControlsExample, InputControlsExample } from "./controls-input";

mount(() => (
  <Window id="main">
    <View style={{ flex: 1, padding: 20, flexDirection: "row", gap: 20, backgroundColor: token("background") }}>
      <View style={{ flex: 1 }}><InputControlsExample /></View>
      <View style={{ flex: 1 }}><DateControlsExample /></View>
    </View>
  </Window>
));
