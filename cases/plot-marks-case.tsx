import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import { PlotMarks } from "./plot-marks";

mount(() => (
  <Window id="main" title="Maomi Plot · Marks" defaultSize={{ width: 980, height: 910 }}>
    <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
      <PlotMarks />
    </Scroll>
  </Window>
));
