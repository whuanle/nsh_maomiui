import { mount, Scroll, token } from "nsh";
import { Window } from "nsh/desktop";
import { KitsExample } from "./kits";

mount(() => (
  <Window id="main" title="桌面工具与设计套件">
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}
      contentStyle={{ flexGrow: 1, padding: 16, justifyContent: "center" }}>
      <KitsExample />
    </Scroll>
  </Window>
));
