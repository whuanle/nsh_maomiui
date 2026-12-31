import { mount, signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { canMountShader } from "maomi-ui-shader";
import { createGlassMaterial, GlassSurface } from "maomi-ui-designs/glass";
import { GlassLens } from "../cases/glass-lens";

function Sample() {
  const compact = signal(false);
  const adaptive = signal(false);
  const translucent = signal(false);
  const settings = createGlassMaterial("mist", { blur: 12, radius: 24, refraction: 36, dispersion: 3 });
  return <View style={{ flex: 1, padding: 8, gap: 12, backgroundImage: "linear-gradient(60deg, #304582, #ffa12a)" }}>
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Button label="Quality" onPress={() => adaptive.set(!adaptive())} />
      <Button label="Size" onPress={() => compact.set(!compact())} />
      <Button label="Tint" onPress={() => translucent.set(!translucent())} />
    </View>
    <GlassSurface settings={settings} fillOpacity={translucent() ? .2 : .6}
      renderBackdrop={value => <GlassLens value={value} quality={adaptive() ? "adaptive" : "full"} />}
      style={{ width: compact() ? 360 : 700, height: 420, justifyContent: "center", alignItems: "center" }}>
      <Button testID="glass-hit" label="Foreground" onPress={() => adaptive.set(false)} />
    </GlassSurface>
  </View>;
}
mount(() => canMountShader() ? <Window id="main"><Sample /></Window> : <Text>No renderer</Text>);
