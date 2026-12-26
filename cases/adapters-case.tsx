import { mount, token, View } from "nsh";
import { Window } from "../src/framework/platform";
import { EditingExample, ExperimentalExample, PlatformExample, PlotExample } from "./adapter-views";

mount(() => (
  <Window id="main">
    <View style={{ flex: 1, flexDirection: "row", padding: 20, gap: 20, backgroundColor: token("background") }}>
      <View style={{ flex: 1 }}><EditingExample /></View>
      <View style={{ flex: 1, gap: 16 }}>
        <PlotExample />
        <PlatformExample />
        <ExperimentalExample />
      </View>
    </View>
  </Window>
));
