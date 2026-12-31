import { mount, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { GlassSurface } from "maomi-ui-designs/glass";

mount(() => (
  <Window id="main">
    <View style={{ flex: 1, padding: 28, backgroundImage: "linear-gradient(135deg, #704bd6, #73daca)" }}>
      <GlassSurface testID="glass-demo" tone="light" style={{ padding: 20 }}>
        <Text style={{ color: "#111827" }}>Boarding</Text>
      </GlassSurface>
    </View>
  </Window>
));
