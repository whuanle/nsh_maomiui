import { mount, Scroll, token } from "nsh";
import { WindowAdapter } from "maomi-ui/platform";
import { ThemeStudio } from "./theme-studio";

mount(() => <WindowAdapter id="main" title="Maomi Theme Studio" defaultSize={{ width: 1120, height: 846 }}>
  <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 24 }}><ThemeStudio /></Scroll>
</WindowAdapter>);
