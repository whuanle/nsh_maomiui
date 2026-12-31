import { mount, Scroll, token } from "nsh";
import { Window } from "nsh/desktop";
import { GlassExample } from "./glass";

mount(() => (
  <Window id="main" title="玻璃拟态">
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}
      contentStyle={{ flexGrow: 1, padding: 16, justifyContent: "center" }}>
      <GlassExample />
    </Scroll>
  </Window>
));
