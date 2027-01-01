import { mount, Scroll, token } from "nsh";
import { WindowAdapter } from "maomi-ui/platform";
import { ThemeStudio } from "./theme-studio";

mount(() => (
  <WindowAdapter id="main" title="Maomi Theme Studio" restoreBounds
    defaultSize={{ width: 1120, height: 846 }} minSize={{ width: 420, height: 400 }}>
    <Scroll testID="studio-workspace" style={{ flex: 1, backgroundColor: token("background") }}
      contentStyle={{ padding: 24 }}>
      <ThemeStudio />
    </Scroll>
  </WindowAdapter>
));
