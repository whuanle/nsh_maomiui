import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import { ShaderGallery } from "./shader-gallery";

mount(() => (
  <Window id="main" title="Ridge light" defaultSize={{ width: 860, height: 620 }}>
    <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
      <ShaderGallery />
    </Scroll>
  </Window>
));
