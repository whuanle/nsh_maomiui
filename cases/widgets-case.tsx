import { mount, Scroll, token } from "nsh";
import { Window } from "nsh/desktop";
import { WidgetsExample } from "./widgets";

mount(() => (
  <Window id="main" title="复合组件与效果">
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}
      contentStyle={{ flexGrow: 1, padding: 16, justifyContent: "center" }}>
      <WidgetsExample />
    </Scroll>
  </Window>
));
