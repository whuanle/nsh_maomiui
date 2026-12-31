import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import { ExperimentalGallery } from "./experimental-gallery";

mount(() => (
  <Window id="main" title="Status cards" defaultSize={{ width: 940, height: 750 }}>
    <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
      <ExperimentalGallery />
    </Scroll>
  </Window>
));
