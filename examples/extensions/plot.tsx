import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { Bar, Plot } from "maomi-ui-plot";

mount(() => (
  <Window id="main">
    <Plot testID="chart" data={[{ name: "A", count: 12 }, { name: "B", count: 18 }]}
      x="name" y="count" xScale={{ type: "band" }} summary="Orders A 12, B 18" style={{ height: 160 }}>
      <Bar value="count" class="fill-chart-1" />
    </Plot>
  </Window>
));
