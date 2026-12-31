import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import { TerminalStudio } from "../../cases/terminal-studio";
import { openLocalPty } from "./bridge";

mount(() => <Window id="main" title="Maomi Terminal">
  <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
    <TerminalStudio create={openLocalPty} />
  </Scroll>
</Window>);
