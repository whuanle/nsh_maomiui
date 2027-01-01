import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { Desktop } from "./Desktop";
import { services } from "./connections";

mount(() => (
  <Window id="main" title="Maomi Chat" defaultSize={{ width: 1200, height: 820 }} minSize={{ width: 400, height: 600 }}>
    <Desktop services={services} />
  </Window>
));
