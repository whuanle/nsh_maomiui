import { mount, Scroll, token } from "nsh";
import { WindowAdapter, WindowManagerProvider } from "maomi-ui/platform";
import { GlassStudio, GlassWorkspace } from "./glass-studio";

mount(() => <GlassWorkspace><WindowManagerProvider>
  <WindowAdapter id="main" title="Maomi Glass" defaultSize={{ width: 680, height: 830 }}>
    <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
      <GlassStudio />
    </Scroll>
  </WindowAdapter>
</WindowManagerProvider></GlassWorkspace>);
