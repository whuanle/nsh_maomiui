import { mount, Scroll, token, View } from "nsh";
import { canMount, Window } from "maomi-ui/platform";
import { FloatingStudio } from "./floating-studio";

function Demo() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}>
      <View style={{ padding: 22, maxWidth: 980, width: "100%", alignSelf: "center" }}><FloatingStudio /></View>
    </Scroll>
  );
}

mount(() => canMount("Window")
  ? <Window id="main" title="Maomi · 桌面悬浮窗" defaultSize={{ width: 820, height: 560 }}><Demo /></Window>
  : <Demo />);
