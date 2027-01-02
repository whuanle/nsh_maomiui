import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { Browser } from "./Browser";

mount(() => <Window id="main" title="Maomi Browser" restoreBounds
  titleBar={{ style: "hidden", height: 42, controls: "system" }}
  defaultSize={{ width: 1180, height: 820 }} minSize={{ width: 510, height: 490 }}>
  <Browser />
</Window>);
