import { mount, Scroll, token } from "nsh";
import { Window } from "nsh/desktop";
import { MotionExample } from "./motion";

mount(() => (
  <Window id="main" title="组件动效">
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}
      contentStyle={{ flexGrow: 1, padding: 16, justifyContent: "center" }}>
      <MotionExample />
    </Scroll>
  </Window>
));
